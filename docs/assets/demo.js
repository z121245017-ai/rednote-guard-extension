(function () {
  'use strict';
  const el = (id) => document.getElementById(id);
  const fields = [['标题', 'title', el('demoTitle')], ['正文', 'body', el('demoInput')]];
  let timer;
  let checked;
  const composing = new Set();
  function runDemo() {
    clearTimeout(timer);
    if (composing.size) return;
    timer = null;
    checked = { title: el('demoTitle').value, body: el('demoInput').value };
    const result = XHSCompliance.checkFields(checked);
    el('demoScore').textContent = '优先复核 ' + result.high + ' 处 · 结合语境 ' + result.review + ' 处';
    const output = el('demoOutput');
    output.replaceChildren();
    const order = el('demoOrder');
    order.parentElement.hidden = new Set(result.body.matches.filter(m => m.context === 'normal').map(m => m.paragraph)).size < 2;
    for (const {field, matches:group} of XHSCompliance.reviewGroups(result, order.parentElement.hidden ? 'priority' : order.value)) {
      const [name, , input] = fields.find(([, key]) => key === field);
      const m = group[0];
      const entry = document.createElement('p');
      const phrase = document.createElement('strong');
      const describe = hit => XHSCompliance.locationLabel(name, hit) + ' · ' + hit.matchedText;
      phrase.textContent = describe(m);
      entry.append(phrase, document.createElement('br'), m.reason, document.createElement('br'), m.suggestion);
      const controls = document.createElement('span');
      controls.className = 'demo-locate';
      const locate = document.createElement('button');
      locate.type = 'button';
      locate.textContent = '定位原文';
      let position;
      if (group.length > 1) {
        position = document.createElement('input');
        position.type = 'number';
        position.min = '1';
        position.max = String(group.length);
        position.value = '1';
        position.setAttribute('aria-label', '查看第几处「' + m.matchedText + '」');
        position.addEventListener('input', () => {
          const selected = group[position.valueAsNumber - 1];
          if (selected) phrase.textContent = describe(selected);
        });
        controls.append(position, ' / ' + group.length + ' 处 ');
      }
      locate.addEventListener('click', () => {
        if (composing.size || fields.some(([, key, box]) => box.value !== checked[key])) { runDemo(); return; }
        if (position && (!position.value || !position.reportValidity())) return;
        const hit = group[position ? position.valueAsNumber - 1 : 0];
        input.focus();
        input.setSelectionRange(hit.index, hit.index + hit.length);
      });
      controls.append(locate);
      entry.append(controls);
      output.append(entry);
    }
    if (!output.childElementCount) output.textContent = '当前文字未触发需要复核的规则。';
    if (result.contextual) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = '已识别的日常或提醒语境（' + result.contextual + '）';
      details.append(summary);
      details.addEventListener('toggle', function reveal() {
        if (!details.open) return;
        for (const [name, field] of fields) {
          const notes = result[field].matches.filter(m=>m.context !== 'normal');
          for (const group of XHSCompliance.groupMatches(notes, true)) {
            const m = group[0];
            const p = document.createElement('p');
            p.textContent = XHSCompliance.locationLabel(name, m) + ' · ' + m.matchedText + (group.length > 1 ? '（' + group.length + '处）' : '') + ' · ' + m.note;
            details.append(p);
          }
        }
        details.removeEventListener('toggle', reveal);
      });
      output.append(details);
    }
  }
  for (const [, field, input] of fields) {
    input.addEventListener('compositionstart', () => {
      composing.add(input);
      clearTimeout(timer);
    });
    input.addEventListener('compositionend', () => {
      composing.delete(input);
      runDemo();
    });
    input.addEventListener('input', event => {
      if (event.isComposing || composing.size) return;
      if (!timer && checked?.[field] === input.value) return;
      clearTimeout(timer);
      el('demoOutput').replaceChildren();
      el('demoScore').textContent = '检查中…';
      timer = setTimeout(runDemo, 120);
    });
  }
  el('demoOrder').addEventListener('change', runDemo);
  el('demoScanBtn').addEventListener('click', runDemo);
  runDemo();
})();
