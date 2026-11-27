(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.XHSCompliance = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CATEGORIES = {
    advertising_extreme: {
      key: 'advertising_extreme',
      label: '广告法极限词',
      severity: 'high',
      weight: 22
    },
    medical_efficacy: {
      key: 'medical_efficacy',
      label: '医疗与功效夸大',
      severity: 'high',
      weight: 24
    },
    traffic_diversion: {
      key: 'traffic_diversion',
      label: '站外引流风险',
      severity: 'medium',
      weight: 20
    },
    custom: {
      key: 'custom',
      label: '自定义敏感词',
      severity: 'medium',
      weight: 16
    }
  };

  /**
   * Built-in compliance rules for Xiaohongshu content.
   * Ordered from longer/more specific phrases to shorter ones to avoid partial overlap.
   */
  const BUILTIN_RULES = [
    // Advertising Law Extreme Claims
    { id: 'adv_01', category: 'advertising_extreme', term: '全网最低价', pattern: /全网最低价?/g, replacement: '性价比很不错', reason: '《广告法》禁止使用绝对化价格承诺' },
    { id: 'adv_02', category: 'advertising_extreme', term: '全网第一', pattern: /全网第一/g, replacement: '很受欢迎', reason: '《广告法》禁止绝对化排名表述' },
    { id: 'adv_03', category: 'advertising_extreme', term: '销量冠军', pattern: /销量冠军/g, replacement: '热门口碑款', reason: '缺乏权威统计依据的冠军表述存在违规风险' },
    { id: 'adv_04', category: 'advertising_extreme', term: '史上最', pattern: /史上最[强好美便宜牛贵火佳]?/g, replacement: '近期表现很突出', reason: '极限词易触发平台限流与合规审核' },
    { id: 'adv_05', category: 'advertising_extreme', term: '国家级', pattern: /国家级/g, replacement: '专业标准', reason: '《广告法》禁止使用“国家级”等绝对化用语' },
    { id: 'adv_06', category: 'advertising_extreme', term: '世界级', pattern: /世界级/g, replacement: '高水准', reason: '《广告法》禁止使用“世界级”等绝对化用语' },
    { id: 'adv_07', category: 'advertising_extreme', term: '顶级', pattern: /顶级/g, replacement: '高阶', reason: '《广告法》禁止“顶级/极品”等绝对化形容' },
    { id: 'adv_08', category: 'advertising_extreme', term: '极致', pattern: /极致/g, replacement: '出色', reason: '极限形容词易被识别为夸大宣传' },
    { id: 'adv_09', category: 'advertising_extreme', term: '唯一', pattern: /唯一/g, replacement: '少见', reason: '《广告法》禁止无依据排他性表述' },
    { id: 'adv_10', category: 'advertising_extreme', term: '绝对', pattern: /绝对/g, replacement: '通常', reason: '《广告法》禁止“绝对”等绝对化承诺' },
    { id: 'adv_11', category: 'advertising_extreme', term: '永久', pattern: /永久/g, replacement: '长期', reason: '不可控的永久承诺存在虚假宣传风险' },
    { id: 'adv_12', category: 'advertising_extreme', term: '100%', pattern: /100%|百分百/g, replacement: '大概率', reason: '绝对化比例承诺容易触发审核拦截' },
    { id: 'adv_13', category: 'advertising_extreme', term: '第一', pattern: /(?<!周|礼拜|星期|第1次|初)第一(?![时间步天次批])/g, replacement: '优选', reason: '“第一”属于典型《广告法》极限词（已排除“第一时间/第一步”等常见非广告用法）' },
    { id: 'adv_14', category: 'advertising_extreme', term: '最', pattern: /(?:最[好佳强美棒牛贵火快低高]|全网最)/g, replacement: '很出众', reason: '“最+形容词”属于《广告法》高频违禁极限词' },
    { id: 'adv_15', category: 'advertising_extreme', term: '天花板', pattern: /天花板/g, replacement: '宝藏级体验', reason: '平台审核常将“天花板”归为变相极限词' },

    // Medical & Cosmetic Efficacy Overclaims
    { id: 'med_01', category: 'medical_efficacy', term: '美白祛斑', pattern: /美白祛斑/g, replacement: '提亮肤色、改善暗沉', reason: '普通护肤品宣称“美白祛斑”需特证，易触发功效违规' },
    { id: 'med_02', category: 'medical_efficacy', term: '三天见效', pattern: /(?:三|3|七|7)天见效/g, replacement: '坚持使用更显状态', reason: '承诺具体天数见效属于典型功效夸大' },
    { id: 'med_03', category: 'medical_efficacy', term: '立竿见影', pattern: /立竿见影/g, replacement: '体验感比较直观', reason: '过度夸大即时效果易被限流' },
    { id: 'med_04', category: 'medical_efficacy', term: '彻底治愈', pattern: /彻底治愈|完全治愈/g, replacement: '帮助舒缓调理', reason: '非医疗器械/药品禁止使用“治愈”表述' },
    { id: 'med_05', category: 'medical_efficacy', term: '根治', pattern: /根治/g, replacement: '日常温和护理', reason: '普通种草笔记禁止承诺“根治”疾病或肌肤问题' },
    { id: 'med_06', category: 'medical_efficacy', term: '药效', pattern: /药效/g, replacement: '成分表现', reason: '普通化妆品或食品不得暗示具有药效' },
    { id: 'med_07', category: 'medical_efficacy', term: '消炎杀菌', pattern: /消炎杀菌|杀菌消炎/g, replacement: '清洁舒缓', reason: '普通日化品宣称“消炎杀菌”属医疗功效越界' },
    { id: 'med_08', category: 'medical_efficacy', term: '治疗', pattern: /治疗/g, replacement: '改善养护', reason: '非医疗内容禁用“治疗”字样' },
    { id: 'med_09', category: 'medical_efficacy', term: '防脱生发', pattern: /防脱生发/g, replacement: '强韧发丝护理', reason: '“防脱生发”需特殊用途化妆品资质' },
    { id: 'med_10', category: 'medical_efficacy', term: '医疗级', pattern: /医疗级|医用级/g, replacement: '高标准温和', reason: '普通产品禁用“医疗级”背书' },
    { id: 'med_11', category: 'medical_efficacy', term: '无副作用', pattern: /无副作用|零副作用/g, replacement: '配方相对温和', reason: '绝对安全性承诺违反广告与平台规范' },

    // Off-Platform Traffic Diversion
    { id: 'div_01', category: 'traffic_diversion', term: '扫码进群', pattern: /扫码进群|扫二维码进群/g, replacement: '欢迎在评论区交流心得', reason: '诱导扫码进群极易被判定为站外导流违规' },
    { id: 'div_02', category: 'traffic_diversion', term: '私信领', pattern: /私信领[取资料福利]?/g, replacement: '有疑问欢迎留言讨论', reason: '“私信领资料/福利”易触发导流风控' },
    { id: 'div_03', category: 'traffic_diversion', term: '加V/vx', pattern: /加\s*[vV微]\s*[xX信]?|[vV][xX]\s*[:：]?/g, replacement: '站内留言沟通', reason: '包含“加V/vx”等变体联系方式属于高危引流词' },
    { id: 'div_04', category: 'traffic_diversion', term: '微信号', pattern: /微信号?/g, replacement: '站内关注', reason: '直接出现微信相关字眼易被系统拦截' },
    { id: 'div_05', category: 'traffic_diversion', term: '企微/公众号', pattern: /企微|企业微信|公众号/g, replacement: '主页专栏', reason: '引导关注站外号易触发外链导流警告' },
    { id: 'div_06', category: 'traffic_diversion', term: '二维码', pattern: /二维码/g, replacement: '参考图', reason: '引导识别二维码属于常见站外导流风险' },
    { id: 'div_07', category: 'traffic_diversion', term: '主页联系方式', pattern: /主页(?:看|有)?联系方式|看简介加/g, replacement: '欢迎站内互动', reason: '引导跳转主页加好友属于高频风控表述' },
    { id: 'div_08', category: 'traffic_diversion', term: 'QQ/qq号', pattern: /[qQ]{2}号?|扣扣群/g, replacement: '站内交流', reason: '引导加 QQ 易触发导流判定' }
  ];

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Parse user custom rules from string or array.
   * Supports lines like `敏感词` or `敏感词=>替换词`.
   */
  function parseCustomWordlist(customInput) {
    if (!customInput) return [];
    const rawItems = Array.isArray(customInput)
      ? customInput
      : String(customInput).split(/[\n,，;；]+/);

    const rules = [];
    const seen = new Set();

    rawItems.forEach((item, idx) => {
      const cleaned = String(item || '').trim();
      if (!cleaned) return;
      const parts = cleaned.split(/=>|->/);
      const term = parts[0].trim();
      if (!term || seen.has(term)) return;
      seen.add(term);
      const replacement = parts[1] ? parts[1].trim() : '【已合规调整】';
      rules.push({
        id: `custom_${idx + 1}`,
        category: 'custom',
        term,
        pattern: new RegExp(escapeRegExp(term), 'gi'),
        replacement,
        reason: '命中用户自定义词库规则'
      });
    });

    return rules;
  }

  function buildSnippet(text, index, length) {
    const start = Math.max(0, index - 12);
    const end = Math.min(text.length, index + length + 12);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < text.length ? '…' : '';
    return prefix + text.slice(start, end).replace(/\s+/g, ' ') + suffix;
  }

  function rangesOverlap(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
  }

  function getRiskMeta(score) {
    if (score === 0) {
      return { riskLevel: 'safe', riskLabel: '安全通过' };
    }
    if (score < 30) {
      return { riskLevel: 'low', riskLabel: '低风险' };
    }
    if (score < 70) {
      return { riskLevel: 'medium', riskLabel: '中风险' };
    }
    return { riskLevel: 'high', riskLabel: '高风险' };
  }

  /**
   * Scan text for compliance risks and generate compliant rewrite output.
   */
  function scanText(text, options) {
    const input = String(text || '');
    const opts = options || {};
    const customRules = parseCustomWordlist(opts.customWords);
    // Custom rules run alongside built-in rules; longer phrases take precedence via sorted matching.
    const allRules = [...customRules, ...BUILTIN_RULES];

    const occupiedRanges = [];
    const rawMatches = [];

    for (const rule of allRules) {
      const regex = new RegExp(rule.pattern.source, rule.pattern.flags.includes('g') ? rule.pattern.flags : rule.pattern.flags + 'g');
      let m;
      while ((m = regex.exec(input)) !== null) {
        if (!m[0]) {
          regex.lastIndex += 1;
          continue;
        }
        const start = m.index;
        const end = start + m[0].length;
        const overlaps = occupiedRanges.some(([os, oe]) => rangesOverlap(start, end, os, oe));
        if (overlaps) continue;

        occupiedRanges.push([start, end]);
        rawMatches.push({
          ruleId: rule.id,
          category: rule.category,
          term: rule.term,
          matchedText: m[0],
          index: start,
          length: m[0].length,
          snippet: buildSnippet(input, start, m[0].length),
          suggestion: rule.replacement,
          reason: rule.reason
        });
      }
    }

    rawMatches.sort((a, b) => a.index - b.index);

    const grouped = {};
    for (const key of Object.keys(CATEGORIES)) {
      grouped[key] = {
        key,
        label: CATEGORIES[key].label,
        severity: CATEGORIES[key].severity,
        count: 0,
        matches: []
      };
    }

    let rawScore = 0;
    for (const match of rawMatches) {
      const cat = grouped[match.category];
      if (cat) {
        cat.count += 1;
        cat.matches.push(match);
        rawScore += CATEGORIES[match.category].weight;
      }
    }

    // Clamp risk score cleanly between 0 and 100
    const score = Math.min(100, Math.max(0, rawScore));
    const { riskLevel, riskLabel } = getRiskMeta(score);

    // Apply compliant replacements from right to left to preserve indices
    let rewrittenText = input;
    const replacements = [];
    for (let i = rawMatches.length - 1; i >= 0; i -= 1) {
      const m = rawMatches[i];
      rewrittenText =
        rewrittenText.slice(0, m.index) +
        m.suggestion +
        rewrittenText.slice(m.index + m.length);
      replacements.unshift({
        original: m.matchedText,
        replacement: m.suggestion,
        category: m.category,
        reason: m.reason
      });
    }

    return {
      score,
      riskLevel,
      riskLabel,
      totalMatches: rawMatches.length,
      categories: grouped,
      matches: rawMatches,
      rewrittenText,
      replacements
    };
  }

  function rewriteText(text, options) {
    const originalText = String(text || '');
    const result = scanText(originalText, options);
    return {
      originalText,
      rewrittenText: result.rewrittenText,
      appliedCount: result.replacements.length,
      changes: result.replacements,
      beforeScore: result.score,
      afterScore: scanText(result.rewrittenText, options).score
    };
  }

  return {
    CATEGORIES,
    BUILTIN_RULES,
    parseCustomWordlist,
    scanText,
    rewriteText
  };
});
