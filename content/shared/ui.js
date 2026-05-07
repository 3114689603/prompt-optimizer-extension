/**
 * UI 组件 — 米白色内联面板（精简版：只显示优化结果）
 */

(function (global) {
  'use strict';

  const UI = {};
  const ROOT_ID = 'po-ext-root';

  function getRoot() {
    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }
    return root;
  }

  function removeExisting() {
    document.getElementById('po-panel')?.remove();
    document.getElementById('po-loading')?.remove();
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getRefMetrics(referenceEl) {
    if (!referenceEl || !document.contains(referenceEl)) {
      return { left: 100, top: 100, width: 440 };
    }
    const rect = referenceEl.getBoundingClientRect();
    return {
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      width: rect.width,
      height: rect.height
    };
  }

  function positionPanel(panel, referenceEl, minW, maxW) {
    const m = getRefMetrics(referenceEl);
    const panelWidth = Math.min(Math.max(m.width, minW || 360), maxW || 520);
    panel.style.left = m.left + 'px';
    panel.style.width = panelWidth + 'px';
    panel.style.visibility = 'hidden';

    requestAnimationFrame(() => {
      const pRect = panel.getBoundingClientRect();
      const refHeight = m.height || 0;
      let top = m.top - pRect.height - 10;
      if (top < window.scrollY + 8) {
        top = m.top + refHeight + 10;
      }
      panel.style.top = top + 'px';
      panel.style.visibility = 'visible';
    });
  }

  UI.createButton = function (onClick) {
    const btn = document.createElement('button');
    btn.className = 'po-opt-btn';
    btn.innerHTML = '<span class="po-sparkle">✨</span><span>优化</span>';
    btn.title = '点击优化当前提示词';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    return btn;
  };

  // ===== 加载进度条 =====
  UI.showLoading = function (referenceEl) {
    removeExisting();
    const root = getRoot();
    const el = document.createElement('div');
    el.id = 'po-loading';
    el.className = 'po-inline-loading';

    const m = getRefMetrics(referenceEl);
    const panelWidth = Math.min(Math.max(m.width, 280), 480);
    el.style.left = m.left + 'px';
    el.style.top = (m.top - 56) + 'px';
    el.style.width = panelWidth + 'px';

    el.innerHTML = `
      <div class="po-progress-track">
        <div class="po-progress-bar"></div>
      </div>
      <div class="po-loading-body">
        <span class="po-loading-dots">正在优化提示词</span>
        <span class="po-loading-hint">约需 3-10 秒</span>
      </div>
    `;
    root.appendChild(el);
  };

  // ===== 结果面板（精简版：只显示优化后的提示词） =====
  UI.showPanel = function (result, onApply, referenceEl) {
    removeExisting();
    const { optimized } = result;
    const root = getRoot();
    const panel = document.createElement('div');
    panel.id = 'po-panel';
    panel.className = 'po-panel';

    panel.innerHTML = `
      <div class="po-panel-header">
        <div class="po-panel-title">✨ 提示词优化</div>
        <button class="po-panel-close" title="关闭">×</button>
      </div>
      <div class="po-panel-body" style="padding:16px 18px;">
        <div class="po-optimized-box" style="max-height:260px;">${escapeHtml(optimized)}</div>
      </div>
      <div class="po-panel-footer">
        <button class="po-btn" id="po-btn-copy">📋 复制</button>
        <button class="po-btn po-btn-primary" id="po-btn-apply">✅ 应用优化</button>
      </div>
    `;

    root.appendChild(panel);
    positionPanel(panel, referenceEl, 360, 520);
    bindPanelEvents(panel, optimized, onApply);
  };

  // ===== 多版本面板 =====
  UI.showVersionsPanel = function (versions, onApply, referenceEl) {
    removeExisting();
    const root = getRoot();
    const panel = document.createElement('div');
    panel.id = 'po-panel';
    panel.className = 'po-panel';

    let versionsHtml = '';
    (versions || []).forEach((v, i) => {
      const icons = ['✅', '🧠', '📊', '🎯'];
      const labels = ['通用增强', '工程化', '精简版', '详细版'];
      versionsHtml += `
        <div class="po-version-card">
          <div class="po-version-header" data-index="${i}">
            <span class="po-version-icon">${icons[i] || '✨'}</span>
            <span class="po-version-name">版本${i + 1}（${v.title || labels[i] || '优化版'}）</span>
            <span class="po-version-toggle">▼</span>
          </div>
          <div class="po-version-body" id="po-version-${i}">
            <div class="po-optimized-box">${escapeHtml(v.content)}</div>
            <div class="po-version-actions">
              <button class="po-btn po-btn-sm" data-action="copy" data-index="${i}">📋 复制</button>
              <button class="po-btn po-btn-primary po-btn-sm" data-action="apply" data-index="${i}">✅ 应用此版本</button>
            </div>
          </div>
        </div>
      `;
    });

    panel.innerHTML = `
      <div class="po-panel-header">
        <div class="po-panel-title">✨ 提示词优化（${versions.length} 个版本）</div>
        <button class="po-panel-close" title="关闭">×</button>
      </div>
      <div class="po-panel-body">
        ${versionsHtml}
      </div>
      <div class="po-panel-footer">
        <button class="po-btn" id="po-btn-copy-all">📋 复制全部</button>
        <button class="po-btn po-btn-primary" id="po-btn-close">关闭</button>
      </div>
    `;

    root.appendChild(panel);
    positionPanel(panel, referenceEl, 380, 540);

    // 折叠/展开
    panel.querySelectorAll('.po-version-header').forEach(header => {
      header.addEventListener('click', () => {
        const idx = header.dataset.index;
        const body = document.getElementById(`po-version-${idx}`);
        const toggle = header.querySelector('.po-version-toggle');
        if (body.style.display === 'none') {
          body.style.display = 'block';
          toggle.textContent = '▼';
          toggle.style.transform = 'rotate(0deg)';
        } else {
          body.style.display = 'none';
          toggle.textContent = '▶';
          toggle.style.transform = 'rotate(-90deg)';
        }
      });
    });

    // 复制单个
    panel.querySelectorAll('[data-action="copy"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = btn.dataset.index;
        const text = versions[idx].content;
        navigator.clipboard.writeText(text);
        btn.textContent = '✅ 已复制';
        setTimeout(() => btn.textContent = '📋 复制', 1500);
      });
    });

    // 应用单个
    panel.querySelectorAll('[data-action="apply"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = btn.dataset.index;
        onApply(versions[idx].content);
        panel.remove();
      });
    });

    // 复制全部
    panel.querySelector('#po-btn-copy-all').addEventListener('click', () => {
      const all = versions.map((v, i) => `=== 版本${i + 1}（${v.title}）===\n${v.content}`).join('\n\n');
      navigator.clipboard.writeText(all);
      const btn = panel.querySelector('#po-btn-copy-all');
      btn.textContent = '✅ 已复制全部';
      setTimeout(() => btn.textContent = '📋 复制全部', 1500);
    });

    // 关闭
    panel.querySelector('.po-panel-close').addEventListener('click', () => panel.remove());
    panel.querySelector('#po-btn-close').addEventListener('click', () => panel.remove());

    // 点击外部关闭
    setTimeout(() => {
      const outside = (e) => {
        if (!panel.contains(e.target)) {
          panel.remove();
          document.removeEventListener('mousedown', outside);
        }
      };
      document.addEventListener('mousedown', outside);
    }, 50);
  };

  // ===== 错误提示面板 =====
  UI.showErrorPanel = function (message, onFallback, referenceEl) {
    removeExisting();
    const root = getRoot();
    const panel = document.createElement('div');
    panel.id = 'po-panel';
    panel.className = 'po-panel';

    panel.innerHTML = `
      <div class="po-panel-header">
        <div class="po-panel-title">⚠️ API 调用失败</div>
        <button class="po-panel-close" title="关闭">×</button>
      </div>
      <div class="po-panel-body">
        <div class="po-error-msg">${escapeHtml(message)}</div>
        <div class="po-error-hint">
          常见原因：<br>
          • API Key 错误或已过期<br>
          • Base URL 地址不正确<br>
          • 网络连接问题<br>
          • 模型名称拼写错误
        </div>
      </div>
      <div class="po-panel-footer">
        <button class="po-btn" id="po-btn-close">关闭</button>
        <button class="po-btn po-btn-primary" id="po-btn-fallback">🛡️ 使用本地优化</button>
      </div>
    `;

    root.appendChild(panel);
    positionPanel(panel, referenceEl, 320, 460);

    panel.querySelector('.po-panel-close').addEventListener('click', () => panel.remove());
    panel.querySelector('#po-btn-close').addEventListener('click', () => panel.remove());
    panel.querySelector('#po-btn-fallback').addEventListener('click', () => {
      panel.remove();
      onFallback();
    });
  };

  // ===== 辅助函数 =====

  function bindPanelEvents(panel, optimized, onApply) {
    panel.querySelector('.po-panel-close').addEventListener('click', () => panel.remove());
    panel.querySelector('#po-btn-copy').addEventListener('click', () => {
      navigator.clipboard.writeText(optimized);
      const btn = panel.querySelector('#po-btn-copy');
      btn.textContent = '✅ 已复制';
      setTimeout(() => btn.textContent = '📋 复制', 1500);
    });
    panel.querySelector('#po-btn-apply').addEventListener('click', () => {
      onApply(optimized);
      panel.remove();
    });
    setTimeout(() => {
      const outside = (e) => {
        if (!panel.contains(e.target)) {
          panel.remove();
          document.removeEventListener('mousedown', outside);
        }
      };
      document.addEventListener('mousedown', outside);
    }, 50);
  }

  global.PromptUI = UI;
})(typeof window !== 'undefined' ? window : this);
