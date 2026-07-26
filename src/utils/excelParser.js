import * as XLSX from 'xlsx'

/**
 * 解析上传的 Excel 文件，提取元数据和表头信息
 * @param {File} file - 上传的文件对象
 * @returns {Promise<Object>} { fileName, size, rows, cols, headers, sheetNames, data }
 */
export async function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetNames = workbook.SheetNames
        // 默认使用第一个 sheet
        const firstSheetName = sheetNames[0]
        const sheet = workbook.Sheets[firstSheetName]
        // 转为 JSON 数组
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' })
        // 提取表头
        const headers = jsonData.length > 0 ? Object.keys(jsonData[0]) : []
        resolve({
          fileName: file.name,
          size: file.size,
          rows: jsonData.length,
          cols: headers.length,
          headers,
          sheetNames,
          data: jsonData // 完整数据，合并时使用
        })
      } catch (err) {
        reject(new Error(`文件解析失败：${err.message}`))
      }
    }
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * 获取文件的可读大小
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
