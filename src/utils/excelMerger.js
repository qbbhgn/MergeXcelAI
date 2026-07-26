import * as XLSX from 'xlsx'
import { executeMerge } from './ruleEngine.js'

/**
 * 执行合并并导出 Excel 文件
 * @param {Array<Object>} fileList - 文件列表（含解析后的 data 字段）
 * @param {Object} rule - 合并规则
 * @returns {Promise<{ data: Array<Object>, fileName: string }>}
 */
export function mergeAndExport(fileList, rule) {
  return new Promise((resolve, reject) => {
    try {
      // 提取所有文件的数据
      const allData = fileList.map((f) => f.data || [])
      // 执行合并
      const mergedData = executeMerge(allData, rule)

      if (mergedData.length === 0) {
        reject(new Error('合并结果为空，请检查数据和规则'))
        return
      }

      // 创建工作簿
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.json_to_sheet(mergedData)
      XLSX.utils.book_append_sheet(wb, ws, '合并结果')

      // 导出文件
      const ruleName = rule.name || '合并结果'
      const fileName = `${ruleName}_${getDateStr()}.xlsx`
      XLSX.writeFile(wb, fileName)

      resolve({ data: mergedData, fileName })
    } catch (err) {
      reject(new Error(`合并导出失败：${err.message}`))
    }
  })
}

/**
 * 只执行合并计算，不导出（用于预览）
 */
export function mergeOnly(fileList, rule) {
  const allData = fileList.map((f) => f.data || [])
  return executeMerge(allData, rule)
}

/**
 * 获取日期字符串 yyyyMMdd
 */
function getDateStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}${m}${day}`
}
