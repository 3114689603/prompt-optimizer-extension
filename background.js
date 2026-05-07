// Background Service Worker — API 调用中心

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({ poEnabled: true });
});

// 处理来自 content script 的优化请求
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'optimizeWithAPI') {
    handleOptimize(message.text, message.settings).then(sendResponse).catch(err => {
      sendResponse({ error: err.message });
    });
    return true; // 异步响应
  }

  if (message.action === 'getEnabled') {
    chrome.storage.sync.get('poEnabled').then(data => {
      sendResponse({ enabled: data.poEnabled !== false });
    });
    return true;
  }

  if (message.action === 'testAPI') {
    handleTestAPI(message.settings).then(sendResponse).catch(err => {
      sendResponse({ error: err.message });
    });
    return true;
  }
});

async function handleOptimize(text, settings) {
  const {
    apiKey,
    baseUrl = 'https://api.openai.com/v1',
    model = 'gpt-4o-mini',
    temperature = 0.7
  } = settings;

  if (!apiKey) {
    throw new Error('未配置 API Key，请在扩展设置中配置');
  }

  const url = baseUrl.replace(/\/$/, '') + '/chat/completions';

  const systemPrompt = `你是一个顶级 Prompt Engineering 专家。请优化用户的提示词，直接输出优化后的结果。

## 优化原则
- 版本1（通用增强版）：结构完整、逻辑清晰，包含角色设定、任务描述、输出格式和约束条件
- 版本2（提示词工程化版）：使用XML标签、思维链（CoT）、Few-Shot示例、自洽性检查等高级技巧

## 输出格式要求（严格遵守）
1. 直接输出优化后的提示词正文，不要添加任何解释、说明、反问或推理过程
2. 不要问用户问题，不要写"您是否想要...""请问您..."等反问句
3. 不要输出思考过程、分析步骤或推理链条
4. 不要添加"优化后的提示词：""以下是..."等引导语
5. 两个版本之间用分隔线 --- 隔开，格式如下：

### 版本1（通用增强版）
[优化后的提示词正文]

---

### 版本2（提示词工程化版）
[优化后的提示词正文]

## 注意事项
- 必须保留用户原始意图的核心内容
- 使用中文输出
- 输出必须是完整可独立使用的提示词，用户可以直接复制粘贴使用`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请优化以下提示词：\n\n${text}` }
      ],
      temperature: temperature,
      max_tokens: 4000
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    let hint = '';
    if (response.status === 401) {
      hint = '【提示】API Key 无效，请检查：1) Key 是否复制完整；2) Base URL 与 Key 来源是否匹配（Kimi Code 用 api.kimi.com/coding/v1，Moonshot 开放平台用 api.moonshot.cn/v1）';
    } else if (response.status === 404) {
      hint = '【提示】接口不存在，请检查 Base URL 是否正确（注意是否包含 /v1）';
    }
    throw new Error(`API 请求失败 (${response.status}): ${errText}${hint ? '\n' + hint : ''}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';

  // 解析4个版本
  const versions = parseVersions(content);

  return {
    success: true,
    versions: versions,
    raw: content
  };
}

async function handleTestAPI(settings) {
  const {
    apiKey,
    baseUrl = 'https://api.openai.com/v1',
    model = 'gpt-4o-mini'
  } = settings;

  if (!apiKey) {
    throw new Error('未配置 API Key');
  }

  const url = baseUrl.replace(/\/$/, '') + '/chat/completions';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [{ role: 'user', content: 'hi' }],
      max_tokens: 5
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    let hint = '';
    if (response.status === 401) {
      hint = '【提示】API Key 无效，请检查：1) Key 是否复制完整；2) Base URL 与 Key 来源是否匹配（Kimi Code 用 api.kimi.com/coding/v1，Moonshot 开放平台用 api.moonshot.cn/v1）';
    } else if (response.status === 404) {
      hint = '【提示】接口不存在，请检查 Base URL 是否正确（注意是否包含 /v1）';
    }
    throw new Error(`API 请求失败 (${response.status}): ${errText}${hint ? '\n' + hint : ''}`);
  }

  return { success: true };
}

function parseVersions(content) {
  const versions = [];
  // 匹配 ### 版本X（标题）
  const regex = /###\s*版本\d+\s*[（(]([^)）]+)[)）]\s*\n+([\s\S]*?)(?=\n+---|\n+###\s*版本|\s*$)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    versions.push({
      title: match[1].trim(),
      content: match[2].trim()
    });
  }

  // 如果正则没匹配到，尝试按 --- 分割
  if (versions.length === 0) {
    const parts = content.split(/\n---\n/);
    const titles = ['通用增强版，推荐', '提示词工程化版'];
    parts.forEach((part, i) => {
      const clean = part.replace(/^#+\s*.+\n*/, '').trim();
      if (clean) {
        versions.push({
          title: titles[i] || `版本${i + 1}`,
          content: clean
        });
      }
    });
  }

  return versions;
}
