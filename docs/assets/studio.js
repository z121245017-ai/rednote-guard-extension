(function(){
 'use strict';
 const $=id=>document.getElementById(id),engine=RednoteEngine,license=globalThis.RednoteLicense;
 const isPro=()=>Boolean(license?.isPro());
 const KEY={draft:'rednote_guard_draft_v1',words:'rednote_guard_custom_words_v1',coffee:'rednote_guard_coffee_supported_v1',license:'rednote_guard_license_v2'};
 const makeDraft=(title='',body='',niche='general')=>({title,body,niche,history:[],changes:[]});
 const drafts={author:makeDraft()},state={active:'author',mode:'write',words:[],ai:false,ready:false,result:null,selection:null,flash:null};
 const composing=new Set();let saveRevision=0,wordRevision=0,wordRequest=0,lastWordApplied=0,clearUndo=null,licenseRequest=0;
 const current=()=>drafts[state.active];
 const fields=()=>({title:$('titleInput').value,body:$('bodyInput').value});
 function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
 function toast(message){$('statusBanner').textContent=message;$('statusBanner').hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('statusBanner').hidden=true,4200);}
 function area(which){return globalThis.chrome?.storage?.[which]||null;}
 function read(which,key,fallback){return new Promise(resolve=>{const a=area(which);if(a){a.get([key],value=>{if(chrome.runtime.lastError){toast('本机存储暂时无法读取，请保留原文。');resolve(fallback);}else resolve(value&&key in value?value[key]:fallback);});}else try{const raw=(which==='session'?sessionStorage:localStorage).getItem(key);resolve(raw===null?fallback:JSON.parse(raw));}catch(_){toast(which==='session'?'未能读取本页暂存的草稿，请核对原文。':'未能读取本机偏好，已使用默认设置。');resolve(fallback);}});}
 function write(which,key,value){return new Promise(resolve=>{const a=area(which);if(a){a.set({[key]:value},()=>resolve(!chrome.runtime.lastError));}else try{(which==='session'?sessionStorage:localStorage).setItem(key,JSON.stringify(value));resolve(true);}catch(_){resolve(false);}});}
 function removeLocal(key){
  const storage=area('local');
  if(storage)return new Promise(resolve=>storage.remove(key,()=>resolve(!chrome.runtime.lastError)));
  try{localStorage.removeItem(key);return Promise.resolve(true);}catch(_){return Promise.resolve(false);}
 }
 function persist(onFailure){if(state.active!=='author'||composing.size)return Promise.resolve(true);const revision=++saveRevision,snapshot={title:current().title,body:current().body};return write('session',KEY.draft,snapshot).then(ok=>{if(!ok&&saveRevision===revision){if(onFailure)onFailure();else toast('草稿暂存失败，关闭前请先复制原文。');}return ok;});}
 function showDialog(id){const d=$(id);if(!d.open){d.showModal();d.querySelector('button,input,textarea')?.focus();}}
 function requirePro(){if(isPro())return true;showDialog('licenseDialog');return false;}
 function history(){const d=current();d.history.push({title:d.title,body:d.body,changes:d.changes.slice()});if(d.history.length>120)d.history.shift();}
 function renderFields(){const d=current();$('titleInput').value=d.title;$('bodyInput').value=d.body;$('nichePicker').value=d.niche;}
 function switchDraft(name){if(state.active===name)return;state.active=name;clearUndo=null;state.selection=null;state.flash=null;if(!drafts[name]){const s=RednoteSamples[name];drafts[name]=makeDraft(s.title,s.body,s.niche);}state.mode=name==='author'?'write':'proof';renderFields();render();}
 function onInput(event){if(event.isComposing||composing.size||!state.ready)return;const d=current(),v=fields();if(d.title===v.title&&d.body===v.body)return;history();d.title=v.title;d.body=v.body;clearUndo=null;state.selection=null;state.flash=null;persist();render();}
 function markText(container,text,matches,field){
  container.replaceChildren();let cursor=0;const fragment=document.createDocumentFragment();
  const entries=[...matches];
  entries.push(...state.result[field].allowed.map(m=>({...m,severity:'allowed'})));
  entries.sort((a,b)=>a.index-b.index);
  const flash=state.flash?.field===field?state.flash:null;
  function appendRange(parent,start,end){
   if(!flash||end<=flash.start||start>=flash.end){parent.append(text.slice(start,end));return;}
   const from=Math.max(start,flash.start),to=Math.min(end,flash.end);
   parent.append(text.slice(start,from),node('span','changed-text',text.slice(from,to)),text.slice(to,end));
  }
  for(const m of entries){
   if(m.index<cursor)continue;
   appendRange(fragment,cursor,m.index);
   const button=node('button','proof-mark '+m.severity);
   button.type='button';button.setAttribute('aria-label',(engine.labels[m.severity]||'防误杀放行')+'：'+m.matchedText);
   appendRange(button,m.index,m.index+m.length);
   button.addEventListener('click',()=>selectHit(field,m));fragment.append(button);cursor=m.index+m.length;
  }
  appendRange(fragment,cursor,text.length);container.append(fragment);
 }
 function apply(field,hit,replacement,snapshot){
  const d=current();if(d[field]!==snapshot){toast('原文已变化，请重新选择批注。');render();return;}
  try{const edit=engine.replace(d[field],hit,replacement);history();d[field]=edit.text;d.changes.push({field,before:edit.before,after:edit.after,severity:hit.severity});state.flash={field,start:edit.start,end:edit.end};state.selection=null;clearUndo=null;state.mode='proof';renderFields();persist();if($('notesDialog').open)$('notesDialog').close();render();toast('已替换这一小句，可撤销回到原文。');}catch(error){toast(error.message);}
 }
 function cardFor(field,hit){
  const d=current(),snapshot=d[field],card=node('section','note-card');card.setAttribute('aria-label','红笔校样卡片');card.dataset.severity=hit.severity;
  card.append(node('div','note-meta',(field==='title'?'标题':'正文')+' · '+(engine.labels[hit.severity]||'防误杀放行')),node('h3','',hit.matchedText),node('p','',hit.reason));
  if(hit.severity!=='allowed'&&!['custom','disclosure'].includes(hit.category)&&hit.rewrites?.length){
   card.append(node('p','replace-detail','替换范围：'+snapshot.slice(hit.start,hit.end)));
   hit.rewrites.forEach((choice,index)=>{const button=node('button','rewrite-choice');button.append(node('small','',['写法一','写法二','写法三'][index]),node('span','',choice));button.addEventListener('click',()=>apply(field,hit,choice,snapshot));card.append(button);});
   card.append(node('p','replace-detail','点选后只换上面这一小句。'));
  }else if(hit.category==='disclosure')card.append(node('p','','合作信息需要你按事实补充。为避免删掉赞助或佣金事实，这条请回到原文编辑。'));
  else if(hit.category==='custom')card.append(node('p','',hit.suggestion||'按商单要求核对原句。'));
  else if(hit.severity!=='allowed')card.append(node('p','small','这句适合留给你自己改。'));
  const edit=node('button','back-to-edit','回到原文编辑');edit.addEventListener('click',()=>{if($('notesDialog').open)$('notesDialog').close();state.mode='write';render();const input=$(field==='title'?'titleInput':'bodyInput');input.focus();input.setSelectionRange(hit.index,hit.index+hit.length);});card.append(edit);return card;
 }
 function usesNoteSheet(){return matchMedia('(max-width:768px)').matches&&!(document.body.classList.contains('is-extension')&&matchMedia('(min-width:680px)').matches);}
 function selectHit(field,hit){state.selection={field,hit};renderSelected();if(usesNoteSheet())showDialog('notesDialog');}
 function renderSelected(){const sel=state.selection;const desktop=$('noteCard'),mobile=$('mobileNoteContent');desktop.replaceChildren();mobile.replaceChildren();desktop.hidden=!sel;if(!sel)return;desktop.dataset.severity=sel.hit.severity;const card=cardFor(sel.field,sel.hit);desktop.append(...card.childNodes);mobile.append(cardFor(sel.field,sel.hit));}
 function safeQuote(field,hit){
  const text=current()[field],end=Math.min(hit.end,hit.index+hit.length+24);
  return text.slice(Math.max(hit.start,hit.index-24),end)+(/^[”」』]/.test(text.slice(end))?text[end]:'');
 }
 function renderResults(){
  const r=state.result,list=$('resultList');list.replaceChildren();list.setAttribute('aria-busy','false');
  const all=['title','body'].flatMap(field=>r[field].matches.map(hit=>({field,hit}))).sort((a,b)=>({must_fix:0,review:1,ai_slop:2}[a.hit.severity]-{must_fix:0,review:1,ai_slop:2}[b.hit.severity])||a.hit.index-b.hit.index);
  const pageSize=40;let loaded=0;const more=node('button','small');
  function next(){more.remove();for(const {field,hit} of all.slice(loaded,loaded+pageSize)){const b=node('button','result-button '+hit.severity);b.append(node('span','phrase',hit.matchedText),node('small','',field==='title'?'标题':'正文'));b.setAttribute('aria-label',(field==='title'?'标题':'正文')+'批注：'+hit.matchedText);b.addEventListener('click',()=>{state.mode='proof';renderMode();selectHit(field,hit);});list.append(b);}loaded+=pageSize;if(loaded<all.length){more.textContent='再看 '+Math.min(pageSize,all.length-loaded)+' 处（剩余 '+(all.length-loaded)+'）';list.append(more);}}
  more.addEventListener('click',next);next();
  const hasText=Boolean(current().title.trim()||current().body.trim());$('summaryLine').textContent=!hasText?'贴入草稿，逐句看看。':all.length?'先看 '+r.must_fix+' 处承诺，再核对 '+r.review+' 处语境。'+(r.ai_slop?'另有 '+r.ai_slop+' 处套话。':''):'这遍读完，暂时没有要改的句子。';
  $('safeList').replaceChildren();for(const field of ['title','body'])for(const hit of r[field].allowed){const entry=node('div','safe-entry');entry.append(node('strong','',safeQuote(field,hit)),node('p','',hit.reason));$('safeList').append(entry);}
  const firstSafe=r.title.allowed[0]||r.body.allowed[0];
  $('safePreview').hidden=!firstSafe;
  $('safePreview').textContent=firstSafe?'可以留着 · '+safeQuote(r.title.allowed.length?'title':'body',firstSafe)+'\n'+firstSafe.reason:'';
  if(!r.allowed)$('safeList').append(node('p','small','这篇暂未发现需要单独说明的放行语境。'));
  if(state.selection){const {field,hit}=state.selection;const fresh=(hit.severity==='allowed'?r[field].allowed.map(m=>({...m,severity:'allowed'})):r[field].matches).find(m=>m.index===hit.index&&m.ruleId===hit.ruleId);state.selection=fresh?{field,hit:fresh}:null;}renderSelected();
 }
 function renderMode(){
  $('writeView').hidden=state.mode!=='write';$('proofView').hidden=state.mode!=='proof';$('compareView').hidden=state.mode!=='compare';
  for(const [id,mode] of [['btnWrite','write'],['btnProof','proof'],['btnCompare','compare']]){$(id).classList.toggle('active',state.mode===mode);$(id).setAttribute('aria-pressed',String(state.mode===mode));}
  if(state.mode==='proof'&&state.result){markText($('proofTitle'),current().title||'未命名笔记',state.result.title.matches,'title');markText($('proofBody'),current().body,state.result.body.matches,'body');}
  if(state.mode==='compare'){$('compareList').replaceChildren();current().changes.forEach((c,i)=>{const entry=node('article','diff-entry');entry.append(node('small','',(i+1)+' / '+(c.field==='title'?'标题':'正文')));const before=node('p'),after=node('p');before.append(node('del','',c.before));after.append(node('ins','',c.after));entry.append(before,after);$('compareList').append(entry);});}
 }
 function render(){
  if(!state.ready)return;const d=current();state.result=engine.checkFields({title:d.title,body:d.body},{niche:d.niche,ai:state.ai,customWords:state.words});
  const r=state.result;for(const [id,val] of [['mustCount',r.must_fix],['reviewCount',r.review],['safeCount',r.allowed]])$(id).textContent=String(val).padStart(2,'0');
  $('safeBadge').textContent=r.allowed;$('mobileCount').textContent=r.must_fix+r.review+r.ai_slop;
  const pace=engine.rhythm(d.title,d.body);
  $('titleCount').textContent=pace.titleLength+' / 20 字';
  $('bodyCount').textContent=pace.bodyLength+' / 1000 字';
  $('titleLimit').hidden=pace.titleLength<=20;
  $('bodyLimit').hidden=pace.bodyLength<=1000;
  $('openingText').textContent=pace.preview||'贴入正文后，这里会显示开头。';
  $('paragraphHint').textContent=pace.dense.map(n=>'第 '+n+' 段在手机上偏密，建议拆成两段更好读。').join(' ');
  $('paragraphHint').hidden=!pace.dense.length;
  $('tagHint').textContent='#话题 '+pace.tags+' 个'+(pace.tags===0?' · 可以补 3–6 个精准标签':pace.tags>10?' · 标签偏多，留 3–6 个更精准':'');
  $('mobileHint').textContent=pace.titleLength>20?'标题超过 20 字':pace.bodyLength>1000?'正文超过 1000 字':pace.dense.length?'第 '+pace.dense[0]+' 段偏密':pace.tags>10?'话题偏多':d.body?'正文 '+pace.bodyLength+' 字':'原文由你做主';
  $('btnSplit').hidden=!engine.splitFirstLine(d.title,d.body);
  $('btnCopyTitle').disabled=!d.title;$('btnCopyBody').disabled=!d.body;$('btnCopyFinal').disabled=!d.title&&!d.body;$('btnClear').disabled=!d.title&&!d.body&&!clearUndo;$('btnClear').textContent=clearUndo?'撤销清空':'清空';$('btnUndo').disabled=!d.history.length;$('btnCompare').disabled=!d.changes.length;
  $('draftLabel').textContent=state.active==='author'?'我的草稿':'体验稿 · '+RednoteSamples[state.active].name;$('draftState').textContent=state.active==='author'?'仅在当前会话暂存':'体验稿独立试改 · 原稿仍保留';
  $('btnAuthor').classList.toggle('active',state.active==='author');$('btnAuthor').setAttribute('aria-pressed',String(state.active==='author'));document.querySelectorAll('[data-sample]').forEach(b=>{b.classList.toggle('active',b.dataset.sample===state.active);b.setAttribute('aria-pressed',String(b.dataset.sample===state.active));});
  if(license){$('btnLicense').textContent=isPro()?'Pro 已启用':'解锁 Pro';$('btnDeactivate').hidden=!isPro();$('aiToggle').checked=state.ai&&isPro();}
  const cleaned=d.changes.filter(c=>c.severity==='ai_slop').length;$('aiProgress').textContent=cleaned?'已洗掉 '+cleaned+' 处 AI 套话 · 读起来更像真人分享':'改动由你决定，每一步都能撤销。';
  renderResults();renderMode();
 }
 function undo(){const d=current(),last=d.history.pop();if(!last)return;Object.assign(d,last);state.flash=null;state.selection=null;clearUndo=null;renderFields();persist();if(state.mode==='compare'&&!d.changes.length)state.mode='proof';render();toast('已撤销上一步。');}
 async function copy(text,label){if(!text)return;try{await navigator.clipboard.writeText(text);toast('已复制'+label+'。只包含你确认后的文字。');}catch(_){toast('剪贴板不可用，请手动选中复制。');state.mode='write';renderMode();}}
 function validateWords(value){
  if(typeof value!=='string'&&!Array.isArray(value))throw Error('词库应为文字或文字数组。');
  if(Array.isArray(value)&&value.some(x=>typeof x!=='string'))throw Error('每条词条都需要是文字。');
  const text=Array.isArray(value)?value.join('\n'):value;if(text.length>200000)throw Error('词库过大，请控制在 200 KB 内。');
  const lines=XHSCompliance.customWordLines(value).map(x=>x.trim()).filter(Boolean);if(lines.length>2000||lines.some(x=>x.length>500))throw Error('最多 2000 条，每条不超过 500 字。');return lines;
 }
 async function storeWords(value){if(!requirePro())return;let lines;try{lines=validateWords(value);}catch(e){toast(e.message);return;}const request=++wordRequest,editRevision=wordRevision;
  if(!await write('local',KEY.words,lines)){toast('本机存储未写入，请保留输入后重试。');return;}if(request<lastWordApplied)return;lastWordApplied=request;state.words=lines;if(request===wordRequest&&wordRevision===editRevision)$('customWordsInput').value=lines.join('\n');render();toast(wordRevision===editRevision?'词库已保存。':'已保存刚才的版本，后续编辑待保存。');}
 function download(name,text){const blob=new Blob([text],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
 async function pasteBody(){
  const draft=current(),target=$('bodyInput'),before=target.value,start=target.selectionStart,end=target.selectionEnd;
  try{
   const text=await navigator.clipboard.readText();
   if(current()!==draft||target.value!==before||composing.size){toast('草稿刚有变化，请再点一次粘贴。');return;}
   if(!text){toast('剪贴板里还没有文字。');return;}
   state.mode='write';renderMode();target.setRangeText(text,start,end,'end');target.focus();onInput({});
   toast('已粘贴到正文，可撤销。');
  }catch(_){state.mode='write';renderMode();target.focus();toast('请在正文里长按粘贴，或用 Ctrl / ⌘ + V。');}
 }
 function splitTitle(){
  const draft=current(),split=engine.splitFirstLine(draft.title,draft.body);
  if(!split||composing.size)return;
  history();Object.assign(draft,split);clearUndo=null;state.selection=null;state.flash=null;
  renderFields();persist();render();toast('首行已移到标题，可撤销。');
 }
 async function init(){
  if(globalThis.chrome?.runtime?.id)document.body.classList.add('is-extension');
  for(const [value,label] of Object.entries(engine.niches)){const option=node('option','',label);option.value=value;$('nichePicker').append(option);}
  const preferences=Promise.all([license?read('local',KEY.words,[]):[],read('local',KEY.coffee,false),license?read('local',KEY.license,''):'']);
  const saved=await read('session',KEY.draft,null);if(saved&&typeof saved==='object')drafts.author=makeDraft(typeof saved.title==='string'?saved.title:'',typeof saved.body==='string'?saved.body:'');
  renderFields();state.ready=true;$('titleInput').readOnly=$('bodyInput').readOnly=false;
  for(const input of [$('titleInput'),$('bodyInput')]){input.addEventListener('input',onInput);input.addEventListener('compositionstart',()=>composing.add(input));input.addEventListener('compositionend',e=>{composing.delete(input);onInput(e);});}
  $('btnPaste').addEventListener('click',pasteBody);$('btnSplit').addEventListener('click',splitTitle);
  $('btnAuthor').addEventListener('click',()=>switchDraft('author'));document.querySelectorAll('[data-sample]').forEach(b=>b.addEventListener('click',()=>switchDraft(b.dataset.sample)));
  $('btnWrite').addEventListener('click',()=>{state.mode='write';renderMode();});$('btnProof').addEventListener('click',()=>{state.mode='proof';renderMode();});$('btnCompare').addEventListener('click',()=>{state.mode=state.mode==='compare'?'proof':'compare';renderMode();if(state.mode==='compare'&&usesNoteSheet())$('compareView').scrollIntoView({block:'center'});});
  $('btnUndo').addEventListener('click',undo);document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.shiftKey&&!composing.size&&!document.querySelector('dialog[open]')&&!['customWordsInput','licenseInput'].includes(document.activeElement.id)){if(current().history.length){e.preventDefault();undo();}}});
  $('btnClear').addEventListener('click',()=>{const d=current();if(clearUndo){Object.assign(d,clearUndo);clearUndo=null;renderFields();persist();render();return;}if(!d.title&&!d.body)return;const original={title:d.title,body:d.body,changes:d.changes.slice()},beforeHistory=d.history.slice();history();clearUndo=original;d.title='';d.body='';d.changes=[];state.selection=null;renderFields();render();persist(()=>{if(clearUndo===original){Object.assign(d,original);d.history=beforeHistory;clearUndo=null;renderFields();render();}toast('清空未能写入会话，请重试。');});});
  $('btnCopyTitle').addEventListener('click',()=>copy(current().title,'标题'));$('btnCopyBody').addEventListener('click',()=>copy(current().body,'正文'));$('btnCopyFinal').addEventListener('click',()=>copy([current().title,current().body].filter(Boolean).join('\n\n'),'终稿'));
  $('nichePicker').addEventListener('change',()=>{current().niche=$('nichePicker').value;render();if(current().niche!=='general'&&!isPro())toast('已选择行业。免费核心继续检查；深度语境包需启用 Pro。');});
  $('aiToggle')?.addEventListener('change',()=>{if($('aiToggle').checked&&!requirePro()){$('aiToggle').checked=false;return;}state.ai=$('aiToggle').checked;render();});
  $('btnSafe').addEventListener('click',()=>{$('safeDrawer').open=!$('safeDrawer').open;if($('safeDrawer').open)$('safeDrawer').scrollIntoView({block:'nearest'});});
  $('btnMobileNotes').addEventListener('click',()=>{const first=['title','body'].flatMap(field=>state.result[field].matches.map(hit=>({field,hit})))[0];if(first)selectHit(first.field,first.hit);else if(state.result.allowed){$('safeDrawer').open=true;$('safeDrawer').scrollIntoView({block:'center'});}else{toast('当前没有待改批注。');}});
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{const box=d.getBoundingClientRect();if(e.target===d&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))d.close();}));
  document.querySelector('[data-install]')?.addEventListener('click',()=>showDialog('licenseDialog'));
  $('btnLicense').addEventListener('click',()=>showDialog('licenseDialog'));
  if(license){
   const activateButton=$('btnActivate'),removeButton=$('btnDeactivate'),message=$('licenseMessage');
   function forgetLicense(){
    licenseRequest++;license.clear();state.ai=false;state.selection=null;
    $('licenseInput').value='';
    message.textContent='已移除此设备的授权，原码仍可自行保管。';
    render();
   }
   // An already-open copy of the studio must release its cached entitlement too.
   if(area('local')){
    chrome.storage.onChanged.addListener((changes,which)=>{
     if(which==='local'&&KEY.license in changes&&!changes[KEY.license].newValue)forgetLicense();
    });
   }else{
    window.addEventListener('storage',event=>{
     if(event.storageArea===localStorage&&(event.key===KEY.license||event.key===null)&&!localStorage.getItem(KEY.license))forgetLicense();
    });
   }
   activateButton.addEventListener('click',async()=>{
    const request=++licenseRequest,code=$('licenseInput').value.trim();
    activateButton.disabled=removeButton.disabled=true;
    message.textContent='正在本机验证…';
    try{
     const verified=await license.verify(code);
     if(request!==licenseRequest)return;
     if(!verified.ok){message.textContent=verified.reason;return;}
     if(!await write('local',KEY.license,code)){message.textContent='授权未能保存，请保留原码后重试。';return;}
     if(request!==licenseRequest)return;
     const restored=await license.activate(code);
     if(request!==licenseRequest)return;
     if(!restored.ok){message.textContent=restored.reason;return;}
     $('licenseInput').value='';message.textContent='已在本机启用 Pro。';
     $('licenseDialog').close();render();toast('Pro 已启用，断网也能继续审稿。');
    }finally{activateButton.disabled=removeButton.disabled=false;}
   });
   removeButton.addEventListener('click',async()=>{
    activateButton.disabled=removeButton.disabled=true;
    try{
     if(await removeLocal(KEY.license))forgetLicense();
     else toast('授权状态未能更新，请重试。');
    }finally{activateButton.disabled=removeButton.disabled=false;}
   });
  $('customWordsInput').addEventListener('input',()=>wordRevision++);$('btnSaveRules').addEventListener('click',()=>storeWords($('customWordsInput').value));$('btnResetRules').addEventListener('click',()=>storeWords(''));
  $('btnImportRules').addEventListener('click',()=>{if(requirePro())$('rulesFile').click();});$('rulesFile').addEventListener('change',async()=>{const f=$('rulesFile').files[0];if(!f)return;try{if(f.size>200000)throw Error('词库文件过大，请控制在 200 KB 内。');const raw=await f.text(),data=f.name.endsWith('.json')?JSON.parse(raw):raw;const lines=validateWords(data?.format==='rednote-custom-v2'?data.words:data);$('customWordsInput').value=lines.join('\n');wordRevision++;toast('已导入待保存区，请核对后点保存。');}catch(e){toast('导入失败：'+e.message);}$('rulesFile').value='';});
  $('btnExportRules').addEventListener('click',()=>{if(requirePro())download('红书卫士-商单词库.json',JSON.stringify({format:'rednote-custom-v2',words:state.words},null,2));});
  }
  $('btnOpenCoffeeTop').addEventListener('click',()=>showDialog('coffeeModal'));$('btnCoffeeSupported').addEventListener('click',async()=>{if(!await write('local',KEY.coffee,true)){toast('支持状态未能保存到本机。');return;}$('btnOpenCoffeeTop').textContent='感谢支持 · 再看赞赏码';$('coffeeModal').close();toast('感谢支持后续维护。');});
  render();const [words,supported,code]=await preferences;try{state.words=validateWords(Array.isArray(words)?words:String(words||'').split(/[\n,，;；]+/));if(license&&!wordRevision)$('customWordsInput').value=state.words.join('\n');}catch(_){toast('旧词库未能读取，请检查格式。');}if(supported)$('btnOpenCoffeeTop').textContent='感谢支持 · 再看赞赏码';if(code&&!licenseRequest){const res=await license.activate(code);if(!res.ok&&!licenseRequest)toast(res.reason);}render();
 }
 document.addEventListener('DOMContentLoaded',()=>init().catch(()=>toast('启动遇到问题，请先保留原文并重新打开。')));
})();
