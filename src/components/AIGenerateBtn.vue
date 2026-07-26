<template>
  <div class="ai-generate">
    <!-- AI 生成按钮 -->
    <el-button
      type="primary"
      :icon="MagicStick"
      :loading="generating"
      :disabled="!canGenerate"
      @click="handleGenerate"
    >
      AI 生成规则
    </el-button>
    <span v-if="!canGenerate && filesCount > 0" class="ai-hint">
      请先配置 API Key
    </span>
    <span v-if="filesCount === 0" class="ai-hint">
      请先上传 Excel 文件
    </span>

    <!-- AI 推荐结果卡片 -->
    <el-card v-if="suggestion" class="suggestion-card" shadow="hover">
      <template #header>
        <div class="suggestion-header">
          <span><el-icon><MagicStick /></el-icon> AI 推荐方案</span>
          <el-button
            type="success"
            size="small"
            :icon="Check"
            @click="handleAccept"
          >
            采纳推荐
          </el-button>
        </div>
      </template>
      <div class="suggestion-body">
        <div class="suggestion-item">
          <span class="label">合并类型：</span>
          <el-tag :type="mergeTypeTag(suggestion.mergeType)">
            {{ mergeTypeLabel(suggestion.mergeType) }}
          </el-tag>
        </div>
        <div v-if="suggestion.keyColumns && suggestion.keyColumns.length > 0" class="suggestion-item">
          <span class="label">关联/分组列：</span>
          <el-tag
            v-for="col in suggestion.keyColumns"
            :key="col"
            size="small"
            type="primary"
          >
            {{ col }}
          </el-tag>
        </div>
        <div v-if="suggestion.aggregateFields && suggestion.aggregateFields.length > 0" class="suggestion-item">
          <span class="label">聚合字段：</span>
          <el-tag
            v-for="(af, idx) in suggestion.aggregateFields"
            :key="idx"
            size="small"
            type="warning"
          >
            {{ af.field }} ({{ af.method }})
          </el-tag>
        </div>
        <div v-if="suggestion.reason" class="suggestion-reason">
          <span class="label">推荐理由：</span>
          <p>{{ suggestion.reason }}</p>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { MagicStick, Check } from '@element-plus/icons-vue'
import { useFilesStore } from '../stores/files.js'
import { useRulesStore } from '../stores/rules.js'
import { generateRuleWithAI } from '../utils/aiClient.js'

const filesStore = useFilesStore()
const rulesStore = useRulesStore()

const emit = defineEmits(['accept'])

const generating = ref(false)
const suggestion = ref(null)

// 文件数量
const filesCount = computed(() => filesStore.fileList.length)

// 是否可以调用 AI
const canGenerate = computed(() => {
  const config = rulesStore.loadAIConfig()
  return config.enabled && config.apiKey && filesCount.value > 0
})

/** 调用 AI 生成规则 */
async function handleGenerate() {
  generating.value = true
  suggestion.value = null
  try {
    const config = rulesStore.loadAIConfig()
    const result = await generateRuleWithAI(
      filesStore.allHeaders,
      config.apiKey,
      config.baseUrl || undefined
    )
    suggestion.value = result
    ElMessage.success('AI 推荐方案已生成')
  } catch (err) {
    ElMessage.error(err.message)
  } finally {
    generating.value = false
  }
}

/** 采纳 AI 推荐 */
function handleAccept() {
  if (!suggestion.value) return
  emit('accept', { ...suggestion.value })
  ElMessage.success('已采纳 AI 推荐方案，请在下方完善规则配置')
}

/** 合并类型标签映射 */
function mergeTypeLabel(type) {
  const map = {
    union: '直接拼接 (Union)',
    join: '按列关联 (Join)',
    aggregate: '按维度汇总 (Aggregate)'
  }
  return map[type] || type
}

function mergeTypeTag(type) {
  const map = { union: 'info', join: 'primary', aggregate: 'warning' }
  return map[type] || 'info'
}
</script>

<style scoped>
.ai-generate {
  margin-bottom: 14px;
}
.ai-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-left: 8px;
}
.suggestion-card {
  margin-top: 12px;
  border: 1px solid var(--el-color-primary-light-5);
  border-radius: 10px;
}
.suggestion-card :deep(.el-card__body) {
  padding: 14px 16px;
}
.suggestion-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.suggestion-header span {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: var(--el-color-primary);
  font-size: 14px;
}
.suggestion-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.suggestion-item {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.suggestion-reason {
  background: var(--el-color-info-light-9);
  padding: 10px 12px;
  border-radius: 8px;
  margin-top: 4px;
}
.suggestion-reason p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--el-text-color-regular);
  line-height: 1.6;
}
</style>
