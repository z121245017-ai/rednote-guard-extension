(function(root,factory){root.RednoteEngine=factory(root.XHSCompliance);})(globalThis,function(legacy,pack,license){
 'use strict';
 pack??={rules:[],niches:{},version:'2.0.0'};
 if(pack.encoding==='rednote-table-v2')pack={...pack,rules:pack.rows.map((r,i)=>({id:'packed_'+i,trigger:r[0],nicheScope:[pack.nicheKeys[r[1]]],severity:['must_fix','review','ai_slop'][r[2]],reason:pack.reasons[r[3]],rewrites:r.slice(4,7),windowChars:18,safeContexts:['negation','critical_quote'],dangerBoosters:['guarantee','universal'],replaceScope:'clause'}))};
 const labels={must_fix:'红笔必改',review:'语境复核',ai_slop:'去掉套话'};
 const core=[
  {id:'core_obfuscated',pattern:/(?:加|添加|联系)(?:我|客服|一下)?\s*(?:v\s*[·._\- ]*\s*亻\s*言|薇\s*信|微\s*[·._\- ]+\s*信|v\s*[·._\- ]+\s*x)/gi,group:'traffic'},
  {id:'core_profile',pattern:/主页(?:的)?置顶(?:笔记)?(?:领|拿|取)(?:取)?(?:资料|链接|群码)/g,group:'traffic'},
  {id:'core_comment',pattern:/评论区(?:扣|打|回|留)\s*[1１一](?:我)?(?:给你|给|发你|发|领|拿)(?:送)?(?:链接|资料|群码)/g,group:'traffic'},
  {id:'core_profit',pattern:/保底月入(?:过万|[0-9一二两三四五六七八九十]+万)|零基础躺赚|(?:稳赚|保证)(?:月入|日赚)(?:过[万千]|[0-9一二两三四五六七八九十万千]+)/g,group:'yield'},
  {id:'core_cure',pattern:/(?:[0-9一二两三四五六七八九十]+天)?根治(?:闭口|痘痘)|敏感肌包好|(?:7|七)天根治闭口/g,group:'medical'}
 ];
 const advice={
  traffic:['想拿到内容，还得让读者另外找人或留暗号。这一步可以省下来。',['想看细节的话，先往下读','有想问的，可以直接在这篇下面聊','不用留暗号，有问题就在这儿说']],
  yield:['“保底”把每个人能赚多少都说定了。时间和花销一变，到手的钱也会变。',['下班后能接多少单，得看能腾出几个晚上','流水里还得扣掉花出去的钱','先别急着算月入，光是改稿就要留时间']],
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
 const priceAdvice=['“最低”得把时间、规格和优惠都比一遍才说得准。',['买之前记得看自己那页的到手价','同样的规格放一起比，才知道哪边划算','券和运费一起算，就知道要付多少了']];
 const safePatterns=[
  [/我最喜欢[^，。！？\n]{0,14}/g,'“我最喜欢”说的是自己的喜好，读者能看出是谁在选。'],
  [/我最(?:常穿|常用|常看|常点|满意|在意|不喜欢|后悔)[^，。！？\n]{0,12}/g,'这里讲的是自己的习惯或感受。'],
  [/踩过最冤的坑/g,'“踩过”把范围圈在自己的经历里，可以照原样留着。'],
  [/最适合我[^，。！？\n]{0,12}/g,'原句明确限定了自己的使用情况。'],
  [/建议先试小样/g,'这是谨慎的试用建议，没有保证效果。'],
  [/看配料表成分|成分表/g,'这是核对商品信息的动作，不是功效承诺。'],
  [/第一(?:次|步|天|口|站|笔)[^，。！？\n]{0,8}/g,'这里的“第一”表示顺序，没有给商品排名。'],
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
  if(safe.includes('negation')&&!thresholdPitch.test(left)&&!urgencyPitch.test(left)&&(prohibitionDenial.test(left)||copularDenial.test(left)))return {safe:true,reason:'前面是在劝人别信，或明确否认这件事。把后面的词单拎出来标红，会把意思读反。'};
  if(safe.includes('critical_quote')&&/商家说|卖家说|广告写|客服说|有人说|号称/.test(left)&&/不信|不认同|没依据|没有依据|别信|骗局|骗人|不靠谱/.test(right))return {safe:true,reason:'作者在质疑引述内容，并没有替它作保证。'};
  // Boosters do not override a scoped denial; they clarify genuinely affirmative claims.
  const boosted=(rule.dangerBoosters||[]).some(b=>b==='guarantee'?/保证|包好|包治|保底|永不|根治/.test(left+text.slice(start,end)+right):b==='universal'?/人人|所有人|全网|全城|全行业/.test(left+text.slice(start,end)+right):false);
  return {safe:false,boosted};
 }
 function fallback(m){if(m.category==='advertising_extreme'&&/价|便宜/.test(m.matchedText))return priceAdvice;return advice[m.category]||advice[m.group]||[m.reason,[]];}
 function overlap(a,b){return a.index<b.index+b.length&&b.index<a.index+a.length;}
 function checkFields(fields={},options={}){
  const originals={title:String(fields?.title||''),body:String(fields?.body||'')},pro=Boolean(license?.isPro()),legacyResult=legacy.checkFields(originals,{customWords:pro?options.customWords:''});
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
   for(const rule of core){for(const hit of text.matchAll(rule.pattern)){const [reason,rewrites]=advice[rule.group];make({...rule,reason,rewrites},hit.index,hit.index+hit[0].length,decision(rule,text,hit.index,hit.index+hit[0].length));}}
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
   result[field].matches=selected.sort((a,b)=>a.index-b.index);
   const clean=[];for(const m of allowed.sort((a,b)=>b.length-a.length))if(!selected.some(x=>overlap(x,m))&&!clean.some(x=>overlap(x,m)))clean.push(m);
   result[field].allowed=clean.sort((a,b)=>a.index-b.index);
   for(const m of selected)result[m.severity]++;
   result.allowed+=clean.length;
  }
  return result;
 }
 function replace(text,hit,replacement){
  if(typeof text!=='string'||typeof replacement!=='string'||!replacement||!Number.isInteger(hit.start)||!Number.isInteger(hit.end)||hit.start<0||hit.end>text.length||hit.start>=hit.end||text.slice(hit.index,hit.index+hit.length)!==hit.matchedText)throw Error('原文已变化，请重新选择批注。');
  let a=text.slice(0,hit.start),b=text.slice(hit.end),r=replacement.trim().replace(/[，,。；;]+$/,'');
  // Only repair the edited seam. Never rewrite punctuation elsewhere in the author's draft.
  if(a.endsWith('“')&&b.startsWith('”')){a=a.slice(0,-1);b=b.slice(1);}
  if(/[，,。；;]/.test(r.at(-1)||'')&&r.at(-1)===b[0])b=b.slice(1);
  return {text:a+r+b,start:a.length,end:a.length+r.length,before:text.slice(hit.start,hit.end),after:r};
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
 return Object.freeze({checkFields,rhythm,splitFirstLine,replace,clauseBounds,labels,niches:pack.niches,version:pack.version});
});
