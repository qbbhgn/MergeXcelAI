import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { parseExcelFile } from '../utils/excelParser.js'

/**
 * 文件管理 Store
 * 管理上传的文件列表及其解析结果
 */
export const useFilesStore = defineStore('files', () => {
  // 已上传并解析的文件列表
  const fileList = ref([])

  // 是否正在解析
  const isLoading = ref(false)

  // 所有文件的表头信息（用于 AI 分析）
  const allHeaders = computed(() => {
    return fileList.value.map((f) => ({
      fileName: f.fileName,
      headers: f.headers
    }))
  })

  // 文件数量
  const fileCount = computed(() => fileList.value.length)

  // 是否有文件
  const hasFiles = computed(() => fileList.value.length > 0)

  /**
   * 添加上传的文件并解析
   * @param {File[]} files - 上传的文件数组
   */
  async function addFiles(files) {
    isLoading.value = true
    const errors = []
    for (const file of files) {
      // 检查是否已存在同名文件
      if (fileList.value.some((f) => f.fileName === file.name)) {
        errors.push(`${file.name}：文件已存在，请勿重复上传`)
        continue
      }
      // 检查文件扩展名
      const ext = file.name.split('.').pop().toLowerCase()
      if (!['xlsx', 'xls', 'csv'].includes(ext)) {
        errors.push(`${file.name}：仅支持 .xlsx / .xls / .csv 格式`)
        continue
      }
      try {
        const parsed = await parseExcelFile(file)
        fileList.value.push(parsed)
      } catch (err) {
        errors.push(`${file.name}：${err.message}`)
      }
    }
    isLoading.value = false
    return errors
  }

  /**
   * 从列表中移除文件
   * @param {number} index - 文件索引
   */
  function removeFile(index) {
    fileList.value.splice(index, 1)
  }

  /** 清空所有文件 */
  function clearFiles() {
    fileList.value = []
  }

  return {
    fileList,
    isLoading,
    allHeaders,
    fileCount,
    hasFiles,
    addFiles,
    removeFile,
    clearFiles
  }
})
