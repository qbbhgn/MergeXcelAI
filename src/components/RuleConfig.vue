<template>
  <div class="rule-config">
    <h3 class="section-title">规则配置</h3>

    <!-- AI 生成区域 -->
    <AIGenerateBtn @accept="handleAIAccept" />

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="110px"
      label-position="top"
      size="default"
    >
      <!-- 规则名称 -->
      <el-form-item label="规则名称" prop="name">
        <el-input
          v-model="form.name"
          placeholder="请输入规则名称，如：小红星&小红盟合并"
          clearable
        />
      </el-form-item>

      <!-- 合并类型 -->
      <el-form-item label="合并类型" prop="mergeType">
        <el-radio-group v-model="form.mergeType">
          <el-radio value="union">
            <el-tag type="info" size="small">Union</el-tag>
            直接拼接
          </el-radio>
          <el-radio value="join">
            <el-tag type="primary" size="small">Join</el-tag>
            按列关联
          </el-radio>
          <el-radio value="aggregate">
            <el-tag type="warning" size="small">Aggregate</el-tag>
            按维度汇总
          </el-radio>
          <el-radio value="rollup">
            <el-tag type="danger" size="small">Rollup</el-tag>
            分级汇总（带小计）
          </el-radio>
        </el-radio-group>
        <div class="form-desc">
          <template v-if="form.mergeType === 'union'">将所有文件的行数据直接拼接在一起，要求列结构基本一致</template>
          <template v-else-if="form.mergeType === 'join'">以第一个文件为基准，按关联列匹配其他文件的数据（类似 VLOOKUP）</template>
          <template v-else-if="form.mergeType === 'aggregate'">按维度列分组，对数值字段执行 sum/avg/count 等聚合计算</template>
          <template v-else>按分级列逐层汇总，先生成总计行，再生成各级小计行，最后明细行（类似 Excel 分类汇总）</template>
        </div>
      </el-form-item>

      <!-- 关联列/分级列（Join/Aggregate/Rollup 时需要） -->
      <el-form-item
        v-if="form.mergeType === 'join' || form.mergeType === 'aggregate' || form.mergeType === 'rollup'"
        label="关联/分组列"
        prop="keyColumns"
      >
        <el-select
          v-model="form.keyColumns"
          multiple
          placeholder="选择关联列，如：笔记ID"
          style="width: 100%"
        >
          <el-option
            v-for="col in allColumns"
            :key="col"
            :label="col"
            :value="col"
          />
        </el-select>
        <div class="form-desc">
          {{ form.mergeType === 'join' ? '选择用于匹配不同文件数据的共同列' : form.mergeType === 'rollup' ? '按选择顺序逐级汇总，如先按笔记ID、再按投放位置' : '选择按哪些列进行分组汇总' }}
        </div>
      </el-form-item>

      <!-- 全表常量列（Rollup 时使用，如"时间"） -->
      <el-form-item v-if="form.mergeType === 'rollup'" label="常量列（可选）">
        <el-select
          v-model="form.constantColumns"
          multiple
          placeholder="选择全表一致的列（如：时间）"
          style="width: 100%"
        >
          <el-option
            v-for="col in allColumns"
            :key="col"
            :label="col"
            :value="col"
          />
        </el-select>
        <div class="form-desc">全表值相同的列（如时间），只在总计行显示</div>
      </el-form-item>

      <!-- 聚合字段配置（Aggregate/Rollup 时需要） -->
      <el-form-item
        v-if="form.mergeType === 'aggregate' || form.mergeType === 'rollup'"
        label="聚合字段"
        prop="aggregateFields"
      >
        <div class="aggregate-fields">
          <div
            v-for="(item, idx) in form.aggregateFields"
            :key="idx"
            class="aggregate-row"
          >
            <el-select
              v-model="item.field"
              placeholder="选择字段"
              style="width: 200px"
              filterable
            >
              <el-option
                v-for="col in numericColumns"
                :key="col"
                :label="col"
                :value="col"
              />
            </el-select>
            <el-select v-model="item.method" placeholder="聚合方式" style="width: 130px">
              <el-option label="求和 (sum)" value="sum" />
              <el-option label="平均 (avg)" value="avg" />
              <el-option label="计数 (count)" value="count" />
              <el-option label="最大值 (max)" value="max" />
              <el-option label="最小值 (min)" value="min" />
              <el-option label="拼接 (concat)" value="concat" />
            </el-select>
            <el-input
              v-model="item.alias"
              placeholder="别名（可选）"
              style="width: 150px"
              clearable
            />
            <el-button
              type="danger"
              :icon="Delete"
              circle
              text
              @click="removeAggField(idx)"
            />
          </div>
          <el-button type="primary" link :icon="Plus" @click="addAggField">
            添加聚合字段
          </el-button>
        </div>
      </el-form-item>

      <!-- 过滤条件（可选） -->
      <el-form-item label="过滤条件（可选）">
        <div class="filter-row">
          <el-select
            v-model="form.filterCondition.field"
            placeholder="选择字段"
            style="width: 180px"
            clearable
            filterable
          >
            <el-option
              v-for="col in allColumns"
              :key="col"
              :label="col"
              :value="col"
            />
          </el-select>
          <el-select
            v-model="form.filterCondition.operator"
            placeholder="运算符"
            style="width: 100px"
            :disabled="!form.filterCondition.field"
          >
            <el-option label=">" value=">" />
            <el-option label=">=" value=">=" />
            <el-option label="<" value="<" />
            <el-option label="<=" value="<=" />
            <el-option label="==" value="==" />
            <el-option label="!=" value="!=" />
            <el-option label="包含" value="contains" />
          </el-select>
          <el-input
            v-model="form.filterCondition.value"
            placeholder="值"
            style="width: 150px"
            :disabled="!form.filterCondition.field"
            clearable
          />
        </div>
        <div class="form-desc">仅保留符合条件的行，例如：消费 > 100</div>
      </el-form-item>

      <!-- Sheet 名称（可选） -->
      <el-form-item label="Sheet 名称（可选）">
        <el-input
          v-model="form.sheetName"
          placeholder="默认使用第一个 Sheet"
          clearable
        />
      </el-form-item>

      <!-- 规则来源 -->
      <el-form-item v-if="editingRuleId" label="规则来源">
        <el-tag :type="editingRuleSource === 'ai' ? 'primary' : 'info'">
          {{ editingRuleSource === 'ai' ? 'AI 生成' : '手动创建' }}
        </el-tag>
      </el-form-item>

      <!-- 操作按钮 -->
      <el-form-item>
        <div class="form-actions">
          <el-button type="primary" :icon="Check" @click="handleSave" :loading="saving">
            保存规则
          </el-button>
          <el-button v-if="editingRuleId" @click="handleCancelEdit">取消编辑</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </div>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Delete, Plus, Check, Refresh } from '@element-plus/icons-vue'
import { useFilesStore } from '../stores/files.js'
import { useRulesStore } from '../stores/rules.js'
import AIGenerateBtn from './AIGenerateBtn.vue'

const filesStore = useFilesStore()
const rulesStore = useRulesStore()

const emit = defineEmits(['saved'])
const formRef = ref(null)
const saving = ref(false)

// 编辑模式 - 传入规则 ID 则回填数据
const props = defineProps({
  editingRuleId: { type: String, default: '' }
})
const editingRuleSource = ref('manual')

// 默认表单数据
const defaultForm = () => ({
  name: '',
  mergeType: 'union',
  keyColumns: [],
  aggregateFields: [],
  constantColumns: [],
  filterCondition: { field: '', operator: '>', value: '' },
  sheetName: ''
})

const form = reactive(defaultForm())

// 表单校验规则
const rules = {
  name: [
    { required: true, message: '请输入规则名称', trigger: 'blur' },
    { min: 1, max: 50, message: '名称长度在 1-50 个字符', trigger: 'blur' }
  ],
  mergeType: [{ required: true, message: '请选择合并类型', trigger: 'change' }],
  keyColumns: [
    {
      required: true,
      message: '请选择关联/分组列',
      trigger: 'change',
      // 仅在 join/aggregate 时校验
      validator: (_, value, callback) => {
        if ((form.mergeType === 'join' || form.mergeType === 'aggregate' || form.mergeType === 'rollup') && (!value || value.length === 0)) {
          callback(new Error('请选择关联/分组/分级列'))
        } else {
          callback()
        }
      }
    }
  ]
}

// 所有文件的所有列名（去重）
const allColumns = computed(() => {
  const cols = new Set()
  filesStore.fileList.forEach((f) => {
    f.headers.forEach((h) => cols.add(h))
  })
  return [...cols]
})

// 数值型列名（排除明显非数值的列）
const numericColumns = computed(() => {
  const excludeKeywords = ['id', '名称', '链接', 'url', '时间', '日期', '备注', '说明']
  return allColumns.value.filter((col) => {
    const lower = col.toLowerCase()
    return !excludeKeywords.some((kw) => lower.includes(kw))
  })
})

// 监听编辑规则 ID，回填数据
watch(
  () => props.editingRuleId,
  (newId) => {
    if (newId) {
      const rule = rulesStore.getRule(newId)
      if (rule) {
        form.name = rule.name || ''
        form.mergeType = rule.mergeType || 'union'
        form.keyColumns = rule.keyColumns || []
        form.aggregateFields = rule.aggregateFields ? JSON.parse(JSON.stringify(rule.aggregateFields)) : []
        form.constantColumns = rule.constantColumns || []
        form.filterCondition = rule.filterCondition
          ? { ...rule.filterCondition }
          : { field: '', operator: '>', value: '' }
        form.sheetName = rule.sheetName || ''
        editingRuleSource.value = rule.source || 'manual'
      }
    }
  },
  { immediate: true }
)

/** 处理 AI 采纳 */
function handleAIAccept(suggestion) {
  form.mergeType = suggestion.mergeType || 'union'
  form.keyColumns = suggestion.keyColumns || []
  form.aggregateFields = suggestion.aggregateFields || []
  // 不覆盖已有名称
  if (!form.name) {
    form.name = `AI推荐_${Date.now().toString(36)}`
  }
}

/** 添加聚合字段 */
function addAggField() {
  form.aggregateFields.push({ field: '', method: 'sum', alias: '' })
}

/** 移除聚合字段 */
function removeAggField(index) {
  form.aggregateFields.splice(index, 1)
}

/** 保存规则 */
async function handleSave() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    ElMessage.warning('请完善规则配置')
    return
  }

  saving.value = true

  // 清理空聚合字段
  const cleanAggFields = form.aggregateFields.filter((f) => f.field)

  // 清理空过滤条件
  const filter = form.filterCondition.field
    ? { ...form.filterCondition }
    : null

  const ruleData = {
    name: form.name,
    mergeType: form.mergeType,
    keyColumns: [...form.keyColumns],
    aggregateFields: cleanAggFields,
    constantColumns: [...form.constantColumns],
    filterCondition: filter,
    sheetName: form.sheetName || ''
  }

  if (props.editingRuleId) {
    // 编辑模式
    rulesStore.updateRule(props.editingRuleId, ruleData)
    ElMessage.success('规则已更新')
  } else {
    // 新增模式
    rulesStore.addRule(ruleData)
    ElMessage.success('规则已保存')
  }

  saving.value = false
  emit('saved')
}

/** 取消编辑 */
function handleCancelEdit() {
  emit('saved') // 通知父组件清除编辑状态
}

/** 重置表单 */
function handleReset() {
  Object.assign(form, defaultForm())
  editingRuleSource.value = 'manual'
}
</script>

<style scoped>
.rule-config {
  padding: 0;
}
.section-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 14px;
  color: var(--el-text-color-primary);
}
.form-desc {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
  line-height: 1.4;
}
.aggregate-fields {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.aggregate-row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  background: var(--el-fill-color-lighter);
  padding: 8px 10px;
  border-radius: 8px;
}
.filter-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.form-actions {
  display: flex;
  gap: 10px;
  padding-top: 4px;
}
</style>
