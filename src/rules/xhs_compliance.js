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
   * Overlaps are resolved in scanText (earliest start, then longest phrase), not by list order.
   */
  const BUILTIN_RULES = [
    // Advertising Law Extreme Claims
    { id: 'adv_01', confidence: 'high', category: 'advertising_extreme', term: '全网最低价', pattern: /全网最低价?/g, replacement: '性价比很不错', reason: '《广告法》禁止使用绝对化价格承诺' },
    { id: 'adv_02', confidence: 'high', category: 'advertising_extreme', term: '全网第一', pattern: /全网第一/g, replacement: '很受欢迎', reason: '《广告法》禁止绝对化排名表述' },
    { id: 'adv_03', confidence: 'high', category: 'advertising_extreme', term: '销量冠军', pattern: /销量冠军/g, replacement: '热门口碑款', reason: '缺乏权威统计依据的冠军表述存在违规风险' },
    { id: 'adv_04', confidence: 'high', category: 'advertising_extreme', term: '史上最', pattern: /史上最[强好美便宜牛贵火佳]?/g, replacement: '近期表现很突出', reason: '极限词易触发平台限流与合规审核' },
    { id: 'adv_05', confidence: 'high', category: 'advertising_extreme', term: '国家级', pattern: /国家级/g, replacement: '专业标准', reason: '《广告法》禁止使用“国家级”等绝对化用语' },
    { id: 'adv_06', confidence: 'high', category: 'advertising_extreme', term: '世界级', pattern: /世界级/g, replacement: '高水准', reason: '《广告法》禁止使用“世界级”等绝对化用语' },
    { id: 'adv_07', confidence: 'low', category: 'advertising_extreme', term: '顶级', pattern: /顶级/g, replacement: '高阶', reason: '《广告法》禁止“顶级/极品”等绝对化形容' },
    { id: 'adv_08', confidence: 'low', category: 'advertising_extreme', term: '极致', pattern: /极致/g, replacement: '出色', reason: '极限形容词易被识别为夸大宣传' },
    { id: 'adv_09', confidence: 'low', category: 'advertising_extreme', term: '唯一', pattern: /唯一/g, replacement: '少见', reason: '《广告法》禁止无依据排他性表述' },
    { id: 'adv_10', confidence: 'low', category: 'advertising_extreme', term: '绝对', pattern: /绝对/g, replacement: '通常', reason: '《广告法》禁止“绝对”等绝对化承诺' },
    { id: 'adv_11', confidence: 'low', category: 'advertising_extreme', term: '永久', pattern: /永久/g, replacement: '长期', reason: '不可控的永久承诺存在虚假宣传风险' },
    { id: 'adv_12', confidence: 'low', category: 'advertising_extreme', term: '100%', pattern: /100%|百分百/g, replacement: '大概率', reason: '绝对化比例承诺容易触发审核拦截' },
    { id: 'adv_13', confidence: 'low', category: 'advertising_extreme', term: '第一', pattern: /(?<!周|礼拜|星期|初)第一(?![时间步天次批印眼反感口章集季期部篇个件条位轮站集届手])/g, replacement: '优选', reason: '“第一”属于典型《广告法》极限词（已排除“第一时间/第一步”等常见非广告用法）' },
    { id: 'adv_14', confidence: 'low', category: 'advertising_extreme', term: '最', pattern: /(?:最[好佳强美棒牛贵火快低高]|全网最)/g, replacement: '很出众', reason: '“最+形容词”属于《广告法》高频违禁极限词' },
    { id: 'adv_15', confidence: 'low', category: 'advertising_extreme', term: '天花板', pattern: /天花板/g, replacement: '宝藏级体验', reason: '平台审核常将“天花板”归为变相极限词' },

    // Medical & Cosmetic Efficacy Overclaims
    { id: 'med_01', confidence: 'high', category: 'medical_efficacy', term: '美白祛斑', pattern: /美白祛斑/g, replacement: '提亮肤色、改善暗沉', reason: '普通护肤品宣称“美白祛斑”需特证，易触发功效违规' },
    { id: 'med_02', confidence: 'high', category: 'medical_efficacy', term: '三天见效', pattern: /(?:三|3|七|7)天见效/g, replacement: '坚持用了一段时间，状态有改善', reason: '承诺具体天数见效属于典型功效夸大' },
    { id: 'med_03', confidence: 'high', category: 'medical_efficacy', term: '立竿见影', pattern: /立竿见影/g, replacement: '体验感比较直观', reason: '过度夸大即时效果易被限流' },
    { id: 'med_04', confidence: 'high', category: 'medical_efficacy', term: '彻底治愈', pattern: /彻底治愈|完全治愈/g, replacement: '帮助舒缓调理', reason: '非医疗器械/药品禁止使用“治愈”表述' },
    { id: 'med_05', confidence: 'high', category: 'medical_efficacy', term: '根治', pattern: /根治/g, replacement: '日常温和护理', reason: '普通种草笔记禁止承诺“根治”疾病或肌肤问题' },
    { id: 'med_06', confidence: 'high', category: 'medical_efficacy', term: '药效', pattern: /药效/g, replacement: '成分表现', reason: '普通化妆品或食品不得暗示具有药效' },
    { id: 'med_07', confidence: 'high', category: 'medical_efficacy', term: '消炎杀菌', pattern: /消炎杀菌|杀菌消炎/g, replacement: '清洁舒缓', reason: '普通日化品宣称“消炎杀菌”属医疗功效越界' },
    { id: 'med_08', confidence: 'low', category: 'medical_efficacy', term: '治疗', pattern: /治疗/g, replacement: '改善养护', reason: '非医疗内容禁用“治疗”字样' },
    { id: 'med_09', confidence: 'high', category: 'medical_efficacy', term: '防脱生发', pattern: /防脱生发/g, replacement: '强韧发丝护理', reason: '“防脱生发”需特殊用途化妆品资质' },
    { id: 'med_10', confidence: 'high', category: 'medical_efficacy', term: '医疗级', pattern: /医疗级|医用级/g, replacement: '高标准温和', reason: '普通产品禁用“医疗级”背书' },
    { id: 'med_11', confidence: 'high', category: 'medical_efficacy', term: '无副作用', pattern: /无副作用|零副作用/g, replacement: '配方相对温和', reason: '绝对安全性承诺违反广告与平台规范' },

    // Off-Platform Traffic Diversion
    { id: 'div_01', confidence: 'high', category: 'traffic_diversion', term: '扫码进群', pattern: /扫码进群|扫二维码进群/g, replacement: '欢迎在评论区交流心得', reason: '诱导扫码进群极易被判定为站外导流违规' },
    { id: 'div_02', confidence: 'high', category: 'traffic_diversion', term: '私信领', pattern: /私信领[取资料福利]?/g, replacement: '有疑问欢迎留言讨论', reason: '“私信领资料/福利”易触发导流风控' },
    { id: 'div_03', confidence: 'high', category: 'traffic_diversion', term: '加V/vx', pattern: /加\s*[vV微]\s*[xX信]?|[vV][xX]\s*[:：]?/g, replacement: '站内留言沟通', reason: '包含“加V/vx”等变体联系方式属于高危引流词' },
    { id: 'div_04', confidence: 'low', category: 'traffic_diversion', term: '微信号', pattern: /微信号?/g, replacement: '站内关注', reason: '直接出现微信相关字眼易被系统拦截' },
    { id: 'div_05', confidence: 'low', category: 'traffic_diversion', term: '企微/公众号', pattern: /企微|企业微信|公众号/g, replacement: '主页专栏', reason: '引导关注站外号易触发外链导流警告' },
    { id: 'div_06', confidence: 'low', category: 'traffic_diversion', term: '二维码', pattern: /二维码/g, replacement: '参考图', reason: '引导识别二维码属于常见站外导流风险' },
    { id: 'div_07', confidence: 'high', category: 'traffic_diversion', term: '主页联系方式', pattern: /主页(?:看|有)?联系方式|看简介加/g, replacement: '欢迎站内互动', reason: '引导跳转主页加好友属于高频风控表述' },
    { id: 'div_08', confidence: 'low', category: 'traffic_diversion', term: 'QQ/qq号', pattern: /[qQ]{2}号?|扣扣群/g, replacement: '站内交流', reason: '引导加 QQ 易触发导流判定' }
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

  const NEGATION_BEFORE = /(不要|不能|不可|不许|不准|别|勿|禁止|严禁|切勿|谨防|小心|拒绝|避免|没有|并非|不是|谨慎)[^，。！？!?\n]{0,4}$/;
  const OPEN_QUOTES = '「“"『‘';
  const CLOSE_QUOTES = '」”"』’';

  // Rule-specific contexts where the hit is usually a factual name/label rather than a claim.
  const FACTUAL_CONTEXTS = {
    adv_12: {
      after: /^\s*(纯)?(棉|羊毛|羊绒|蚕丝|真丝|桑蚕丝|涤纶|聚酯纤维|聚酯|亚麻|锦纶|氨纶|粘纤|粘胶|莫代尔|天丝|牛皮|羊皮|鹅绒|鸭绒|纯棉)/,
      note: '看起来是成分或含量标注，与吊牌一致通常可以保留'
    },
    div_04: { after: /^(支付|红包|转账|读书|输入法)/, note: '看起来是支付或功能名称，不是联系方式' },
    div_08: { after: /^(音乐|邮箱|空间|飞车|浏览器)/, note: '看起来是产品名称，不是联系方式' },
    med_08: { after: /^(仪|师)/, before: /(心理|物理|口腔|康复)$/, note: '看起来是职业或器械名称' }
  };

  function isInsideQuote(text, start, end) {
    const left = text.slice(Math.max(0, start - 40), start);
    const right = text.slice(end, end + 40);
    let open = -1;
    for (let i = left.length - 1; i >= 0; i -= 1) {
      const ch = left[i];
      if (CLOSE_QUOTES.includes(ch) && !OPEN_QUOTES.includes(ch)) return false;
      if (/[。！？!?\n]/.test(ch)) return false;
      if (OPEN_QUOTES.includes(ch)) {
        open = i;
        break;
      }
    }
    if (open < 0) return false;
    for (const ch of right) {
      if (/[。！？!?\n]/.test(ch)) return false;
      if (CLOSE_QUOTES.includes(ch)) return true;
    }
    return false;
  }

  function classifyContext(rule, text, start, end) {
    const before = text.slice(Math.max(0, start - 8), start);
    const after = text.slice(end, end + 8);
    const factual = FACTUAL_CONTEXTS[rule.id];
    if (factual && ((factual.after && factual.after.test(after)) || (factual.before && factual.before.test(before)))) {
      return { context: 'factual', note: factual.note };
    }
    if (NEGATION_BEFORE.test(before)) {
      return { context: 'negated', note: '处在否定或提醒语境里（如“不要…”），多半不用改，请自己判断' };
    }
    if (isInsideQuote(text, start, end)) {
      return { context: 'quoted', note: '处在引号里，像是引用或转述；如果是商家原话请注明出处，如果是你自己的承诺再考虑修改' };
    }
    return { context: 'normal', note: '' };
  }

  /**
   * Find phrases worth a second look. Read-only: the text is never rewritten.
   * All rules compete on equal terms: earliest start wins, then the longest phrase, then custom words.
   */
  function scanText(text, options) {
    const input = String(text || '');
    const opts = options || {};
    const customRules = parseCustomWordlist(opts.customWords).map((r) => ({ ...r, confidence: 'high', priority: 0 }));
    const builtin = BUILTIN_RULES.map((r) => ({ ...r, priority: 1 }));

    const candidates = [];
    for (const rule of [...customRules, ...builtin]) {
      const flags = rule.pattern.flags.includes('g') ? rule.pattern.flags : rule.pattern.flags + 'g';
      const regex = new RegExp(rule.pattern.source, flags);
      let m;
      while ((m = regex.exec(input)) !== null) {
        if (!m[0]) {
          regex.lastIndex += 1;
          continue;
        }
        candidates.push({ rule, start: m.index, end: m.index + m[0].length, text: m[0] });
      }
    }
    candidates.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || a.rule.priority - b.rule.priority);

    const rawMatches = [];
    let cursor = 0;
    for (const c of candidates) {
      if (c.start < cursor) continue;
      cursor = c.end;
      const { context, note } = classifyContext(c.rule, input, c.start, c.end);
      const confidence = context === 'normal' ? c.rule.confidence || 'low' : 'low';
      rawMatches.push({
        ruleId: c.rule.id,
        category: c.rule.category,
        term: c.rule.term,
        matchedText: c.text,
        index: c.start,
        length: c.end - c.start,
        snippet: buildSnippet(input, c.start, c.end - c.start),
        confidence,
        context,
        note,
        // Reference wording is only offered for plain, high-confidence hits; never applied automatically.
        suggestion: confidence === 'high' && context === 'normal' ? c.rule.replacement : null,
        reason: c.rule.reason
      });
    }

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
        if (match.confidence === 'high') rawScore += CATEGORIES[match.category].weight;
      }
    }
    const score = Math.min(100, Math.max(0, rawScore));
    const { riskLevel, riskLabel } = getRiskMeta(score);

    return {
      score,
      riskLevel,
      riskLabel,
      totalMatches: rawMatches.length,
      highCount: rawMatches.filter((m) => m.confidence === 'high').length,
      lowCount: rawMatches.filter((m) => m.confidence === 'low').length,
      categories: grouped,
      matches: rawMatches
    };
  }

  /** Check title and body separately so hits, copy and positions never mix the two fields. */
  function checkFields(fields, options) {
    const f = fields || {};
    const title = scanText(f.title || '', options);
    const body = scanText(f.body || '', options);
    return {
      title,
      body,
      total: title.totalMatches + body.totalMatches,
      high: title.highCount + body.highCount,
      low: title.lowCount + body.lowCount
    };
  }

  return {
    CATEGORIES,
    BUILTIN_RULES,
    parseCustomWordlist,
    scanText,
    checkFields
  };
});
