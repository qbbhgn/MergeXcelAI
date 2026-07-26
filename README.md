# Excel 智能合并工具

> 面向广告优化师的 Excel 文件智能合并工具 — 支持 AI 智能生成合并规则，也支持手动灵活配置。
>
> 🏠 **在线体验**：https://添碗.github.io/MergeXcelAI
>
> 📄 **开源协议**：CC BY-NC 4.0（署名-非商业使用）

## 功能特性

### 📁 文件上传
- 拖拽或点击上传多个 `.xlsx` / `.xls` 文件
- 自动解析并展示：文件名、大小、行数、列数、表头
- 支持移除单个文件或一键清空

### ⚙️ 规则配置（核心）
四种合并模式：

| 类型 | 说明 | 适用场景 |
|------|------|----------|
| **Union（直接拼接）** | 将所有文件的行数据纵向堆叠 | 多个结构相同的报表合并 |
| **Join（按列关联）** | 以第一个文件为基准，按关联列匹配其他文件（类似 VLOOKUP） | 小红星 + 小红盟 按笔记ID关联 |
| **Aggregate（按维度汇总）** | 按维度列分组，对数值字段求和/平均/计数等 | 多日数据按日期汇总 |
| **Rollup（分级汇总）** | 按层级分组，生成总计+小计+明细的分层报表 | 按笔记ID+投放位置分层汇总 |

### 🤖 AI 智能生成
- 支持 DeepSeek / OpenAI 兼容 API
- 自动分析上传文件的表头结构，推荐最优合并方案
- 一键采纳推荐方案，也可手动调整
- API Key 仅保存在浏览器本地

### 📋 规则管理
- 规则保存在 `localStorage`，刷新不丢失
- 支持：选用、编辑、删除、设为默认

### 📊 合并执行与预览
- 选择已保存的规则 → 一键执行合并
- 自动下载合并后的 Excel 文件
- 页面内预览结果（前 100 行表格 + 行数/列数统计）

## 技术栈

- **Vue 3** (Composition API + `<script setup>`)
- **Vite** 5.x
- **Element Plus** 2.x
- **xlsx** (SheetJS)
- **Pinia** 状态管理

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 使用指南

### 1. 上传文件
将需要合并的 Excel 文件拖拽到上传区域，或点击选择文件。系统会自动解析每个文件的表头信息。

### 2. 配置规则

#### 手动模式（默认）
- 输入规则名称
- 选择合并类型（Union / Join / Aggregate）
- 根据需要配置关联列、聚合字段、过滤条件
- 点击「保存规则」

#### AI 模式（可选）
1. 点击顶部 AI 设置按钮，填入 API Key（支持 DeepSeek / OpenAI）
2. 开启「AI 智能」开关
3. 上传文件后，点击「AI 生成规则」
4. 查看 AI 推荐方案，点击「采纳推荐」
5. 完善规则信息后保存

### 3. 执行合并
- 在「执行合并」区域选择一条已保存的规则
- 点击「执行合并」按钮
- 合并完成后自动下载 Excel 文件，同时页面显示预览

### 4. 规则管理
- 所有已保存的规则在「规则管理」区域展示
- 支持编辑、删除、设为默认

## 项目结构

```
src/
├── components/
│   ├── FileUploader.vue     # 文件上传组件
│   ├── RuleConfig.vue       # 规则配置表单
│   ├── RuleList.vue         # 规则列表管理
│   ├── AISettings.vue       # AI 配置弹窗
│   ├── AIGenerateBtn.vue    # AI 生成按钮及结果展示
│   └── MergeResult.vue      # 合并结果预览
├── stores/
│   ├── files.js             # 文件列表 + 解析结果
│   └── rules.js             # 规则 CRUD + localStorage
├── utils/
│   ├── excelParser.js       # Excel 文件解析
│   ├── excelMerger.js       # 合并导出
│   ├── ruleEngine.js        # 三种合并模式实现
│   └── aiClient.js          # AI API 调用封装
├── App.vue
└── main.js
```

## 合并规则 Demo 示例

以提供的文件为例：

| 文件 | 说明 |
|------|------|
| 聚光小红星投流数据(1).csv | 小红星投放数据，含小红星专属指标 |
| 聚光小红盟投流数据(1).csv | 小红盟投放数据，含小红盟专属指标 |
| 聪明口袋二期小红星&小红盟聚光投流数据(3).xlsx | 合并后的结果 |

**推荐合并策略：**
- **合并类型**：Join（按列关联）
- **关联列**：`笔记ID`
- 以小红星数据为基准，通过笔记ID关联小红盟的补充字段
- 最终得到一个包含两个平台所有指标的综合报表

## GitHub Pages 部署

项目已配置好 GitHub Actions 自动部署，推送到 `main` 分支后自动构建发布。

### 手动部署

```bash
# 构建并推送到 gh-pages 分支（需先安装 gh-pages）
npm run build
npx gh-pages -d dist
```

### 配置说明

1. 在 GitHub 上创建仓库（如 `MergeXcelAI`）
2. 将代码推送到 `main` 分支
3. 进入仓库 Settings → Pages，Source 选择 **GitHub Actions**
4. 推送代码后 Actions 自动构建部署

> ⚠️ 如果仓库名不是 `MergeXcelAI`，请修改 `vite.config.js` 中的 `repoName` 变量

## License

CC BY-NC 4.0
