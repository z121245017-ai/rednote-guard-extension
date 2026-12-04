(function(root,factory){root.RednoteEngine=factory(root.XHSCompliance,undefined,undefined,true);})(globalThis,function(legacy,pack,license,browser){
 'use strict';
 pack??={rules:[],niches:{},version:'2.0.0'};
 if(pack.encoding==='rednote-table-v2')pack={...pack,rules:pack.rows.map((r,i)=>({id:'packed_'+i,trigger:r[0],nicheScope:[pack.nicheKeys[r[1]]],severity:['must_fix','review','ai_slop'][r[2]],reason:pack.reasons[r[3]],rewrites:r.slice(4,7),windowChars:18,safeContexts:['negation','critical_quote'],dangerBoosters:['guarantee','universal'],replaceScope:'clause'}))};
 const labels={must_fix:'红笔必改',review:'语境复核',ai_slop:'去掉套话'};
 const core=[
  {id:'core_obfuscated',pattern:/(?:加|添加|联系)(?:我|客服|一下)?\s*(?:v\s*[·._\- ]*\s*亻\s*言|薇\s*信|微\s*[·._\- ]+\s*信|v\s*[·._\- ]+\s*x)/gi,group:'traffic'},
  {id:'core_profile',pattern:/主页(?:的)?置顶(?:笔记)?(?:领|拿|取)(?:取)?(?:资料|链接|群码)/g,group:'traffic'},
  {id:'core_comment',pattern:/评论区(?:扣|打|回|留)\s*[1１一](?:我)?(?:给你|给|发你|发|领|拿)(?:送)?(?:链接|资料|群码)/g,group:'traffic'},
  {id:'core_skin_scare',pattern:/毁容式护肤/g,group:'medical',severity:'review',reason:'「毁容」把护肤习惯和严重伤害连在了一起。正文给出的依据能支持这个说法吗？'},
  {id:'core_child_diagnosis',pattern:/(?:宝宝|孩子|儿童|娃)(?:睡觉|睡着后|夜里|一到晚上)?(?:满头大汗|头部出汗|睡觉出汗)[，,]\s*(?:就是|说明|是)(?:内有实热|脾虚|缺钙)/g,group:'medical',severity:'review',reason:'原文从一个表现直接断定了原因。可以写下观察，把原因和诊断依据分开交代。'},
  {id:'core_chart_rank',pattern:/(?:常年|连续多年)?霸榜[\p{Script=Han}]{0,10}no\.\s*1(?![\d.])/giu,group:'advertising_extreme',severity:'review',reason:'这里说的是榜单第一。可以核对榜单名称、统计时间和比较范围。'},
  {id:'core_study_hours',pattern:/(?:你学|学)(\d{1,2})小时\s*=\s*别人学(\d{1,2})小时/g,group:'education',severity:'review',reason:'这句话把你的学习时间换算成了别人的学习效果。这个对比是怎样得出来的？',accept:m=>+m[1]>0&&+m[2]>+m[1]},
  {id:'core_first_order',pattern:/(?:每个(?:人|学员)|所有学员|人人)都(?:肯定|一定)能拿到(?:第一笔|首笔)(?:订单|单)/g,group:'yield',severity:'review',reason:'这句保证每个学员都能接到单。你能确认的是课程内容，还是每个人的结果？'},
  {id:'core_recurrence',pattern:/闭口(?:以后|从此|之后)?再也不会(?:长|复发|反复)/g,group:'medical',severity:'review',reason:'“再也不会长”把以后的效果也说定了。这是原稿能够证实的吗？'},
  {id:'core_profit',pattern:/保底月入(?:过万|[0-9一二两三四五六七八九十]+万)|零基础躺赚|(?:稳赚|保证)(?:月入|日赚)(?:过[万千]|[0-9一二两三四五六七八九十万千]+)/g,group:'yield'},
  {id:'core_cure',pattern:/(?:[0-9一二两三四五六七八九十]+天)?根治(?:闭口|痘痘)|敏感肌包好|(?:7|七)天根治闭口/g,group:'medical'}
 ];
 const advice={
  traffic:['想拿到内容，还得让读者另外找人或留暗号。这一步可以省下来。',['想看细节的话，先往下读','有想问的，可以直接在这篇下面聊','不用留暗号，有问题就在这儿说']],
  yield:['“保底”把每个人能赚多少都说定了。时间和花销一变，到手的钱也会变。',['每个月能赚多少并不固定','这份收入没有固定数','收入多少，要看各自的情况']],
  medical:['这句连效果和时间都替读者定好了，每个人的皮肤反应可能差很多。',['皮肤闹脾气的时候，先别一下子换好几样','适不适合自己的皮肤，还得慢慢看','要是一直不舒服，找皮肤科医生聊聊更踏实']],
  advertising_extreme:['这句像是把所有同类都比过了。读者更容易判断的是自己在意的那一点。',['合不合适，先看自己平时怎么用','挑的时候，可以把在意的地方挨个比一比','要不要选它，还得看你想解决什么问题']],
  medical_efficacy:['读起来像是在保证效果，个人感受很难替别人作准。',['每个人的情况都不太一样','这件事光看一篇笔记，还真说不准','如果是身体不舒服，先跟医生聊聊']],
  brand_relation:['这个外号容易让人以为两家品牌有关联。',['认准包装上写的牌子就好','长得像，也要分开看各自的牌子','挑这件的时候，可以先看看标签上的全名']],
  disclosure:['读者会想知道，这次推荐和品牌有没有合作。',[]],
  education:['这句提前给了分数或录取结果，读者的起点和练习时间各有不同。',['能留多少时间练习，比先猜分数实际','先看看课程要花几个晚上，再决定报不报','课可以一起上，进度还是各走各的']],
  investment:['这笔钱未来能不能赚回来，这句话说得太满了。',['先看看如果亏了，自己能不能承受','这笔钱有可能赚，也有可能亏','别急着想回本，先算算要拿出多少钱']],
  review_incentive:['好评和奖励写在一起，读者会分不清是真心推荐还是为了领奖。',['喜欢哪里、不习惯哪里，都可以照实说','用下来什么感受，评价就怎么写','好不好用，留给真正用过的人讲']],
 };
 advice.traffic_diversion=advice.traffic;
 const priceAdvice=['“全网最低”包含了对其他店的判断，价格和适用条件更容易核实。',[]];
 const safePatterns=[
  [/我最喜欢[^，。！？\n]{0,14}/g,'“我最喜欢”说的是自己的喜好，读者能看出是谁在选。'],
  [/我最(?:常穿|常用|常看|常点|满意|在意|不喜欢|后悔)[^，。！？\n]{0,12}/g,'这里讲的是自己的习惯或感受。'],
  [/踩过最冤的坑/g,'“踩过”把范围圈在自己的经历里，可以照原样留着。'],
  [/最适合我[^，。！？\n]{0,12}/g,'原句明确限定了自己的使用情况。'],
  [/建议先试小样/g,'这是谨慎的试用建议，没有保证效果。'],
  [/看配料表成分|成分表/g,'这是核对商品信息的动作，不是功效承诺。'],
  [/(?<!全网|销量)第一[次步天口站单趟回碗杯顿晚场套双台支瓶盒把张家笔颗]/g,'这里的“第一”表示顺序，没有给商品排名。'],
  [/最高(?:气温|分辨率|层)[^，。！？\n]{0,8}/g,'这是参数或位置描述，需按实际信息核对。'],
  [/(?:[0-9]+|[一二两三四五六七八九十]+)\s*周觉得没那么红/g,'这是有限的个人观察，没有承诺治疗或统一见效。'],
  [/(?:进度|完成度|电池电量)(?:已经)?(?:达到|显示|是|为)?100%(?!有效|安全|成功|见效)/g,'这里记录进度或电量，不是在保证商品效果。'],
  [/最高分(?:是|为)[^，。！？\n]{0,12}(?:统计|公布)/g,'这是限定范围的成绩记录，不是未来成绩保证。'],
  [/本月副业复盘/g,'这是复盘主题，没有许诺别人的收入。']
 ];
 function view(original){let text='',positions=[];for(let i=0;i<original.length;i++){const c=original[i];if(/[\u200b\u00ad\ufeff\u2060]/.test(c))continue;text+=/[！-～]/.test(c)?String.fromCharCode(c.charCodeAt(0)-65248):c;positions.push(i);}return {text,positions};}
 function clauseBounds(text,index,length){let start=index,end=index+length;while(start>0&&!/[，,。！？!?；;\n\r：:]/.test(text[start-1]))start--;while(end<text.length&&!/[，,。！？!?；;\n]/.test(text[end]))end++;while(start<index&&/[\s“「『"'‘]/.test(text[start]))start++;while(end>index+length&&/[\s”」』"'’]/.test(text[end-1]))end--;return {start,end};}
 const thresholdPitch=/(?:没有|没|无|无需|不用|不必|不需要|不要|不会|不懂)[^，,。！？!?；;\n]{0,14}(?:也能|也可以|也可|照样|一样能|都能|都可以|就能|就可以|照常|轻松|直接)|(?:不要|不用|无需|不必|不需要|没有|没)(?:任何)?(?:经验|基础|门槛|本钱|成本|学费|囤货|投资|花钱|出镜|露脸|学历|粉丝|押金|费用)/;
 const urgencyPitch=/(?:别|不要|不能|不可|勿|切勿)(?:再)?(?:错过|犹豫|忘记|忘了|漏掉|不信|怀疑|等(?:待|了|啦|$)|再等)|别再(?:找|翻|等|比)[^，,。！？!?；;\n]{0,8}[了啦](?:这就是|这里就是)/;
 const prohibitionDenial=/(?:别轻?信|不要相信|别相信|不相信|别写|不要写|切勿|严禁|禁止|拒绝|警惕|谨防|不保证|不承诺|不宣称|不要|不能|不该)[^，,。！？!?；;\n]{0,12}$/;
 const copularDenial=/(?:并非|并不算|算不上|称不上|谈不上|不是|不算|没有)(?:宣称过?|说过|说要|保证过?|承诺过?|标注过?|写过?)?(?:任何|什么|这种|那种)?(?:所谓的?|真正的|真的?)?\s*[“「『"'‘]?\s*$/;
 function decision(rule,text,start,end){
  const w=rule.windowChars||18,left=text.slice(Math.max(0,start-w),start).split(/[，,。！？!?；;\n]|但是|不过|可是|然而|反而|却|但/).pop(),right=text.slice(end,end+w).split(/[。！？!?；;\n]/)[0];
  const safe=rule.safeContexts||['negation','critical_quote'];
  if(safe.includes('critical_quote')&&legacy.explicitCritique(text,start,end))return {safe:true,reason:'这里在否认、追问或撤回前面的说法。'};
  if(safe.includes('critical_quote')&&legacy.trailingWarning(text,end,start))return {safe:true,reason:'后半句在提醒读者别信，前面是拿来举例的话。'};
  if(safe.includes('negation')&&!thresholdPitch.test(left)&&!urgencyPitch.test(left)&&(prohibitionDenial.test(left)||copularDenial.test(left)))return {safe:true,reason:'前面是在劝人别信，或明确否认这件事。把后面的词单拎出来标红，会把意思读反。'};
  if(safe.includes('critical_quote')&&/商家说|卖家说|广告写|客服说|有人说|号称/.test(left)&&/不信|不认同|没依据|没有依据|别信|骗局|骗人|不靠谱/.test(right))return {safe:true,reason:'作者在质疑引述内容，并没有替它作保证。'};
  // Boosters do not override a scoped denial; they clarify genuinely affirmative claims.
  const boosted=(rule.dangerBoosters||[]).some(b=>b==='guarantee'?/保证|包好|包治|保底|永不|根治/.test(left+text.slice(start,end)+right):b==='universal'?/人人|所有人|全网|全城|全行业/.test(left+text.slice(start,end)+right):false);
  return {safe:false,boosted};
 }
 function fallback(m){if(m.category==='advertising_extreme'&&/价|便宜/.test(m.matchedText))return priceAdvice;return advice[m.category]||advice[m.group]||[m.reason,[]];}
 // Keep the author's noun phrase in free copy. Only specialise a complete product + claim clause.
 function productRewrites(original,hit){
  if(hit.index+hit.length!==hit.end||!(hit.category==='advertising_extreme'||hit.group==='medical'||hit.category==='medical_efficacy'))return hit;
  const prefix=original.slice(hit.start,hit.index);
  const noun=/^((?:这|那)(?:款|支|瓶|把|个|件|套|台|盒|只|双|张)[\p{L}\p{N}· -]{1,18}?)(?:全网|同类里|号称)?$/u.exec(prefix)?.[1];
  if(!noun||/保证|也能|可以|听说|号称|承诺|宣称|说是|真的|(?:最|非常)好|我|说|送|觉得|买过/.test(noun))return hit;
  const medical=hit.group==='medical'||hit.category==='medical_efficacy';
  const question=medical?'你实际观察到什么？可以写触感、使用多久，或你还没法判断的地方。':'你实际比较了哪一点？写下自己能确认的差别就好。';
  return {...hit,source:original.slice(hit.start,hit.end),rewrites:[],observationSubject:noun,reason:question};
 }
 function observationChoice(hit,input){
  const value=String(input).trim();
  if(!hit.observationSubject||!value||/[\r\n]/.test(value))return '';
  return hit.observationSubject+'，'+value;
 }
 // Record direct speech once per field, including quotes that span commas or sentences.
 function quoteRanges(text){
  const pairs={'“':'”','「':'」','『':'』','‘':'’','"':'"',"'":"'"};
  const stack=[],ranges=[];
  for(const mark of text.matchAll(/[“”「」『』‘’"']/g)){
   const [c]=mark,i=mark.index;
   if(c==="'"&&/[a-z0-9]/i.test(text[i-1]||'')&&/[a-z0-9]/i.test(text[i+1]||''))continue;
   if(stack.length&&stack.at(-1).close===c){
    const range=stack.pop();range.end=i+1;range.paired=true;
   }else if(pairs[c]){
    const range={start:i,end:text.length,close:pairs[c],paired:false};ranges.push(range);stack.push(range);
   }else ranges.push({start:i,end:i+1,paired:false});
  }
  return ranges;
 }
 const disclosureTag=/(?:【[^】]*(?:广告|合作|推广|赞助|赠样)[^】]*】|[#＃](?:广告|合作|推广|赞助|品牌合作))/;
 const amountAtEnd=/((?:券后|到手|实付|标价|售价|原价)?)([0-9０-９]+(?:[.．][0-9０-９]{1,2})?|[零一二两三四五六七八九十百千万]+)(元|块钱?)$/u;
 function priceChoices(hit,input){
  if(!hit.priceEntry)return [];
  const value=String(input).trim().normalize('NFKC');
  if(!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(value))return [];
  return ['标价','券后','实付'].map(kind=>hit.pricePrefix+kind+value+'元');
 }
 // Each proposal changes only its displayed span. Evidence for a different
 // sentence or field may justify an edit, but is never copied into the author's mouth.
 function contextualChoice(text,hit,field,fields){
  const end=hit.index+hit.length,after=text.slice(end),before=text.slice(hit.start,hit.index);
  const offer=(start,stop,value,label,reason)=>({...hit,start,end:stop,source:text.slice(start,stop),rewrites:[value],choiceLabels:[label],reason});
  if(hit.severity==='ai_slop'&&pack.style?.removableOpeners?.includes(hit.ruleId.slice(3))){
   const following=/^[，,][ \t]*([^，,。！？!?；;\n\r]{2,100})(?=[，,。！？!?；;\n\r]|$)/u.exec(after);
   if(!before.trim()&&following&&!/[“”「」『』]/.test(following[1])){
    return offer(hit.index,end+following[0].length,following[1],'直接从原来的下一句开讲','喜欢这个开场可以留着。也可以跳过开场，直接讲你接下来写的事。');
   }
   return {...hit,rewrites:[],manualReason:'这是你的行文口吻。想改时可以自己接下一句。'};
  }
  if(hit.severity==='ai_slop'&&hit.ruleId.startsWith('ai_')){
   return {...hit,rewrites:[],manualReason:'这个词要放回整段看。想写得更具体，可以选中它自己改，也可以保留自己的口吻。'};
  }
  if(hit.ruleId==='med_weight'){
   if(field==='title'&&!before.trim()&&/^[！!。.\s]*$/.test(after)&&/吃|食谱|早餐|午餐|晚餐|沙拉/.test(fields.title)){
    const list=/(?:食材(?:准备|清单)?|准备食材)[：:]\s*([\s\S]{4,180}?)(?=(?:做法|步骤)[：:])/.exec(fields.body)?.[1];
    const ingredients=list&&Array.from(list.matchAll(/(?:^|[\s，,、])([\p{Script=Han}]{1,8})\s*[0-9一二两三四五六七八九十半]+(?:小|大)?(?:颗|个|根|块|片|只|克|杯|勺|毫升|g)(?=[\s，,、。✨]|$)/gu),m=>m[1]);
    if(ingredients?.length>=2&&!/药|胶囊|针剂|处方|冲剂/.test(list)){
     const names=[...new Set(ingredients)].slice(0,3);
     if(names.length>=2)return offer(hit.index,end,names.slice(0,-1).join('、')+'和'+names.at(-1)+'这样搭','把减重承诺换成原稿食材','正文给了食材和做法。想分享这顿饭，可以保留食谱主题，撤掉具体的减重承诺。');
    }
   }
   return {...hit,rewrites:[],manualReason:'这是你自己的体重记录，还是给读者的承诺？把对象和条件说清楚再改。'};
  }
  if(hit.ruleId==='adv_10'){
   const recommendation=/^(值得(?:来一趟|一试|去看看|一去|试试)|够用)/.exec(after);
   const sentence=text.slice(hit.start,hit.end);
   if(recommendation&&!/剂量|药量|疗程|治病|治愈|根治|救命|防护|安全带|防撞|投资|保本|收益/.test(sentence))return offer(hit.index,end+recommendation[0].length,recommendation[0],'只收一下语气','推荐可以留着，删去“绝对”就读得通。');
   const pitch=/^可以闭眼冲(?:哈|呀|啦)?/.exec(after);
   if(pitch&&field==='body'&&/试色/.test(fields.title)&&/图[一二12][^。！？\n]{0,24}(?:薄涂|厚涂|涂了)/.test(after.slice(pitch[0].length,pitch[0].length+120))){
    return offer(hit.index,end+pitch[0].length,'可以先看试色','邀请读者看试色','标题和下文都有试色。想让同唇色的读者自己选，可以指给她看。');
   }
  }
  if(hit.ruleId==='adv_15'&&field==='title'&&/^[\p{Script=Han}\p{N}· ]{3,20}$/u.test(before)&&
     !/是|称|算|了|属于|堪称|所谓|没有|的$|我想|打破|突破/.test(before)&&
     /^(?:[：:｜|✨]\s*)[\p{L}\p{N}]{2}/u.test(after)&&fields.body.trim()){
   return offer(hit.start,end,before,'保留主题和后半句','标题后半句已经写出了看点，只拿掉“天花板”也能读通。');
  }
  return null;
 }
 function comparisonChoice(hit,shops){
  const n=String(shops).trim().normalize('NFKC');
  if(!hit.comparisonEntry||!/^(?:[2-9]|[1-9]\d{1,2})$/.test(n))return '';
  const prefix=hit.pricePrefix||'';
  return (prefix?prefix+'，':'')+'同规格同优惠比了'+n+'家，这家价格最低';
 }
 function prepareRewrite(text,hit,quotes,field,fields){
  if(['custom','disclosure'].includes(hit.category))return hit;
  const stop=hit.index+hit.length;
  const before=text.slice(hit.start,hit.index),after=text.slice(stop,hit.end);
  const manual=reason=>({...hit,rewrites:[],manualReason:reason});
  if(hit.ruleId==='core_first_order'||hit.ruleId==='core_recurrence')return manual('这里替所有人保证了结果。可以写明适用条件，或换成你能确认的具体事实。');
  const quoted=quotes.filter(q=>(q.start<hit.end&&hit.start<q.end)||(!q.paired&&(q.start===hit.end||q.end===hit.start)));
  if(quoted.length){
   return manual('这是别人说的话。可以保留引述，也可以回到原文说明你怎么看。');
  }
  const lead=text.slice(Math.max(0,hit.start-32),hit.start);
  if(/[：:]\s*$/.test(lead)||/(?:写着|写成了|据说|号称|宣称|说是|说)$/.test(before))return manual('这里可能在引述原话。请保留说话人，自己决定要不要改。');
  const local=contextualChoice(text,hit,field,fields);
  if(local)return local;
  const price=hit.category==='advertising_extreme'&&/价|便宜/.test(hit.matchedText);
  const medical=hit.group==='medical'||hit.category==='medical_efficacy';
  if(after.trim())return manual('风险词后面还有原稿细节。请回到原文，只改想改的那一处。');
  const amount=amountAtEnd.exec(before);
  if((price||medical)&&amount){
   const subject=before.slice(0,amount.index),[,kind,number,unit]=amount;
   const variants=[before];
   if(subject&&!/(?:满|减|省|抵|抵扣|优惠|返|差|邮费|运费|定金|尾款|押金|加价|另付|每|不足|超过|低于|不到|约|至少|至多|不超过|不满|从|到|至|[~～—–－，,：:-])$/.test(subject)){
    variants.push(subject+'，'+amount[0],subject+'，'+(kind?kind+'是':'价格是')+number+unit);
   }
   return {...hit,source:text.slice(hit.start,hit.end),rewrites:variants,comparisonEntry:price,pricePrefix:before,choiceLabels:['只保留价格','分开写','换个说法']};
  }
  const size=price&&/^(.*?)(宽|长|高|重|净含量)([0-9０-９.．]+(?:厘米|毫米|毫升|公斤|千克|克|升|cm|mm))$/i.exec(before);
  if(size){
   const [,subject,label,value]=size;
   return {...hit,source:text.slice(hit.start,hit.end),rewrites:[before,subject+'，'+label+value,subject+'的'+({宽:'宽度',长:'长度',高:'高度',重:'重量',净含量:'净含量'}[label])+'是'+value],choiceLabels:['只留原稿规格','分开写','换个说法']};
  }
  if(price){
   const bare=before.replace(disclosureTag,'').trim();
   if(bare&&(!/^[\p{L}\p{N}· -]{1,20}$/u.test(bare)||/\d|[０-９]|说|写|的确|姐姐|送|保证|觉得|号称|并非|不是|没|只有|还有|比|买到|是|才|不|最|可能|一定|能|仅|限|我/.test(bare)))return manual('这句还带着你的判断或条件。保留原意，补上你能确认的价格就好。');
   return {...hit,source:text.slice(hit.start,hit.end),priceEntry:true,comparisonEntry:true,pricePrefix:before,rewrites:[],reason:'想说这家更便宜，可以写你实际比过的范围。只想报个价，也可以只留金额。'};
  }
  if(!hit.rewrites?.length)return hit;
  if(medical||hit.category==='advertising_extreme'){
   if(!disclosureTag.test(before)&&!/[\d０-９元券折]/.test(before)){
    const product=productRewrites(text,hit);
    if(product!==hit)return product;
   }
  }
  if(before.trim()){
   // An isolated pitch qualifier carries no independent author facts.
   const onlyPitch=/^(?:没有|没|无需|不用|零|无)(?:任何)?(?:经验|基础|本钱|粉丝|门槛)(?:也能|也可以|就能|照样能)?$/;
   if(!(hit.severity==='ai_slop'&&/^(?:这里|这篇|这次)$/.test(before.trim()))&&!(hit.group==='yield'&&onlyPitch.test(before.trim())))return manual('这句还有你自己的信息。回到原文会选中提醒处，可以只改这几个字。');
  }
  if(['advertising_extreme','medical_efficacy'].includes(hit.category))return manual('这处需要你确认比较对象或实际效果，建议回到原句改。');
  return hit;
 }
 function overlap(a,b){return a.index<b.index+b.length&&b.index<a.index+a.length;}
 // The editor offers one contiguous deletion, anchored to the exact original field.
 // Compatibility callers of checkFields can still inspect historical suggestion metadata.
 function editorialHit(text, hit, quotes, field, fields) {
  const start=hit.index, end=start+hit.length;
  const prefix=text.slice(hit.start,start), suffix=text.slice(end,hit.end);
  const prior=text.slice(0,start).split(/[，,。！？!?；;\n\r]/).at(-1);
  const clause=text.slice(hit.start,hit.end);
  const manual=(tip,reason=hit.reason)=>({...hit,reason,rewrites:[],manualReason:tip});
  const deletion=(a,b,from,to,label,reason)=>{
   const source=text.slice(from,to);
   const retained=text.slice(from,a)+text.slice(b,to);
   return {...hit,start:from,end:to,source,deleteStart:a,deleteEnd:b,rewrites:[retained],choiceLabels:[label],reason};
  };
  if(hit.category==='custom')return manual(hit.suggestion);
  if(hit.category==='disclosure'){
   const explicit=/品牌(?:方)?(?:付费|赞助|赠送|邀约)|寄来|返佣|佣金/.test(hit.matchedText);
   return explicit?manual('保留原来的合作说明，再看发布页上的标识是否清楚。','稿子里已经交代了合作关系，可以再核对读者在哪里能看到。'):
    manual('如果是自购，照实写就好。如果有合作、赠样或佣金，再核对原稿和发布页上的说明。','文字里出现了推荐或购买线索，单凭这篇稿子看不出合作关系。');
  }
  if(quotes.some(q=>q.start<hit.end&&q.end>hit.start||!q.paired&&(q.start===hit.end||q.end===hit.start))||
    /(?:写着|写成了|据说|号称|宣称|声称|说是|说过|商家说|客服说|他说|她说|它说|有人说)[^，,。！？!?；;\n]{0,20}$/.test(prior)||
    /[：:]\s*$/.test(text.slice(0,hit.start))){
   return manual('如果这是引用，保留谁说的和原话。想补充自己的判断，可以接在引述后面。','这几个字可能是引述。是谁在说，会改变这句话的意思。');
  }
  const ambiguous=/(?:并非|不是|不能|不会|不算|不一定|没说|不敢|未必|如果|是否|难道|怎么能|不见得|谈不上|所谓|[“”「」『』"'？?])/.test(clause)||
    /^[？?]/.test(text.slice(hit.end))||/[不没未非无别]$/.test(prior);
  const price=hit.category==='advertising_extreme'&&/价|便宜/.test(hit.matchedText);
  if(price){
   if(!ambiguous&&!suffix.trim()&&amountAtEnd.test(prefix)&&/^(?:全网最低价|全网最便宜)$/.test(hit.matchedText))
    return deletion(start,end,hit.start,end,'只删「'+hit.matchedText+'」','这句已经写了金额。只想报价格，可以删掉全网比较，券后价和原有条件都会留下。');
   return manual('想做横评，写清比的是哪几款、什么规格，优惠和赠品是否相同。只报价格，就留下原稿里已确认的金额和条件。',priceAdvice[0]);
  }
  if(!ambiguous && (hit.ruleId==='adv_10'||hit.ruleId==='adv_15'||hit.severity==='ai_slop')){
   const candidate=contextualChoice(text,hit,field,fields);
   if(candidate?.rewrites?.length===1){
    const {start:from,end:to}=candidate, value=candidate.rewrites[0];
    const paragraph=text.slice(0,start).split(/\n\s*\n/).at(-1)+text.slice(start).split(/\n\s*\n/)[0];
    const highStakes=/医美|医药|整形|手术|用药|注射|疗程|治疗|急救|借贷|保本|理财产品|剂量|防撞|安全带/.test(fields.title+'\n'+paragraph);
    if(hit.ruleId==='adv_10'&&!highStakes&&candidate.source===hit.matchedText+value)
     return deletion(start,end,from,to,'只删「'+hit.matchedText+'」',candidate.reason);
    if(hit.ruleId==='adv_15'&&candidate.source===value+hit.matchedText)
     return deletion(start,end,from,to,'只删「'+hit.matchedText+'」',candidate.reason);
    if(hit.severity==='ai_slop'&&from===start&&text.slice(end,to).match(/^[，,][ \t]*/)?.[0]+value===text.slice(end,to))
     return deletion(start,to-value.length,from,to,'跳过这句开场',candidate.reason);
   }
  }
  if(hit.ruleId==='adv_12'&&/^(?:100%|百分百)$/.test(hit.matchedText)&&/(?:淡斑|祛痘|治愈|治好)率(?:达到|高达|为)?$/.test(prefix))return manual('这个百分比是谁测的、测了多少人、怎样判断有效？可以把提问或质疑保留下来。','这几个字说的是百分之百的效果，值得核对依据。');
  if(hit.ruleId==='core_child_diagnosis'||hit.ruleId==='core_skin_scare')return manual('保留你实际观察到的情况。要下因果结论，请先核对出处；还在猜测的话，可以把疑问留在原句里。');
  if(hit.ruleId==='med_weight')return manual('如果是个人记录，可以交代谁、多久、怎样记录。食谱本身也可以保留，标题怎么写由你决定。','这句话把吃法和体重变化连在了一起。');
  if(hit.group==='medical'||hit.category==='medical_efficacy')return manual('可以写原稿里已经观察到的肤感、颜色或变化。涉及诊断、疗效和起效时间，先核对依据。');
  if(hit.ruleId==='core_study_hours')return manual('可以保留自己的练习时长和方法。要说别人能省多少时间，需要另有依据。');
  if(hit.group==='yield'||hit.group==='investment'||hit.category==='investment')return manual('分清这是你自己的记录，还是对读者的承诺；收入对应哪段时间、有没有算成本，只写你知道的。');
  if(hit.severity==='ai_slop')return manual('这句读起来像常见的开场或总结。它如果就是你的说话方式，可以保留。');
  if(hit.category==='advertising_extreme')return manual('这是自己的偏好、实测结果，还是和所有同类比较？保留原来的对象、条件和数字，再决定怎么写。');
  return manual('原句里的对象和条件要一起看。想调整时，回到原文改这几个字就好。');
 }
 function reviewFields(fields={},options={}){return scan(fields,options,editorialHit);}
 function checkFields(fields={},options={}){return scan(fields,options,prepareRewrite);}
 function scan(fields,options,prepare){
  const originals={title:String(fields?.title||''),body:String(fields?.body||'')},pro=Boolean(license?.isPro()),legacyResult=legacy.checkFields(originals,{customWords:options.customWords});
  const result={title:{matches:[],allowed:[]},body:{matches:[],allowed:[]},must_fix:0,review:0,ai_slop:0,allowed:0,pro};
  for(const field of ['title','body']){
   const original=originals[field],mapped=view(original),text=mapped.text,active=[],allowed=[];
   function make(rule,start,end,safety){
    const index=mapped.positions[start],last=mapped.positions[end-1]+1;
    if(index===undefined)return;
    const m={ruleId:rule.id,index,length:last-index,matchedText:original.slice(index,last),severity:rule.severity||'must_fix',reason:rule.reason,rewrites:rule.rewrites||[],group:rule.group,boosted:!!safety.boosted,window:original.slice(Math.max(0,index-18),last+18),...clauseBounds(original,index,last-index)};
    if(safety.safe){m.reason=safety.reason;allowed.push(m);}else active.push(m);
   }
   for(const m of legacyResult[field].matches){
    const a={...m,...clauseBounds(original,m.index,m.length)};
    if(m.context!=='normal'){a.reason=m.note;allowed.push(a);continue;}
    const [reason,rewrites]=fallback(m);Object.assign(a,{severity:m.confidence==='high'?'must_fix':'review',reason,rewrites});active.push(a);
   }
   for(const rule of core){for(const hit of text.matchAll(rule.pattern)){if(rule.accept&&!rule.accept(hit))continue;const [reason,rewrites]=advice[rule.group];make({...rule,reason:rule.reason||reason,rewrites},hit.index,hit.index+hit[0].length,decision(rule,text,hit.index,hit.index+hit[0].length));}}
   if(pro){
    const rules=pack.rules.filter(r=>r.nicheScope.includes(options.niche)&&(r.severity!=='ai_slop'||options.ai));
    for(const rule of rules){let index=0;while((index=text.indexOf(rule.trigger,index))!==-1){make(rule,index,index+rule.trigger.length,decision(rule,text,index,index+rule.trigger.length));index+=rule.trigger.length;}}
    if(options.ai)for(const phrase of pack.style?.phrases||[]){let index=0;while((index=text.toLowerCase().indexOf(phrase.toLowerCase(),index))!==-1){const [reason,rewrites]=pack.style.advice;make({id:'ai_'+phrase,severity:'ai_slop',reason,rewrites},index,index+phrase.length,decision({},text,index,index+phrase.length));index+=phrase.length;}}
   }
   for(const [pattern,reason] of safePatterns){for(const hit of text.matchAll(pattern)){
    const window=text.slice(Math.max(0,hit.index-18),hit.index+hit[0].length+18).split(/[。！？!?\n]/).find(s=>s.includes(hit[0]))||hit[0];
    if(/全网|保证|包治|保底|零基础躺赚|闭眼入|人人|所有人/.test(window))continue;
    make({id:'safe_context',reason},hit.index,hit.index+hit[0].length,{safe:true,reason});
   }}
   // Narrow personal/ordinal evidence may replace an ambiguous legacy hint, never a high-confidence claim.
   const eligible=active.filter(m=>!(m.severity==='review'&&m.category!=='custom'&&allowed.some(a=>a.ruleId==='safe_context'&&a.index<=m.index&&a.index+a.length>=m.index+m.length)));
   // Prefer concrete long phrases, preserve must-fix if an AI/style rule overlaps it.
   eligible.sort((a,b)=>Number(b.severity==='must_fix')-Number(a.severity==='must_fix')||b.length-a.length||a.ruleId.localeCompare(b.ruleId));
   const selected=[];for(const m of eligible)if(!selected.some(x=>overlap(x,m)))selected.push(m);
   const quotes=quoteRanges(original);
   result[field].matches=selected.sort((a,b)=>a.index-b.index).map(hit=>prepare(original,hit,quotes,field,originals));
   const clean=[];for(const m of allowed.sort((a,b)=>b.length-a.length))if(!selected.some(x=>overlap(x,m))&&!clean.some(x=>overlap(x,m)))clean.push(m);
   result[field].allowed=clean.sort((a,b)=>a.index-b.index);
   for(const m of selected)result[m.severity]++;
   result.allowed+=clean.length;
  }
  return result;
 }
 function replace(text,hit,replacement){
  if(typeof text!=='string'||typeof replacement!=='string'||!replacement||!Number.isInteger(hit.start)||!Number.isInteger(hit.end)||hit.start<0||hit.end>text.length||hit.start>=hit.end||text.slice(hit.index,hit.index+hit.length)!==hit.matchedText)throw Error('原文已变化，请重新选择批注。');
  if(hit.manualReason)throw Error(hit.manualReason);
  if(Object.hasOwn(hit,'deleteStart')){
   const a=hit.deleteStart,b=hit.deleteEnd;
   if(!Number.isInteger(a)||!Number.isInteger(b)||a<hit.start||b>hit.end||a>=b||text.slice(hit.start,hit.end)!==hit.source||
      replacement!==text.slice(hit.start,a)+text.slice(b,hit.end))throw Error('原文已变化，请重新选择批注。');
   return {text:text.slice(0,a)+text.slice(b),start:hit.start,end:hit.start+replacement.length,before:hit.source,after:replacement};
  }
  const before=text.slice(hit.start,hit.end);
  if(hit.source!==undefined&&before!==hit.source)throw Error('原文已变化，请重新选择批注。');
  const written=replacement.trim();
  const after=hit.observationSubject?written:(hit.joiner||'')+written.replace(/[，,。；;]+$/,'');
  const replaceStop=hit.observationSubject&&/[。！？.!?]$/.test(after)&&/^[。！？.!?]/.test(text.slice(hit.end))?hit.end+1:hit.end;
  return {text:text.slice(0,hit.start)+after+text.slice(replaceStop),start:hit.start,end:hit.start+after.length,before:text.slice(hit.start,replaceStop),after};
 }
 // Count visible characters together, including joined emoji. Keep all editor offsets in UTF-16.
 const segmenter=new Intl.Segmenter('zh',{granularity:'grapheme'});
 function characters(text){return Array.from(segmenter.segment(text),part=>part.segment);}
 function splitFirstLine(title,body){
  if(title.trim())return null;
  const line=/^[^\S\r\n]*([^\r\n\u2028\u2029]+?)[^\S\r\n]*(?:\r\n|[\r\n\u2028\u2029])/.exec(body);
  if(!line||!line[1].trim())return null;
  const rest=body.slice(line[0].length);
  return rest.trim()?{title:line[1].trim(),body:rest}:null;
 }
 function rhythm(title,body){
  const lines=body.split(/\r\n|[\r\n\u2028\u2029]/);
  let paragraph=0,bodyLength=0;
  const dense=[],preview=[];
  for(const line of lines){
   const chars=characters(line);
   bodyLength+=chars.length;
   if(line.trim()){paragraph++;if(chars.length>120)dense.push(paragraph);}
   if(preview.length<2){
    preview.push(chars.slice(0,24).join(''));
    if(preview.length<2&&chars.length>24)preview.push(chars.slice(24,48).join(''));
   }
  }
  const tags=Array.from(body.matchAll(/(?<![\p{L}\p{N}_/:?=&%.-])[#＃][\p{L}\p{M}\p{N}_-]+(?:\[话题\]#)?|(?<=[\p{Script=Han}])[#＃][\p{L}\p{M}\p{N}_-]+(?:\[话题\]#)?/gu)).length;
  return {titleLength:characters(title).length,bodyLength:bodyLength+lines.length-1,preview:preview.join('\n'),dense,tags};
 }
 if(browser)return Object.freeze({reviewFields,checkFields:reviewFields,rhythm,splitFirstLine,replace,labels,niches:pack.niches,version:pack.version});
 return Object.freeze({reviewFields,checkFields,rhythm,splitFirstLine,replace,priceChoices,comparisonChoice,observationChoice,clauseBounds,labels,niches:pack.niches,version:pack.version});
});
