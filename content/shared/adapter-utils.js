/**
 * Adapter Utils — 通用适配器工具函数
 */

(function (global) {
  'use strict';

  const Utils = {};
  let enabled = true;

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.action === 'setEnabled') {
        enabled = msg.enabled;
        if (!enabled) {
          document.querySelectorAll('.po-opt-btn').forEach(btn => btn.remove());
        }
      }
    });
  }

  Utils.isEnabled = function () {
    return enabled;
  };

  Utils.inject = function (config) {
    if (!config || typeof config.findInput !== 'function') {
      console.error('[PromptOptimizer] 配置无效');
      return;
    }

    let btn = null;

    function tryInject() {
      if (!Utils.isEnabled()) return;
      if (btn && document.contains(btn)) {
        const container = btn.parentElement;
        if (container && document.contains(container)) return;
      }

      const input = config.findInput();
      if (!input) return;

      const container = config.findContainer ? config.findContainer(input) : input.parentElement;
      if (!container) return;
      if (container.querySelector('.po-opt-btn')) return;

      btn = PromptUI.createButton(() => handleOptimize(input, config));

      const inputParent = input.parentElement;
      if (inputParent && container.contains(inputParent)) {
        const sendBtn = container.querySelector('button[type="submit"], button[data-testid*="send"], button:last-child');
        if (sendBtn && sendBtn.parentElement === container) {
          container.insertBefore(btn, sendBtn);
        } else {
          inputParent.appendChild(btn);
        }
      } else {
        container.appendChild(btn);
      }
    }

    async function handleOptimize(input, config) {
      const text = config.getText(input);
      console.log('[PromptOptimizer] 获取到文本:', text ? text.substring(0, 50) : '(空)');
      if (!text || !text.trim()) return;

      const settings = await chrome.storage.sync.get(['apiKey', 'baseUrl', 'model', 'temperature']);
      console.log('[PromptOptimizer] 读取到的设置:', {
        hasKey: !!settings.apiKey,
        baseUrl: settings.baseUrl,
        model: settings.model
      });

      if (settings.apiKey) {
        // 走 API 流程
        PromptUI.showLoading(input);
        try {
          const result = await new Promise((resolve, reject) => {
            chrome.runtime.sendMessage(
              { action: 'optimizeWithAPI', text: text, settings: settings },
              (response) => {
                if (chrome.runtime.lastError) {
                  reject(new Error(chrome.runtime.lastError.message));
                } else if (response.error) {
                  reject(new Error(response.error));
                } else {
                  resolve(response);
                }
              }
            );
          });

          console.log('[PromptOptimizer] API 返回结果:', result);

          if (!result.versions || result.versions.length === 0) {
            throw new Error('API 返回了空结果，请检查模型配置');
          }

          if (result.versions.length === 1) {
            PromptUI.showPanel(
              { optimized: result.versions[0].content },
              (newText) => config.setText(input, newText),
              input
            );
          } else {
            PromptUI.showVersionsPanel(
              result.versions,
              (newText) => config.setText(input, newText),
              input
            );
          }
        } catch (err) {
          console.error('[PromptOptimizer] API 调用失败:', err);
          PromptUI.showErrorPanel(err.message, () => {
            fallbackLocalOptimize(text, input, config);
          }, input);
        }
      } else {
        // 本地规则流程
        console.log('[PromptOptimizer] 未配置 API Key，使用本地规则');
        fallbackLocalOptimize(text, input, config);
      }
    }

    function fallbackLocalOptimize(text, input, config) {
      const analysis = PromptAnalyzer.analyze(text);
      const { optimized } = PromptOptimizer.optimize(text, analysis);
      PromptUI.showPanel(
        { optimized },
        (newText) => config.setText(input, newText),
        input
      );
    }

    // 初始注入 + 定时重试
    [500, 2000, 4000].forEach(delay => setTimeout(tryInject, delay));

    const target = config.observeTarget ? config.observeTarget() : document.body;
    if (target) {
      const observer = new MutationObserver(() => requestAnimationFrame(tryInject));
      observer.observe(target, { childList: true, subtree: true });
    }

    setInterval(tryInject, 3000);
  };

  global.PromptAdapterUtils = Utils;
})(typeof window !== 'undefined' ? window : this);
