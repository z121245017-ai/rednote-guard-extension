(function(){
 'use strict';
 const $=id=>document.getElementById(id),engine=RednoteEngine,license=globalThis.RednoteLicense;
 const isPro=()=>Boolean(license?.isPro());
 const KEY={draft:'rednote_guard_draft_v1',words:'rednote_guard_custom_words_v1',coffee:'rednote_guard_coffee_supported_v1',license:'rednote_guard_license_v2',scope:'rednote_guard_scope_v2'};
 const makeDraft=(title='',body='',niche='general')=>({title,body,niche,ai:false,history:[],changes:[]});
 const drafts={author:makeDraft()},state={active:'author',mode:'write',words:[],ready:false,scopeReady:false,result:null,selection:null,flash:null};
 const composing=new Set();let saveRevision=0,wordRevision=0,wordRequest=0,lastWordApplied=0,clearUndo=null,licenseRequest=0;
 const current=()=>drafts[state.active];
 const fields=()=>({title:$('titleInput').value,body:$('bodyInput').value});
 function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
 function toast(message){$('statusBanner').textContent=message;$('statusBanner').hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('statusBanner').hidden=true,4200);}
 function area(which){return globalThis.chrome?.storage?.[which]||null;}
 function read(which,key,fallback){return new Promise(resolve=>{const a=area(which);if(a){a.get([key],value=>{if(chrome.runtime.lastError){toast('本机存储暂时无法读取，请保留原文。');resolve(fallback);}else resolve(value&&key in value?value[key]:fallback);});}else try{const raw=(which==='session'?sessionStorage:localStorage).getItem(key);resolve(raw===null?fallback:JSON.parse(raw));}catch(_){toast(which==='session'?'未能读取本页暂存的草稿，请核对原文。':'未能读取本机偏好，已使用默认设置。');resolve(fallback);}});}
 function write(which,key,value){return new Promise(resolve=>{const a=area(which);if(a){a.set({[key]:value},()=>resolve(!chrome.runtime.lastError));}else try{(which==='session'?sessionStorage:localStorage).setItem(key,JSON.stringify(value));resolve(true);}catch(_){resolve(false);}});}
 function removeLocal(...keys){
  const storage=area('local');
  if(storage)return new Promise(resolve=>storage.remove(keys,()=>resolve(!chrome.runtime.lastError)));
  try{for(const key of keys)localStorage.removeItem(key);return Promise.resolve(true);}catch(_){return Promise.resolve(false);}
 }
 async function saveScope(){
  if(state.active==='author'&&isPro()&&!await write('local',KEY.scope,{niche:drafts.author.niche,ai:drafts.author.ai}))toast('审稿范围未能保存，重开后请核对。');
 }
 const draftKeys={title:'rednote_draft_title_v2',body:'rednote_draft_body_v2'};
 const writer=crypto.randomUUID(),lastSent={title:'',body:''};
 async function loadDraft(){
  const storage=area('session');
  if(!storage)return read('session',KEY.draft,null);
  // Serialize the one-time conversion. Subsequent edits write independent storage keys.
  return navigator.locks.request('rednote-migrate-draft',async()=>{
   const values=await storage.get([KEY.draft,...Object.values(draftKeys)]);
   const legacy=values[KEY.draft],draft={},migrate={};
   for(const [field,key] of Object.entries(draftKeys)){
    draft[field]=values[key]?.text??(typeof legacy?.[field]==='string'?legacy[field]:'');
    if(legacy&&!(key in values))migrate[key]={text:draft[field],writer};
   }
   if(legacy){
    try{
     if(Object.keys(migrate).length)await storage.set(migrate);
     await storage.remove(KEY.draft);
    }catch{toast('旧稿仍在本机，请先复制一份。');}
   }
   Object.assign(lastSent,draft);return draft;
  }).catch(()=>{toast('未能读取本次会话的草稿，请先保留原文。');return null;});
 }
 function receiveDraft(changes,areaName){
  if(areaName!=='session')return;
  const draft=drafts.author;
  let changed=false;
  for(const [field,key] of Object.entries(draftKeys)){
   if(!(key in changes)||changes[key].newValue?.writer===writer)continue;
   const text=changes[key].newValue?.text||'';
   if(state.active==='author'&&composing.has($(field+'Input')))continue;
   draft[field]=lastSent[field]=text;changed=true;
   if(state.active==='author')$(field+'Input').value=text;
  }
  if(!changed)return;
  draft.history=[];draft.changes=[];
  if(state.active==='author'){state.selection=null;state.flash=null;clearUndo=null;render();}
 }
 function persist(onFailure,allFields=false){
  if(state.active!=='author'||composing.size)return Promise.resolve(true);
  const revision=++saveRevision,snapshot={title:current().title,body:current().body};
  const storage=area('session'),previous={...lastSent};
  let operation;
  if(storage){
   const patch={};
   for(const [field,key] of Object.entries(draftKeys)){
    if(allFields||snapshot[field]!==lastSent[field])patch[key]={text:snapshot[field],writer};
   }
   if(!Object.keys(patch).length)return Promise.resolve(true);
   Object.assign(lastSent,snapshot);
   operation=new Promise(resolve=>storage.set(patch,()=>resolve(!chrome.runtime.lastError)));
  }else operation=write('session',KEY.draft,snapshot);
  return operation.then(ok=>{
   if(!ok&&saveRevision===revision){
    Object.assign(lastSent,previous);
    if(onFailure)onFailure();else toast('草稿暂存失败，关闭前请先复制原文。');
   }
   return ok;
  });
 }
 function showDialog(id){const d=$(id);if(!d.open){d.showModal();d.querySelector('button,input,textarea')?.focus();}}
 function requirePro(){if(isPro())return true;showDialog('licenseDialog');return false;}
 function history(){const d=current();d.history.push({title:d.title,body:d.body,changes:d.changes.slice()});if(d.history.length>120)d.history.shift();}
 function renderFields(){const d=current();$('titleInput').value=d.title;$('bodyInput').value=d.body;$('nichePicker').value=d.niche;}
 function switchDraft(name){if(state.active===name)return;state.active=name;clearUndo=null;state.selection=null;state.flash=null;if(!drafts[name]){const s=RednoteSamples[name];drafts[name]=makeDraft(s.title,s.body,s.niche);drafts[name].ai=drafts.author.ai;}state.mode=name==='author'?'write':'proof';renderFields();render();}
 function onInput(event){if(event.isComposing||composing.size||!state.ready)return;const d=current(),v=fields();if(d.title===v.title&&d.body===v.body)return;history();d.title=v.title;d.body=v.body;clearUndo=null;state.selection=null;state.flash=null;persist();render();}
 function markText(container,text,matches,field,preview=null){
  container.replaceChildren();let cursor=0;const fragment=document.createDocumentFragment();
  let entries=[...matches,...state.result[field].allowed.map(m=>({...m,severity:'allowed'}))];
  if(preview){
   const end=text.length-(preview.text.length-preview.end);
   entries=entries.filter(m=>m.index+m.length<=preview.start||m.index>=end);
   entries.push({index:preview.start,length:end-preview.start,preview:preview.after});
  }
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
   if(m.preview){fragment.append(node('mark','rewrite-preview',m.preview));cursor=m.index+m.length;continue;}
   const muted=m.severity==='allowed'&&!$('safeDrawer').open;
   const button=node(muted?'span':'button','proof-mark '+m.severity);
   button.classList.toggle('is-selected',!preview&&sameHit(state.selection,field,m));
   button.type='button';button.setAttribute('aria-label',(engine.labels[m.severity]||'防误杀放行')+'：'+m.matchedText);
   appendRange(button,m.index,m.index+m.length);
   if(!muted)button.addEventListener('click',()=>selectHit(field,m));fragment.append(button);cursor=m.index+m.length;
  }
  appendRange(fragment,cursor,text.length);container.append(fragment);
 }
 function apply(field,hit,replacement,snapshot){
  const d=current();if(d[field]!==snapshot){toast('原文已变化，请重新选择批注。');render();return;}
  try{const edit=engine.replace(d[field],hit,replacement);history();d[field]=edit.text;d.changes.push({field,before:edit.before,after:edit.after,severity:hit.severity});state.flash={field,start:edit.start,end:edit.end};state.selection=null;clearUndo=null;state.mode='proof';renderFields();persist();if($('notesDialog').open)$('notesDialog').close();render();toast('已替换这一小句，可撤销回到原文。');}catch(error){toast(error.message);}
 }
 function cardFor(field,hit,sheet=false){
  const d=current(),snapshot=d[field],card=node('section','note-card');card.setAttribute('aria-label','红笔校样卡片');card.dataset.severity=hit.severity;
  if(sheet)card.append(node('h3','',hit.matchedText));
  card.append(node('p','note-reason',hit.reason));
  if(hit.severity!=='allowed'&&Number.isInteger(hit.deleteStart)){
   card.append(node('p','replace-detail','替换范围：'+snapshot.slice(hit.start,hit.end)));
   const choices=node('div','rewrite-options'),choice=hit.rewrites[0];
   const button=node('button','rewrite-choice');
   button.append(node('small','',hit.choiceLabels[0]),node('span','',choice),node('i','replace-cue','替换 ↵'));
   choices.append(button);card.append(choices);
   const preview=()=>{
    if(sheet||state.mode!=='proof'||!sameHit(state.selection,field,hit)||current()[field]!==snapshot)return;
    const change=engine.replace(snapshot,hit,choice);
    markText($(field==='title'?'proofTitle':'proofBody'),snapshot,state.result[field].matches,field,change);
   };
   const restore=()=>{if(document.querySelector('.rewrite-preview'))renderMode();};
   button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')preview();});
   button.addEventListener('pointerleave',()=>{if(!button.matches(':focus-visible'))restore();});
   button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))preview();});
   button.addEventListener('blur',()=>{if(!button.matches(':hover'))restore();});
   button.addEventListener('click',()=>apply(field,hit,choice,snapshot));
  }else if(hit.category==='disclosure')card.append(node('p','small',hit.manualReason));
  else if(hit.category==='custom')card.append(node('p','',hit.suggestion||'按商单要求核对原句。'));
  else if(hit.severity!=='allowed')card.append(node('p','small',hit.manualReason||'这句适合留给你自己改。'));
  const edit=node('button','back-to-edit','回到原文编辑');edit.addEventListener('click',()=>{if($('notesDialog').open)$('notesDialog').close();state.mode='write';render();const input=$(field==='title'?'titleInput':'bodyInput');input.focus();input.setSelectionRange(hit.index,hit.index+hit.length);});card.append(edit);
  if(hit.severity!=='allowed'){
   const keep=node('button','keep-original','保留原句');
   keep.addEventListener('click',()=>{
    const index=state.notes.findIndex(n=>sameHit({field,hit},n.field,n.hit)),next=state.notes[index+1];
    if(index>=0&&next)selectHit(next.field,next.hit);
    else{state.selection=null;if($('notesDialog').open)$('notesDialog').close();renderSelected();renderMode();}
    toast('已保留原句，这处提醒仍可回看。');
   });
   card.append(keep);
  }
  return card;
 }
 function usesNoteSheet(){return matchMedia('(max-width:768px)').matches&&!(document.body.classList.contains('is-extension')&&matchMedia('(min-width:680px)').matches);}
 function sameHit(selection,field,hit){return selection?.field===field&&selection.hit.index===hit.index&&selection.hit.ruleId===hit.ruleId;}
 function selectHit(field,hit){
  state.mode='proof';
  const sheet=usesNoteSheet();
  state.selection=!sheet&&sameHit(state.selection,field,hit)?null:{field,hit};
  if(hit.severity==='allowed'&&!sheet)$('safeDrawer').open=true;
  const selected=state.selection;
  if(selected&&hit.severity!=='allowed'&&!findRow(field,hit))renderResults();
  else renderSelected();
  renderMode();
  if(sheet)showDialog('notesDialog');
 }
 function findRow(field,hit){return $('resultList').querySelector('[data-field="'+field+'"][data-index="'+hit.index+'"]');}
 function renderSelected(){
  const sel=state.selection,list=$('resultList'),mobile=$('mobileNoteContent');
  const old=list.querySelector('#noteCard');
  if(old){old.removeAttribute('id');old.querySelector('.note-card')?.remove();old.querySelector('button').setAttribute('aria-expanded','false');}
  mobile.replaceChildren();$('noteNav').hidden=true;
  if(!sel)return;
  const {field,hit}=sel;
  if(usesNoteSheet()){
   mobile.append(cardFor(field,hit,true));
   const notes=state.notes||[],index=notes.findIndex(n=>sameHit(sel,n.field,n.hit));
   if(index>=0&&notes.length>1){
    $('noteNav').hidden=false;$('prevNote').disabled=index===0;$('nextNote').disabled=index===notes.length-1;
    $('notePosition').textContent=(index+1)+' / '+notes.length;
   }
   return;
  }
  const row=findRow(field,hit);
  if(!row)return;
  row.id='noteCard';
  row.querySelector('button').setAttribute('aria-expanded','true');
  row.append(cardFor(field,hit));
 }
 function safeQuote(field,hit){
  const text=current()[field],end=Math.min(hit.end,hit.index+hit.length+24);
  return text.slice(Math.max(hit.start,hit.index-24),end)+(/^[”」』]/.test(text.slice(end))?text[end]:'');
 }
 function renderResults(){
  const r=state.result,list=$('resultList');list.replaceChildren();list.setAttribute('aria-busy','false');
  const all=['title','body'].flatMap(field=>r[field].matches.map(hit=>({field,hit}))).sort((a,b)=>({must_fix:0,review:1,ai_slop:2}[a.hit.severity]-{must_fix:0,review:1,ai_slop:2}[b.hit.severity])||a.hit.index-b.hit.index);
  state.notes=all;
  const pageSize=40;let loaded=0;const more=node('button','small');
  function next(){
   more.remove();
   for(const {field,hit} of all.slice(loaded,loaded+pageSize)){
    const row=node('article','note-item'),heading=node('h3'),b=node('button','result-button '+hit.severity);
    row.dataset.field=field;row.dataset.index=hit.index;
    b.append(node('span','phrase',hit.matchedText),node('small','',field==='title'?'标题':'正文'));
    b.setAttribute('aria-label',(field==='title'?'标题':'正文')+'批注：'+hit.matchedText);
    b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>selectHit(field,hit));
    heading.append(b);row.append(heading);list.append(row);
   }
   loaded+=pageSize;
   if(loaded<all.length){more.textContent='再看 '+Math.min(pageSize,all.length-loaded)+' 处（剩余 '+(all.length-loaded)+'）';list.append(more);}
  }
  more.addEventListener('click',next);next();
  const position=all.findIndex(({field,hit})=>sameHit(state.selection,field,hit));while(loaded<=position)next();
  const hasText=Boolean(current().title.trim()||current().body.trim());$('summaryLine').textContent=!hasText?'贴入草稿，逐句看看。':all.length?(r.must_fix||r.review?'先看 '+r.must_fix+' 处红笔必改，再核对 '+r.review+' 处语境。':'')+(r.ai_slop?(r.must_fix||r.review?'另有 ':'')+r.ai_slop+' 处文风建议，可按自己的口吻决定。':''):'这遍没有命中已知文字规则。价格、体验和引用仍由你核对。';
  $('safeList').replaceChildren();for(const field of ['title','body'])for(const hit of r[field].allowed){const entry=node('div','safe-entry');entry.append(node('strong','',safeQuote(field,hit)),node('p','',hit.reason));$('safeList').append(entry);}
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
  if(!state.ready)return;const d=current();state.result=engine.reviewFields({title:d.title,body:d.body},{niche:d.niche,ai:current().ai,customWords:state.words});
  const r=state.result;for(const [id,val] of [['mustCount',r.must_fix],['reviewCount',r.review],['safeCount',r.allowed]]){$(id).textContent=String(val).padStart(2,'0');$(id).classList.toggle('zero',!val&&id!=='safeCount');}
  $('safeBadge').textContent=r.allowed;$('mobileCount').textContent=r.must_fix+r.review+r.ai_slop;
  const pace=engine.rhythm(d.title,d.body);
  const limits=[];
  if(pace.titleLength>20)limits.push('标题 '+pace.titleLength+'/20 字');
  if(pace.bodyLength>1000)limits.push('正文 '+pace.bodyLength+'/1000 字');
  const checked=state.scopeReady&&r.must_fix+r.review===0;
  $('proofLengthHint').hidden=!limits.length;
  $('proofLengthHint').textContent='仍需核对：'+limits.join(' · ')+(checked?(r.ai_slop?'。红黄批注已清零，另有 '+r.ai_slop+' 处文风建议。':'。文字批注已清零，发前记得收一下字数。'):'');
  $('scopeLabel').textContent=state.scopeReady?'范围：'+(isPro()&&engine.niches[d.niche]||'通用')+(isPro()&&current().ai?' · AI 体检':''):'正在恢复审稿范围';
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
  $('proofSeal').hidden=!(d.title.trim()||d.body.trim())||!checked;$('draftState').textContent=state.active==='author'?'当前会话暂存':'体验稿 · '+RednoteSamples[state.active].name;
  $('btnAuthor').classList.toggle('active',state.active==='author');$('btnAuthor').setAttribute('aria-pressed',String(state.active==='author'));document.querySelectorAll('[data-sample]').forEach(b=>{b.classList.toggle('active',b.dataset.sample===state.active);b.setAttribute('aria-pressed',String(b.dataset.sample===state.active));});
  $('nichePicker').disabled=!state.scopeReady;
  $('customWordsInput').readOnly=!isPro();
  $('btnExportRules').disabled=!state.words.length;
  if(!license)document.querySelector('.rules-card').hidden=!state.words.length;
  if(license){$('aiToggle').disabled=!state.scopeReady;$('btnLicense').textContent=isPro()?'Pro 已启用':'解锁 Pro';$('btnDeactivate').hidden=!isPro();$('aiToggle').checked=current().ai&&isPro();}
  const cleaned=d.changes.filter(c=>c.severity==='ai_slop').length;$('aiProgress').hidden=!cleaned;$('aiProgress').textContent=cleaned?'已洗掉 '+cleaned+' 处 AI 套话 · 读起来更像真人分享':'改动由你决定，每一步都能撤销。';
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
  const preferences=Promise.all([read('local',KEY.words,[]),read('local',KEY.coffee,false),license?read('local',KEY.license,''):'',license?read('local',KEY.scope,null):null]);
  const saved=await loadDraft();if(area('session'))chrome.storage.onChanged.addListener(receiveDraft);if(saved&&typeof saved==='object')drafts.author=makeDraft(typeof saved.title==='string'?saved.title:'',typeof saved.body==='string'?saved.body:'');
  renderFields();state.ready=true;$('titleInput').readOnly=$('bodyInput').readOnly=false;
  for(const input of [$('titleInput'),$('bodyInput')]){input.addEventListener('input',onInput);input.addEventListener('compositionstart',()=>composing.add(input));input.addEventListener('compositionend',e=>{composing.delete(input);onInput(e);});}
  $('btnPaste').addEventListener('click',pasteBody);$('btnSplit').addEventListener('click',splitTitle);
  $('btnAuthor').addEventListener('click',()=>switchDraft('author'));document.querySelectorAll('[data-sample]').forEach(b=>b.addEventListener('click',()=>switchDraft(b.dataset.sample)));
  $('btnWrite').addEventListener('click',()=>{state.mode='write';renderMode();});$('btnProof').addEventListener('click',()=>{state.mode='proof';renderMode();});$('btnCompare').addEventListener('click',()=>{state.mode=state.mode==='compare'?'proof':'compare';renderMode();if(state.mode==='compare'&&usesNoteSheet())$('compareView').scrollIntoView({block:'center'});});
  $('btnUndo').addEventListener('click',undo);document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.shiftKey&&!composing.size&&!document.querySelector('dialog[open]')&&!['customWordsInput','licenseInput'].includes(document.activeElement.id)){if(current().history.length){e.preventDefault();undo();}}});
  $('btnClear').addEventListener('click',()=>{const d=current();if(clearUndo){Object.assign(d,clearUndo);clearUndo=null;renderFields();persist();render();return;}if(!d.title&&!d.body)return;const original={title:d.title,body:d.body,changes:d.changes.slice()},beforeHistory=d.history.slice();history();clearUndo=original;d.title='';d.body='';d.changes=[];state.selection=null;renderFields();render();persist(()=>{if(clearUndo===original){Object.assign(d,original);d.history=beforeHistory;clearUndo=null;renderFields();render();}toast('清空未能写入会话，请重试。');},true);});
  $('btnCopyTitle').addEventListener('click',()=>copy(current().title,'标题'));$('btnCopyBody').addEventListener('click',()=>copy(current().body,'正文'));$('btnCopyFinal').addEventListener('click',()=>copy([current().title,current().body].filter(Boolean).join('\n\n'),'终稿'));
  $('nichePicker').addEventListener('change',()=>{current().niche=$('nichePicker').value;saveScope();render();if(current().niche!=='general'&&!isPro())toast('已选择行业。免费核心继续检查；深度语境包需启用 Pro。');});
  $('aiToggle')?.addEventListener('change',()=>{if($('aiToggle').checked&&!requirePro()){$('aiToggle').checked=false;return;}current().ai=$('aiToggle').checked;saveScope();render();});
  function syncSafe(){
   const open=$('safeDrawer').open;
   const showProof=open&&state.mode==='write';
   if(!showProof&&$('main').classList.contains('show-safe')===open&&$('btnSafe').getAttribute('aria-expanded')===String(open))return;
   if(showProof)state.mode='proof';
   $('main').classList.toggle('show-safe',open);$('btnSafe').setAttribute('aria-expanded',String(open));renderMode();
  }
  $('safeDrawer').addEventListener('toggle',syncSafe);
  $('btnSafe').addEventListener('click',()=>{if(!$('safeDrawer').open)state.mode='proof';$('safeDrawer').open=!$('safeDrawer').open;syncSafe();});
  for(const query of ['(max-width:768px)','(min-width:680px)']){
   matchMedia(query).addEventListener('change',()=>{if(!usesNoteSheet()&&$('notesDialog').open)$('notesDialog').close();renderSelected();renderMode();});
  }
  $('notesDialog').addEventListener('close',()=>{if(usesNoteSheet()&&state.selection&&!$('notesDialog').open){state.selection=null;renderSelected();renderMode();}});
  function stepNote(delta){
   const index=state.notes.findIndex(n=>sameHit(state.selection,n.field,n.hit));
   const next=state.notes[index+delta];
   if(index>=0&&next){selectHit(next.field,next.hit);$('notesDialog').scrollTop=0;}
  }
  $('prevNote').addEventListener('click',()=>stepNote(-1));$('nextNote').addEventListener('click',()=>stepNote(1));
  $('btnMobileNotes').addEventListener('click',()=>{const first=state.notes?.[0];if(first)selectHit(first.field,first.hit);else if(state.result.allowed){$('safeDrawer').open=true;$('safeDrawer').scrollIntoView({block:'center'});}else{toast('当前没有待改批注。');}});
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{const box=d.getBoundingClientRect();if(e.target===d&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))d.close();}));
  document.querySelector('[data-install]')?.addEventListener('click',()=>showDialog('licenseDialog'));
  $('btnLicense').addEventListener('click',()=>showDialog('licenseDialog'));
  if(license){
   const activateButton=$('btnActivate'),removeButton=$('btnDeactivate'),message=$('licenseMessage');
   function forgetLicense(){
    licenseRequest++;license.clear();current().ai=false;state.selection=null;
    for(const d of Object.values(drafts)){d.niche='general';d.ai=false;}
    $('nichePicker').value='general';
    $('customWordsInput').value=state.words.join('\n');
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
     await saveScope();
     if(request!==licenseRequest)return;
     $('licenseInput').value='';message.textContent='已在本机启用 Pro。';
     $('licenseDialog').close();render();toast('Pro 已启用，断网也能继续审稿。');
    }finally{activateButton.disabled=removeButton.disabled=false;}
   });
   removeButton.addEventListener('click',async()=>{
    activateButton.disabled=removeButton.disabled=true;
    try{
     if(await removeLocal(KEY.scope,KEY.license))forgetLicense();
     else toast('授权状态未能更新，请重试。');
    }finally{activateButton.disabled=removeButton.disabled=false;}
   });
  $('customWordsInput').addEventListener('input',()=>wordRevision++);$('btnSaveRules').addEventListener('click',()=>storeWords($('customWordsInput').value));$('btnResetRules').addEventListener('click',()=>storeWords(''));
  $('btnImportRules').addEventListener('click',()=>{if(requirePro())$('rulesFile').click();});$('rulesFile').addEventListener('change',async()=>{const f=$('rulesFile').files[0];if(!f)return;try{if(f.size>200000)throw Error('词库文件过大，请控制在 200 KB 内。');const raw=await f.text(),data=f.name.endsWith('.json')?JSON.parse(raw):raw;const lines=validateWords(data?.format==='rednote-custom-v2'?data.words:data);$('customWordsInput').value=lines.join('\n');wordRevision++;toast('已导入待保存区，请核对后点保存。');}catch(e){toast('导入失败：'+e.message);}$('rulesFile').value='';});
  }
  $('btnExportRules').addEventListener('click',()=>{if(state.words.length)download('红书卫士-商单词库.json',JSON.stringify({format:'rednote-custom-v2',words:state.words},null,2));});
  $('btnOpenCoffeeTop').addEventListener('click',()=>showDialog('coffeeModal'));$('btnCoffeeSupported').addEventListener('click',async()=>{if(!await write('local',KEY.coffee,true)){toast('支持状态未能保存到本机。');return;}$('btnOpenCoffeeTop').textContent='感谢支持 · 再看赞赏码';$('coffeeModal').close();toast('感谢支持后续维护。');});
  render();
  const [words,supported,code,scope]=await preferences;
  try{
   const savedWords=Array.isArray(words)?words:String(words||'').split(/[\n,，;；]+/);
   if(savedWords.some(line=>typeof line!=='string'))throw Error('词条格式无法识别');
   state.words=savedWords.filter(line=>line.trim());
   if(!wordRevision)$('customWordsInput').value=state.words.join('\n');
  }catch(_){toast('旧词库未能读取，请检查格式。');}
  if(supported)$('btnOpenCoffeeTop').textContent='感谢支持 · 再看赞赏码';
  if(code&&!licenseRequest){
   const res=await license.activate(code);
   if(res.ok&&!licenseRequest&&scope){
    drafts.author.niche=Object.hasOwn(engine.niches,scope.niche)?scope.niche:'general';
    drafts.author.ai=scope.ai===true;
   }else if(!res.ok&&!licenseRequest)toast(res.reason);
  }
  state.scopeReady=true;$('nichePicker').value=current().niche;render();
 }
 document.addEventListener('DOMContentLoaded',()=>init().catch(()=>toast('启动遇到问题，请先保留原文并重新打开。')));
})();
