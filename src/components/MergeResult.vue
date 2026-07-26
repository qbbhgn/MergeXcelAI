<template>
  <div class="merge-result">
    <h3 class="section-title">合并结果预览</h3>

    <!-- 未合并时的提示 -->
    <el-empty
      v-if="!mergedData && !loading"
      description="请选择规则并执行合并"
      :image-size="80"
    />

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-status">
      <el-icon class="is-loading" :size="32"><Loading /></el-icon>
      <span>正在执行合并...</span>
    </div>

    <!-- 合并结果 -->
    <div v-if="mergedData && !loading">
      <!-- 摘要信息 -->
      <el-card shadow="never" class="summary-card">
        <el-descriptions :column="3" border size="small">
          <el-descriptions-item label="总行数">
            <el-tag type="primary">{{ mergedData.length }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="总列数">
            <el-tag type="success">{{ columnCount }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="列名">
            <el-popover
              placement="bottom"
              :width="400"
              trigger="hover"
            >
              <template #reference>
                <el-tag type="info" style="cursor: pointer">
                  查看详情
                </el-tag>
              </template>
              <div class="column-detail">
                <el-tag
                  v-for="col in allColumns"
                  :key="col"
                  size="small"
                  class="col-tag"
                >
                  {{ col }}
                </el-tag>
              </div>
            </el-popover>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 数据预览表格（前 100 行） -->
      <el-card shadow="never" class="table-card" v-if="mergedData.length > 0">
        <template #header>
          <div class="table-header">
            <span>数据预览（前 {{ Math.min(100, mergedData.length) }} 行）</span>
            <el-button
              type="primary"
              size="small"
              :icon="Download"
              @click="handleDownload"
            >
              下载合并结果
            </el-button>
          </div>
        </template>
        <div class="table-wrapper">
          <el-table
            :data="previewData"
            border
            stripe
            size="small"
            max-height="500"
            style="width: 100%"
            :default-sort="{ prop: allColumns[0], order: 'ascending' }"
          >
            <el-table-column
              type="index"
              label="#"
              width="55"
              fixed="left"
            />
            <el-table-column
              v-for="col in allColumns"
              :key="col"
              :prop="col"
              :label="col"
              min-width="120"
              show-overflow-tooltip
            >
              <template #default="{ row }">
                {{ formatCellValue(row[col]) }}
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-card>
    </div>

    <!-- 错误信息 -->
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      closable
      class="error-alert"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading, Download } from '@element-plus/icons-vue'
import { mergeAndExport } from '../utils/excelMerger.js'
import { useFilesStore } from '../stores/files.js'

const filesStore = useFilesStore()

const mergedData = ref(null)
const loading = ref(false)
const error = ref('')
const lastRule = ref(null)

/** 所有列名 */
const allColumns = computed(() => {
  if (!mergedData.value || mergedData.value.length === 0) return []
  return Object.keys(mergedData.value[0])
})

/** 列数 */
const columnCount = computed(() => allColumns.value.length)

/** 预览数据（前 100 行） */
const previewData = computed(() => {
  if (!mergedData.value) return []
  return mergedData.value.slice(0, 100)
})

/** 格式化单元格值 */
function formatCellValue(val) {
  if (val === null || val === undefined) return ''
  if (typeof val === 'number') {
    // 保留两位小数显示
    return Number.isInteger(val) ? val : val.toFixed(2)
  }
  return String(val)
}

/**
 * 执行合并
 * @param {Object} rule - 合并规则
 */
async function executeMerge(rule) {
  if (!filesStore.hasFiles) {
    ElMessage.warning('请先上传 Excel 文件')
    return
  }
  if (!rule) {
    ElMessage.warning('请选择合并规则')
    return
  }

  loading.value = true
  error.value = ''
  mergedData.value = null
  lastRule.value = rule

  try {
    const result = await mergeAndExport(filesStore.fileList, rule)
    mergedData.value = result.data
    ElMessage.success(`合并完成！已下载：${result.fileName}`)
  } catch (err) {
    error.value = err.message
    ElMessage.error(err.message)
  } finally {
    loading.value = false
  }
}

/** 重新下载 */
async function handleDownload() {
  if (!mergedData.value || !lastRule.value) {
    ElMessage.warning('请先执行合并')
    return
  }
  try {
    await mergeAndExport(filesStore.fileList, lastRule.value)
    ElMessage.success('下载成功')
  } catch (err) {
    ElMessage.error(err.message)
  }
}

/** 重置结果 */
function resetResult() {
  mergedData.value = null
  error.value = ''
  loading.value = false
  lastRule.value = null
}

// 暴露方法给父组件
defineExpose({ executeMerge, resetResult })
</script>

<style scoped>
.merge-result {
  padding: 0;
}
.section-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 14px;
  color: var(--el-text-color-primary);
}
.loading-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 0;
  color: var(--el-color-primary);
  font-weight: 500;
}
.summary-card {
  margin-bottom: 14px;
  border-radius: 10px;
  overflow: hidden;
}
.table-card {
  margin-bottom: 0;
  border-radius: 10px;
  overflow: hidden;
}
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.table-wrapper {
  overflow-x: auto;
}
.column-detail {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.col-tag {
  margin: 2px;
}
.error-alert {
  margin-top: 14px;
}
</style>
