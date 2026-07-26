/**
 * AI API 客户端
 * 封装 DeepSeek API（兼容 OpenAI 格式）的调用
 */

// 走 Vite 代理路径（开发模式自动转发到 DeepSeek，解决浏览器跨域问题）
// 如使用生产版或自定义 API，在 AI 设置中填写完整地址即可覆盖
const DEEPSEEK_API_URL = '/proxy/deepseek/chat/completions'

// DeepSeek Chat Completions 接口路径
const CHAT_COMPLETIONS_PATH = '/chat/completions'

/**
 * 调用 AI 生成合并规则
 * @param {Array<Object>} fileHeaders - 每个文件的表头信息 [{ fileName, headers }]
 * @param {string} apiKey - DeepSeek/OpenAI API Key
 * @param {string} [baseUrl] - 自定义 API 地址（可选）
 * @returns {Promise<Object>} AI 推荐的规则
 */
export async function generateRuleWithAI(fileHeaders, apiKey, baseUrl) {
  const headersInfo = fileHeaders.map((f) => ({
    fileName: f.fileName,
    columns: f.headers
  }))

  const prompt = buildPrompt(headersInfo)

  // 构造最终请求 URL
  let url = (baseUrl || '').trim() || DEEPSEEK_API_URL

  if (baseUrl) {
    // 清理末尾多余的路径和斜杠
    url = url.replace(/\/+$/, '')
    // 去掉旧版 /v1/chat/completions 或 /chat/completions 后缀，确保统一补全
    url = url.replace(/\/v1\/chat\/completions$/, '')
    url = url.replace(/\/chat\/completions$/, '')
    // 如果不是代理路径，补上 /chat/completions
    if (!url.includes('/proxy/')) {
      url += CHAT_COMPLETIONS_PATH
    }
  }

  console.log('[AI Client] 请求 URL:', url)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000) // 60 秒超时

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-v4-flash',
        messages: [
          {
            role: 'system',
            content: '你是一个 Excel 数据处理专家，擅长分析表格结构并推荐最佳的合并方案。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      }),
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errBody = await response.text()
      console.error('AI API 响应错误:', response.status, errBody)
      // 将实际错误信息暴露给用户，方便排查
      throw new Error(`API 请求失败 (${response.status})${errBody ? ': ' + errBody.slice(0, 300) : ''}`)
    }

    const result = await response.json()
    const content = result.choices?.[0]?.message?.content || ''
    return parseAIResponse(content)
  } catch (err) {
    clearTimeout(timeoutId)
    if (err.name === 'AbortError') {
      throw new Error('AI 请求超时（60 秒），请检查网络或降级到手动模式')
    }
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      throw new Error('网络请求失败，可能是跨域问题。请运行 npm run dev 启动开发服务器，或在 AI 设置中使用浏览器 CORS 插件')
    }
    throw new Error(err.message)
  }
}

/**
 * 构建提示词模板
 */
function buildPrompt(headersInfo) {
  const headersJson = JSON.stringify(headersInfo, null, 2)
  return `分析以下 Excel 文件的表头结构：${headersJson}，推荐最合适的合并方案，返回 JSON 格式：{mergeType, keyColumns, aggregateFields, reason}

合并类型说明：
- "union": 直接拼接（适用于列结构相同的多个文件）
- "join": 按列关联（适用于有共同标识列的多个文件，类似 VLOOKUP）
- "aggregate": 按维度汇总（适用于需要对某些字段做聚合计算的场景）
- "rollup": 分级汇总（适用于需要按层级分组并生成总计+小计的报表，类似 Excel 分类汇总）

keyColumns 是关联列或分组列（数组形式，如 ["笔记ID"]）
aggregateFields 是聚合字段配置（数组形式，如 [{"field":"消费","method":"sum"}]），仅 aggregate 类型需要
reason 是推荐理由

请根据表头字段的名称和含义判断最合适的合并方式。示例：
- 如果两个文件都有"笔记ID"字段，推荐 join 类型
- 如果字段结构相同，推荐 union 类型
- 如果有维度字段和数值字段，推荐 aggregate 类型

注意：只返回 JSON，不要包含其他文字说明。`
}

/**
 * 解析 AI 返回的 JSON 内容
 * 兼容可能包含 Markdown 代码块的情况
 */
function parseAIResponse(content) {
  // 尝试提取 JSON 代码块
  const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  const jsonStr = jsonMatch ? jsonMatch[1] : content

  try {
    const parsed = JSON.parse(jsonStr.trim())
    return {
      mergeType: parsed.mergeType || 'union',
      keyColumns: parsed.keyColumns || [],
      aggregateFields: parsed.aggregateFields || [],
      reason: parsed.reason || ''
    }
  } catch (e) {
    throw new Error(`AI 返回格式异常，无法解析：${content.slice(0, 200)}`)
  }
}
