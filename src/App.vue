<template>
  <div class="app-container">
    <!-- ====== 顶部导航栏 ====== -->
    <header class="app-header">
      <div class="header-inner">
        <div class="header-left">
          <div class="app-logo">
            <el-icon :size="24"><DataAnalysis /></el-icon>
          </div>
          <div class="app-brand">
            <h1 class="app-title">Excel 智能合并工具</h1>
            <span class="app-subtitle">面向广告优化师的数据合并助手</span>
          </div>
          <el-tag type="success" size="small" effect="dark" class="version-tag">v1.0</el-tag>
        </div>
        <div class="header-right">
          <el-tooltip content="在 GitHub 上查看项目" placement="bottom">
            <el-button
              text
              class="github-link-btn"
              @click="openGithub"
            >
              <el-icon class="github-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                </svg>
              </el-icon>
              <span class="github-text">GitHub</span>
            </el-button>
          </el-tooltip>
          <div class="ai-toggle">
            <el-switch
              v-model="aiEnabled"
              :loading="aiLoading"
              @change="handleAIToggle"
              size="small"
              active-text="AI"
              inactive-text="AI"
              inline-prompt
            />
          </div>
          <el-tooltip content="AI 设置" placement="bottom">
            <el-button
              :icon="Setting"
              circle
              text
              @click="showAISettings = true"
              :type="aiEnabled ? 'primary' : 'default'"
              class="ai-settings-btn"
            />
          </el-tooltip>
        </div>
      </div>
    </header>

    <!-- ====== 主体内容 ====== -->
    <main class="app-main">
      <div class="main-inner">
        <el-row :gutter="24">
          <!-- 左侧：文件上传 -->
          <el-col :xs="24" :lg="8" class="col-panel">
            <section class="panel-section">
              <div class="panel-head">
                <div class="panel-head-left">
                  <span class="panel-icon"><UploadFilled /></span>
                  <span class="panel-title">文件上传</span>
                </div>
                <el-tag v-if="filesStore.fileCount > 0" size="small" type="primary" effect="plain" round>
                  {{ filesStore.fileCount }} 个文件
                </el-tag>
              </div>
              <div class="panel-body">
                <FileUploader />
              </div>
            </section>
          </el-col>

          <!-- 中间：规则配置 -->
          <el-col :xs="24" :lg="8" class="col-panel">
            <section class="panel-section">
              <div class="panel-head">
                <div class="panel-head-left">
                  <span class="panel-icon"><Setting /></span>
                  <span class="panel-title">规则配置</span>
                </div>
              </div>
              <div class="panel-body">
                <RuleConfig
                  :editing-rule-id="editingRuleId"
                  @saved="handleRuleSaved"
                />
              </div>
            </section>
          </el-col>

          <!-- 右侧：规则管理 + 执行合并 + 结果预览 -->
          <el-col :xs="24" :lg="8" class="col-panel">
            <!-- 规则管理 -->
            <section class="panel-section">
              <div class="panel-head">
                <div class="panel-head-left">
                  <span class="panel-icon"><List /></span>
                  <span class="panel-title">规则管理</span>
                </div>
              </div>
              <div class="panel-body">
                <RuleList
                  @select="handleRuleSelect"
                  @edit="handleRuleEdit"
                />
              </div>
            </section>

            <!-- 合并执行 -->
            <section class="panel-section" style="margin-top: 20px;">
              <div class="panel-head">
                <div class="panel-head-left">
                  <span class="panel-icon"><CaretRight /></span>
                  <span class="panel-title">执行合并</span>
                </div>
              </div>
              <div class="panel-body">
                <div class="execute-section">
                  <el-form label-width="0">
                    <el-form-item>
                      <el-select
                        v-model="selectedRuleId"
                        placeholder="选择要使用的规则..."
                        style="width: 100%"
                        clearable
                        size="large"
                      >
                        <el-option
                          v-for="rule in rulesStore.sortedRules"
                          :key="rule.id"
                          :label="rule.name"
                          :value="rule.id"
                        >
                          <div class="rule-option">
                            <span>{{ rule.name }}</span>
                            <el-tag
                              size="small"
                              :type="rule.mergeType === 'union' ? 'info' : rule.mergeType === 'join' ? 'primary' : rule.mergeType === 'rollup' ? 'danger' : 'warning'"
                              effect="plain"
                            >
                              {{ rule.mergeType }}
                            </el-tag>
                          </div>
                        </el-option>
                      </el-select>
                    </el-form-item>
                    <el-form-item>
                      <el-button
                        type="primary"
                        size="large"
                        :icon="CaretRight"
                        :loading="mergeLoading"
                        :disabled="!selectedRuleId || !filesStore.hasFiles"
                        @click="handleExecuteMerge"
                        class="execute-btn"
                      >
                        {{ mergeLoading ? '合并中...' : '执行合并' }}
                      </el-button>
                    </el-form-item>
                  </el-form>
                  <div v-if="!filesStore.hasFiles" class="execute-hint">
                    <el-icon><InfoFilled /></el-icon>
                    <span>请先上传 Excel 文件</span>
                  </div>
                  <div v-else-if="!selectedRuleId" class="execute-hint">
                    <el-icon><InfoFilled /></el-icon>
                    <span>请选择一条合并规则</span>
                  </div>
                </div>
              </div>
            </section>

            <!-- 合并结果预览 -->
            <section class="panel-section" style="margin-top: 20px;">
              <div class="panel-head">
                <div class="panel-head-left">
                  <span class="panel-icon"><DataBoard /></span>
                  <span class="panel-title">合并结果</span>
                </div>
              </div>
              <div class="panel-body">
                <MergeResult ref="mergeResultRef" />
              </div>
            </section>
          </el-col>
        </el-row>
      </div>
    </main>

    <!-- ====== AI 设置弹窗 ====== -->
    <AISettings v-model:visible="showAISettings" />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  DataAnalysis, Setting, List, CaretRight, UploadFilled, DataBoard, InfoFilled, Link
} from '@element-plus/icons-vue'
import { useFilesStore } from './stores/files.js'
import { useRulesStore } from './stores/rules.js'
import FileUploader from './components/FileUploader.vue'
import RuleConfig from './components/RuleConfig.vue'
import RuleList from './components/RuleList.vue'
import MergeResult from './components/MergeResult.vue'
import AISettings from './components/AISettings.vue'

const filesStore = useFilesStore()
const rulesStore = useRulesStore()

// AI 相关
const aiEnabled = ref(false)
const aiLoading = ref(false)
const showAISettings = ref(false)

// 规则编辑
const editingRuleId = ref('')

// 合并执行
const selectedRuleId = ref('')
const mergeLoading = ref(false)
const mergeResultRef = ref(null)

/** 初始化：加载 AI 配置和默认规则 */
onMounted(() => {
  const config = rulesStore.loadAIConfig()
  aiEnabled.value = config.enabled || false
  // 如果有默认规则，自动选中
  if (rulesStore.defaultRule) {
    selectedRuleId.value = rulesStore.defaultRule.id
  }
})

/** AI 开关变更 */
function handleAIToggle(val) {
  if (val) {
    const config = rulesStore.loadAIConfig()
    if (!config.apiKey) {
      ElMessage.warning('请先配置 API Key 以启用 AI 功能')
      showAISettings.value = true
      aiEnabled.value = false
      return
    }
  }
  rulesStore.saveAIConfig({ ...rulesStore.loadAIConfig(), enabled: val })
  ElMessage.info(val ? 'AI 功能已开启' : 'AI 功能已关闭')
}

/** 规则保存后的回调 */
function handleRuleSaved() {
  editingRuleId.value = ''
}

/** 规则列表中点击「编辑」 */
function handleRuleEdit(ruleId) {
  editingRuleId.value = ruleId
}

/** 规则列表中点击「选用」 */
function handleRuleSelect(ruleId) {
  selectedRuleId.value = ruleId
  ElMessage.success('已选用该规则')
}

/** 执行合并 */
async function handleExecuteMerge() {
  if (!selectedRuleId.value) {
    ElMessage.warning('请先选择一条规则')
    return
  }
  if (!filesStore.hasFiles) {
    ElMessage.warning('请先上传 Excel 文件')
    return
  }
  const rule = rulesStore.getRule(selectedRuleId.value)
  if (!rule) {
    ElMessage.error('所选规则不存在，请重新选择')
    return
  }
  mergeLoading.value = true
  if (mergeResultRef.value) {
    await mergeResultRef.value.executeMerge(rule)
  }
  mergeLoading.value = false
}

/** 打开 GitHub 项目地址 */
function openGithub() {
  window.open('https://github.com/qbbhgn/MergeXcelAI', '_blank')
}
</script>

<style>
/* ====== 全局基础样式 ====== */
* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e9f0 100%);
  color: var(--el-text-color-primary);
  min-height: 100vh;
}

#app { min-height: 100vh; }

/* Element Plus 全局覆盖 */
.el-upload-dragger { width: 100% !important; border-radius: 12px !important; }
.el-card { border: none !important; }
.el-form-item__label { font-weight: 500 !important; }
</style>

<style scoped>
/* ====== 容器 ====== */
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* ====== 顶部导航栏 ====== */
.app-header {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.header-inner {
  width: 100%;
  max-width: 1600px;
  padding: 0 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}
.app-logo {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--el-color-primary), #6366f1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
}
.app-brand {
  display: flex;
  flex-direction: column;
}
.app-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.3;
}
.app-subtitle {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  line-height: 1.2;
}
.version-tag {
  align-self: flex-start;
  margin-top: 2px;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.ai-toggle {
  display: flex;
  align-items: center;
}
.ai-settings-btn {
  font-size: 18px;
}
.github-link-btn {
  color: var(--el-text-color-secondary) !important;
  font-size: 14px;
  padding: 5px 12px !important;
  border-radius: 8px !important;
  transition: all 0.2s ease;
}
.github-link-btn:hover {
  color: var(--el-color-primary) !important;
  background: rgba(64, 158, 255, 0.08) !important;
}
.github-icon {
  font-size: 18px;
  margin-right: 4px;
}
.github-text {
  font-weight: 500;
}

/* ====== 主体 ====== */
.app-main {
  flex: 1;
  padding: 28px 28px 40px;
}
.main-inner {
  max-width: 1600px;
  margin: 0 auto;
  width: 100%;
}

/* ====== 面板卡片 ====== */
.col-panel {
  margin-bottom: 0;
}
.panel-section {
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.03);
  transition: box-shadow 0.25s ease;
  overflow: hidden;
}
.panel-section:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06), 0 8px 24px rgba(0, 0, 0, 0.04);
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 0;
}
.panel-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.panel-icon {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: linear-gradient(135deg, var(--el-color-primary-light-8), var(--el-color-primary-light-9));
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-color-primary);
  font-size: 14px;
}
.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.panel-body {
  padding: 16px 20px 20px;
}

/* ====== 合并执行区域 ====== */
.execute-section {
  padding: 0;
}
.execute-btn {
  width: 100%;
  height: 44px;
  font-size: 15px;
  font-weight: 600;
  border-radius: 10px;
  letter-spacing: 0.5px;
  transition: all 0.2s;
}
.execute-btn:not(:disabled):hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(64, 158, 255, 0.35);
}
.execute-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  margin-top: 6px;
}
.rule-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

/* ====== 响应式 ====== */
@media (max-width: 992px) {
  .header-inner {
    padding: 0 16px;
  }
  .app-main {
    padding: 16px;
  }
  .panel-head {
    padding: 14px 16px 0;
  }
  .panel-body {
    padding: 12px 16px 16px;
  }
  .app-subtitle {
    display: none;
  }
}
</style>
