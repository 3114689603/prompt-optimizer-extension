# Prompt优化助手

基于 Prompt Engineering 专家的优化策略，在 AI 聊天页面实时分析和优化你的提示词。

## 功能

- **一键优化**：在支持的 AI 聊天网站输入框旁点击"✨ 优化"按钮，自动优化当前提示词
- **双版本输出**：API 模式返回通用增强版和提示词工程化版两个优化版本
- **本地规则 Fallback**：未配置 API 时，使用本地规则引擎进行基础优化
- **13 个站点支持**：ChatGPT、Claude、DeepSeek、Gemini、Kimi、豆包、通义千问、文心一言、讯飞星火、智谱清言、腾讯元宝、海螺 AI、即梦

## 安装

1. 下载本仓库并解压
2. 打开 Chrome 扩展管理页面：`chrome://extensions/`
3. 开启右上角"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择项目根目录

## 配置（可选）

点击浏览器工具栏的扩展图标，可以配置：

- **API Key**：你的 OpenAI 兼容 API Key（支持 Kimi、DeepSeek、OpenAI 等）
- **Base URL**：API 基础地址，如 `https://api.openai.com/v1`
- **模型**：如 `gpt-4o-mini`、`deepseek-chat`、`kimi-latest`
- **Temperature**：生成温度（0-1）

不配置 API Key 时，扩展会自动使用本地规则引擎进行优化。

## 文件结构

```
├── assets/              # 扩展图标
├── background.js        # Service Worker（API 调用中心）
├── manifest.json        # 扩展配置
├── popup/               # 设置弹窗
├── styles/
│   └── content.css      # 注入页面的样式
├── content/
│   ├── shared/          # 共享模块
│   │   ├── analyzer.js  # 本地规则分析引擎
│   │   ├── optimizer.js # 本地规则优化引擎
│   │   ├── ui.js        # UI 组件
│   │   └── adapter-utils.js  # 适配器工具
│   └── *.js             # 各站点适配器
```

## 版本

**v1.0** — 初始发布

## License

MIT
