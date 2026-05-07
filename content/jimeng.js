/**
 * 即梦 (jimeng.jianying.com / dreamina.jianying.com) 适配器
 */

(function () {
  'use strict';

  function findInput() {
    const selectors = [
      'textarea[placeholder*="描述" i]',
      'textarea[placeholder*="输入" i]',
      'textarea[placeholder*="生成" i]',
      'div[contenteditable="true"]',
      'input[type="text"]',
      'textarea',
    ];
    for (const s of selectors) {
      const els = Array.from(document.querySelectorAll(s));
      const visible = els.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top > window.innerHeight * 0.3;
      });
      if (visible.length > 0) {
        visible.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
        return visible[0];
      }
    }
    return null;
  }

  function findContainer(input) {
    let node = input;
    for (let i = 0; i < 6; i++) {
      if (!node) break;
      if (node.tagName === 'FORM') return node;
      node = node.parentElement;
    }
    return input.parentElement;
  }

  function getText(input) {
    if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') return input.value;
    if (input.isContentEditable) return input.innerText;
    return input.value || input.textContent || '';
  }

  function setText(input, text) {
    if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (input.isContentEditable) {
      input.innerText = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function observeTarget() {
    return document.body;
  }

  if (typeof PromptAdapterUtils !== 'undefined') {
    setTimeout(() => {
      PromptAdapterUtils.inject({ findInput, findContainer, getText, setText, observeTarget });
    }, 1500);
  }
})();
