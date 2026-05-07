/**
 * ChatGPT 适配器（增强版）
 */

(function () {
  'use strict';

  console.log('[PromptOptimizer] ChatGPT 适配器已加载');

  function findInput() {
    // ChatGPT 新版使用 contenteditable div，旧版用 textarea
    const selectors = [
      '#prompt-textarea',
      'div[id="prompt-textarea"]',
      '[data-testid="chat-input"]',
      'textarea[data-interactive-root]',
      'div[contenteditable="true"][role="textbox"]',
      'div[contenteditable="true"]',
      'form textarea',
      'textarea[placeholder]',
    ];
    for (const s of selectors) {
      const els = document.querySelectorAll(s);
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        // 找页面底部附近、宽度足够的输入框
        if (rect.width > 200 && rect.height > 20) {
          console.log('[PromptOptimizer] 找到输入框:', s, el);
          return el;
        }
      }
    }
    return null;
  }

  function findContainer(input) {
    // 尝试把按钮放在输入框的父容器里，通常是输入框区域的最外层
    let node = input;
    for (let i = 0; i < 8; i++) {
      if (!node) break;
      const style = getComputedStyle(node);
      // 找到相对定位或 flex 的容器
      if (style.position === 'relative' || style.display === 'flex' || style.display === 'grid') {
        return node;
      }
      // 如果父级是 form 或者包含发送按钮的区域
      if (node.tagName === 'FORM') {
        return node;
      }
      node = node.parentElement;
    }
    return input.parentElement;
  }

  function getText(input) {
    if (input.tagName === 'TEXTAREA') return input.value;
    if (input.isContentEditable) return input.innerText || input.textContent || '';
    return input.value || input.textContent || '';
  }

  function setText(input, text) {
    if (input.tagName === 'TEXTAREA') {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (input.isContentEditable) {
      input.innerText = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      // ChatGPT 的 ProseMirror 编辑器需要额外触发 composition 事件
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    }
  }

  function observeTarget() {
    return document.body;
  }

  if (typeof PromptAdapterUtils !== 'undefined') {
    // 立即尝试一次
    setTimeout(() => {
      PromptAdapterUtils.inject({ findInput, findContainer, getText, setText, observeTarget });
    }, 500);
    // 延迟再尝试，应对懒加载
    setTimeout(() => {
      PromptAdapterUtils.inject({ findInput, findContainer, getText, setText, observeTarget });
    }, 2000);
    setTimeout(() => {
      PromptAdapterUtils.inject({ findInput, findContainer, getText, setText, observeTarget });
    }, 4000);
  } else {
    console.error('[PromptOptimizer] PromptAdapterUtils 未加载');
  }
})();
