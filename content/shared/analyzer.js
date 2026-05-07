/**
 * Prompt Analyzer — 核心规则分析引擎
 * 基于 prompt-engineering-expert 技能知识库
 */

(function (global) {
  'use strict';

  const Analyzer = {};

  // ===================== 反模式检测规则 =====================

  const VAGUE_PATTERNS = [
    { regex: /\bhelp me (with|on|do)\b/gi, label: '使用了模糊的"help me with"表达' },
    { regex: /\b(something|anything|some kind of)\b/gi, label: '使用了模糊代词(something/anything)' },
    { regex: /\bmake it (good|better|nice|great)\b/gi, label: '"make it good"等模糊质量标准' },
    { regex: /\b(analyze this|look at this|check this)\b/gi, label: '"analyze this"等空泛指令' },
    { regex: /\b(do something|fix this|improve this)\b/gi, label: '指令过于笼统，缺少具体目标' },
    { regex: /\b(etc\.?|and so on|and stuff)\b/gi, label: '使用"etc/and so on"等不精确描述' },
    { regex: /\btell me what you think\b/gi, label: '"tell me what you think"过于开放' },
    { regex: /\bexplain .+\b/gi, weight: 0.3, label: '"explain X"缺少格式和深度要求' },
    // 中文模糊表达
    { regex: /帮我(做|写|弄|搞|处理)/g, label: '"帮我做"过于笼统' },
    { regex: /(分析一下|看看|检查一下)/g, label: '"分析一下"缺少具体分析维度' },
    { regex: /(好一点|更好|优化一下)/g, label: '"好一点"等模糊质量要求' },
    { regex: /(等等|之类的|什么的)/g, label: '使用"等等/之类的"等不精确描述' },
    { regex: /(怎么回事|为什么|怎么办)/g, weight: 0.3, label: '问题过于开放，缺少背景' },
  ];

  const HALLUCINATION_TRIGGERS = [
    { regex: /\bwhat will happen (in|to|with)\b/gi, label: '询问未来预测，可能引发幻觉' },
    { regex: /\bpredict\b/gi, label: '"predict"可能引发无根据推测' },
    { regex: /\bwhat (is|are) the best\b/gi, label: '"the best"表述主观且无上下文' },
    { regex: /\bcurrent (news|events|trend)\b/gi, label: '询问实时信息，模型可能编造' },
    // 中文
    { regex: /(预测|将会|未来|接下来)/g, label: '涉及未来预测，存在幻觉风险' },
    { regex: /(最新消息|最近新闻|今天发生了什么)/g, label: '询问实时信息，模型可能编造' },
    { regex: /(最好的|最强的|排名第一)/g, label: '"最好的"等主观绝对化表述' },
  ];

  const FORMAT_KEYWORDS = [
    'format', 'json', 'xml', 'markdown', 'table', 'csv',
    'bullet', 'list', 'numbered', 'step', 'paragraph',
    '格式', '表格', '列表', 'json格式', '步骤', '大纲', '分点'
  ];

  const ROLE_KEYWORDS = [
    'you are', 'you are a', 'act as', 'role', 'expert',
    '扮演', '你是', '你是一位', '作为', '专家', '请以'
  ];

  const EXAMPLE_KEYWORDS = [
    'for example', 'e\.g\.', 'example', 'sample',
    '例如', '比如', '示例如下', '样例', '举个例子'
  ];

  const CONTEXT_KEYWORDS = [
    'background', 'context', 'scenario', 'situation',
    '背景', '场景', '上下文', '情况', '前提'
  ];

  function countMatches(text, patterns) {
    let count = 0;
    for (const p of patterns) {
      const matches = text.match(p.regex);
      if (matches) count += matches.length * (p.weight || 1);
    }
    return count;
  }

  function hasAnyKeyword(text, keywords) {
    const lower = text.toLowerCase();
    return keywords.some(k => lower.includes(k.toLowerCase()));
  }

  Analyzer.analyze = function (text) {
    const issues = [];
    const suggestions = [];
    const rawText = text || '';
    const trimmed = rawText.trim();
    const lower = trimmed.toLowerCase();
    const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
    const charCount = trimmed.length;

    // 1. 模糊性检测
    const vagueMatches = countMatches(trimmed, VAGUE_PATTERNS);
    if (vagueMatches > 0) {
      issues.push({
        type: 'vagueness',
        severity: vagueMatches >= 2 ? 'high' : 'medium',
        title: '提示词过于模糊',
        detail: `检测到 ${Math.ceil(vagueMatches)} 处模糊表达。模糊的指令会导致AI输出不稳定、不聚焦。`
      });
      suggestions.push('使用具体、可执行的动词替换模糊表达（如将"帮我写"改为"请撰写一份包含以下要素的..."）');
    }

    // 2. 过短检测
    if (charCount < 20) {
      issues.push({
        type: 'too_short',
        severity: 'high',
        title: '提示词过短',
        detail: `仅 ${charCount} 个字符。过短的提示词通常缺少必要的上下文和约束条件。`
      });
      suggestions.push('补充目标、背景、输出格式和约束条件');
    } else if (charCount < 50 && !hasAnyKeyword(lower, CONTEXT_KEYWORDS)) {
      issues.push({
        type: 'missing_context',
        severity: 'medium',
        title: '缺少上下文',
        detail: '提示词较短且未提供背景信息，AI可能无法准确理解你的需求。'
      });
      suggestions.push('添加背景信息：你是谁、要解决什么问题、在什么场景下使用');
    }

    // 3. 缺少格式要求
    if (!hasAnyKeyword(lower, FORMAT_KEYWORDS) && wordCount > 5) {
      issues.push({
        type: 'no_format',
        severity: 'medium',
        title: '未指定输出格式',
        detail: '没有说明期望的输出格式，AI的回复可能不符合你的使用场景。'
      });
      suggestions.push('明确输出格式：JSON、表格、分步骤、Markdown、项目符号等');
    }

    // 4. 缺少角色设定
    if (!hasAnyKeyword(lower, ROLE_KEYWORDS) && wordCount > 10) {
      issues.push({
        type: 'no_role',
        severity: 'low',
        title: '未设定角色',
        detail: '没有为AI分配特定角色或专业领域，输出可能缺乏专业深度。'
      });
      suggestions.push('使用角色设定提升输出质量，例如："你是一位资深数据分析师..."');
    }

    // 5. 过度约束
    const dontMatches = trimmed.match(/\bdon'?t\b/gi) || [];
    const neverMatches = trimmed.match(/\bnever\b/gi) || [];
    const buyaoMatches = trimmed.match(/(不要|别|禁止)/g) || [];
    if (dontMatches.length + neverMatches.length + buyaoMatches.length > 3) {
      issues.push({
        type: 'over_constraints',
        severity: 'medium',
        title: '过度约束',
        detail: `使用了 ${dontMatches.length + neverMatches.length + buyaoMatches.length} 次否定约束，可能让AI过于保守或困惑。`
      });
      suggestions.push('将否定约束转为正向指令：不说"不要使用术语"，而说"请用通俗易懂的表达"');
    }

    // 6. 幻觉风险
    const hallucinationMatches = countMatches(trimmed, HALLUCINATION_TRIGGERS);
    if (hallucinationMatches > 0) {
      issues.push({
        type: 'hallucination_risk',
        severity: 'high',
        title: '幻觉风险',
        detail: '提示词可能诱导AI生成未经证实的内容或预测。'
      });
      suggestions.push('添加限定条件：要求AI基于已知信息回答、标注不确定性、引用来源或说明"如不了解请明确告知"');
    }

    // 7. 模式任务缺少示例
    const patternTaskSignals = /\b(classify|categorize|extract|summarize|translate|convert)\b/gi;
    const patternTaskCn = /(分类|提取|总结|翻译|转换|判断|识别)/g;
    if ((patternTaskSignals.test(trimmed) || patternTaskCn.test(trimmed)) && !hasAnyKeyword(lower, EXAMPLE_KEYWORDS) && wordCount > 15) {
      issues.push({
        type: 'no_examples',
        severity: 'low',
        title: '缺少示例（Few-Shot）',
        detail: '分类/提取/转换类任务缺少示例，输出格式可能不稳定。'
      });
      suggestions.push('添加1-3个输入-输出示例（Few-Shot），可显著提升格式一致性');
    }

    // 8. 矛盾检测
    const contradictionSignals = [
      { regex: /\bshort\b.*\bdetailed?\b|\bdetailed?\b.*\bshort\b/gi, label: '"short"与"detailed"矛盾' },
      { regex: /\bsimple\b.*\bcomprehensive\b|\bcomprehensive\b.*\bsimple\b/gi, label: '"simple"与"comprehensive"矛盾' },
      { regex: /\bquick\b.*\bthorough\b|\bthorough\b.*\bquick\b/gi, label: '"quick"与"thorough"矛盾' },
      // 中文矛盾
      { regex: /(简短).*?(详细)|(详细).*?(简短)/g, label: '"简短"与"详细"矛盾' },
      { regex: /(简单).*?(全面)|(全面).*?(简单)/g, label: '"简单"与"全面"矛盾' },
    ];
    for (const c of contradictionSignals) {
      if (c.regex.test(trimmed)) {
        issues.push({
          type: 'contradiction',
          severity: 'medium',
          title: '检测到矛盾要求',
          detail: c.label
        });
        suggestions.push('明确优先级：如果既要求简短又要求详细，请分阶段输出（先摘要再详述）');
        break;
      }
    }

    // 9. 提示词过长
    if (charCount > 2000) {
      issues.push({
        type: 'too_long',
        severity: 'low',
        title: '提示词较长',
        detail: `${charCount} 字符。注意上下文窗口消耗和核心指令可能被淹没。`
      });
      suggestions.push('将背景信息移入附件/文件引用，核心指令保持在开头');
    }

    // ===================== 技术建议 =====================

    // 推理/多步检测
    const reasoningSignals = /\b(why|how|explain|compare|evaluate|analyze|step|process)\b/gi;
    const reasoningCn = /(为什么|如何|解释|比较|评估|分析|步骤|流程)/g;
    const reasoningCount = (trimmed.match(reasoningSignals) || []).length + (trimmed.match(reasoningCn) || []).length;
    if (reasoningCount >= 2 && !lower.includes('step by step') && !lower.includes('step-by-step') && !/step \d/.test(lower) && !lower.includes('一步一步') && !lower.includes('分步')) {
      suggestions.push('这是一个多步推理任务，建议使用思维链（CoT）：添加"请一步一步思考"');
    }

    // 结构化输出检测
    if (hasAnyKeyword(lower, ['extract', 'list', 'fields', 'output', '提取', '字段', '输出'])) {
      suggestions.push('如果输出需要结构化解析，建议使用XML标签包裹不同部分，如<分析>...</分析>');
    }

    // 总结类缺少约束
    if (/\bsummarize\b/gi.test(trimmed) || /(总结|概括|归纳)/g.test(trimmed)) {
      if (!/\b(word|sentence|character|length|字|句|字数)\b/gi.test(lower)) {
        suggestions.push('总结类任务建议指定长度约束，如"用3个要点概括"或"200字以内"');
      }
    }

    return {
      issues,
      suggestions,
      stats: { charCount, wordCount, severityScore: computeSeverityScore(issues) }
    };
  };

  function computeSeverityScore(issues) {
    const weights = { high: 3, medium: 2, low: 1 };
    return issues.reduce((sum, i) => sum + (weights[i.severity] || 0), 0);
  }

  // 导出
  global.PromptAnalyzer = Analyzer;
})(typeof window !== 'undefined' ? window : this);
