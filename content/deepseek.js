/**
 * DeepSeek 适配器
 */

(function () {
  'use strict';

  function findInput() {
    const selectors = [
      'textarea[placeholder*="Message" i]',
      'textarea[placeholder*="Send" i]',
      'textarea[placeholder*="输入" i]',
      'textarea[placeholder*="发送" i]',
      'textarea',
      'div[contenteditable="true"]',
    ];
    for (const s of selectors) {
      const el = document.querySelector(s);
      if (el) return el;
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
    if (input.tagName === 'TEXTAREA') return input.value;
    if (input.isContentEditable) return input.innerText;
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
    setTimeout(() => {
      PromptAdapterUtils.inject({ findInput, findContainer, getText, setText, observeTarget });
    }, 1500);
  }
})();
