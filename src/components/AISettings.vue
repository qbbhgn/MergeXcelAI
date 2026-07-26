<template>
  <el-dialog
    v-model="visible"
    title="AI 配置"
    width="550px"
    :close-on-click-modal="false"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="120px"
      label-position="top"
    >
      <el-form-item label="API Key" prop="apiKey">
        <el-input
          v-model="form.apiKey"
          type="password"
          show-password
          placeholder="请输入 DeepSeek 或 OpenAI API Key"
          clearable
        />
        <div class="form-tip">你的 API Key 仅保存在本地浏览器，不会上传到任何服务器</div>
      </el-form-item>
      <el-form-item label="API 地址（可选）">
        <el-input
          v-model="form.baseUrl"
          placeholder="https://api.deepseek.com（留空自动使用 DeepSeek）"
          clearable
        />
        <div class="form-tip">只需填域名如 https://api.deepseek.com，系统自动拼接接口路径</div>
      </el-form-item>
      <el-form-item label="AI 功能">
        <el-switch
          v-model="form.enabled"
          active-text="已启用"
          inactive-text="已关闭"
        />
        <div class="form-tip">关闭后，规则配置将完全由手动操作</div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="handleSave" :loading="saving">保存配置</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRulesStore } from '../stores/rules.js'

const rulesStore = useRulesStore()
const visible = defineModel('visible', { type: Boolean, default: false })
const saving = ref(false)
const formRef = ref(null)

// 表单数据
const form = reactive({
  apiKey: '',
  baseUrl: '',
  enabled: false
})

// 表单校验规则
const rules = {
  apiKey: [
    {
      required: true,
      message: '请输入 API Key',
      trigger: 'blur'
    }
  ]
}

// 打开弹窗时回填已有配置，并清理旧版错误地址
watch(visible, (val) => {
  if (val) {
    const config = rulesStore.loadAIConfig()
    form.apiKey = config.apiKey || ''
    // 清理旧版遗留的 /v1/chat/completions 完整路径，只保留域名
    let savedUrl = (config.baseUrl || '').trim()
    if (savedUrl.includes('/v1/') || savedUrl.includes('/chat/completions')) {
      try {
        const u = new URL(savedUrl)
        savedUrl = u.origin
      } catch {
        savedUrl = ''
      }
    }
    form.baseUrl = savedUrl
    form.enabled = config.enabled || false
  }
})

/** 保存 AI 配置 */
async function handleSave() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  rulesStore.saveAIConfig({
    apiKey: form.apiKey.trim(),
    baseUrl: form.baseUrl.trim(),
    enabled: form.enabled
  })
  saving.value = false
  visible.value = false
  ElMessage.success('AI 配置已保存')
}
</script>

<style scoped>
.form-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
  line-height: 1.4;
}
</style>
