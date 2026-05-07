document.addEventListener('DOMContentLoaded', async () => {
  const toggle = document.getElementById('master-toggle');
  const apiKeyInput = document.getElementById('api-key');
  const baseUrlInput = document.getElementById('base-url');
  const modelInput = document.getElementById('model');
  const tempInput = document.getElementById('temperature');
  const saveBtn = document.getElementById('save-settings');
  const testBtn = document.getElementById('test-api');
  const saveStatus = document.getElementById('save-status');

  // 读取存储的状态
  const stored = await chrome.storage.sync.get([
    'poEnabled', 'apiKey', 'baseUrl', 'model', 'temperature'
  ]);

  toggle.checked = stored.poEnabled !== false;
  apiKeyInput.value = stored.apiKey || '';
  baseUrlInput.value = stored.baseUrl || 'https://api.openai.com/v1';
  modelInput.value = stored.model || 'gpt-4o-mini';
  tempInput.value = stored.temperature !== undefined ? stored.temperature : 0.7;

  // 总开关切换
  toggle.addEventListener('change', async () => {
    await chrome.storage.sync.set({ poEnabled: toggle.checked });
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      try {
        chrome.tabs.sendMessage(tab.id, { action: 'setEnabled', enabled: toggle.checked });
      } catch (e) {}
    }
  });

  // 保存设置
  saveBtn.addEventListener('click', async () => {
    saveStatus.textContent = '';
    saveStatus.className = 'save-status';

    const settings = {
      apiKey: apiKeyInput.value.trim(),
      baseUrl: baseUrlInput.value.trim(),
      model: modelInput.value.trim(),
      temperature: parseFloat(tempInput.value) || 0.7,
    };

    await chrome.storage.sync.set(settings);
    saveStatus.textContent = '✅ 设置已保存';
    saveStatus.className = 'save-status success';

    // 3秒后清除状态
    setTimeout(() => {
      saveStatus.textContent = '';
      saveStatus.className = 'save-status';
    }, 3000);
  });

  // 测试 API 连接
  testBtn.addEventListener('click', async () => {
    saveStatus.textContent = '';
    saveStatus.className = 'save-status';
    testBtn.disabled = true;
    testBtn.textContent = '⏳ 测试中...';

    const settings = {
      apiKey: apiKeyInput.value.trim(),
      baseUrl: baseUrlInput.value.trim(),
      model: modelInput.value.trim(),
      temperature: parseFloat(tempInput.value) || 0.7,
    };

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'testAPI',
        settings
      });

      if (response && response.success) {
        saveStatus.textContent = '✅ API 连接成功';
        saveStatus.className = 'save-status success';
      } else {
        saveStatus.textContent = `❌ ${response?.error || '测试失败'}`;
        saveStatus.className = 'save-status error';
      }
    } catch (err) {
      saveStatus.textContent = `❌ ${err.message || '测试失败'}`;
      saveStatus.className = 'save-status error';
    }

    testBtn.disabled = false;
    testBtn.textContent = '🧪 测试连接';

    // 5秒后清除状态
    setTimeout(() => {
      saveStatus.textContent = '';
      saveStatus.className = 'save-status';
    }, 5000);
  });
});
