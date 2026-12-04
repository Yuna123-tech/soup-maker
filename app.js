/* 수상한 교과 스프 — 바다거북스프 문제 생성기
   서버 없이 브라우저에서만 동작합니다. API 키와 '내 스프'는 이 브라우저의 localStorage에만 저장됩니다. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
const SUBJECTS = ['과학','수학','국어','사회','도덕','영어','음악','미술','체육','실과','창체·안전'];
const BANK = (window.SOUP_BANK || []).map(s => ({...s, origin: 'bank'}));
let mine = store.get('soup.mine', []);
let aiResults = [];

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- 탭 ---------- */
function showTab(name) {
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + name));
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
  window.scrollTo({top: 0});
}
$$('.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
$$('[data-goto]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); showTab(a.dataset.goto); }));
const startTab = location.hash.slice(1);
if (['bank','make','mine','key','help'].includes(startTab)) showTab(startTab);

/* ---------- 카드 ---------- */
function stars(l) { return Number(l) >= 2 ? '★★ 도전' : '★ 쉬움'; }
function soupWarnings(s) {
  const w = [];
  const soup = (s.soup || '').replace(/\s+/g, '');
  const words = String(s.conceptName || '').split(/[\s·,()\/—\-]+/).filter(x => x.length >= 2);
  const shown = words.filter(x => soup.includes(x));
  if (shown.length) w.push(`정답 단어(${shown.join(', ')})가 스프에 보여요. 숨겨 주세요.`);
  if ((s.soup || '').replace(/\s/g, '').length > 40) w.push('스프가 길어요. 조건을 덜어 내고 이상한 결과만 남겨 보세요.');
  return w;
}
function cardHTML(s, mode, idx) {
  const hints = (s.hints || []).map((h, i) => `<li data-f="hints.${i}">${esc(h)}</li>`).join('');
  const qs = (s.questions || []).length ? `<p><b>이런 질문이 나오면 칭찬해요</b></p><ul>${s.questions.map((q, i) => `<li data-f="questions.${i}">${esc(q)}</li>`).join('')}</ul>` : '';
  const checks = s.checks ? `<div class="checks">${[['one','진실이 하나로 정해지나?'],['book','근거가 교과서에 있나?'],['yesno','예/아니오 질문으로 도착할 수 있나?']].map(([k, label]) => {
      const c = s.checks[k] || {}; return `<div><span class="${c.pass ? 'ok' : 'no'}">${c.pass ? '○' : '✕'}</span><span><b>${label}</b> ${esc(c.reason || '')}</span></div>`; }).join('')}</div>` : '';
  const warns = mode !== 'bank' ? soupWarnings(s).map(w => `<p class="warn">⚠ ${esc(w)}</p>`).join('') : '';
  return `<article class="card" data-mode="${mode}" data-idx="${idx}">
    <div class="meta"><span class="tag">${esc(s.subject)}</span><span class="tag teal">${stars(s.level)}</span>${s.source ? `<span>근거: ${esc(s.source)}</span>` : ''}</div>
    <p class="soup" data-f="soup">${esc(s.soup)}</p>
    <p class="why">왜일까?</p>
    ${warns}
    <details ${mode === 'ai' ? 'open' : ''}><summary>힌트 · 진실 보기</summary>
      <div class="truth">
        <p><b>힌트</b></p><ol>${hints}</ol>
        <h4 data-f="truthTitle">${esc(s.truthTitle)}</h4>
        <p data-f="truth">${esc(s.truth)}</p>
        <div class="concept"><b data-f="conceptName">${esc(s.conceptName)}</b> — <span data-f="concept">${esc(s.concept)}</span></div>
        ${qs}
        ${s.tip ? `<p class="muted" data-f="tip">💡 ${esc(s.tip)}</p>` : ''}
        ${checks ? `<p><b>AI 스프 검사</b> <span class="muted">(AI의 자체 점검이에요. 선생님이 꼭 다시 확인하세요)</span></p>${checks}` : ''}
      </div>
    </details>
    <div class="actions">
      <button class="btn small red" data-act="show">크게 보기</button>
      ${mode !== 'mine' ? '<button class="btn small" data-act="save">담기</button>' : ''}
      ${mode !== 'bank' ? '<button class="btn small ghost" data-act="edit">고치기</button>' : ''}
      ${mode === 'mine' ? '<button class="btn small ghost" data-act="del">지우기</button>' : ''}
    </div>
  </article>`;
}
function setPath(obj, path, val) {
  const p = path.split('.'); let o = obj;
  for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
  o[p[p.length - 1]] = val;
}
function listFor(mode) { return mode === 'bank' ? currentBank() : mode === 'ai' ? aiResults : mine; }
function bindCards(container, mode) {
  container.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]'); if (!btn) return;
    const card = btn.closest('.card'); const idx = +card.dataset.idx; const list = listFor(mode); const s = list[idx];
    const act = btn.dataset.act;
    if (act === 'show') openStage(list, idx);
    if (act === 'save') {
      const copy = JSON.parse(JSON.stringify(s)); copy.id = 'm' + Date.now() + Math.random().toString(36).slice(2, 6); copy.origin = mode;
      mine.unshift(copy); saveMine(); toast('내 스프에 담았어요');
    }
    if (act === 'del') { if (confirm('이 스프를 지울까요?')) { mine.splice(idx, 1); saveMine(); renderMine(); } }
    if (act === 'edit') {
      const editing = btn.dataset.on === '1';
      const fields = $$('[data-f]', card);
      if (!editing) {
        card.querySelector('details').open = true;
        fields.forEach(f => { f.contentEditable = 'true'; if (f.dataset.f === 'tip') f.textContent = s.tip || ''; });
        btn.textContent = '다 고쳤어요'; btn.dataset.on = '1'; fields[0].focus();
      } else {
        fields.forEach(f => { f.contentEditable = 'false'; setPath(s, f.dataset.f, f.innerText.trim()); });
        btn.textContent = '고치기'; btn.dataset.on = '0';
        if (mode === 'mine') saveMine();
        mode === 'ai' ? renderAI() : renderMine();
        toast('고친 내용을 반영했어요');
      }
    }
  });
}

/* ---------- 문제 은행 ---------- */
let bankSubject = '';
function currentBank() {
  const lv = $('#levelFilter').value; const q = $('#search').value.trim();
  return BANK.filter(s => (!bankSubject || s.subject === bankSubject) && (!lv || String(s.level) === lv) &&
    (!q || [s.soup, s.truth, s.truthTitle, s.conceptName, s.concept].join(' ').includes(q)));
}
function renderChips() {
  const counts = {}; BANK.forEach(s => counts[s.subject] = (counts[s.subject] || 0) + 1);
  const subs = SUBJECTS.filter(s => counts[s]);
  $('#subjectChips').innerHTML = [`<button class="chip ${bankSubject ? '' : 'on'}" data-s="">전체<small>${BANK.length}</small></button>`]
    .concat(subs.map(s => `<button class="chip ${bankSubject === s ? 'on' : ''}" data-s="${s}">${s}<small>${counts[s]}</small></button>`)).join('');
}
$('#subjectChips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; bankSubject = c.dataset.s; renderChips(); renderBank(); });
function renderBank() {
  const list = currentBank();
  $('#bankInfo').textContent = `스프 ${list.length}개 · 카드를 눌러 힌트와 진실을 확인하고, [크게 보기]로 교실 화면에 띄우세요.`;
  $('#bankList').innerHTML = list.map((s, i) => cardHTML(s, 'bank', i)).join('') || '<p class="muted">찾는 스프가 없어요.</p>';
}
$('#levelFilter').addEventListener('change', renderBank);
$('#search').addEventListener('input', renderBank);
$('#randomBtn').addEventListener('click', () => { const l = currentBank(); if (l.length) openStage(l, Math.floor(Math.random() * l.length)); });
$('#showAllBank').addEventListener('click', () => { const l = currentBank(); if (l.length) openStage(l, 0); });
bindCards($('#bankList'), 'bank');

/* ---------- 내 스프 ---------- */
function saveMine() { store.set('soup.mine', mine); $('#mineCount').textContent = mine.length; }
function renderMine() {
  $('#mineCount').textContent = mine.length;
  $('#mineList').innerHTML = mine.map((s, i) => cardHTML(s, 'mine', i)).join('') || '<p class="muted">아직 담은 스프가 없어요. 문제 은행이나 AI 결과에서 [담기]를 눌러 보세요.</p>';
}
bindCards($('#mineList'), 'mine');
$('#mineShow').addEventListener('click', () => mine.length ? openStage(mine, 0) : toast('담은 스프가 없어요'));
$('#mineClear').addEventListener('click', () => { if (mine.length && confirm('내 스프를 모두 지울까요? 되돌릴 수 없어요.')) { mine = []; saveMine(); renderMine(); } });
$('#mineExport').addEventListener('click', () => {
  if (!mine.length) return toast('담은 스프가 없어요');
  const blob = new Blob([JSON.stringify({app: 'soup-maker', version: 1, soups: mine}, null, 1)], {type: 'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `내스프_${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
});
$('#mineImport').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text()); const arr = Array.isArray(data) ? data : data.soups;
    if (!Array.isArray(arr)) throw new Error();
    const clean = arr.filter(s => s && s.soup && s.truth).map(s => ({
      id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), subject: String(s.subject || '기타'), soup: String(s.soup),
      hints: (s.hints || []).map(String).slice(0, 3), truthTitle: String(s.truthTitle || ''), truth: String(s.truth), conceptName: String(s.conceptName || ''),
      concept: String(s.concept || ''), tip: String(s.tip || ''), level: Number(s.level) || 1, questions: (s.questions || []).map(String).slice(0, 5), origin: 'import'}));
    mine = clean.concat(mine); saveMine(); renderMine(); toast(`${clean.length}개를 가져왔어요`);
  } catch { toast('스프 파일이 아니에요'); }
  e.target.value = '';
});
$('#minePrint').addEventListener('click', () => {
  if (!mine.length) return toast('담은 스프가 없어요');
  $('#printArea').innerHTML = mine.map(s => `<div class="pcard"><div class="meta">${esc(s.subject)} · ${stars(s.level)}</div>
    <div class="ps">${esc(s.soup)}</div><div class="pw">왜일까?</div>
    <div class="pt"><b>힌트</b> ① ${esc((s.hints || [])[0] || '')} ② ${esc((s.hints || [])[1] || '')}<br>
    <b>진실</b> ${esc(s.truthTitle)} ${esc(s.truth)}<br><b>개념</b> ${esc(s.conceptName)} — ${esc(s.concept)}</div></div>`).join('');
  window.print();
});

/* ---------- 크게 보기 ---------- */
const stage = {list: [], idx: 0, step: 0};
function openStage(list, idx) {
  stage.list = list; stage.idx = idx; stage.step = 0;
  $('#stage').classList.remove('hidden'); $('#stage').setAttribute('aria-hidden', 'false');
  document.documentElement.requestFullscreen?.().catch(() => {});
  drawStage();
}
function closeStage() {
  $('#stage').classList.add('hidden'); $('#stage').setAttribute('aria-hidden', 'true');
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}
function drawStage() {
  const s = stage.list[stage.idx]; const st = $('#stage'); const h = s.hints || [];
  st.classList.remove('truth', 'blood');
  const labels = ['스프', '힌트 1', '힌트 2', '진실'];
  $('#stStep').textContent = `${stage.idx + 1} / ${stage.list.length} · ${labels[stage.step]}`;
  $('#stEyebrow').textContent = stage.step === 3 ? `스프의 바닥 · ${s.subject}` : `스프 #${stage.idx + 1}${stage.step ? ' · 토큰을 다 썼다면' : ''}`;
  let html = '';
  if (stage.step === 0) {
    html = `<p class="st-soup">${esc(s.soup)}</p><p class="st-why">왜일까?</p>`;
  } else if (stage.step < 3) {
    html = `<p class="st-soup" style="font-size:clamp(26px,6vh,6vw)">${esc(s.soup)}</p><div class="st-hints">` +
      h.slice(0, stage.step).map((x, i) => `<div class="st-hint"><b>힌트 ${i + 1}</b><span>${esc(x)}</span></div>`).join('') + '</div>';
  } else {
    st.classList.add(stage.idx % 2 ? 'blood' : 'truth');
    html = `<h2 class="st-title">${esc(s.truthTitle)}</h2><p class="st-text">${esc(s.truth)}</p>
      <div class="st-concept"><b>개념 · ${esc(s.conceptName)}</b><span>${esc(s.concept)}</span></div>`;
  }
  $('#stBody').innerHTML = html;
  fitStage();
}
function fitStage() {
  const inner = $('.stage-inner'); const soup = $('.st-soup', inner);
  if (!soup) return;
  let size = parseFloat(getComputedStyle(soup).fontSize);
  while (inner.scrollHeight > inner.clientHeight + 2 && size > 22) { size -= 4; soup.style.fontSize = size + 'px'; }
}
function stageGo(cmd) {
  const s = stage.list[stage.idx]; const maxStep = 3; const hintCount = (s.hints || []).length;
  if (cmd === 'next') {
    if (stage.step < maxStep) { stage.step++; if (stage.step > hintCount && stage.step < 3) stage.step = 3; }
    else if (stage.idx < stage.list.length - 1) { stage.idx++; stage.step = 0; }
  }
  if (cmd === 'back') {
    if (stage.step > 0) { stage.step--; if (stage.step > hintCount && stage.step < 3) stage.step = hintCount; }
    else if (stage.idx > 0) { stage.idx--; stage.step = 3; }
  }
  if (cmd === 'nextSoup' && stage.idx < stage.list.length - 1) { stage.idx++; stage.step = 0; }
  if (cmd === 'prevSoup' && stage.idx > 0) { stage.idx--; stage.step = 0; }
  if (cmd === 'close') return closeStage();
  drawStage();
}
$('.stage-bar').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b) stageGo(b.dataset.st); });
$('.stage-inner').addEventListener('click', () => stageGo('next'));
document.addEventListener('keydown', e => {
  if ($('#stage').classList.contains('hidden')) return;
  const map = {ArrowRight: 'next', ' ': 'next', Enter: 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back', ArrowDown: 'nextSoup', ArrowUp: 'prevSoup', Escape: 'close'};
  if (map[e.key]) { e.preventDefault(); stageGo(map[e.key]); }
});
window.addEventListener('resize', () => { if (!$('#stage').classList.contains('hidden')) drawStage(); });

/* ---------- API 키 ---------- */
const API = 'https://generativelanguage.googleapis.com/v1beta';
function getKey() { return $('#apiKey').value.trim(); }
(function initKey() {
  const remembered = store.get('soup.remember', true);
  $('#rememberKey').checked = remembered;
  const k = remembered ? store.get('soup.key', '') : (sessionStorage.getItem('soup.key') || '');
  if (k) $('#apiKey').value = k;
  const savedModel = store.get('soup.model', '');
  if (savedModel) { const o = new Option(savedModel, savedModel, true, true); $('#model').add(o); }
  if (k) loadModels(true);
})();
function persistKey() {
  const k = getKey(); const rem = $('#rememberKey').checked; store.set('soup.remember', rem);
  if (rem) { store.set('soup.key', k); sessionStorage.removeItem('soup.key'); }
  else { store.del('soup.key'); try { sessionStorage.setItem('soup.key', k); } catch {} }
}
$('#apiKey').addEventListener('change', persistKey);
$('#rememberKey').addEventListener('change', persistKey);
$('#toggleKey').addEventListener('click', () => { const i = $('#apiKey'); i.type = i.type === 'password' ? 'text' : 'password'; $('#toggleKey').textContent = i.type === 'password' ? '보기' : '숨기기'; });
$('#forgetKey').addEventListener('click', () => { $('#apiKey').value = ''; store.del('soup.key'); sessionStorage.removeItem('soup.key'); setStatus('#keyStatus', '키를 지웠어요.', ''); });
$('#model').addEventListener('change', () => store.set('soup.model', $('#model').value));
$('#testKey').addEventListener('click', () => { persistKey(); loadModels(false); });

function setStatus(sel, msg, cls) { const el = $(sel); el.innerHTML = msg; el.className = 'status ' + (cls || ''); }
function explainError(status, msg) {
  const m = String(msg || '');
  if (status === 400 && /API key/i.test(m)) return '키가 올바르지 않아요. 앞뒤 빈칸 없이 다시 붙여 넣어 주세요.';
  if (status === 403) return '이 키로는 쓸 수 없어요(차단되었거나 권한 없음). AI Studio에서 새 키를 만들어 보세요.';
  if (status === 429) return '무료 사용 한도를 잠시 다 썼어요. 1~2분 뒤 다시 하거나, 개수를 줄이거나, 다른 모델을 골라 보세요.';
  if (status === 404) return '이 모델을 찾을 수 없어요. [연결 확인]을 눌러 모델 목록을 새로 받아 주세요.';
  if (status >= 500) return 'Google 서버가 잠시 바빠요. 조금 뒤 다시 해 주세요.';
  return `오류가 났어요 (${status}) ${esc(m.slice(0, 160))}`;
}
async function loadModels(silent) {
  const key = getKey();
  if (!key) return silent || setStatus('#keyStatus', '먼저 API 키를 붙여 넣어 주세요.', 'err');
  if (!silent) setStatus('#keyStatus', '<span class="spinner"></span>연결 확인 중…');
  try {
    const r = await fetch(`${API}/models?pageSize=1000`, {headers: {'x-goog-api-key': key}});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw {status: r.status, msg: j.error?.message};
    const bad = /image|tts|audio|embed|live|vision|robot|computer|veo|imagen|aqa|learnlm|gemma|nano/i;
    const models = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && !bad.test(m.name))
      .map(m => ({id: m.name.replace(/^models\//, ''), label: m.displayName || m.name}));
    const score = id => { let s = 0; const v = parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
      s += v * 10; if (/flash/.test(id)) s += 30; if (/lite/.test(id)) s -= 8; if (/pro/.test(id)) s += 5; if (/preview|exp/.test(id)) s -= 25; if (/latest/.test(id)) s += 4; if (/\d{3}$|-\d{2}-\d{2}/.test(id)) s -= 2; return s; };
    models.sort((a, b) => score(b.id) - score(a.id));
    const prev = store.get('soup.model', '');
    const sel = $('#model'); sel.innerHTML = '';
    models.forEach((m, i) => sel.add(new Option(`${m.id}${i === 0 ? ' (추천)' : ''}`, m.id)));
    if (!models.length) sel.add(new Option('gemini-flash-latest', 'gemini-flash-latest'));
    sel.value = models.some(m => m.id === prev) ? prev : sel.options[0].value;
    store.set('soup.model', sel.value);
    setStatus('#keyStatus', `연결됐어요! 쓸 수 있는 모델 ${models.length}개. 처음에는 '(추천)' 모델을 쓰세요.`, 'ok');
  } catch (e) {
    if (!silent) setStatus('#keyStatus', e.status ? explainError(e.status, e.msg) : '인터넷 연결을 확인해 주세요.', 'err');
  }
}

/* ---------- 자료 (PDF / 글) ---------- */
let srcMode = 'pdf'; let pdfBytes = null; let pdfPages = 0; let pdfName = '';
$$('.srcTabs button').forEach(b => b.addEventListener('click', () => {
  srcMode = b.dataset.src;
  $$('.srcTabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.src').forEach(x => x.classList.toggle('on', x.dataset.src === srcMode));
}));
const drop = $('#drop');
['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) loadPdf(f); });
$('#pdfFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) loadPdf(f); });
async function loadPdf(file) {
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return toast('PDF 파일만 올릴 수 있어요');
  $('#dropText').innerHTML = '<span class="spinner"></span>PDF를 읽는 중…';
  try {
    pdfBytes = new Uint8Array(await file.arrayBuffer());
    const doc = await PDFLib.PDFDocument.load(pdfBytes, {ignoreEncryption: true});
    pdfPages = doc.getPageCount(); pdfName = file.name;
    $('#dropText').innerHTML = `<b>${esc(file.name)}</b><br>${pdfPages}쪽 · 다른 파일을 고르려면 다시 누르세요`;
    $('#pageRange').classList.remove('hidden');
    $('#pFrom').max = $('#pTo').max = pdfPages; $('#pFrom').value = 1; $('#pTo').value = Math.min(pdfPages, 20);
    $('#pdfInfo').textContent = '해당 단원·차시 쪽만 고르면 더 정확해요. 한 번에 30쪽까지.';
  } catch (e) {
    pdfBytes = null; pdfPages = 0;
    $('#dropText').innerHTML = '<b>PDF를 열 수 없어요.</b><br>암호가 걸렸거나 손상된 파일일 수 있어요. 해당 쪽 글을 [글 붙여넣기]로 넣어 주세요.';
  }
}
function toBase64(u8) {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(s);
}
async function pdfPart() {
  let from = Math.max(1, parseInt($('#pFrom').value) || 1); let to = Math.min(pdfPages, parseInt($('#pTo').value) || from);
  if (to < from) [from, to] = [to, from];
  if (to - from + 1 > 30) throw {user: '한 번에 30쪽까지만 보낼 수 있어요. 쪽 범위를 줄여 주세요.'};
  const src = await PDFLib.PDFDocument.load(pdfBytes, {ignoreEncryption: true});
  const out = await PDFLib.PDFDocument.create();
  const pages = await out.copyPages(src, Array.from({length: to - from + 1}, (_, i) => from - 1 + i));
  pages.forEach(p => out.addPage(p));
  const bytes = await out.save();
  if (bytes.length > 18 * 1024 * 1024) throw {user: '고른 쪽의 용량이 너무 커요(18MB 넘음). 쪽 수를 줄여 주세요.'};
  return {part: {inline_data: {mime_type: 'application/pdf', data: toBase64(bytes)}}, label: `${pdfName} ${from}~${to}쪽`};
}

/* ---------- 스프 끓이기 ---------- */
const SYSTEM = `당신은 한국 초등학교 교사를 돕는 '교과 바다거북스프' 출제 도우미입니다.
바다거북스프: 출제자가 짧고 이상한 상황(스프)을 들려주면, 학생들은 예/아니오/상관없음으로만 답할 수 있는 질문을 던져 숨은 진실을 알아냅니다. 교과 스프에서는 진실 속에 그 차시의 교과 개념이 숨어 있습니다.

[스프 출제 원칙 — 반드시 지킬 것]
1. 아주 짧게: 스프는 1~2문장, 공백 빼고 30자 안팎(최대 40자). 줄마다 줄바꿈(\\n)으로 나누고 한 줄은 13자 안팎.
2. 조건은 덜: 진짜 바다거북스프처럼 '이상한 결과'만 보여 주고, 원인을 짐작하게 하는 장소·도구·재료·상황 설명은 빼세요. 학생들이 질문 10개 안팎을 해야 도착할 만큼 정보를 아끼세요. 스프만 읽고 바로 정답이 떠오르면 실패입니다.
   - 나쁜 예: "물을 가득 채운 유리병을 냉동실에 넣었다. 다음 날 병이 깨져 있었다." (냉동실·물이 답을 알려 줌)
   - 좋은 예: "아무도 건드리지 않았는데 병이 깨졌다."
   - 나쁜 예: "지도에서 할머니 댁은 손가락 한 마디 거리였는데 차로 세 시간이 걸렸다."
   - 좋은 예: "손가락 한 마디를 가는 데 세 시간이 걸렸다."
3. 교과서 냄새 빼기: 실험 도구 이름, 단원 이름, 교과 용어, '선생님이 실험했다' 같은 수업 장면으로 시작하지 마세요. 교과가 드러나지 않을수록 좋습니다. 수수께끼처럼 의인화·말장난도 좋아요(예: "리코더가 비명을 질렀다.", "돌이 물에 떴다.").
4. 이상하게: 상식과 어긋나 보여서 "어? 왜?"가 나오게. 숨겨서: 정답 개념어와 진실의 핵심 단어(예: 증발, 응결, 자석, 평행, 높임말)는 스프와 힌트에 절대 쓰지 않기.
4-1. "왜일까?"는 화면에 따로 붙으니 스프 문장에는 쓰지 마세요.
5. 진실은 하나로 정해져야 하고, 해당 학년 교과서·지도서 내용에 근거해야 합니다.
6. 학생들이 예/아니오 질문 10개 안팎으로 도착할 수 있어야 합니다.
7. 대상 학년 아이가 아는 낱말과 생활 장면(교실, 급식, 운동회, 집, 동네)을 쓰세요. 등장인물은 흔한 이름(민수, 지아, 서준 등)만 쓰세요.
8. 원래 바다거북스프에 흔한 죽음·범죄·공포·잔인한 소재는 쓰지 마세요. 따라 하면 위험한 실험(유리병 얼리기, 불 다루기 등)을 부추기지 마세요.
9. 지도서·교과서 문장을 그대로 베끼지 말고 새로 지으세요.

[각 스프에 함께 만들 것]
- hints: 정답 단어를 쓰지 않는 힌트 2개(스프에서 뺀 조건을 하나씩 풀어 주기. 1번이 더 넓고, 2번이 더 가깝게)
- truthTitle: 진실을 한 줄로 외치는 문장(15자 안팎, 느낌표로 끝)
- truth: 진실 설명 1~2문장
- conceptName: 관련 교과 개념 이름(짧게), concept: 개념 한 줄 정리
- questions: 진실로 가까이 데려가는 좋은 '좁히기' 예/아니오 질문 예시 3개
- tip: 수업에서 이어 가기 좋은 한 줄 팁
- level: 1(쉬움) 또는 2(도전)
- source: 근거가 된 자료의 쪽·차시나 교과서 단원(자료가 없으면 "교육과정 일반")
- check1/check2/check3: 스프 검사 3질문(①진실이 하나로 정해지나? ②근거가 교과서에 있나? ③예/아니오 질문으로 도착 가능한가?)을 스스로 엄격하게 점검한 결과(pass, reason 한 문장). 통과하지 못하면 스프를 고쳐서 통과하게 만든 뒤 내보내세요.

모든 출력은 한국어로, 지정된 JSON 형식으로만 답하세요.`;
const CHECK = {type: 'OBJECT', properties: {pass: {type: 'BOOLEAN'}, reason: {type: 'STRING'}}, required: ['pass', 'reason']};
const SCHEMA = {type: 'OBJECT', properties: {soups: {type: 'ARRAY', items: {type: 'OBJECT', properties: {
  soup: {type: 'STRING'}, hints: {type: 'ARRAY', items: {type: 'STRING'}}, truthTitle: {type: 'STRING'}, truth: {type: 'STRING'},
  conceptName: {type: 'STRING'}, concept: {type: 'STRING'}, questions: {type: 'ARRAY', items: {type: 'STRING'}}, tip: {type: 'STRING'},
  level: {type: 'INTEGER'}, source: {type: 'STRING'}, check1: CHECK, check2: CHECK, check3: CHECK},
  required: ['soup', 'hints', 'truthTitle', 'truth', 'conceptName', 'concept', 'questions', 'tip', 'level', 'source', 'check1', 'check2', 'check3']}}},
  required: ['soups']};

function examples(subject) {
  const ex = BANK.filter(s => s.subject === subject).slice(0, 2);
  const use = ex.length ? ex : BANK.slice(0, 2);
  return use.map(s => `스프: ${s.soup.replace(/\n/g, ' / ')}\n진실: ${s.truthTitle} ${s.truth}\n개념: ${s.conceptName}`).join('\n\n');
}
async function callGemini(body, model, key) {
  const r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': key}, body: JSON.stringify(body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw {status: r.status, msg: j.error?.message};
  const cand = (j.candidates || [])[0];
  if (!cand) throw {user: '응답이 비어 있어요. 자료에 안전 필터에 걸리는 내용이 있는지 확인하고 다시 해 주세요.'};
  const text = (cand.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) throw {user: `응답을 받지 못했어요 (${cand.finishReason || '이유 모름'}). 다시 시도해 주세요.`};
  return text;
}
function parseSoups(text) {
  let t = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) t = t.slice(a, b + 1);
  const j = JSON.parse(t); return Array.isArray(j) ? j : j.soups || [];
}
$('#cookBtn').addEventListener('click', async () => {
  const key = getKey(); const model = $('#model').value || 'gemini-flash-latest';
  if (!key) { setStatus('#cookStatus', 'API 키가 필요해요. 위의 1번에 붙여 넣거나 [API 키 받기] 탭을 보세요.', 'err'); return; }
  persistKey();
  const subject = $('#mkSubject').value, grade = $('#mkGrade').value, count = $('#mkCount').value, level = $('#mkLevel').value;
  const topic = $('#mkTopic').value.trim(), extra = $('#mkExtra').value.trim();
  const parts = []; let srcLabel = '';
  const btn = $('#cookBtn'); btn.disabled = true;
  try {
    if (srcMode === 'pdf') {
      if (!pdfBytes) throw {user: 'PDF를 먼저 올려 주세요. 자료 없이 만들려면 [주제만]을 고르세요.'};
      setStatus('#cookStatus', '<span class="spinner"></span>고른 쪽을 준비하는 중…');
      const p = await pdfPart(); parts.push(p.part); srcLabel = p.label;
    } else if (srcMode === 'text') {
      const t = $('#srcText').value.trim(); if (!t) throw {user: '붙여 넣은 글이 없어요.'};
      parts.push({text: `[자료]\n${t.slice(0, 60000)}`}); srcLabel = '붙여 넣은 글';
    } else if (!topic) throw {user: '[주제만]으로 만들 때는 단원·차시 또는 주제를 적어 주세요.'};
    const levelText = level === 'mix' ? '쉬움(1)과 도전(2)을 섞어서' : level === '1' ? '모두 쉬움(1)으로' : '모두 도전(2)으로';
    parts.push({text: `초등학교 ${grade}학년 ${subject} 교과 스프를 ${count}개 만들어 주세요.
${topic ? `단원·차시·주제: ${topic}` : '첨부 자료에서 핵심 개념을 골라 서로 다른 개념으로 만들어 주세요.'}
${srcLabel ? `근거 자료: ${srcLabel} (자료 속 개념과 활동에 근거하되 문장은 새로 지으세요)` : '자료 없음: 해당 학년 교육과정에 맞는 내용으로 만드세요.'}
난이도: ${levelText}
${extra ? `선생님의 추가 요청: ${extra}` : ''}

[좋은 예시 — 이 짧음과 숨김 정도를 따라 하세요]
${examples(subject)}`});
    setStatus('#cookStatus', `<span class="spinner"></span>스프를 끓이는 중… (${esc(model)}, 보통 20초~1분)`);
    const body = {systemInstruction: {parts: [{text: SYSTEM}]}, contents: [{role: 'user', parts}],
      generationConfig: {responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 1}};
    let text;
    try { text = await callGemini(body, model, key); }
    catch (e) {
      if (e.status === 400 && /schema|response_schema|responseSchema|json/i.test(e.msg || '')) {
        delete body.generationConfig.responseSchema; text = await callGemini(body, model, key);
      } else throw e;
    }
    let soups;
    try { soups = parseSoups(text); } catch { throw {user: 'AI의 답을 읽지 못했어요. 한 번 더 눌러 주세요.'}; }
    const fresh = soups.filter(s => s && s.soup).map(s => ({
      subject, soup: String(s.soup).replace(/\s*왜일까\??\s*$/, '').trim(), hints: (s.hints || []).slice(0, 2), truthTitle: s.truthTitle || '', truth: s.truth || '',
      conceptName: s.conceptName || '', concept: s.concept || '', questions: (s.questions || []).slice(0, 3), tip: s.tip || '',
      level: Number(s.level) === 2 ? 2 : 1, source: s.source || srcLabel,
      checks: {one: s.check1 || {}, book: s.check2 || {}, yesno: s.check3 || {}}}));
    if (!fresh.length) throw {user: '스프가 만들어지지 않았어요. 주제를 더 구체적으로 적어 보세요.'};
    aiResults = fresh.concat(aiResults);
    renderAI();
    setStatus('#cookStatus', `스프 ${fresh.length}개를 끓였어요! 아래에서 확인하고, 고친 뒤 [담기]를 누르세요.`, 'ok');
  } catch (e) {
    setStatus('#cookStatus', e.user ? esc(e.user) : e.status ? explainError(e.status, e.msg) : '인터넷 연결을 확인해 주세요.', 'err');
  } finally { btn.disabled = false; }
});
function renderAI() { $('#aiList').innerHTML = aiResults.map((s, i) => cardHTML(s, 'ai', i)).join(''); }
bindCards($('#aiList'), 'ai');

/* ---------- 시작 ---------- */
renderChips(); renderBank(); renderMine();
})();
