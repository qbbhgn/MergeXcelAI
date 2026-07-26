<template>
  <div class="rule-list">
    <div class="section-header">
      <h3 class="section-title">已保存的规则</h3>
      <el-button size="small" :icon="Download" @click="handleImport">导入规则</el-button>
    </div>

    <!-- 空状态 -->
    <el-empty
      v-if="rulesStore.sortedRules.length === 0"
      description="暂无规则，请先配置并保存"
      :image-size="80"
    >
      <el-button type="primary" size="small" :icon="Download" @click="handleImport">
        从剪贴板导入规则
      </el-button>
    </el-empty>

    <!-- 规则列表 -->
    <div v-else class="rules-container">
      <el-card
        v-for="rule in rulesStore.sortedRules"
        :key="rule.id"
        :class="['rule-card', { 'is-default': rulesStore.defaultRuleId === rule.id }]"
        shadow="hover"
      >
        <div class="rule-card-header">
          <div class="rule-name">
            <el-icon v-if="rulesStore.defaultRuleId === rule.id" color="#e6a23c">
              <StarFilled />
            </el-icon>
            <span>{{ rule.name }}</span>
          </div>
          <div class="rule-tags">
            <el-tag size="small" :type="mergeTypeTag(rule.mergeType)">
              {{ mergeTypeLabel(rule.mergeType) }}
            </el-tag>
            <el-tag v-if="rule.source === 'ai'" size="small" type="primary">AI</el-tag>
            <el-tag v-else size="small" type="info">手动</el-tag>
          </div>
        </div>
        <div class="rule-card-meta">
          <span class="meta-item">
            <el-icon><Clock /></el-icon>
            {{ formatDate(rule.createdAt) }}
          </span>
          <span v-if="rule.keyColumns && rule.keyColumns.length > 0" class="meta-item">
            关联列：{{ rule.keyColumns.join(', ') }}
          </span>
        </div>
        <div class="rule-card-actions">
          <el-button
            size="small"
            type="primary"
            :icon="CaretRight"
            @click="handleSelect(rule.id)"
          >
            选用
          </el-button>
          <el-button
            size="small"
            :icon="Edit"
            @click="handleEdit(rule.id)"
          >
            编辑
          </el-button>
          <el-button
            v-if="rulesStore.defaultRuleId !== rule.id"
            size="small"
            :icon="Star"
            @click="handleSetDefault(rule.id)"
          >
            设为默认
          </el-button>
          <el-button
            size="small"
            :icon="Share"
            @click="handleExport(rule)"
          >
            导出
          </el-button>
          <el-button
            size="small"
            type="danger"
            :icon="Delete"
            @click="handleDelete(rule.id, rule.name)"
          >
            删除
          </el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { StarFilled, Star, Clock, Edit, Delete, CaretRight, Share, Download } from '@element-plus/icons-vue'
import { useRulesStore } from '../stores/rules.js'

const rulesStore = useRulesStore()

const emit = defineEmits(['select', 'edit'])

/** 导出规则为 JSON 字符串（复制到剪贴板） */
async function handleExport(rule) {
  // 只导出规则配置，不包含 id/createdAt 等本地数据
  const exportData = {
    name: rule.name,
    mergeType: rule.mergeType,
    keyColumns: rule.keyColumns || [],
    aggregateFields: rule.aggregateFields || [],
    constantColumns: rule.constantColumns || [],
    filterCondition: rule.filterCondition || null,
    sheetName: rule.sheetName || '',
    source: rule.source || 'manual'
  }
  const json = JSON.stringify(exportData, null, 2)
  try {
    await navigator.clipboard.writeText(json)
    ElMessage.success('规则已复制到剪贴板，可粘贴分享给其他人')
  } catch {
    // 降级方案：创建临时文本框
    const textarea = document.createElement('textarea')
    textarea.value = json
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    ElMessage.success('规则已复制到剪贴板')
  }
}

/** 从剪贴板导入规则 */
async function handleImport() {
  try {
    const text = await navigator.clipboard.readText()
    const data = JSON.parse(text)
    // 校验必要字段
    if (!data.mergeType || !data.name) {
      ElMessage.error('无效的规则数据：缺少 name 或 mergeType 字段')
      return
    }
    // 检查同名规则
    const exists = rulesStore.rules.some((r) => r.name === data.name)
    if (exists) {
      const confirm = await ElMessageBox.confirm(
        `已存在同名规则「${data.name}」，是否仍然导入？`,
        '规则名重复',
        { confirmButtonText: '覆盖导入', cancelButtonText: '取消', type: 'warning' }
      ).catch(() => false)
      if (!confirm) return
      // 删除旧规则
      const old = rulesStore.rules.find((r) => r.name === data.name)
      if (old) rulesStore.deleteRule(old.id)
    }
    // 导入为新规则
    rulesStore.addRule({
      name: data.name,
      mergeType: data.mergeType,
      keyColumns: data.keyColumns || [],
      aggregateFields: data.aggregateFields || [],
      constantColumns: data.constantColumns || [],
      filterCondition: data.filterCondition || null,
      sheetName: data.sheetName || '',
      source: data.source || 'imported'
    })
    ElMessage.success(`规则「${data.name}」导入成功`)
  } catch (err) {
    if (err.message?.includes('clipboard')) {
      // 粘贴权限被拒绝，弹窗手动输入
      handleManualImport()
    } else {
      ElMessage.error('导入失败：剪贴板内容不是有效的规则 JSON')
    }
  }
}

/** 手动粘贴导入（兜底方案） */
async function handleManualImport() {
  try {
    const { value } = await ElMessageBox.prompt(
      '请将规则 JSON 粘贴到下方文本框：',
      '手动导入规则',
      { inputType: 'textarea', inputPlaceholder: '粘贴规则 JSON...', confirmButtonText: '导入', cancelButtonText: '取消' }
    )
    if (!value) return
    const data = JSON.parse(value)
    if (!data.mergeType || !data.name) {
      ElMessage.error('无效的规则数据：缺少 name 或 mergeType 字段')
      return
    }
    rulesStore.addRule({
      name: data.name,
      mergeType: data.mergeType,
      keyColumns: data.keyColumns || [],
      aggregateFields: data.aggregateFields || [],
      constantColumns: data.constantColumns || [],
      filterCondition: data.filterCondition || null,
      sheetName: data.sheetName || '',
      source: data.source || 'imported'
    })
    ElMessage.success(`规则「${data.name}」导入成功`)
  } catch (err) {
    if (err.message?.includes('cancel')) return // 用户取消
    ElMessage.error('导入失败：请检查 JSON 格式是否正确')
  }
}

/** 选用规则（用于合并执行） */
function handleSelect(ruleId) {
  emit('select', ruleId)
}

/** 编辑规则 */
function handleEdit(ruleId) {
  emit('edit', ruleId)
}

/** 设为默认 */
function handleSetDefault(ruleId) {
  rulesStore.setDefaultRule(ruleId)
  ElMessage.success('已设为默认规则')
}

/** 删除规则 */
async function handleDelete(ruleId, ruleName) {
  try {
    await ElMessageBox.confirm(
      `确定要删除规则「${ruleName}」吗？`,
      '删除确认',
      { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' }
    )
    rulesStore.deleteRule(ruleId)
    ElMessage.success('规则已删除')
  } catch {
    // 取消操作
  }
}

/** 合并类型标签和显示 */
function mergeTypeLabel(type) {
  const map = { union: 'Union 拼接', join: 'Join 关联', aggregate: 'Aggregate 汇总', rollup: 'Rollup 分级汇总' }
  return map[type] || type
}
function mergeTypeTag(type) {
  const map = { union: 'info', join: 'primary', aggregate: 'warning', rollup: 'danger' }
  return map[type] || 'info'
}

/** 格式化日期 */
function formatDate(ts) {
  if (!ts) return '-'
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<style scoped>
.rule-list {
  padding: 0;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.section-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0;
  color: var(--el-text-color-primary);
}
.rules-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rule-card {
  border-left: 3px solid var(--el-color-info);
  border-radius: 10px;
  transition: all 0.2s;
}
.rule-card:hover {
  border-left-color: var(--el-color-primary);
}
.rule-card.is-default {
  border-left-color: var(--el-color-warning);
  background: linear-gradient(135deg, #fefce8, #fffbeb);
}
.rule-card :deep(.el-card__body) {
  padding: 14px 16px;
}
.rule-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.rule-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 14px;
  color: var(--el-text-color-primary);
}
.rule-tags {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}
.rule-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
}
.rule-card-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
</style>
