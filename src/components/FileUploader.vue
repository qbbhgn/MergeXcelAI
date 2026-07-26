<template>
  <div class="file-uploader">
    <el-upload
      ref="uploadRef"
      drag
      multiple
      accept=".xlsx,.xls,.csv"
      :auto-upload="false"
      :show-file-list="false"
      :on-change="handleFileChange"
      class="upload-area"
    >
      <div class="upload-inner">
        <div class="upload-icon-box">
          <el-icon :size="40"><UploadFilled /></el-icon>
        </div>
        <div class="upload-text">
          拖拽文件到此处，或 <em>点击浏览</em>
        </div>
        <div class="upload-tip">支持 .xlsx / .xls / .csv 格式，可多选</div>
      </div>
    </el-upload>

    <!-- 加载状态 -->
    <Transition name="fade">
      <div v-if="filesStore.isLoading" class="loading-status">
        <el-icon class="is-loading" :size="18"><Loading /></el-icon>
        <span>正在解析文件...</span>
      </div>
    </Transition>

    <!-- 文件列表 -->
    <TransitionGroup name="list" tag="div" v-if="filesStore.hasFiles" class="file-list">
      <div
        v-for="(file, index) in filesStore.fileList"
        :key="file.fileName"
        class="file-item"
      >
        <div class="file-item-top">
          <div class="file-item-icon">
            <el-icon :size="20"><Document /></el-icon>
          </div>
          <div class="file-item-info">
            <div class="file-item-name">{{ file.fileName }}</div>
            <div class="file-item-meta">
              <span class="meta-badge">{{ formatFileSize(file.size) }}</span>
              <span class="meta-divider">|</span>
              <span class="meta-badge">{{ file.rows }} 行</span>
              <span class="meta-divider">|</span>
              <span class="meta-badge">{{ file.cols }} 列</span>
            </div>
          </div>
          <el-button
            type="danger"
            :icon="Close"
            circle
            text
            size="small"
            @click="handleRemove(index)"
            class="remove-btn"
          />
        </div>
        <div class="file-item-headers">
          <span class="headers-label">列名：</span>
          <div class="headers-list">
            <span v-for="h in file.headers" :key="h" class="header-pill">{{ h }}</span>
          </div>
        </div>
      </div>
    </TransitionGroup>

    <!-- 清空按钮 -->
    <Transition name="fade">
      <div v-if="filesStore.hasFiles" class="clear-btn">
        <el-button type="danger" plain size="small" :icon="Delete" @click="handleClear">
          清空所有文件
        </el-button>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { UploadFilled, Loading, Document, Delete, Close } from '@element-plus/icons-vue'
import { useFilesStore } from '../stores/files.js'
import { formatFileSize } from '../utils/excelParser.js'

const filesStore = useFilesStore()
const uploadRef = ref(null)

/** 处理文件选择事件 */
async function handleFileChange(uploadFile) {
  const rawFile = uploadFile.raw
  if (!rawFile) return
  const errors = await filesStore.addFiles([rawFile])
  if (errors.length > 0) {
    errors.forEach((msg) => ElMessage.warning(msg))
  } else {
    ElMessage.success(`已添加：${rawFile.name}`)
  }
}

/** 移除单个文件 */
function handleRemove(index) {
  filesStore.removeFile(index)
  ElMessage.info('已移除文件')
}

/** 清空所有文件 */
async function handleClear() {
  try {
    await ElMessageBox.confirm('确定要清空所有已上传的文件吗？', '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    filesStore.clearFiles()
    ElMessage.info('已清空所有文件')
  } catch {
    // 取消操作，不做处理
  }
}
</script>

<style scoped>
.upload-area {
  width: 100%;
}
.upload-inner {
  padding: 8px 0;
}
.upload-icon-box {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: linear-gradient(135deg, var(--el-color-primary-light-8), var(--el-color-primary-light-9));
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
  color: var(--el-color-primary);
}
.upload-text {
  font-size: 14px;
  color: var(--el-text-color-secondary);
}
.upload-text em {
  color: var(--el-color-primary);
  font-style: normal;
  font-weight: 600;
}
.upload-tip {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  margin-top: 6px;
}
.loading-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 16px 0;
  color: var(--el-color-primary);
  font-size: 13px;
  font-weight: 500;
}
.file-list {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.file-item {
  background: var(--el-fill-color-light);
  border-radius: 10px;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-light);
  transition: all 0.2s;
}
.file-item:hover {
  background: var(--el-fill-color-lighter);
  border-color: var(--el-color-primary-light-7);
}
.file-item-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.file-item-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--el-color-primary-light-9);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-color-primary);
  flex-shrink: 0;
}
.file-item-info {
  flex: 1;
  min-width: 0;
}
.file-item-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.file-item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.meta-divider {
  color: var(--el-border-color);
}
.remove-btn {
  flex-shrink: 0;
}
.file-item-headers {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--el-border-color-light);
}
.headers-label {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
  line-height: 22px;
  flex-shrink: 0;
}
.headers-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.header-pill {
  display: inline-block;
  padding: 1px 8px;
  font-size: 11px;
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
  border-radius: 4px;
  white-space: nowrap;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clear-btn {
  margin-top: 12px;
  text-align: center;
}

/* ====== 过渡动画 ====== */
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.list-enter-active { transition: all 0.3s ease; }
.list-leave-active { transition: all 0.2s ease; }
.list-enter-from { opacity: 0; transform: translateY(-8px); }
.list-leave-to { opacity: 0; transform: translateX(20px); }
.list-move { transition: transform 0.25s ease; }
</style>
