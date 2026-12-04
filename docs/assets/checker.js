/* Local editorial guidance. Source labels describe the basis for a check, never a platform verdict. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XHSRulebook = factory();
})(globalThis, function () {
  'use strict';

  const CATEGORIES = {
    advertising_extreme: { label: '绝对化与比较', severity: 'high', weight: 22 },
    medical_efficacy: { label: '功效与安全承诺', severity: 'high', weight: 24 },
    traffic_diversion: { label: '联系与交易去向', severity: 'medium', weight: 20 },
    brand_relation: { label: '品牌与商品身份', severity: 'medium', weight: 16 },
    disclosure: { label: '商业关系与广告标识', severity: 'medium', weight: 16 },
    education: { label: '教育培训承诺', severity: 'high', weight: 22 },
    investment: { label: '招商与投资回报', severity: 'high', weight: 22 },
    review_incentive: { label: '订单评价与利益激励', severity: 'high', weight: 20 },
    custom: { label: '我的词条', severity: 'medium', weight: 16 }
  };
  for (const [key, value] of Object.entries(CATEGORIES)) value.key = key;

  const absolute = '市场监管总局《广告绝对化用语执法指南》第二、五、六项';
  const accuracy = '《广告法》第四、八、二十八条';
  const medical = '《广告法》第十六、十七条；《化妆品监督管理条例》第二十二、四十三条';
  const trade = '小红书电商学习中心 · 交易导流规则';
  const relation = '《反不正当竞争法》第七条；《广告法》第八条';
  const disclosure = '《互联网广告管理办法》第九条；小红书蒲公英内容合作规范';

  // Scope evidence comes from the surrounding copy. Keep ambiguous words such as 包过
  // out of ordinary cooking or gaming notes even if the title mentions a class.
  const SCOPES = {
    ordinaryFood: {
      subject: /普通食品|固体饮料|杂粮粉|蜂蜜|羊奶粉|驼奶粉|益生菌饮品|果蔬汁|酵素饮料|代餐粉|谷物粉/,
      excludeLocal: /(?:门诊|复诊|用药|药师|处方|医生(?:给我|调整|开了|开具))[^。！？\n]{0,24}(?:降血[糖压脂]|软化血管)|降血[糖压脂]的?药(?:物|片|剂|。|$)/
    },
    childCosmetic: {
      subject: /(?:儿童|婴幼儿|婴儿|宝宝|小孩|孩子)(?:用的?|专用|用)?(?:化妆品|护肤|润肤乳|润肤霜|面霜|护手霜|防晒霜|唇膏|沐浴露)/,
      excludeLocal: /食品级(?:不锈钢|硅胶|玻璃|塑料|吸管|容器|瓶盖|包装)|可食用(?:的)?(?:花瓣|香料|鲜花|食材|蘑菇)/
    },
    visionService: {
      subject: /护眼(?:仪|灯|贴)|视力(?:矫正|训练|服务|恢复仪)|视训(?:课|班|中心)|近视(?:防控产品|矫正机构|训练营)|眼部按摩仪/,
      excludeLocal: /验光(?:后|时)|(?:眼科|医院|门诊|复查).*(?:医生|验光)|医生(?:说我|让我|给我)/
    },
    training: {
      subject: /培训|辅导|冲刺班|暑期班|面试班|集训|考证|考研|公考|国考|考试|备考|招生|报名|录取班|教资|资格证|四级|六级|四六级|联考/,
      ambiguous: /包过|一次通关/,
      distinctive: /签约保过|保录取|拿证|取证|高分进面/,
      unrelated: /游戏|关卡|副本|打怪|饺子|馄饨|烧卖|包子|粽子|书皮|快递/
    },
    returns: {
      subject: /投资|理财|基金|认购|跟投|投顾|招商|加盟|入股|本金|回报率|年化|金融产品/,
      ambiguous: /稳赚不赔/,
      distinctive: /保本保收益|保本无风险|保证年化收益/,
      unrelated: /游戏|桌游|牌局|关卡|打牌/
    },
    courseStaff: {
      subject: /师资(?:简介|介绍|阵容)|(?:本班|本机构|本课程|开班|培训班|辅导班|招生|报名)|主讲|授课|讲师团队/
    },
    testimonial: {
      subject: /招生|(?:春季班|秋季班|暑期班|新班|冲刺班|培训班|公考班|本期课程)(?:正在|开放)?报名|本班课程|本机构|我们(?:的)?(?:课程|培训班)|培训机构[ ·｜|]*学员分享/,
      attribution: /(?:学员|家长)(?:们|给我们|发来)?(?:报喜|战报|反馈|来信|分享|喜报|发来消息)|(?:学员|家长)(?:的)?(?:成绩单|录取通知|喜讯)|(?:我们(?:的)?|本班|往届)(?:一位)?学员/,
      personalTopic: /(?:学员|学生)(?:自己|本人|个人)(?:的|分享|备考)|我的备考(?:日记|记录)/,
      ambiguous: /上岸/,
      unrelated: /游泳|快艇|划船|坐船|码头|救生|潜水|靠岸|海风/
    }
  };

  // Each check pairs a reason with an edit the author can make without inventing experience.
  const guides = {
    price: ['advertising_extreme', absolute, '这句把价格与整个市场相比，读者看不到比较的范围和时间。', '有价格记录时，写成「我在［日期／渠道］看到的到手价是［金额］」，并说明用券条件。'],
    rank: ['advertising_extreme', absolute, '这个名次容易被理解为涵盖整个市场。', '有榜单就补上来源、统计时间和品类范围。没有排名依据时，写商品的具体特点。'],
    best: ['advertising_extreme', absolute, '这句把商品或效果排在首位，比较对象和指标没有说清。', '有实测可写「在我比较的［几款］里，［指标］分别是［记录］」。只试了一款，就写实际观察到的表现。'],
    opinion: ['advertising_extreme', absolute, '这里用了最高程度的形容。要看它说的是个人偏好，还是商品优于同类。', '个人感受可写「我觉得不错」，再补一个具体原因；商品排名需要比较范围和依据。'],
    promise: ['advertising_extreme', accuracy, '这个说法可能被读成对所有人或所有情形的承诺。', '写清适用对象、条件和期限，删去没有依据的保证。'],
    credentials: ['advertising_extreme', absolute, '这里借等级或称号说明品质，读者需要知道它具体指什么。', '确有认定时写证书全名、授予对象和机构，按证书适用范围表述。'],
    efficacy: ['medical_efficacy', medical, '这句把使用时长和确定的效果连在了一起。', '删去无法证实的见效期限。体验分享可以记录实际使用时长、肤感；涉及功效时核对产品公开依据。'],
    slimming: ['medical_efficacy', accuracy, '这句把固定时长与具体减重数字绑定，读者可能把个别变化当作普遍效果。', '去掉保证减重的天数和斤数。若记录个人变化，写清观察时间和条件，避免把结果直接归因于商品。'],
    hair: ['medical_efficacy', '《化妆品监督管理条例》第十六、四十三条；北京市化妆品广告发布指引', '防脱发和生发是两种不同宣称。化妆品涉及防脱发需核对注册范围，生发涉及医疗作用。', '核对注册信息中实际允许的功效，删除化妆品广告中的生发承诺。'],
    treatment: ['medical_efficacy', medical, '这句涉及治疗或医疗作用。可宣称的范围取决于产品类别和获准用途。', '先核对产品类别及说明书。普通化妆品去掉治疗承诺，只写有依据的用途或实际肤感。'],
    cosmetic: ['medical_efficacy', medical, '这里涉及化妆品功效，需和该产品的注册、备案及功效依据相符。', '按产品公开的功效和适用条件写；缺少依据时，可保留质地、气味等实际观察。'],
    safe: ['medical_efficacy', medical, '「零风险」一类表述给出了笼统的安全保证。', '删去普遍保证，按产品说明列出适用人群和使用注意事项。'],
    contact: ['traffic_diversion', trade, '这句邀请读者扫码、交换联系方式或领取链接，交易去向需要核对。', '核对读者会被带到哪里。涉及交易时，写清平台认可的商品卡或店铺入口。'],
    destination: ['traffic_diversion', trade, '这句把购买动作指向其他交易渠道。', '如在小红书带货，使用获准的站内商品卡或店铺入口；只分享购买经历时写清是自己的订单。'],
    resource: ['traffic_diversion', trade, '这句引导读者到外部获取资料。技术分享和引导站外成交需要分别判断。', '说明资料的用途，并核对是否伴随收款、加联系方式或下单。'],
    brand: ['brand_relation', relation, '这种叫法把商品与另一品牌联系起来，读者可能误会谁生产、谁销售，或是否联名。', '按商品页写实际品牌和品名。若只是类比，直接描述相似的具体特点；涉及授权或联名时核对双方资料。'],
    nickname: ['brand_relation', relation, '这里给商品起了一个类比名称。读者可能把外号理解为实际品牌或合作关系。', '先写商品的实际品牌和品名。如果保留这个比喻，说明具体相似之处和外号的来历。'],
    endorsement: ['brand_relation', relation, '这里声称存在官方授权、指定或联名关系。', '核对授权方、具体商品及有效范围。只在有资料支持时保留该称谓。'],
    ad: ['disclosure', disclosure, '文中出现合作或推销线索，请核对实际合作关系与发布页的标识。', '按实际情况说明付费、赠样或佣金关系，并核对平台合作标识。'],
    training: ['education', '《广告法》第二十四条第一项', '读者可能把这句理解为报名就能通过考试、取得资格或达到培训效果。', '去掉对考试或录取结果的保证。可以写实际提供的课时、练习、反馈方式和适用基础。', 'training'],
    trainingRate: ['education', '《广告法》第二十四条第一项、第二十八条', '百分之百的录取或通过率，容易让读者理解为对下一位报名者的保证。', '如引用历史数据，写清届次、实际参考人数和数据来源，并删去对未来成绩的保证。', 'training'],
    courseStaff: ['education', '《广告法》第二十四条第二项', '在师资或招生介绍里写命题、阅卷身份，可能暗示与考试有关的人员参与培训。', '核对这段师资介绍的用途。招生广告可写实际教授的科目和课程安排，删去暗示参与命题或阅卷的背书。', 'courseStaff'],
    testimonial: ['education', '《广告法》第二十四条第三项', '招生或机构介绍中出现了学员、家长的报喜或成绩。这段话可能在用受益者的经历为课程作证明。', '核对发布者和引用目的。招生广告可介绍课程内容、练习与反馈方式，去掉用个别学员成绩作推荐的部分。', 'testimonial'],
    foodTherapy: ['medical_efficacy', '《食品安全法》第七十三条 · 北京市市场监管局普通食品宣传提示', '这段把普通食品同降指标、治病或替代用药联系在一起。', '核对商品类别。介绍普通食品时，可以写配料、口味或食用方法，删去疾病或替代药物的功效承诺。', 'ordinaryFood'],
    edibleCosmetic: ['medical_efficacy', '《儿童化妆品监督管理规定》第十三条 · 北京市化妆品广告发布指引', '儿童护肤品的食用性表述可能让家长误以为孩子可以吃。', '核对商品用途和标签，用实际适用部位、使用方法说明产品，去掉暗示可以食用的写法。', 'childCosmetic'],
    visionPromise: ['medical_efficacy', '教育部等三部门《关于进一步规范校园视力检测与近视防控相关服务工作的通知》', '产品或视力服务使用了逆转近视或降低度数的宣传表述。', '核对实际提供的服务和产品获准用途，移除对治愈近视或降低度数的承诺。', 'visionService'],
    rewardedReview: ['review_incentive', '小红书电商学习中心 · 订单评价规则（1077）', '这里把现金、红包、优惠券或免单同给好评联系在一起。', '去掉给好评才能获得的奖励。邀请买家按实际体验评价，福利活动另写真实领取条件。'],
    returns: ['investment', '《广告法》第二十五条第一项', '招商或理财介绍把未来收益或本金说成了确定结果。', '删除保本和收益保证。说明费用、收益测算的假设和可能损失，由读者核对项目材料。', 'returns']
  };

  const storeRanking = {
    when: [/本店|店内|自家|店铺内|自营店/, /(?:19|20)\d\d年|本月|上月|今年|本周|去年/],
    exceptHit: /全网|行业|全球|全平台|全国/,
    reason: '原句给出了店铺和时间范围，可以按该范围核对排名。',
    suggestion: '保留对应期间的订单统计或榜单，核对商品品类、统计口径和名次。'
  };
  const pastClass = {
    when: [/(?:19|20)\d\d年|上届|上一届|去年|上学期/, /(?:\d+|[一二两三四五六七八九十百]+)(?:名|人|位)/],
    reason: '原句写明了往届和人数，可核实统计对象、分母与数据出处。'
  };

  function rule(id, guide, term, pattern, confidence = 'high', qualification) {
    const [category, basis, reason, suggestion, scope] = guides[guide];
    return { id, category, basis, term, pattern, confidence, reason, suggestion, scope, qualification };
  }

  const productKinds = '保温杯|收纳包|磨豆机|咖啡豆|咖啡|水杯|水壶|滤杯|键盘|耳机|相机|护肤|收纳|彩妆|护发|家电|家居|文具|包包|手机|数码|运动|食品|汽车|腕表|手表|香水|口红';
  // An explicit naming verb can introduce a new product category. Keep the
  // match itself on the category and name so its original range is selectable.
  const namingVerb = '被称为|被称作|称为|称作|号称|堪称|叫作|叫|戏称|人称|誉为|是';
  const categoryCharacter = '(?:(?!' + namingVerb + '|这|那|的|被)\\p{Script=Han})';
  const comparisonCategory = '(?:' + productKinds + '|(?<=^|[\\s，,。：“「【]|' + namingVerb + ')' + categoryCharacter + '{1,8})';
  const namedBrands = '爱马仕|香奈儿|劳力士|法拉利|保时捷|戴森|茅台|迪奥|路易威登|徕卡|Herm[eè]s\\b|Chanel\\b|Leica\\b|LV\\b';
  const comparisonPrefix = '(?:(?:京东|淘宝|天猫|拼多多|闲鱼|小红书)(?:上|店里|平台上)?(?:的|版)|' + comparisonCategory + '(?:界|圈|品类|系列|行业)(?:里|中)?的?|平价版|平替版|堪称|号称)';
  const unknownName = '(?:「[^「」。！？\\n]{2,16}」|“[^“”。！？\\n]{2,16}”|【[^【】。！？\\n]{2,16}】|[A-Z][A-Za-z0-9-]{2,25}(?![A-Za-z0-9-])|[\\p{Script=Han}]{2,6}?(?:工坊|工房|工作室|制作所|製作所))';
  const BUILTIN_RULES = [
    rule('adv_01', 'price', '跨市场比价', /(?:全网|全平台|全行业|全市场|史上|历史)(?:价格)?最(?:低价?|便宜)/g),
    rule('adv_02', 'rank', '跨市场排名', /(?:全网|全国|全球|行业|全平台)(?:销量|销售额|口碑|人气)?(?:排名)?(?:第一(?:名)?|冠军|no\.\s*1\b)/gi, 'high', storeRanking),
    rule('adv_03', 'rank', '销量排名', /(?:销量|销售额|人气|口碑)(?:排名|排行)?(?:第一(?:名)?|冠军|榜首|no\.\s*1\b)/gi, 'high', storeRanking),
    rule('adv_market', 'rank', '市场首位或排他声称', /(?:全网|全国|行业|全球|全平台)(?:首家|唯一(?:一家)?|首创|独家)|(?:行业|全国|全球|全网)(?:销量)?TOP\s*1(?!\d)/gi),
    rule('adv_warranty', 'promise', '无条件保证', /(?:保证|承诺|一定)(?:对所有人)?(?:见效|有效|能治好)|(?:永不|保证不|绝不)反弹/g),
    rule('adv_04', 'best', '最高评价', /(?:史上|全网|全行业|全平台|全球|世界)最(?:好[用吃看玩听喝]?|佳|强|美|棒|值得买|划算|火|快|高(?:级)?)/g),
    rule('adv_05', 'credentials', '国家级', /国家级/g),
    rule('adv_06', 'credentials', '世界级', /世界级/g, 'low'),
    rule('adv_07', 'opinion', '顶级', /顶[级尖]/g, 'low'),
    rule('adv_08', 'opinion', '极致', /极致/g, 'low'),
    rule('adv_09', 'promise', '唯一', /唯一(?:选择)?/g, 'low'),
    rule('adv_10', 'promise', '绝对', /绝对/g, 'low'),
    rule('adv_11', 'promise', '永久', /永久|终身有效/g, 'low'),
    rule('adv_12', 'promise', '比例承诺', /(?:100\s*%|百分(?:之百|百))(?:(?:保证)?(?:有效|见效|成功|安全|不反弹|无效退款|正品))?/g, 'low'),
    rule('adv_13', 'rank', '第一', /第一(?![时间步天次批印眼反感口章集季期部篇个件条位轮站届手课页年周月层段排组遍款版单趟回碗杯顿晚场套双台支瓶盒把张家笔颗])(?:名)?/g, 'low', storeRanking),
    rule('adv_14', 'opinion', '最高程度形容', /最(?:有效|安全|舒服|方便|省钱|耐用|专业|先进|不错了?|好(?:用了?|[吃看玩听喝了的])?|佳|强|美|棒|贵|火|快|低|高(?:级)?|便宜|划算|值得买)/g, 'low'),
    rule('adv_15', 'opinion', '天花板', /天花板/g, 'low'),
    rule('adv_result', 'best', '效果或性能排名', /(?:使用效果|保湿效果|清洁效果|效果|疗效|功效|性能|品质|质量|性价比|口碑|续航|吸水性|安全性|耐用性|保湿力)(?:是|属|算)?(?:全网|同类中?|行业内?)?最(?:好[吃看玩听喝]?|佳|强|高|长)|最(?:好|佳|强)的?(?:效果|疗效|功效|品质|性能)|(?:没有|找不到)比(?:它|这款)(?:效果)?更好的?/g),
    rule('med_01', 'cosmetic', '祛斑美白', /美白祛斑|祛斑美白/g),
    rule('med_02', 'efficacy', '限期见效', /(?:[0-9]{1,3}|[一二两三四五六七八九十百半]{1,4})\s*(?:个?小时|分钟|天|周|个?月|次)(?:内|就|即|可|即可|就能|保证)?(?:见效|起效|祛斑)/g),
    rule('med_weight', 'slimming', '限期减重', /(?:[0-9]{1,3}|[一二两三四五六七八九十半]{1,4})\s*(?:天|周|个?月)(?:内|就|可|保证)?(?:减重|暴瘦|瘦|减)[0-9一二两三四五六七八九十]+(?:斤|公斤|千克)/g),
    rule('med_03', 'efficacy', '即时效果', /立竿见影|立即见效|即刻见效/g),
    rule('med_04', 'treatment', '治愈', /彻底治愈|完全治愈|包治百病/g),
    rule('med_05', 'treatment', '根治', /根治/g),
    rule('med_06', 'treatment', '药效', /药效/g, 'low'),
    rule('med_07', 'treatment', '消炎杀菌', /消炎杀菌|杀菌消炎/g),
    rule('med_08', 'treatment', '治疗', /治疗/g, 'low'),
    rule('med_claim', 'treatment', '疾病预防或治疗宣称', /(?:有效)?(?:预防|防治|治疗|缓解)(?:儿童|青少年|老年人)?(?:近视|湿疹|痤疮|皮炎|鼻炎|高血压|糖尿病|关节炎|癌症)|(?:降低|消除|减轻)炎症(?:发生)?|(?:促进|加速)(?:眼角膜|角膜|伤口)修复/g, 'low'),
    rule('med_09', 'hair', '防脱生发', /防脱生发|生发防脱/g),
    rule('food_therapy', 'foodTherapy', '普通食品宣称疗效', /(?:辅助)?降(?:低)?血(?:糖|压|脂)|软化血管|(?:替代|代替)(?:胰岛素|降糖药|降压药|处方药)/g),
    rule('cosmetic_edible', 'edibleCosmetic', '儿童化妆品可食用', /食品级(?:配方)?|可食用|(?:误食|吃下去)也安全/g),
    rule('vision_reversal', 'visionPromise', '近视矫正效果承诺', /(?:逆转|治愈)(?:儿童|青少年)?近视|近视(?:治愈|克星)|降低(?:近视)?度数|度数修复/g),
    rule('review_reward', 'rewardedReview', '用奖励换好评', /(?:晒图)?(?:全五星|五星好评|五星|好评)(?:可|就|后)?(?:返(?:现(?:金)?|红包|优惠券)|送(?:红包|优惠券)|免单)/g),
    rule('med_10', 'treatment', '医疗等级', /医疗级|医用级/g),
    rule('med_11', 'safe', '安全保证', /(?:无|零|0)副作用|绝无副作用|无任何副作用/g),
    rule('div_01', 'contact', '扫码进群', /扫(?:二维)?码(?:加好友|进群|入群)/g),
    rule('div_02', 'contact', '私信领取', /私信(?:我)?领(?!导|队|班|事|航|头)(?:取)?(?:购买链接|同款链接|链接|资料|福利|小样|优惠券)?/g),
    rule('div_03', 'contact', '交换联系方式', /(?:加|添加|联系)(?:我的?|客服|一下)?\s*(?:微信(?:号)?|微(?=$|[\s，,。.!！?？：:；;]|领取|领券|下单|进群|私聊|了解)|v(?:x)?(?![a-z])|企微|QQ(?:号)?)|\bvx\s*[:：]\s*[a-z0-9_-]+/gi),
    rule('div_04', 'contact', '微信号', /微信号?/g, 'low'),
    rule('div_05', 'contact', '站外账号', /企微|企业微信|公众号/g, 'low'),
    rule('div_06', 'contact', '二维码', /二维码/g, 'low'),
    rule('div_07', 'contact', '主页联系方式', /主页(?:看|有)?联系方式|看简介加/g),
    rule('div_08', 'contact', 'QQ', /QQ号?|扣扣群/gi, 'low'),
    rule('div_09', 'resource', '代码仓库', /github(?:\.com)?|开源仓库?|代码仓库?|源码仓库?/gi, 'low'),
    rule('div_10', 'resource', '下载入口', /(?:chrome|浏览器)?应用商店|插件商店|扩展商店|安装包|下载链接|外链/gi, 'low'),
    rule('div_11', 'resource', '网盘或主页链接', /(?:百度|夸克)?网盘|蓝奏云|置顶评论领(?:取)?(?:链接)?|主页链接/g, 'low'),
    rule('div_account', 'contact', '留下站外账号', /(?:微信号|微[信]?号|QQ号|企微账号)\s*[:：]\s*[a-z0-9][a-z0-9_-]{4,31}/gi),
    rule('div_link', 'destination', '外站商品链接', /https?:\/\/(?:(?:item\.jd\.com|item\.m\.jd\.com)\/\d+(?:\.html)?|item\.taobao\.com\/item\.htm|detail\.tmall\.com\/item\.htm|m\.tb\.cn\/[a-z0-9/-]+|mobile\.yangkeduo\.com\/goods(?:\.html)?)(?:[?#][a-z0-9%&=_./?+-]+)?(?![a-z0-9_-])/gi, 'low'),
    rule('div_chatlink', 'contact', '私聊发送入口', /(?:私聊|私信)(?:我)?(?:发你|发给你|发我|发|获取|拿)(?:同款|购买|进群|下载)?(?:链接|群码|微信号)/g),
    rule('div_buy', 'destination', '引导站外交易', /(?:请到|请去|可以到|可以去|记得去|移步|前往|转到|去|到|上)(?:京东|淘宝|天猫|拼多多|闲鱼|官网)(?:的?旗舰店)?(?:直接|搜索同款|搜同款|搜店名)?(?:下单|购买|拍下|付款|买同款)|(?:私下交易|私下转账|加微信下单)/g),
    rule('brand_analogy', 'brand', '品牌类比或指代', new RegExp(comparisonPrefix + '[ \\t]{0,3}(?:' + namedBrands + ')', 'giu'), 'low'),
    rule('brand_nickname', 'nickname', '商品类比名称', new RegExp(comparisonCategory + '(?:界|圈)(?:里|中)?的[ \\t]{0,3}' + unknownName, 'gu'), 'low'),
    rule('brand_named', 'brand', '渠道与商品名称', /(?<=[【「\[“])(?:京东|淘宝|天猫|拼多多|闲鱼|小红书)(?:上的|的|版)[\p{Script=Han}a-z][\p{Script=Han}a-z0-9 &-]{1,18}(?=[】」\]”]的?(?:[\p{Script=Han}]{0,4})(?:包|面霜|乳液|耳机|相机|手机|手表|咖啡|香水|鞋|外套|水杯|背心|玩具))/giu, 'low'),
    rule('brand_authority', 'endorsement', '授权或联名', /官方(?:独家)?(?:授权|联名|指定)|品牌(?:独家)?授权|唯一指定/g),
    rule('edu_outcome', 'training', '保证通过或录取', /(?:签约)?(?:包过|保过(?!期))|保录取|一次通关|(?:保证|承诺|确保)(?:一次)?(?:通过(?:考试|面试|笔试|复试|初试|联考|(?=$|[\s。，、！？；,!?;”」]))|拿证|取证|录取|上岸|高分进面|考上)/g),
    rule('edu_rate', 'trainingRate', '百分之百通过', /(?:联考|校考|面试|笔试|考试)?(?:通过率|过关率|录取率)(?:高达|达|为)?\s*(?:100\s*%|百分之百)/g, 'high', pastClass),
    rule('edu_mastery', 'training', '保证学习效果', /(?:100\s*%|百分之百)(?:吸收|学会|掌握)|(?:保证|承诺)(?:提高学习成绩|提分(?:\d+分)?)/g),
    rule('edu_examiner', 'courseStaff', '命题或阅卷身份背书', /(?:考试)?命题(?:考官|人员|组成员|专家|老师|人)(?:[、和]阅卷考官)?|阅卷考官/g),
    rule('edu_testimonial', 'testimonial', '用学员成绩推荐课程', /(?:已经|终于|顺利|成功)?(?:上岸了?|被录取了?|通过了?(?:笔试|面试|联考|考试)|拿到(?:了)?(?:教师资格证|录取通知书|资格证书|合格证书)|提分\s*[0-9一二两三四五六七八九十百]+\s*分)/g),
    rule('fin_return', 'returns', '本金或收益保证', /(?:保证|承诺|确保)(?:(?:年化)?收益(?:率)?(?:达到|达|为)?\s*\d+(?:\.\d+)?\s*%|保本(?:保收益)?|回本|收益)|保本保收益|稳赚不赔|保本无风险/g),
    rule('disclosure', 'ad', '广告标识', null, 'low')
  ];
  return { CATEGORIES, BUILTIN_RULES, SCOPES };
});
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rulebook.js'));
  else root.XHSCompliance = factory(root.XHSRulebook);
})(globalThis, function (rulebook) {
  'use strict';
  const { CATEGORIES, BUILTIN_RULES, SCOPES } = rulebook;

  // Only fold single UTF-16 units. A highlight must always select the exact original text.
  function foldWidth(text) {
    return text.replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
  }

  const pasteArtifact = /[\u00ad\u200b\u2060\ufeff]/;
  const pasteArtifacts = new RegExp(pasteArtifact, 'g');
  function scanView(original) {
    const folded = foldWidth(original).replace(/\r(?!\n)|[\u2028\u2029]/g, '\n');
    const text = folded.replace(pasteArtifacts, '');
    if (text.length === folded.length) return { text, positions: null };
    const positions = [];
    for (let i = 0; i < folded.length; i += 1) {
      if (pasteArtifact.test(folded[i])) continue;
      positions.push(i);
    }
    return { text, positions };
  }

  function customWordLines(input) {
    if (Array.isArray(input)) return input;
    return String(input || '').split(/\r?\n/).flatMap((line) =>
      /=>|->/.test(line) ? [line] : line.split(/[,，;；]+/));
  }

  function parseCustomWordlist(input) {
    const rules = [];
    const seen = new Set();
    for (const [index, line] of customWordLines(input).entries()) {
      const value = String(line);
      const arrow = value.search(/=>|->/);
      const term = (arrow < 0 ? value : value.slice(0, arrow)).trim();
      const normalized = foldWidth(term).replace(pasteArtifacts, '');
      const folded = normalized.toLowerCase();
      if (!folded || seen.has(folded)) continue;
      seen.add(folded);
      const suggestion = (arrow < 0 ? '' : value.slice(arrow + 2).trim()) || '按你保存这条词的原因检查原句。';
      const literal = normalized.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
      rules.push({ id: 'custom_' + (index + 1), category: 'custom', term,
        pattern: new RegExp(literal, 'gi'), confidence: 'high',
        reason: '这是你自己保存的关注词。', suggestion, replacement: suggestion, basis: '本机自定义词条' });
    }
    return rules;
  }

  const FACTS = {
    adv_12: /^\s*(?:纯)?(?:棉|羊毛|羊绒|蚕丝|真丝|桑蚕丝|涤纶|聚酯|亚麻|锦纶|氨纶|粘纤|粘胶|莫代尔|天丝|牛皮|羊皮|鹅绒|鸭绒)/,
    adv_05: /^(?:自然保护区|非物质文化遗产|非遗|森林公园|风景名胜区|博物馆)/,
    div_04: /^(?:支付|红包|转账记录|读书|输入法|运动|缓存|聊天记录)/,
    div_08: /^(?:音乐|邮箱|空间|飞车|浏览器)/,
    med_08: /^(?:仪|师|室|科|费用|记录|方案)/
  };
  const neutralDestination = /^(?:div_0[4568]|div_(?:09|10|11))$/;
  const commercial = /这款|这瓶|这件|这盒|这支|这套|这台|这只|本品|本店|同款|护眼灯|洗发水|乳液|护肤品|普通食品|冲剂|面霜|精华液|收纳包|入手|下单|带货|商品|选购|推荐这|可以试试|实测|测评/;
  const promoAction = /可以试试|不妨试试|推荐给|推荐这(?:款|个|件|种)|种草这(?:款|个|件)|入手这(?:款|个|件)|值得入手|安利这(?:款|个|件)/g;
  const paidAction = /品牌(?:方)?(?:付费|赞助|赠送|寄送|邀约|(?:免费)?提供的?(?:试用品?|样品))|付费(?:合作|推广)|受邀(?:体验|推广)|(?:获得|赚取|赚|含)(?:推广|交易)?佣金|佣金(?:推广|链接)|返佣(?:链接|推广)?/g;
  const purchaseAction = /(?:点(?:击|开)?|附(?:上|有)?|戳|见|打开|通过|挂(?:了|上)?|下方|文末|评论区|笔记下方)(?:下方|文末|这条|这张|的)?(?:购物链接|购买链接|商品卡|小黄车|购物车)|(?:购物链接|购买链接|商品卡|小黄车)(?:在(?:文末|下方|评论区)|下单|购买)|(?:去|到)(?:京东|淘宝|天猫|拼多多|闲鱼|官网)(?:下单|购买)/g;
  const share = /测评|评测|实测|体验|分享|试用|用后感|亲测|安利|推荐|种草|可以试试/;
  // A label must stand on its own at a prominent text entry point. Platform UI cannot be read.
  const adLabel = /^\s*(?:\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*)*\s*){0,3}(?:\*{1,2})?(?:【广告】|\[广告\]|广告(?=$|[\s|·:：｜!！。—丨【]))/u;
  const clauseBreak = /[，,。.!！?？；;\n]|但是|不过|可是|然而|反而|却|但/;
  const stopSentence = /[。!！?？；;\n]/;
  const negated = /(?:不要|不用|不必|无需|不需要|不能|不可|不许|不准|别|勿|禁止|严禁|切勿|拒绝|避免|谨防|警惕|小心)(?!错过|犹豫|忘记|忘了|漏掉|不信|怀疑|再等|等了)[^，,。.!！?？\n；;]{0,18}$|(?:并非|并不算|算不上|称不上|谈不上|不是|没有|不算)(?:所谓的?|真的?|真正的|宣称|说过|说要|保证|承诺|标注)?\s*[“「"]?\s*$/;
  const report = /(?:商家|卖家|客服|售后|柜台|广告|对方|有人|骗子|评论区.*人)(?:曾|又|还|在评论区)?(?:宣称|声称|自称|说|写|让|要求|号称|喊)|(?:反诈|反面|错误|违规)(?:案例|示例|话术)/;
  const rejectsClaim = /(?:不(?:太)?(?:相)?信|不认同|不同意)(?=$|[\s，,。.!！?？；;”」]|(?:这(?:个|句|种|些)?|这个产品的|商家的)(?:数字|说法|承诺|宣传|结论|价格|话)|它)|不靠谱|没(?:有)?(?:感觉|觉得|证据)|没(?:有)?(?:看到|找到|查到)?(?:任何)?(?:价格|实测|可靠)?(?:证据|依据)|别信|勿信|别扫|不要扫|不要加|不要信|诈骗|骗子|骗局|被骗|反例|反诈|反面|警惕|提醒案例|夸张|值得怀疑/;
  const directWarning = /(?:别|不要|不用|无需|不必|切勿|请勿)(?:再)?(?:相信|轻信|听信|照抄|照搬)/;
  const independentClaim = /(?:没有|没|无|无需|不用|不必|不需要|不要|不会|不懂)[^，,。！？!?；;\n]{0,14}(?:也能|也可以|也可|照样|一样能|都能|都可以|就能|就可以|照常|轻松|直接)|(?:不要|不用|无需|不必|不需要|没有|没)(?:任何)?(?:经验|基础|门槛|本钱|成本|学费|囤货|投资|花钱|出镜|露脸|学历|粉丝|押金|费用)|别再(?:找|翻|等|比)[^，,。]{0,8}[了啦](?:这就是|这里就是)/;
  const endorsed = /但(?:是)?我.*(?:认同|同意|确实|推荐)|我(?:也|很|非常)(?:认同|同意|推荐)|确实如此|说得对|果然如此/;
  // Only carry a speaker's stance into the immediately adjacent reply. A blank
  // line, a new subject ("我不信天气预报") or another sales pitch ends attribution.
  const responseOpening = /^[”」』"’ \t]*[。.!！?？；;][ \t”」』"’]*(?:\r?\n(?!\s*\n)[ \t]*)?(?:我(?:自己|个人)?|这(?:句)?话|这种说法|这个说法|这点)?(?:千万|真的|也|完全)?/;
  function nextReplyRejects(before, right) {
    // The quoted speaker may add a noun or emoji after the matched phrase.
    // Stop at the closing quote; intervening narration belongs to another voice.
    if (/[“「『‘"][^”」』’"\n]*$/.test(before)) {
      right = right.replace(/^[^“「『”」』"'’。.!！?？；;\n]+(?=[”」』"’]|[。.!！?？；;][”」』"’])/, '');
    }
    const opening = responseOpening.exec(right);
    if (!opening) return false;
    const response = right.slice(opening[0].length).split(stopSentence)[0];
    return rejectsClaim.exec(response)?.index === 0 && !endorsed.test(response);
  }

  // The warning must attach directly to the claim. A new object after 别信 belongs to another sentence.
  function explicitCritique(text,start,end){
    const lead=text.slice(Math.max(0,start-46),start).split(clauseBreak).pop();
    const tail=text.slice(end,end+50);
    const close=tail.replace(/^[ \t”」』"'’]*/,'');
    if(/(?:店家|卖家|店员|客服|商家)说[“「『]$/.test(lead)&&/^[”」』][，,]\s*我(?:自己)?(?:觉得|嫌)(?:有点|太|还是)?贵(?=[。！？!?\n]|$)/.test(tail))return true;
    if(/(?:我|我们)?(?:没说|没说过|不敢说|没敢说)(?:它|这[款把件只支瓶台][\p{L}]{1,6})?是\s*[“「『"]?$/u.test(lead))return true;
    if(/谁说[^，。！？?]{0,15}(?:就能|也能)$/.test(lead)&&/^[？?]/.test(close))return true;
    if(/(?:想问清楚|想弄清楚)[“「『"]$/.test(lead)&&/^凭什么/.test(close))return true;
    if(/(?:看到|看见)[“「『"]$/.test(lead)&&/^(?:就)?先别交钱(?=[。！？，,!?]|$)/.test(close))return true;
    if(/我把[^，。！？]{0,10}[「“『"](?:[0-9一二两三四五六七八九十]+天)?$/.test(lead)&&/^那句话(?:划掉|删掉)了/.test(close))return true;
    return /(?:商家|店家|店员|客服|卖家)说[“「『"]?$/.test(lead)&&
      /^[，,]\s*我(?:没有同意这个说法|只记录了这个货架的价格)(?=[。！？!?]|$)/.test(close);
  }
  function trailingWarning(text, end, start = end) {
    // Include a lookahead character, so the edge of the window never becomes a false sentence end.
    const right = text.slice(end, end + 65);
    const match = /^[ \t”」』"'’]*(?:(?:这类|这种|这句|这样的)(?:话术|说法|承诺|宣传|广告|帖子|话)|的(?:广告|帖子|宣传|说法|承诺))?[ \t]*[，,、]?[ \t]*(?:大家|你们)?(?:可|真的)?(?:千万|一定要|一定|务必)?(?:先划走|别交学费|(?:我随手一比就|比下来)贵了(?:[零一二两三四五六七八九十百千万\d]+(?:块钱?|元)?)?|别(?:轻信|相信|当真|上当|被骗|信)|不要(?:轻信|相信|上当|被骗)|警惕|(?:都|多半|八成|全)是套路)(?:啊|呀|哦|了)?[ \t]{0,2}(?=$|[，,。.!！?？；;”」』"’\r\n])/.exec(right);
    if (!match || match[0].length >= 65) return false;
    if (/先划走|别交学费/.test(match[0]) && !/^[ \t]*[”」』"'’]/.test(right)) {
      const lead = text.slice(Math.max(0, start - 48), start).split(clauseBreak).pop();
      if (/(?:跟着我|找我买|下单|现在买|入手|这款|我们家|我家)/.test(lead)) return false;
    }
    return true;
  }

  function around(text, start, end) {
    const left = text.slice(Math.max(0, start - 90), start);
    const right = text.slice(end, end + 90);
    const recent = left.split(/\n\s*\n/).pop().split(stopSentence);
    const sentenceStart = recent.pop();
    return { left, right, before: left.split(clauseBreak).pop(), sentenceStart,
      previous: recent.filter(Boolean).pop() || '', sentenceEnd: right.split(stopSentence)[0] };
  }

  function observed(context, note) {
    return { context, confidence: 'low', note, suggestion: null };
  }

  function contextFor(rule, text, start, end, fieldTopic) {
    const { left, right, before, sentenceStart, previous, sentenceEnd } = around(text, start, end);
    const hit = text.slice(start, end);
    const id = rule.id;
    if (id.startsWith('custom_')) return {};
    const sentence = sentenceStart + hit + sentenceEnd;
    // The heading/lead supplies a topic for elliptical sentences. An explicit
    // subject in the current sentence takes precedence over that fallback.
    const nearbyTopic = previous + '\n' + (fieldTopic || '');
    const localProduct = commercial.test(sentence);
    const productContext = localProduct || commercial.test(nearbyTopic);
    const scope = SCOPES[rule.scope];
    const relevantTopic = scope && (scope.subject.test(sentence) || scope.subject.test(nearbyTopic));
    const attribution = scope?.attribution && (sentence.match(scope.attribution) || nearbyTopic.match(scope.attribution));
    if (scope) {
      if (scope.excludeLocal?.test(before + hit + right.split(clauseBreak)[0])) return null;
      if (scope.ambiguous?.test(hit)) {
        if (scope.unrelated?.test(scope.attribution ? sentence : before + hit + right.split(clauseBreak)[0])) return null;
        if (scope.attribution && !scope.attribution.test(sentence) && scope.unrelated?.test(previous)) return null;
      }
      if (!relevantTopic && !scope.distinctive?.test(hit)) return null;
      if (scope.attribution && (!attribution || (scope.personalTopic?.test(fieldTopic) && !scope.subject.test(sentence)))) return null;
      if (/(?:并不|从不|不|未)\s*[“「"]?$/.test(before)) {
        return observed('negated', '这里明确否认了这项表述。');
      }
    }
    if (id === 'adv_13' && hit === '第一' && /(?:安全|友谊)$/.test(before) && /^(?:[!！?？。，,\s]|$)/.test(right)) {
      return observed('factual','这里在说先后轻重，没有给商品排名。');
    }
    if (id === 'adv_14' && hit === '最贵' && /(?:迄今|我(?:自己)?(?:至今)?|这辈子|今年)(?:买到|买过)(?:的)?$/.test(before) && /^的?一(?:本|件|只|支|台)/.test(right)) {
      return observed('factual','作者比较的是自己买过的东西，后面的商品和价格可以保留。');
    }
    if (id === 'adv_14' && hit === '最快' && /^(?:今天|明天|下周|月底)(?:开始|发货|到货|送达)/.test(right)) {
      return observed('factual','这是预计时间。');
    }
    if (id === 'adv_10' && /我(?:肯定还)?$/.test(before) && /^会(?:弄丢|丢|忘带)(?=[\s[，,。.!！?？]|$)/.test(right)) {
      return observed('factual','作者在拿自己的习惯打趣。');
    }
    if (id === 'adv_14' && hit === '最高' && /^\s*(?:只能调(?:到)?\s*)?\d{2,3}(?:\.\d+)?\s*Hz\b/i.test(right) &&
        !/(?:全网|全球|同类|行业)(?:的)?$/.test(before)) {
      return observed('factual','这里说的是设备的刷新率。');
    }
    if (id === 'adv_13' && hit === '第一' && /^(?:盘(?:眼影|腮红)|[二三]天|[百千]件小事)/.test(right)) {
      return observed('factual','这里在数物品、天数或记录的件数。');
    }
    if (id === 'adv_14' && ((hit === '最好的' && /^褒奖/.test(right)) ||
        (hit === '最佳' && /^时刻/.test(right) && /赏秋|赏花|看日落/.test(sentence)) ||
        (hit === '最好' && /^(?:啦|了)[，,。!！]/.test(right) && /带.{1,8}的$/.test(before)))) {
      return observed('factual','这里表达的是祝愿、观赏时机或个人偏好。');
    }
    if (id === 'adv_10' && /^(?:不踩雷)[?？]/.test(right) && /(?:先吃哪个|哪款|哪种|哪家)$/.test(before)) {
      return observed('factual','作者在问别人怎么选。');
    }
    if (id === 'div_03' && hit === '加微信' && /一$/.test(before) && /^问(?:都|才|就)(?:说|发现|知道)/.test(right)) {
      return observed('factual','作者在转述此前联系对方的经过。');
    }
    if (id === 'med_08' && /^效果如何/.test(right) && /(?:医师|医生).{0,16}(?:后续)?$/.test(left) && !localProduct) {
      return observed('factual','这里询问就诊经历，保留发问者的语气。');
    }
    if (id === 'adv_13' && hit === '第一' && !/(?:全网|全球|行业|全国|世界)(?:的)?$/.test(before) && /^(?:胎|辆|卷|波)(?!名)/.test(right)) {
      return observed('factual','这里数的是胎次、车辆、卷次或批次。');
    }
    if (id === 'adv_14' && /^(?:最低|最高)$/.test(hit) &&
        /(?:油耗|噪声|噪音|实测温度)$/.test(before) &&
        /^(?:达到过|测到过|记录为|实测为)\s*\d+(?:\.\d+)?\s*(?:升\/百公里|L\/100km|分贝|dB|摄氏度|℃)/i.test(right)) {
      return observed('factual','原句给出了测量对象、读数和单位。');
    }
    if (id === 'adv_15' && /(?:藏|装|嵌|吊|埋)(?:起来)?在$/.test(before) && /^(?:里|内|上)/.test(right)) {
      return observed('factual','这里写的是实际安装位置。');
    }
    if (id === 'adv_09' && /^缺点(?:是|在于|[：:])/.test(right)) {
      return observed('factual','作者在指出一个具体缺点。');
    }
    if (id === 'adv_14' && hit === '最好' && /^(?:自己搜一下|找口碑比较好的|把订单截图留好)/.test(right)) {
      return observed('factual','这里是在给购物建议。');
    }
    if ((id === 'div_buy' || id === 'purchase_signal') && /(?:再也不|绝不|从不|不会再|再也不会)$/.test(before)) {
      return observed('negated','这里表达了拒绝购买，没有邀请读者下单。');
    }
    if (id === 'adv_13' && hit === '第一' && /^\s*[，,、]/.test(right) &&
        !before.trim() && (/(?:[两二三四五六七八九十\d]+(?:件事|个要点|点|条建议|个步骤))\s*$/.test(previous) ||
        /[。！？!?\n；;]\s*第二\s*[，,、]/.test(text.slice(end,end+200)))) {
      return observed('factual','这里在分点说明，第一和第二是并列的顺序。');
    }
    if (id === 'adv_09' && /(?:真相|答案|解法|路径)(?:并)?不$/.test(before))return observed('negated','作者明确说还有其他可能。');
    // Match the meaning of this occurrence, never give the whole note an exemption.
    if (id === 'adv_13' && /^(?:本(?:书|教材|参考书)|道(?:题|菜|工序)|节(?:课|车厢)|片(?:面膜|叶)|片(?=\s|[，。]|$))/.test(right)) {
      return observed('factual', '这里在数书、题目或步骤，顺序可以照原稿写。');
    }
    if (id === 'adv_15' && (/(?:照向|打到|照到|射向|反射到|抬高|拆掉|挑高|高挑)$/.test(before) ||
        /^(?:上(?:的|装|挂)|再.{0,5}(?:折射|反射)|渗水|漏水|开裂)/.test(right))) {
      return observed('factual', '这里的天花板是房间的一部分。');
    }
    if (id === 'adv_09' && /^(?:的缺点|有点担心的|让我担心的)(?:是|就)/.test(right)) {
      return observed('factual', '作者在说自己在意的缺点。');
    }
    if (id === 'adv_14' && ((hit === '最好' && /^(?:(?:直接|还是|能)?(?:躺着|过夜|室温软化|冷藏|密封|报满|带着)|\d{1,2}点(?:前|之前)来取号)/.test(right)) ||
        (hit === '最低' && /^(?:档(?:位)?|消费\s*(?:[¥￥$]|RM|\d)|温(?:度)?(?:我用过|设为|调到))/.test(right)))) {
      return observed('factual', '这是操作建议、档位或店内消费门槛。');
    }
    if (id === 'adv_10' && /^别开夜路(?=[。！？!?,，\s]|$)/.test(right))return observed('factual','这里是在劝读者避开夜路。');
    if (id === 'adv_14' && hit === '最低' && /同规格同优惠比了(?:[2-9]|[1-9]\d{1,2})家[，,]这家价格$/.test(left)) {
      return observed('factual','作者写明了实际比较的店数和条件。');
    }
    if (id === 'review_reward') {
      if (/(?:没(?:有)?|从未|并未)(?:参加|参与|接受|提供|设置)$/.test(before) ||
          /收到|遇到|发现|拆出|包裹里|小纸条|卡片/.test(sentenceStart) &&
            /(?:我|我们)(?:已(?:经)?|直接|随后|当场|决定|马上)?(?:向平台|向客服)?(?:投诉|举报|拒绝)|(?:[,，]\s*)已(?:经)?(?:向平台)?(?:投诉|举报)/.test(sentenceEnd) ||
          /^[吗么][？?][^\n。]{0,16}(?:没有这个活动|不参加|不提供)/.test(right)) {
        return observed('reported', '原文在说明收到的要求、投诉经过或未参加活动。');
      }
      if (/^[吗么][？?]/.test(right)) return {confidence:'low', reason:'这里在询问订单奖励，请核对发问的人和商家的答复。'};
    }
    if ((scope?.excludeLocal || id === 'review_reward') &&
        /(?:不要相信|千万别信|不要轻信|不应相信|不能相信|别信)(?=$|[\s，,。!！?？]|(?:这(?:个|种|句)|商家的)(?:说法|承诺|话))/.test(sentenceEnd)) {
      return observed('reported', '原句是在质疑这项宣传或提醒读者。');
    }
    if (FACTS[id]?.test(right) || (id === 'med_08' && /(?:心理|物理|康复)$/.test(before))) {
      return observed('factual', id === 'adv_12' ? '这里写的是材质含量，可与吊牌核对。' : '这里是名称或事实描述。');
    }
    if (id === 'adv_12' && /(?:电量|电池|进度|湿度|缩放|亮度)(?:已达|剩余|达到|剩|为)?\s*$/.test(before) && /^(?:100\s*%|百分(?:之百|百))$/.test(hit)) {
      return observed('factual', '这里记录的是数值或设备读数。');
    }
    if (rule.category === 'traffic_diversion' && /^(?:的)?(?:防骗|反诈|反面|诈骗)(?:提醒|警示|案例|示例)/.test(right)) {
      return observed('reported', '这里在举例说明如何防骗。');
    }
    if (id === 'paid_signal') {
      if (/(?:没有|没|并未|从未|未)(?:拒绝|婉拒|谢绝|推掉|取消)(?:这次|此次|这项)?$/.test(before)) return {};
      if (/(?:从未|未曾|没有|没|并未|未|不)(?:接受|收取|收过|收下|收到|参与|承接)(?:过)?(?:任何|这次|此次|这份)?$/.test(before) ||
          /^[”」"’]?(?:[,，]?\s*(?:我们|我|本人))?(?:已经|早已|早就|都)?(?:已)?(?:拒绝|婉拒|谢绝|推掉|取消|未接受)了?/.test(right)) {
        return observed('negated', '原文说明作者没有接受这次合作。');
      }
    }
    if(id==='adv_09'&&/^(?:的|感到)?(?:不足|不好)(?:之处|的地方|的)?(?:是|就|怎么|，|。|$)/.test(right))return observed('factual','这里说的是具体缺点，可以保留。');
    if(id==='adv_10'&&/^(?:差评|很差|不和谐)(?:[，,。.!！?？]|$)/.test(right))return observed('factual','这里表达了作者自己的负面评价。');
    const claimEnd = id === 'med_05' && /^(?:闭口|痘痘)/.test(right) ? end + 2 : end;
    // Disclosure evidence (sponsorship, commission, links) is a fact even when followed by a warning.
    if(rule.category&&explicitCritique(text,start,claimEnd))return observed('reported','这里在否认、追问或撤回前面的说法。');
    if (rule.category && trailingWarning(text, claimEnd, start)) return observed('reported', '后半句在提醒读者别信，前面是拿来举例的话。');
    const denial = negated.exec(before);
    if ((denial && (directWarning.test(denial[0]) || !independentClaim.test(denial[0]))) ||
        /(?:没有|从未|并未)(?:让|要求|建议)(?:读者|大家|你们|你|别人)[ \t]*$/.test(before)) {
      return observed('negated', '原句在劝阻或否认这项说法，可保留提醒的原意。');
    }
    if (/[“「『"‘][ \t]*$/u.test(before) && /^[”」』"’](?:这[个句]|是[^。！？\n]{0,12}(?:讨论|学习|分析)的)(?:短语|说法|词语|词|例句|例子)/u.test(right)) {
      return observed('factual', '这里把词语作为讨论或教学对象。');
    }
    const reported = report.test(before);
    if (reported && !endorsed.test(sentenceEnd) && (rejectsClaim.test(sentenceEnd) || nextReplyRejects(before, right) || rejectsClaim.test(before) ||
        /提醒|反诈|反例|警惕|辟谣/.test(left.split(stopSentence).pop()))) {
      return observed(/[“「『"‘]/.test(before) ? 'quoted' : 'reported', '这是带有劝阻或质疑的转述。');
    }
    if (scope && !relevantTopic) {
      return { confidence: 'low', reason: '这句出现了结果保证，单看文字还不能确定对应的商品或服务。' };
    }
    if (attribution) {
      if (/反面案例|举例|比如/.test(before) && /不要用|勿用|禁用|反面案例/.test(sentence + nearbyTopic)) {
        return observed('reported', '这里在举例说明招生宣传应当避免的用法。');
      }
      return { reason: '在招生或机构介绍中，「' + attribution[0] + '」和这段成绩同现，读者可能把个人结果当作课程效果的证明。' };
    }
    if ((scope || id === 'adv_result') && /^[”」』"’]?(?:真的)?(?:吗|么|靠谱吗|可信吗)[?？]/.test(right)) {
      return { confidence: 'low', reason: '原句在询问这项主张。请区分读者的提问和作者给出的保证。',
        suggestion: '保留提问对象和问号。若是在推荐商品或服务，核对依据后再回答。' };
    }
    if (id === 'div_link') {
      if (/反诈|防骗|示例网址|举例说明/.test(before)) return observed('reported', '这里把网址作为说明或防骗案例。');
      if (/下单|购买|想买|同款|商品链接|点这|点击|拍下/.test(before + sentenceEnd) || productContext) {
        return { confidence: 'high', reason: '原文附有可通往站外商品页的地址，请核对是否在引导交易。' };
      }
      return { reason: '这是一条外部商品链接，单看地址无法判断用途。',
        suggestion: '若用于资料说明，写明引用目的；若邀请购买，核对平台认可的交易入口。' };
    }
    if ((id === 'div_buy' || (id === 'purchase_signal' && /^(去|到)/.test(hit))) &&
        /(?:我|我们|本人)(?:昨天|前天|上周|上个月|去年|之前|当时|刚刚|刚|是|又|就)?$/.test(before) &&
        !/带你|教你|推荐|建议|跟我/.test(before)) {
      return observed('factual', '原句描述作者自己的购物经历。');
    }
    if (id === 'med_claim') {
      const clinical = /医院|门诊|医生|就医|复诊|科普|户外活动|讲座/;
      if (!localProduct && (clinical.test(sentence) || (!productContext && clinical.test(previous)))) {
        return observed('factual', '这里说的是就医经历或健康知识。');
      }
      if (productContext) return { confidence: 'high' };
    }
    if (id === 'med_08' && /(?:面霜|乳液|精华|食品|面膜|这款|本品|这瓶)(?:能|可以|帮助|能够|用于)?$/.test(before)) {
      return { confidence: 'high' };
    }
    if (/^(?:med_03|med_05)$/.test(id) && /(?:代码|报错|延迟|卡顿|排版|编译|流程|快捷键|效率提升)/.test(before + sentenceEnd)) {
      return observed('factual', '此处谈的是技术或工作流程。');
    }
    if (id === 'brand_nickname') {
      if (!/称为|称作|号称|堪称|叫作?|外号|戏称|昵称|人称|比作/.test(sentenceStart)) return null;
      return {confidence: 'low'};
    }
    if (id === 'brand_analogy' || id === 'brand_named') {
      if (id === 'brand_named' && /客服|物流|快递|订单|仓库|优惠券|配送|售后|旗舰店|运费|自营|包装服务/.test(hit)) return null;
      if (/^(?:品牌)?(?:官方)?(?:旗舰店|专卖店|专柜|售后)/.test(right)) {
        return observed('factual', '这里指向具体店铺，可按店铺公开名称核对。');
      }
      return { confidence: productContext ? 'high' : 'low' };
    }
    const qualified = rule.qualification;
    if (qualified && !qualified.exceptHit?.test(hit) && qualified.when.every(test => test.test(sentence))) {
      return { confidence: 'low', reason: qualified.reason, suggestion: qualified.suggestion || rule.suggestion };
    }
    if (id === 'adv_result' || id === 'adv_14') {
      if (id === 'adv_14' && /^最好[吃看玩听喝]$/.test(hit) && !productContext && !adLabel.test(text) &&
          /^[了啦呀呢啊]?(?:$|[\s，,。.!！?？；;…”」])/.test(right) &&
          !/广告|推广|赞助|合作|团购|购买|商品卡|促销|[全本][网国球城省市县区店场]|同类|同价位|排行|排名/.test(sentence + '\n' + nearbyTopic)) {
        return observed('factual', '这句写的是口味、观感或游玩感受。');
      }
      if ((/最好了$/.test(hit) && /(?:那就|这样就|这就|当然|能来就|有你就|你对我)$/.test(before)) ||
          (/最好$/.test(hit) && /^(?:先|提前|记得|带上|穿|等|避开|别|不要|赶在|在出发前|放在|收在|用手|用水|用温水)/.test(right)) ||
          (hit === '最好' && /^(?:每[天日周月晚]|定期)/.test(right)) ||
          (/最好用$/.test(hit) && /^(?:手|水|温水|冷水|热水|纸巾|中性洗涤剂)/.test(right)) ||
          /(?:对我|天气|气温|气候|心情|朋友|妈妈|家人|愿望|祝你|祝大家|采光|舞台|拍照|排版|投影|演出|摆放)(?:的|时|的效果)?$/.test(before) ||
          /^(?:朋友|拍档|祝福|旅行季节|观赏期|观赏时间|气温|温度|分辨率|人民法院|人民检察院|音量|时速|海拔|水位|人民|峰)/.test(right)) {
        return observed('factual', '这是日常建议、个人表达或客观参数。');
      }
      if (/最不错/.test(hit)) return { confidence: 'low', reason: '「最」让一句笼统好评带上了比较意味，具体好在哪里还不清楚。',
        suggestion: '可以写「我觉得不错」，再补一个你实际注意到的细节。' };
      if (/我(?:自己|个人)?(?:试过|用过|觉得|感觉|最爱|最喜欢)|(?:这|那|手头)(?:[两三四五\d]+)(?:个|款|种).*里/.test(before) || /(?:试过|用过|这|手头)[^，,。；;\n]{0,10}(?:里|之中|当中)[，,]\s*(?:这款|这只|它)?$/.test(left)) {
        return { confidence: 'low', reason: '这句限定了个人体验；读者仍需知道比较的是哪些东西。' };
      }
      if (id === 'adv_14' && commercial.test(before) && !/^最不错/.test(hit)) {
        return { confidence: 'high', reason: '这个最高程度的评价紧跟商品，读者可能把它当作同类排名。' };
      }
    }
    if (id === 'adv_12' && /^(?:100%|百分百)$/.test(hit) && /(?:淡斑|祛痘|治愈|治好)率(?:达到|高达|为)?$/.test(before)) {
      return {confidence:/^[^。！？!?\n]{0,14}(?:靠谱吗|可信吗|真的吗|是真的吗|可能吗)[？?]/.test(right)?'low':'high',reason:'这句话提到了百分之百的效果。'};
    }
    if (id === 'adv_12' && /有效|安全|成功|保证|正品|见效|不反弹|退款/.test(hit)) return { confidence: 'high' };
    if (id === 'adv_15' && /(?:房间|客厅|房顶|装修|墙面|刷|看着|盯着|抬头看)(?:的)?$/.test(before)) {
      return observed('factual', '这里描述的是建筑物的天花板。');
    }
    if (neutralDestination.test(id)) {
      const clause = before + hit + right.split(clauseBreak)[0];
      if (/下单|购买|成交|付款|收款|买同款|付定金|代购/.test(clause) && /(?:扫|加|请|去|进|看|点击|关注|联系|领取)/.test(clause)) {
        return { confidence: 'high', reason: '原句同时给出了站外联系入口和交易动作。' };
      }
      if (!/(?:去|前往|请到|请看|移步|扫码|加|添加|关注|点击|点开|私信|发给我|领取|置顶评论领|下载(?:安装|插件|工具|资料)|领链接)/i.test(clause) &&
          !/^(?:下载|领取|自取)/.test(right.trim())) return null;
      return { confidence: 'low' };
    }
    return {};
  }

  const isCustom = (candidate) => candidate.rule.category === 'custom';
  function nonOverlapping(candidates) {
    candidates.sort((a, b) => a.start - b.start || b.end - a.end || Number(isCustom(b)) - Number(isCustom(a)));
    let lastEnd = 0;
    return candidates.filter((candidate) => {
      if (candidate.start < lastEnd) return false;
      lastEnd = candidate.end;
      return true;
    });
  }
  function phraseMatches(text, rules, fieldTopic) {
    const candidates = [];
    const custom = [];
    for (const rule of rules) {
      if (!rule.pattern) continue;
      for (const hit of text.matchAll(rule.pattern)) {
        const start = hit.index;
        const end = start + hit[0].length;
        const context = contextFor(rule, text, start, end, fieldTopic);
        if (context !== null) (rule.category === 'custom' ? custom : candidates).push({ rule, start, end, context });
      }
    }
    const builtins = nonOverlapping(candidates);
    if (!custom.length) return builtins;
    const priority = builtins.filter(({rule, context}) => (context.confidence || rule.confidence) === 'high');
    let cursor = 0;
    for (const entry of nonOverlapping(custom)) {
      while (cursor < priority.length && priority[cursor].end <= entry.start) cursor += 1;
      const claim = priority[cursor];
      if (claim && claim.start < entry.end) {
        const advice = '「' + entry.rule.term + '」' + entry.rule.suggestion;
        (claim.context.customAdvice ||= []).push(advice);
      } else builtins.push(entry);
    }
    return nonOverlapping(builtins);
  }

  function firstActive(fields, pattern, id = 'disclosure', preferAction = false) {
    let fallback = null;
    for (const [field, text] of Object.entries(fields)) {
      for (const hit of text.matchAll(pattern)) {
        const context = contextFor({ id }, text, hit.index, hit.index + hit[0].length, '');
        if (context.context) continue;
        const anchor = { field, start: hit.index, end: hit.index + hit[0].length };
        if (!preferAction || /^(?:点|戳|打开|通过|去|到)/.test(hit[0])) return anchor;
        fallback ||= anchor;
      }
    }
    return fallback;
  }

  function disclosureCheck(fields, byField) {
    if (Object.values(fields).some((s) => adLabel.test(s))) return null;
    const paid = firstActive(fields, paidAction, 'paid_signal');
    let purchase = firstActive(fields, purchaseAction, 'purchase_signal', true);
    if (!purchase) {
      for (const [field, list] of Object.entries(byField)) {
        const link = list.find((p) => p.rule.id === 'div_link' && !p.context.context);
        if (link) { purchase = {field, start:link.start, end:link.end}; break; }
      }
    }
    const promotion = firstActive(fields, promoAction);
    const combined = Object.values(fields).join('\n');
    const experience = purchase && firstActive(fields, new RegExp(share, 'g'));
    const experienceSale = purchase && experience;
    const recommendedProduct = promotion && (Object.values(byField).some((list) => list.some((p) => p.rule.category === 'brand_relation' && !p.context.context)) ||
      /(?:这款|这瓶|这件|这盒|这支|收纳包|面霜|精华液|洗发水)/.test(combined));
    const selfPurchased = /自费(?:买|购)|自购|自己(?:花钱)?买的|自掏腰包/.test(combined);
    let saleAnchor = promotion || purchase;
    if (experienceSale && !promotion && byField[purchase.field].some((p) => p.start < purchase.end && purchase.start < p.end)) {
      // The URL already has a destination card. Anchor the separate disclosure check to the review wording.
      saleAnchor = experience;
    }
    const anchor = paid || (experienceSale && saleAnchor) || (recommendedProduct && !selfPurchased && promotion);
    if (!anchor) return null;
    let reason = '有商品推荐，文字本身看不出是否收取报酬、获赠产品或带佣。';
    let suggestion = '如果是自购分享，可保留真实体验；如果是合作，说明实际关系并核对发布页的合作标识。';
    if (experienceSale) {
      reason = '体验或推荐文字附有购买入口，标题和正文开头未见独立的「广告」标识。';
      suggestion = '若这篇属于互联网广告，应显著标明「广告」。发布前同时核对平台实际展示的标识。';
    } else if (paid) {
      reason = '原文提到付费、赠样或佣金等商业利益，请核对显著披露。';
      suggestion = '说明实际合作关系，并核对平台合作标识；构成广告时应当让读者辨明广告性质。';
    }
    return { ...anchor, rule: BUILTIN_RULES.find((r) => r.id === 'disclosure'),
      context: { confidence: experienceSale || paid ? 'high' : 'low', reason, suggestion } };
  }

  // Only quote an affirmative physical use already in the author's nearby text.
  function usageInDraft(original, end) {
    const nearby = original.slice(end, end + 160).split(/\r?\n\s*\r?\n/u)[0];
    const sentences = nearby.match(/[^。.!！?？；;\n]+[。.!！?？；;]?/gu) || [];
    const drawback = /但是|不过|结果|反而|却|刮花|划伤|挤坏|放不下|装不下|不方便|容易|磨损/;
    for (const [index, sentence] of sentences.slice(0, 2).entries()) {
      if (/另一|另一个|其他款|旧包|据说|听说|室友|(?:有人|商家|卖家|客服|朋友|同事|店员|[他她])(?:跟我|对我)?(?:的包|说|建议|提醒)/.test(sentence)) break;
      if (/[?？]|不能|不可|无法|不要|请勿|没有|没法|别把|不建议|不适合|不宜|不应|难以|并非/.test(sentence)) continue;
      const use = sentence.match(/把[\p{Script=Han}、A-Za-z0-9 ]{1,26}?(?:放在一起|收在一起|装在一起|分开收好|分类收好|分层放好|放到一处)/u);
      if (!use || /最|保证|功效|治疗|官方|联名/.test(use[0])) continue;
      const lead = sentence.slice(0, use.index).split(/[，,：:]|\p{Extended_Pictographic}\uFE0F?/u).pop().trim();
      const rest = sentence.slice(use.index + use[0].length).trim();
      if (!/^(?:我(?:平时|一般|会|就)?|它(?:能|可以)?|用它(?:可以|能)?|可以|能|刚好|直接)?$/.test(lead)) continue;
      if (rest && !/^[，,。.!！；;]/.test(rest)) continue;
      if (drawback.test(rest) || drawback.test(sentences[index + 1] || '')) continue;
      return use[0];
    }
    return '';
  }

  function summarize(original, candidates, positions) {
    const categories = Object.fromEntries(Object.entries(CATEGORIES).map(([key, cat]) =>
      [key, { ...cat, count: 0, matches: [] }]));
    const paragraphs = [];
    for (const line of original.matchAll(/[^\r\n\u2028\u2029]+/gu)) {
      if (line[0].trim()) paragraphs.push({start:line.index, end:line.index + line[0].length});
    }
    let paragraphIndex = 0;
    const matches = candidates.sort((a, b) => a.start - b.start).map(({ rule, start, end, context }) => {
      if (positions) {
        start = positions[start];
        end = positions[end - 1] + 1;
      }
      const matchedText = original.slice(start, end);
      while (paragraphIndex + 1 < paragraphs.length && start >= paragraphs[paragraphIndex + 1].start) paragraphIndex++;
      const paragraph = paragraphs[paragraphIndex] || {start:0, end:original.length};
      const match = { ruleId: rule.id, category: rule.category, term: rule.term, index: start,
        length: end - start, matchedText, paragraph:paragraphIndex + 1, paragraphCount:paragraphs.length,
        paragraphStart:paragraph.start, paragraphEnd:paragraph.end,
        snippet: original.slice(Math.max(paragraph.start, start - 14), Math.min(paragraph.end, end + 14)),
        confidence: rule.confidence, context: 'normal', note: '', basis: rule.basis,
        reason: rule.reason, suggestion: rule.suggestion, ...context };
      if (rule.category === 'brand_relation' && rule.id !== 'brand_authority' && match.context === 'normal') {
        const use = usageInDraft(original, end);
        if (use) match.suggestion = '核对商品页上的实际品牌和品名。如果想推荐的是用途，可以沿用原文「' + use + '」。';
      }
      categories[rule.category].matches.push(match);
      categories[rule.category].count += 1;
      return match;
    });
    const highCount = matches.filter((m) => m.confidence === 'high').length;
    const contextCount = matches.filter((m) => m.context !== 'normal').length;
    // The archived exporter consumes score fields. The popup only exposes editorial checks.
    const score = Math.min(100, matches.reduce((n, m) => n + (m.confidence === 'high' ? CATEGORIES[m.category].weight : 0), 0));
    const [riskLevel, riskLabel] = score >= 70 ? ['high', '优先复核'] : score >= 30 ? ['medium', '建议复核'] :
      score ? ['low', '有提示'] : ['safe', '未见优先复核项'];
    return { matches, categories, score, riskLevel, riskLabel, totalMatches: matches.length, highCount,
      lowCount: matches.length - highCount, reviewCount: matches.length - highCount - contextCount, contextCount };
  }

  function checkFields(fields = {}, options = {}) {
    const title = String(fields?.title || '');
    const body = String(fields?.body || '');
    const titleView = scanView(title);
    const bodyView = scanView(body);
    const folded = { title: titleView.text, body: bodyView.text };
    const rules = [...parseCustomWordlist(options?.customWords), ...BUILTIN_RULES];
    const lead = folded.body.trimStart().slice(0, 90).split(stopSentence)[0];
    const byField = { title: phraseMatches(folded.title, rules, lead), body: phraseMatches(folded.body, rules, folded.title.slice(0, 90)) };
    const disclosure = disclosureCheck(folded, byField);
    if (disclosure) byField[disclosure.field].push(disclosure);
    const t = summarize(title, byField.title, titleView.positions);
    const b = summarize(body, byField.body, bodyView.positions);
    return { title: t, body: b, total: t.totalMatches + b.totalMatches, high: t.highCount + b.highCount,
      low: t.lowCount + b.lowCount, review: t.reviewCount + b.reviewCount, contextual: t.contextCount + b.contextCount };
  }

  function scanText(text, options) {
    return checkFields({ body: text }, options).body;
  }

  // Group within one field only. Quotations, user notes and different advice stay separate.
  function groupMatches(matches, byParagraph = false) {
    const groups = new Map();
    for (const m of matches) {
      const key = JSON.stringify([byParagraph ? m.paragraph : 0, m.ruleId, m.matchedText, m.context, m.confidence, m.reason, m.note, m.suggestion, m.customAdvice]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    return [...groups.values()];
  }

  function reviewGroups(result, order) {
    const byParagraph = order === 'paragraph';
    const groups = ['title', 'body'].flatMap(field => groupMatches(
      result[field].matches.filter(m => m.context === 'normal'), byParagraph
    ).map(matches => ({field, matches})));
    if (!byParagraph) groups.sort((a, b) => Number(b.matches[0].confidence === 'high') - Number(a.matches[0].confidence === 'high'));
    return groups;
  }

  function locationLabel(fieldLabel, match) {
    return match.paragraphCount > 1 ? fieldLabel + '第 ' + match.paragraph + ' 段' : fieldLabel;
  }

  return { CATEGORIES, BUILTIN_RULES, explicitCritique, trailingWarning, customWordLines, parseCustomWordlist, scanText, checkFields, groupMatches, reviewGroups, locationLabel };
});
