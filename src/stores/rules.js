import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const STORAGE_KEY = 'merge_rules'
const AI_CONFIG_KEY = 'ai_config'
const DEFAULT_RULE_KEY = 'default_rule_id'

/**
 * 规则管理 Store
 * 规则的 CRUD 操作 + localStorage 持久化
 */
export const useRulesStore = defineStore('rules', () => {
  // 规则列表
  const rules = ref(loadRules())

  // 默认规则 ID
  const defaultRuleId = ref(localStorage.getItem(DEFAULT_RULE_KEY) || '')

  // 按创建时间倒序排列
  const sortedRules = computed(() => {
    return [...rules.value].sort((a, b) => b.createdAt - a.createdAt)
  })

  /** 从 localStorage 加载规则 */
  function loadRules() {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      return data ? JSON.parse(data) : []
    } catch {
      return []
    }
  }

  /** 保存规则到 localStorage */
  function saveRules() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rules.value))
  }

  /**
   * 添加新规则
   * @param {Object} rule - 规则对象
   */
  function addRule(rule) {
    const newRule = {
      ...rule,
      id: generateId(),
      createdAt: Date.now(),
      source: rule.source || 'manual' // 'manual' | 'ai'
    }
    rules.value.push(newRule)
    saveRules()
    return newRule
  }

  /**
   * 更新规则
   * @param {string} id - 规则 ID
   * @param {Object} updates - 更新内容
   */
  function updateRule(id, updates) {
    const idx = rules.value.findIndex((r) => r.id === id)
    if (idx !== -1) {
      rules.value[idx] = { ...rules.value[idx], ...updates }
      saveRules()
    }
  }

  /**
   * 删除规则
   * @param {string} id - 规则 ID
   */
  function deleteRule(id) {
    rules.value = rules.value.filter((r) => r.id !== id)
    if (defaultRuleId.value === id) {
      defaultRuleId.value = ''
      localStorage.removeItem(DEFAULT_RULE_KEY)
    }
    saveRules()
  }

  /**
   * 获取单条规则
   * @param {string} id
   * @returns {Object|undefined}
   */
  function getRule(id) {
    return rules.value.find((r) => r.id === id)
  }

  /**
   * 设为默认规则
   * @param {string} id
   */
  function setDefaultRule(id) {
    defaultRuleId.value = id
    localStorage.setItem(DEFAULT_RULE_KEY, id)
  }

  /** 获取默认规则 */
  const defaultRule = computed(() => {
    return rules.value.find((r) => r.id === defaultRuleId.value) || null
  })

  /** 生成简单 ID */
  function generateId() {
    return 'rule_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
  }

  // ==================== AI 配置 ====================

  /**
   * 保存 AI 配置
   * @param {{ apiKey: string, baseUrl: string, enabled: boolean }} config
   */
  function saveAIConfig(config) {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(config))
  }

  /** 读取 AI 配置 */
  function loadAIConfig() {
    try {
      const data = localStorage.getItem(AI_CONFIG_KEY)
      return data ? JSON.parse(data) : { apiKey: '', baseUrl: '', enabled: false }
    } catch {
      return { apiKey: '', baseUrl: '', enabled: false }
    }
  }

  return {
    rules,
    sortedRules,
    defaultRuleId,
    defaultRule,
    addRule,
    updateRule,
    deleteRule,
    getRule,
    setDefaultRule,
    saveAIConfig,
    loadAIConfig
  }
})
