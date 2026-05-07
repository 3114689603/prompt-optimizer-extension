/**
 * Gemini (Google) 适配器
 */

(function () {
  'use strict';

  function findInput() {
    const selectors = [
      'textarea[placeholder*="Enter" i]',
      'textarea[placeholder*="Ask" i]',
      'textarea[placeholder*="提问" i]',
      'textarea[aria-label*="Input" i]',
      'textarea[aria-label*="输入" i]',
      'div[contenteditable="true"]',
      'rich-textarea',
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
      if (node.tagName === 'FORM' || node.classList.contains('input-container') || node.getAttribute('role') === 'search') {
        return node;
      }
      node = node.parentElement;
    }
    return input.parentElement;
  }

  function getText(input) {
    if (input.tagName === 'TEXTAREA') return input.value;
    if (input.isContentEditable) return input.innerText;
    if (input.tagName === 'RICH-TEXTAREA') {
      const inner = input.querySelector('div[contenteditable]');
      return inner ? inner.innerText : '';
    }
    return input.value || input.textContent || '';
  }

  function setText(input, text) {
    if (input.tagName === 'TEXTAREA') {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (input.isContentEditable) {
      input.innerText = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (input.tagName === 'RICH-TEXTAREA') {
      const inner = input.querySelector('div[contenteditable]');
      if (inner) {
        inner.innerText = text;
        inner.dispatchEvent(new Event('input', { bubbles: true }));
      }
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
