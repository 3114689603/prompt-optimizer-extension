/**
 * Prompt Optimizer — 基于分析结果应用改进
 * 基于 prompt-engineering-expert 技能示例和最佳实践
 */

(function (global) {
  'use strict';

  const Optimizer = {};

  const VAGUE_REPLACEMENTS = [
    // 英文
    { pattern: /\bhelp me (with|on|do)\b/gi, replacement: '请详细完成以下任务：' },
    { pattern: /\b(something|anything)\b/gi, replacement: '[具体内容]' },
    { pattern: /\bmake it (good|better|nice|great)\b/gi, replacement: '请确保结果符合专业标准' },
    { pattern: /\banalyze this\b/gi, replacement: '请对以下内容进行结构化分析' },
    { pattern: /\blook at this\b/gi, replacement: '请仔细审查并评估以下内容' },
    { pattern: /\bcheck this\b/gi, replacement: '请检查以下内容的准确性和完整性' },
    { pattern: /\bdo something\b/gi, replacement: '请执行以下具体任务' },
    { pattern: /\bfix this\b/gi, replacement: '请找出问题并提供修正版本' },
    { pattern: /\bimprove this\b/gi, replacement: '请根据以下具体标准优化' },
    { pattern: /\btell me what you think\b/gi, replacement: '请提供批判性评价，指出具体优缺点' },
    // 中文
    { pattern: /帮我(做|写|弄|搞|处理)(一下|)/g, replacement: '请帮我详细$1以下内容' },
    { pattern: /(分析一下|看看|检查一下)(这个|以下|)/g, replacement: '请对$2进行多维度分析' },
    { pattern: /(好一点|更好|优化一下)/g, replacement: '达到专业水准' },
    { pattern: /(等等|之类的|什么的)/g, replacement: '[具体说明]' },
    { pattern: /(怎么回事|为什么|怎么办)/g, replacement: '请深入分析原因并提供解决方案' },
  ];

  const ROLE_TEMPLATES = [
    '你是该领域的资深专家，拥有丰富的实战经验。',
    '你是高级专业顾问，回复要求精准、结构化、可执行。',
    '你是世界级咨询顾问，提供全面、基于证据的分析。',
  ];

  const FORMAT_TEMPLATES = {
    default: '\n\n输出格式要求：\n- 使用清晰的标题分节\n- 列表使用项目符号\n- 解释性内容使用简洁段落',
    json: '\n\n输出必须是合法JSON，结构如下：\n{\n  "字段名": "说明"\n}',
    steps: '\n\n请按以下步骤思考：\n1. [第一步分析]\n2. [第二步分析]\n3. [最终结论]',
    table: '\n\n结果以表格呈现，列包括：[列A] | [列B] | [列C]',
  };

  function pickRole(text) {
    const lower = text.toLowerCase();
    if (lower.includes('code') || lower.includes('program') || lower.includes('代码') || lower.includes('程序')) {
      return '你是资深软件工程师，拥有10年以上经验。编写干净、文档完善、可投入生产的代码。';
    }
    if (lower.includes('data') || lower.includes('analy') || lower.includes('数据') || lower.includes('分析')) {
      return '你是高级数据分析师。使用定量推理，尽可能引用来源，并标注不确定性。';
    }
    if (lower.includes('write') || lower.includes('essay') || lower.includes('blog') || lower.includes('写') || lower.includes('文章')) {
      return '你是专业作家和编辑。产出引人入胜、结构清晰、面向目标受众的内容。';
    }
    if (lower.includes('market') || lower.includes('business') || lower.includes('市场') || lower.includes('商业')) {
      return '你是资深商业战略顾问。提供基于框架和数据支撑的可执行建议。';
    }
    if (lower.includes('design') || lower.includes('ui') || lower.includes('ux') || lower.includes('设计')) {
      return '你是高级产品设计师。在建议中考虑用户需求、可访问性和商业约束。';
    }
    return ROLE_TEMPLATES[0];
  }

  function detectDesiredFormat(text) {
    const lower = text.toLowerCase();
    if (lower.includes('json') || lower.includes('{')) return 'json';
    if (lower.includes('table') || lower.includes('表格')) return 'table';
    if (lower.includes('step') || lower.includes('步骤') || lower.includes('step by step') || lower.includes('一步一步')) return 'steps';
    return 'default';
  }

  Optimizer.optimize = function (text, analysis) {
    if (!text) return { optimized: '', changes: [] };

    let optimized = text.trim();
    const changes = [];
    const issues = analysis.issues || [];
    const issueTypes = new Set(issues.map(i => i.type));

    // 1. 添加角色（如果缺失）
    if (issueTypes.has('no_role')) {
      const role = pickRole(optimized);
      optimized = role + '\n\n' + optimized;
      changes.push('添加了角色设定以提升专业度');
    }

    // 2. 替换模糊表达
    if (issueTypes.has('vagueness')) {
      let replacedCount = 0;
      for (const rule of VAGUE_REPLACEMENTS) {
        const before = optimized;
        optimized = optimized.replace(rule.pattern, rule.replacement);
        if (optimized !== before) replacedCount++;
      }
      if (replacedCount > 0) {
        changes.push(`替换了 ${replacedCount} 处模糊表达为具体指令`);
      }
    }

    // 3. 添加格式要求（如果缺失）
    if (issueTypes.has('no_format')) {
      const fmtKey = detectDesiredFormat(optimized);
      const fmtBlock = FORMAT_TEMPLATES[fmtKey] || FORMAT_TEMPLATES.default;
      optimized += fmtBlock;
      changes.push('添加了输出格式要求');
    }

    // 4. 为推理任务添加思维链
    const reasoningSignals = /\b(why|how|explain|compare|evaluate|analyze)\b/gi;
    const reasoningCn = /(为什么|如何|解释|比较|评估|分析)/g;
    if (((optimized.match(reasoningSignals) || []).length + (optimized.match(reasoningCn) || []).length) >= 2) {
      if (!optimized.toLowerCase().includes('step by step') && !optimized.toLowerCase().includes('一步一步') && !optimized.includes('分步')) {
        optimized += '\n\n请一步一步思考后再给出最终答案。';
        changes.push('添加了Chain-of-Thought（思维链）引导');
      }
    }

    // 5. 为模式任务添加示例
    if (issueTypes.has('no_examples')) {
      optimized += '\n\n以下是期望格式的示例：\n\n输入：[示例输入]\n输出：[示例输出]\n\n输入：[示例输入]\n输出：[示例输出]\n\n现在请处理这个输入：';
      changes.push('添加了Few-Shot示例模板');
    }

    // 6. 为幻觉风险添加免责声明
    if (issueTypes.has('hallucination_risk')) {
      optimized += '\n\n如果你对任何信息不确定，请明确说明你的信心水平（高/中/低），并注明你不了解的内容。';
      changes.push('添加了不确定性声明以降低幻觉风险');
    }

    // 7. 将过度约束转为正向表达
    if (issueTypes.has('over_constraints')) {
      optimized = optimized.replace(/\bdon'?t use\b/gi, '请使用通俗易懂的语言，避免使用');
      optimized = optimized.replace(/\bdon'?t include\b/gi, '请仅关注相关信息，排除');
      optimized = optimized.replace(/\bnever\b/gi, '避免');
      optimized = optimized.replace(/不要使用/g, '请改用通俗表达，不要使用');
      optimized = optimized.replace(/不要包含/g, '请聚焦核心内容，不要包含');
      optimized = optimized.replace(/禁止/g, '建议避免');
      changes.push('将否定约束转为正向表达');
    }

    // 8. 添加上下文提示
    if (issueTypes.has('missing_context') || issueTypes.has('too_short')) {
      optimized += '\n\n背景信息：[请描述你的身份、要解决的具体问题、使用场景，以及成功的标准是什么]';
      changes.push('添加了上下文占位符，请填写具体背景');
    }

    // 9. 总结类添加长度指引
    if ((/\bsummarize\b/gi.test(optimized) || /(总结|概括|归纳)/g.test(optimized)) && !/\b(word|sentence|character|length|字|句|字数|要点)\b/gi.test(optimized.toLowerCase())) {
      optimized += '\n\n长度要求：[请指定期望长度，例如"用3个要点概括"或"200字以内"]';
      changes.push('添加了长度约束占位符');
    }

    return { optimized, changes };
  };

  global.PromptOptimizer = Optimizer;
})(typeof window !== 'undefined' ? window : this);
