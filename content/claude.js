/**
 * Claude.ai 适配器（增强版）
 */

(function () {
  'use strict';

  console.log('[PromptOptimizer] Claude 适配器已加载');

  function findInput() {
    const selectors = [
      'div[contenteditable="true"][role="textbox"]',
      'div[contenteditable="true"]',
      'textarea[placeholder*="Message" i]',
      'textarea',
    ];
    const candidates = [];
    for (const s of selectors) {
      document.querySelectorAll(s).forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 100 && rect.height > 20) candidates.push(el);
      });
    }
    if (candidates.length === 0) return null;
    // 取最靠下的（通常是输入框）
    candidates.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
    console.log('[PromptOptimizer] Claude 找到输入框:', candidates[0]);
    return candidates[0];
  }

  function findContainer(input) {
    let node = input;
    for (let i = 0; i < 8; i++) {
      if (!node) break;
      const style = getComputedStyle(node);
      if (style.position === 'relative' || style.display === 'flex' || style.display === 'grid' || node.tagName === 'FORM') {
        return node;
      }
      node = node.parentElement;
    }
    return input.parentElement;
  }

  function getText(input) {
    if (input.isContentEditable) return input.innerText || '';
    if (input.tagName === 'TEXTAREA') return input.value;
    return input.textContent || '';
  }

  function setText(input, text) {
    if (input.isContentEditable) {
      input.innerText = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    } else if (input.tagName === 'TEXTAREA') {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function observeTarget() {
    return document.body;
  }

  if (typeof PromptAdapterUtils !== 'undefined') {
    [500, 2000, 4000].forEach(delay => {
      setTimeout(() => {
        PromptAdapterUtils.inject({ findInput, findContainer, getText, setText, observeTarget });
      }, delay);
    });
  }
})();
