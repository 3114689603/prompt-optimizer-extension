/**
 * 豆包 (doubao.com) 适配器（增强版）
 */

(function () {
  'use strict';

  console.log('[PromptOptimizer] 豆包适配器已加载');

  function findInput() {
    const selectors = [
      'div[contenteditable="true"]',
      'textarea[placeholder*="输入" i]',
      'textarea[placeholder*="发送" i]',
      'textarea',
    ];
    for (const s of selectors) {
      const els = Array.from(document.querySelectorAll(s));
      const visible = els.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 150 && rect.height > 20;
      });
      if (visible.length > 0) {
        visible.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
        console.log('[PromptOptimizer] 豆包找到输入框');
        return visible[0];
      }
    }
    return null;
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
    if (input.tagName === 'TEXTAREA') return input.value;
    if (input.isContentEditable) return input.innerText || '';
    return input.value || input.textContent || '';
  }

  function setText(input, text) {
    if (input.tagName === 'TEXTAREA') {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (input.isContentEditable) {
      input.innerText = text;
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
