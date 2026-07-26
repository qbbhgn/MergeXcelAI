/**
 * 合并规则引擎
 * 支持四种合并模式：
 * - union（直接拼接）
 * - join（按列关联）
 * - aggregate（按维度汇总）
 * - rollup（分级汇总，生成带小计的分层表格）
 */

/**
 * union - 直接拼接模式
 * 将所有文件的数据按行堆叠，要求列结构兼容
 * @param {Array<Array<Object>>} allData - 每个文件的数据数组
 * @returns {Array<Object>} 合并后的数据
 */
function unionMerge(allData) {
  const result = []
  allData.forEach((data, idx) => {
    if (data && data.length > 0) {
      result.push(...data)
    }
  })
  return result
}

/**
 * join - 按列关联模式（类似 SQL INNER JOIN）
 * 以第一个文件为左表，按 keyColumns 关联匹配其他文件的数据
 * @param {Array<Array<Object>>} allData - 每个文件的数据数组
 * @param {Array<string>} keyColumns - 关联列名
 * @returns {Array<Object>} 合并后的数据
 */
function joinMerge(allData, keyColumns = []) {
  if (allData.length === 0) return []
  if (keyColumns.length === 0) {
    // 无关联列时退化为 union
    return unionMerge(allData)
  }

  // 以第一个文件为基准
  const baseData = allData[0] || []
  const otherDataList = allData.slice(1)

  return baseData.map((baseRow) => {
    // 获取基准行的关联键值
    const baseKey = keyColumns.map((col) => String(baseRow[col] ?? '')).join('|')

    // 从其他文件中查找匹配行
    const mergedRow = { ...baseRow }
    otherDataList.forEach((otherData) => {
      const matchRow = otherData.find((row) => {
        const otherKey = keyColumns.map((col) => String(row[col] ?? '')).join('|')
        return otherKey === baseKey
      })
      if (matchRow) {
        // 合并字段，不覆盖已有值
        Object.keys(matchRow).forEach((key) => {
          if (!(key in mergedRow)) {
            mergedRow[key] = matchRow[key]
          }
        })
      }
    })
    return mergedRow
  })
}

/**
 * aggregate - 按维度汇总模式
 * 按 keyColumns 分组，对指定字段做聚合计算
 * @param {Array<Array<Object>>} allData - 每个文件的数据数组
 * @param {Array<string>} keyColumns - 分组列（维度）
 * @param {Array<{field: string, method: string, alias?: string}>} aggregateFields - 聚合字段配置
 * @returns {Array<Object>} 汇总后的数据
 */
function aggregateMerge(allData, keyColumns = [], aggregateFields = []) {
  // 先 union 所有数据
  const combined = unionMerge(allData)
  if (combined.length === 0) return []

  // 按 keyColumns 分组
  const groups = new Map()
  combined.forEach((row) => {
    const key = keyColumns.map((col) => String(row[col] ?? '')).join('|')
    if (!groups.has(key)) {
      groups.set(key, [])
    }
    groups.get(key).push(row)
  })

  // 对每组执行聚合
  const result = []
  groups.forEach((rows, key) => {
    const groupRow = {}
    // 保留分组列的原始值
    keyColumns.forEach((col, idx) => {
      groupRow[col] = rows[0][col]
    })

    // 执行聚合计算
    aggregateFields.forEach(({ field, method, alias }) => {
      const values = rows.map((r) => {
        const v = Number(r[field])
        return isNaN(v) ? 0 : v
      })
      // 无别名时直接用原字段名（不加 _sum 后缀），保持输出简洁
      const outputName = alias || field
      switch (method) {
        case 'sum':
          groupRow[outputName] = values.reduce((a, b) => a + b, 0)
          break
        case 'avg':
          groupRow[outputName] = values.length > 0
            ? values.reduce((a, b) => a + b, 0) / values.length
            : 0
          break
        case 'count':
          groupRow[outputName] = values.length
          break
        case 'max':
          groupRow[outputName] = Math.max(...values)
          break
        case 'min':
          groupRow[outputName] = Math.min(...values)
          break
        case 'concat': {
          // 字符串拼接去重
          const strs = rows.map((r) => String(r[field] ?? ''))
          groupRow[outputName] = [...new Set(strs)].filter(Boolean).join(', ')
          break
        }
        default:
          groupRow[outputName] = values.reduce((a, b) => a + b, 0)
      }
    })
    result.push(groupRow)
  })

  return result
}

/**
 * rollup - 分级汇总模式（生成带小计的分层表格）
 * 按 keyColumns 顺序逐级汇总，先出明细小计，最后出总合计
 * 输出的效果类似 Excel 分类汇总或 GROUP BY ROLLUP
 *
 * 例：keyColumns=["笔记ID","投放位置"], aggregateFields=[消费(sum), ...]
 * → 每个笔记小计行 + 每个(笔记,位置)明细行 + 底部总计行
 *
 * @param {Array<Array<Object>>} allData - 每个文件的数据数组
 * @param {Array<string>} keyColumns - 分级列名（按层级顺序）
 * @param {Array<{field:string, method:string, alias?:string}>} aggregateFields - 聚合字段
 * @param {Array<string>} [constantColumns] - 全表一致的列（如"时间"），在顶部上下文行和底部总计行填入
 * @returns {Array<Object>} 分级汇总结果
 */
function rollupMerge(allData, keyColumns = [], aggregateFields = [], constantColumns = []) {
  // 1. union 所有数据
  let combined = unionMerge(allData)
  if (combined.length === 0) return []
  if (keyColumns.length === 0) {
    return aggregateMerge(allData, [], aggregateFields)
  }

  // 2. 过滤：排除第一级 key 为空、"-" 或含"合计"的汇总行
  const firstKey = keyColumns[0]
  combined = combined.filter((row) => {
    const v = String(row[firstKey] ?? '').trim()
    return v !== '' && v !== '-' && !v.includes('合计')
  })
  if (combined.length === 0) return []

  // 3. 取常量值（全表一致的值）
  const constants = {}
  constantColumns.forEach((col) => {
    constants[col] = combined[0][col] ?? ''
  })

  // 4. 构建层级分组
  const level1Map = new Map()
  combined.forEach((row) => {
    const k1 = String(row[firstKey] ?? '')
    if (!level1Map.has(k1)) {
      level1Map.set(k1, { rows: [] })
    }
    level1Map.get(k1).rows.push(row)
  })

  // 5. 结果行构造器：保证列顺序为 常量列 → 分级列 → 聚合字段
  function buildRow(keyValues, aggVals) {
    const row = {}
    // 常量列在前
    constantColumns.forEach((col) => {
      row[col] = constants[col] ?? ''
    })
    // 分级列在中间（只填有值的）
    keyColumns.forEach((col, i) => {
      if (i < keyValues.length && keyValues[i] !== undefined) {
        row[col] = keyValues[i]
      } else {
        row[col] = ''
      }
    })
    // 聚合字段在后
    aggregateFields.forEach(({ field, alias }) => {
      row[alias || field] = aggVals[field] ?? 0
    })
    return row
  }

  // 6. 计算聚合值
  function sumRows(rows, fields) {
    const result = {}
    fields.forEach(({ field }) => {
      const vals = rows.map((r) => {
        const v = Number(r[field])
        return isNaN(v) ? 0 : v
      })
      result[field] = vals.reduce((a, b) => a + b, 0)
    })
    return result
  }

  // 7. 构建结果
  const result = []

  level1Map.forEach((group, k1) => {
    if (keyColumns.length >= 2) {
      // 二级分组
      const level2Map = new Map()
      group.rows.forEach((row) => {
        const k2 = String(row[keyColumns[1]] ?? '')
        if (!level2Map.has(k2)) {
          level2Map.set(k2, { rows: [] })
        }
        level2Map.get(k2).rows.push(row)
      })

      // 二级小计行（只有第一级 key 有值）
      const subAgg = sumRows(group.rows, aggregateFields)
      result.push(buildRow([k1], subAgg))

      // 明细行（两级 key 都有值）
      level2Map.forEach((subGroup, k2) => {
        const detailAgg = sumRows(subGroup.rows, aggregateFields)
        result.push(buildRow([k1, k2], detailAgg))
      })
    } else {
      // 只有一级 key
      const subAgg = sumRows(group.rows, aggregateFields)
      result.push(buildRow([k1], subAgg))
    }
  })

  // 8. 底部总合计行（第一个常量列改为"总计"）
  const totalAgg = sumRows(combined, aggregateFields)
  const totalRow = buildRow([], totalAgg)
  if (constantColumns.length > 0) {
    totalRow[constantColumns[0]] = '总计'
  }
  result.push(totalRow)

  return result
}

/**
 * 根据规则执行合并
 * @param {Array<Array<Object>>} allData - 所有文件的数据
 * @param {Object} rule - 合并规则
 * @param {string} rule.mergeType - union | join | aggregate | rollup
 * @param {Array<string>} rule.keyColumns - 关联/分组列
 * @param {Array} rule.aggregateFields - 聚合字段配置
 * @param {Array<string>} [rule.constantColumns] - 全表一致的列（rollup 使用）
 * @param {Object} rule.filterCondition - 过滤条件 { field, operator, value }
 * @returns {Array<Object>} 合并结果
 */
export function executeMerge(allData, rule) {
  if (!allData || allData.length === 0) return []

  const { mergeType = 'union', keyColumns = [], aggregateFields = [], constantColumns = [] } = rule

  let merged
  switch (mergeType) {
    case 'join':
      // join 多文件时按 key 关联；单文件时直接返回数据
      if (allData.length <= 1) {
        merged = [...(allData[0] || [])]
      } else {
        merged = joinMerge(allData, keyColumns)
      }
      break
    case 'aggregate':
      // aggregate 始终执行聚合，单文件同样按 keyColumns 分组汇总
      merged = aggregateMerge(allData, keyColumns, aggregateFields)
      break
    case 'rollup':
      // rollup 分级汇总
      merged = rollupMerge(allData, keyColumns, aggregateFields, constantColumns)
      break
    case 'union':
    default:
      merged = unionMerge(allData)
      break
  }

  // 应用过滤条件
  if (rule.filterCondition && rule.filterCondition.field) {
    merged = applyFilter(merged, rule.filterCondition)
  }

  return merged
}

/**
 * 应用过滤条件
 * @param {Array<Object>} data
 * @param {Object} condition - { field, operator, value }
 * @returns {Array<Object>}
 */
function applyFilter(data, condition) {
  const { field, operator, value } = condition
  if (!field) return data
  return data.filter((row) => {
    const cellValue = row[field]
    switch (operator) {
      case '>': return Number(cellValue) > Number(value)
      case '>=': return Number(cellValue) >= Number(value)
      case '<': return Number(cellValue) < Number(value)
      case '<=': return Number(cellValue) <= Number(value)
      case '==': return String(cellValue) === String(value)
      case '!=': return String(cellValue) !== String(value)
      case 'contains': return String(cellValue).includes(String(value))
      default: return true
    }
  })
}
