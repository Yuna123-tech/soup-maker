/* 수상한 교과 스프 — 바다거북스프 문제 생성기
   개인정보 원칙: 서버도, 로그인도, 쿠키도, 분석 도구도 없습니다.
   localStorage·sessionStorage·IndexedDB를 쓰지 않으며, API 키와 '내 스프'는 탭을 닫으면 사라지는 메모리에만 둡니다.
   글꼴은 이 사이트에 함께 올린 파일을 씁니다(외부 글꼴 서버 요청 없음). */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 브라우저 저장소를 쓰지 않는 메모리 전용 저장소: 탭을 닫거나 새로 고치면 모두 사라집니다.
const _mem = new Map();
const store = {
  get(k, d) { return _mem.has(k) ? _mem.get(k) : d; },
  set(k, v) { _mem.set(k, v); },
  del(k) { _mem.delete(k); }
};
// 예전 버전이 이 기기에 남긴 기록이 있으면 지웁니다.
try { ['soup.key', 'soup.mine', 'soup.model', 'soup.remember', 'soup.qpanel'].forEach(k => { localStorage.removeItem(k); sessionStorage.removeItem(k); }); } catch {}
const SUBJECTS = ['이야기','통합교과','과학','수학','국어','사회','도덕','영어','음악','미술','체육','안전','실과','창체'];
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
function stars(l) { const n = Number(l); return n >= 3 ? '★★★ 상' : n === 2 ? '★★ 중' : '★ 하'; }
function soupWarnings(s) {
  const w = [];
  const soup = (s.soup || '').replace(/\s+/g, '');
  const words = String(s.conceptName || '').split(/[\s·,()\/—\-]+/).filter(x => x.length >= 2);
  const shown = words.filter(x => soup.includes(x));
  if (shown.length) w.push(`정답 단어(${shown.join(', ')})가 스프에 보여요. 숨겨 주세요.`);
  if ((s.soup || '').replace(/\s/g, '').length > 55) w.push('스프가 길어요. 정답을 알려 주는 조건은 덜어 내 보세요.');
  if (s.checks && Object.values(s.checks).some(c => c && c.pass === false)) w.push('AI 점검에서 통과하지 못한 항목이 있어요. 고치거나 버려 주세요.');
  return w;
}
function cardHTML(s, mode, idx) {
  const hints = (s.hints || []).map((h, i) => `<li data-f="hints.${i}">${esc(h)}</li>`).join('');
  const qs = (s.questions || []).length ? `<p><b>이런 질문이 나오면 칭찬해요</b></p><ul>${s.questions.map((q, i) => `<li data-f="questions.${i}">${esc(q)}</li>`).join('')}</ul>` : '';
  const checks = s.checks ? `<div class="checks">${[['logic','① 문장이 모두 진실과 맞나?'],['one','② 진실이 하나뿐인가?'],['book','③ 교과서에 근거가 있나?'],['yesno','④ 예/아니오로 도착하나?']].map(([k, label]) => {
      const c = s.checks[k] || {}; return `<div><span class="${c.pass ? 'ok' : 'no'}">${c.pass ? '○' : '✕'}</span><span><b>${label}</b> ${esc(c.reason || '')}</span></div>`; }).join('')}</div>` : '';
  const warns = mode !== 'bank' ? soupWarnings(s).map(w => `<p class="warn">⚠ ${esc(w)}</p>`).join('') : '';
  return `<article class="card" data-mode="${mode}" data-idx="${idx}">
    <div class="meta"><span class="tag">${esc(s.subject)}</span><span class="tag teal">${stars(s.level)}</span>${s.source ? `<span>근거: ${esc(s.source)}</span>` : ''}</div>
    <p class="soup" data-f="soup">${esc(s.soup)}</p>
    <p class="why">왜일까?</p>
    ${warns}
    <div class="spoil-ask" hidden><b>정답이 보여요!</b> 문제를 풀 친구는 보면 안 돼요. 출제자만 열어요.<span class="spoil-btns"><button class="btn small red" type="button" data-spoil="yes">출제자라서 볼게요</button><button class="btn small ghost" type="button" data-spoil="no">닫기</button></span></div>
    <details ${mode === 'ai' ? 'open' : ''}><summary>🔒 힌트 · 정답 보기 <span class="muted">(출제자만)</span></summary>
      <div class="truth">
        <p><b>힌트</b></p><ol>${hints}</ol>
        <h4 data-f="truthTitle">${esc(s.truthTitle)}</h4>
        <p data-f="truth">${esc(s.truth)}</p>
        <div class="concept"><b data-f="conceptName">${esc(s.conceptName)}</b> — <span data-f="concept">${esc(s.concept)}</span></div>
        ${qs}
        ${s.tip ? `<p class="muted" data-f="tip">💡 ${esc(s.tip)}</p>` : ''}
        ${checks ? `<p><b>AI 스프 검사 4질문</b> <span class="muted">(AI의 자체 점검이에요. 하나라도 아니면 ‘상한 스프’. 선생님이 꼭 다시 확인하세요)</span></p>${checks}` : ''}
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
  stage.list = list; stage.idx = idx; stage.step = 0; drawConfirmBtn(); if ($('#stConfirm')) $('#stConfirm').hidden = true;
  $('#stage').classList.remove('hidden'); $('#stage').setAttribute('aria-hidden', 'false');
  document.documentElement.requestFullscreen?.().catch(() => {});
  $('#stage').classList.toggle('q-on', !!store.get('soup.qpanel', false));
  drawStage();
}
function closeStage() {
  stage.closing = true; setTimeout(() => { stage.closing = false; }, 300);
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
    const sk = stage.idx + ':' + stage.step; if (window.SoupBGM && drawStage._sting !== sk) { drawStage._sting = sk; SoupBGM.sting(); }
    html = `<h2 class="st-title">${esc(s.truthTitle)}</h2><p class="st-text">${esc(s.truth)}</p>
      <div class="st-concept"><b>개념 · ${esc(s.conceptName)}</b><span>${esc(s.concept)}</span></div>
      <p class="st-cause">원인과 결과로 말해요: “○○ 때문에 ○○ 했다.”</p>`;
  }
  $('#stBody').innerHTML = html;
  drawQ();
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
    else if (stage.idx < stage.list.length - 1) { if (askMove(+1)) return; stage.idx++; stage.step = 0; }
  }
  if (cmd === 'back') {
    if (stage.step > 0) { stage.step--; if (stage.step > hintCount && stage.step < 3) stage.step = hintCount; }
    else if (stage.idx > 0) { if (askMove(-1, 3)) return; stage.idx--; stage.step = 3; }
  }
  if (cmd === 'nextSoup' && stage.idx < stage.list.length - 1) { if (askMove(+1)) return; stage.idx++; stage.step = 0; }
  if (cmd === 'prevSoup' && stage.idx > 0) { if (askMove(-1)) return; stage.idx--; stage.step = 0; }
  if (cmd === 'confirmToggle') { if (stage.confirm) { stage.pending = null; askOff(); } else { stage.confirm = true; drawConfirmBtn(); toast('다음 스프로 넘어갈 때 한 번 물어봐요'); } return; }
  if (cmd === 'truth') stage.step = 3;
  if (cmd === 'close') return closeStage();
  if (cmd === 'bgm') return window.SoupBGM && SoupBGM.toggle();
  if (cmd === 'qpanel') { $('#stage').classList.toggle('q-on'); store.set('soup.qpanel', $('#stage').classList.contains('q-on')); if ($('#stage').classList.contains('q-on')) setTimeout(() => $('#qInput').focus(), 50); return fitStage(); }
  drawStage();
}
/* 다른 스프로 넘어가기 전에 한 번 묻기 (기본 켬, 메모리에만 기억) */
stage.confirm = true;
function drawConfirmBtn() { const b = $('[data-st=confirmToggle]'); if (b) { b.textContent = stage.confirm ? '🔔 넘김 확인 켬' : '🔕 넘김 확인 끔'; b.classList.toggle('off', !stage.confirm); } }
function askMove(dir, step = 0) {
  if (!stage.confirm) return false;
  const box = $('#stConfirm'); stage.pending = {dir, step};
  $('#stConfirmText').textContent = dir > 0 ? '다음 스프로 넘어갈까요?' : '이전 스프로 돌아갈까요?';
  showConfirmMode(false); box.hidden = false; setTimeout(() => $('#stGo').focus(), 30);
  return true;
}
function showConfirmMode(off) {
  $('#stConfirm .st-confirm-btns:not(.st-off)').hidden = off; $('#stConfirm .st-off').hidden = !off;
}
/* [다시 묻지 않기]는 잘못 누를 수 있으니 한 번 더 확인 */
function askOff() {
  $('#stConfirmText').textContent = '정말 끌까요? 이제 묻지 않고 바로 넘어가요.';
  showConfirmMode(true); $('#stConfirm').hidden = false; setTimeout(() => $('[data-move=offno]').focus(), 30);
}
function moveDecide(go, never) {
  const box = $('#stConfirm'); if (box.hidden) return;
  if (never) return askOff();
  box.hidden = true;
  if (go && stage.pending) { stage.idx += stage.pending.dir; stage.step = stage.pending.step; drawStage(); }
  stage.pending = null;
}
function offDecide(yes) {
  $('#stConfirm').hidden = true; showConfirmMode(false);
  if (yes) { stage.confirm = false; drawConfirmBtn(); toast('넘김 확인을 껐어요. 다시 켜려면 [🔕 넘김 확인 끔]을 누르세요'); }
  if (yes && stage.pending) { stage.idx += stage.pending.dir; stage.step = stage.pending.step; drawStage(); }
  else if (!yes && stage.pending) { $('#stConfirmText').textContent = stage.pending.dir > 0 ? '다음 스프로 넘어갈까요?' : '이전 스프로 돌아갈까요?'; $('#stConfirm').hidden = false; return; }
  stage.pending = null;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-move]'); if (!b) return;
  e.stopPropagation(); const m = b.dataset.move;
  if (m === 'offyes' || m === 'offno') return offDecide(m === 'offyes');
  moveDecide(m !== 'stay', m === 'never');
}, true);
/* 정답 미리 보기 방지: 카드의 [힌트 · 정답 보기]를 열기 전에 한 번 더 묻는다 */
document.addEventListener('click', e => {
  const sum = e.target.closest('.card details > summary');
  if (sum) {
    const det = sum.parentElement;
    if (det.open) return;               // 닫을 때는 바로
    e.preventDefault();
    const ask = det.previousElementSibling; if (ask && ask.classList.contains('spoil-ask')) ask.hidden = !ask.hidden; else det.open = true;
    return;
  }
  const b = e.target.closest('[data-spoil]'); if (!b) return;
  const ask = b.closest('.spoil-ask'); const det = ask.nextElementSibling;
  ask.hidden = true;
  if (b.dataset.spoil === 'yes') det.open = true;
});
/* 전체 화면에서 Esc를 누르면 브라우저가 전체 화면만 먼저 끄므로, 그때 크게 보기도 함께 닫는다 */
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && !stage.closing && !$('#stage').classList.contains('hidden')) closeStage();
});
/* 배경음 */
if (window.SoupBGM) {
  const sync = () => $$('.bgm-btn').forEach(b => { b.textContent = (SoupBGM.on ? '🔊' : '🔇') + (b.id === 'bgmTop' ? ' 배경음' : ''); b.classList.toggle('on', SoupBGM.on); });
  SoupBGM.onchange = sync;
  // 자동 재생: 브라우저는 사람이 한 번 누르기 전에는 소리를 막으므로, 화면 어디든 처음 누르는 순간 켜고 끝없이 반복합니다.
  let bgmAuto = true;
  const kick = e => {
    if (e && e.target && e.target.closest && e.target.closest('.bgm-btn, .bgm-vol')) return; // 끄기 버튼을 누른 경우는 제외
    document.removeEventListener('pointerdown', kick, true); document.removeEventListener('keydown', kick, true);
    if (bgmAuto && !SoupBGM.on) SoupBGM.start();
  };
  document.addEventListener('pointerdown', kick, true); document.addEventListener('keydown', kick, true);
  $('#bgmTop').addEventListener('click', () => { bgmAuto = false; SoupBGM.toggle(); });
  $$('.bgm-vol').forEach(r => r.addEventListener('input', () => { SoupBGM.setVolume(r.value / 100); $$('.bgm-vol').forEach(o => { if (o !== r) o.value = r.value; }); }));
}
$('.stage-bar').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b) { b.blur(); stageGo(b.dataset.st); } });
$('.stage-inner').addEventListener('click', () => stageGo('next'));
// 휴대폰·태블릿: 옆으로 밀어서 넘기기 (왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전). 위아래는 긴 글 스크롤
(() => {
  let x0 = null, y0 = null, moved = false;
  const el = $('#stage');
  el.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; moved = false; }, {passive: true});
  el.addEventListener('touchend', e => {
    if (x0 === null) return;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (e.target.closest('.stage-bar') || e.target.closest('.qpanel') || !$('#stConfirm').hidden) return;
    if (Math.abs(dy) > 10 || Math.abs(dx) > 10) moved = true;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    stageGo(dx < 0 ? 'next' : 'back');
  });
  el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
})();
document.addEventListener('keydown', e => {
  if ($('#stage').classList.contains('hidden')) return;
  if (e.target.matches && e.target.matches('input, textarea, select')) return;
  if (!$('#stConfirm').hidden) { e.preventDefault(); const off = !$('#stConfirm .st-off').hidden;
    if (off) { if (e.code === 'KeyY') offDecide(true); else if (e.key === 'Escape' || e.code === 'KeyN' || e.key === 'Enter') offDecide(false); return; }
    if (e.key === 'Enter' || e.code === 'KeyY') moveDecide(true); else if (e.key === 'Escape' || e.code === 'KeyN' || e.key === 'ArrowLeft') moveDecide(false); return; }
  // 한글 입력 상태에서도 되도록 물리 키(e.code)로 판단
  if (e.code === 'KeyQ') { e.preventDefault(); return stageGo('qpanel'); }
  if (e.code === 'KeyM') { e.preventDefault(); return stageGo('bgm'); }
  if (e.code === 'KeyT') { e.preventDefault(); return stageGo('truth'); }
  if (e.code === 'Escape' || e.key === 'Escape') { e.preventDefault(); return stageGo('close'); }
  const map = {ArrowRight: 'next', ' ': 'next', Enter: 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back', ArrowDown: 'nextSoup', ArrowUp: 'prevSoup', Escape: 'close'};
  if (map[e.key]) { e.preventDefault(); stageGo(map[e.key]); }
});
window.addEventListener('resize', () => { if (!$('#stage').classList.contains('hidden')) drawStage(); });

/* ---------- API 키 ---------- */
const API = 'https://generativelanguage.googleapis.com/v1beta';
function getKey() { return $('#apiKey').value.trim(); }
$('#toggleKey').addEventListener('click', () => { const i = $('#apiKey'); i.type = i.type === 'password' ? 'text' : 'password'; $('#toggleKey').textContent = i.type === 'password' ? '보기' : '숨기기'; });
$('#forgetKey').addEventListener('click', () => { $('#apiKey').value = ''; setStatus('#keyStatus', '키를 지웠어요.', ''); });
$('#model').addEventListener('change', () => store.set('soup.model', $('#model').value));
window.addEventListener('pagehide', () => { const i = $('#apiKey'); if (i) i.value = ''; });
$('#testKey').addEventListener('click', () => loadModels(false));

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

/* ---------- 자료 → 마크다운 ---------- */
const LIBS = {
  pdfjs: ['https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', () => window.pdfjsLib],
  pdflib: ['https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', () => window.PDFLib],
  mammoth: ['https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js', () => window.mammoth],
  jszip: ['https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', () => window.JSZip]
};
const PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/';
const pdfOpts = bytes => ({data: bytes.slice(), cMapUrl: PDFJS_BASE + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS_BASE + 'standard_fonts/'});
const libCache = {};
function loadLib(name) {
  const [url, get] = LIBS[name];
  if (get()) return Promise.resolve(get());
  return libCache[name] ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = () => {
      if (name === 'pdfjs') window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      ok(get());
    };
    s.onerror = () => { delete libCache[name]; no({user: '읽기 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'}); };
    document.head.appendChild(s);
  });
}
let srcMode = 'file';
const src = {file: null, kind: '', bytes: null, pages: 0};
$$('.srcTabs button').forEach(b => b.addEventListener('click', () => {
  srcMode = b.dataset.src;
  $$('.srcTabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.src').forEach(x => x.classList.toggle('on', x.dataset.src === srcMode));
}));
const drop = $('#drop');
['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) pickFile(f); });
$('#srcFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) pickFile(f); e.target.value = ''; });

function kindOf(f) {
  const n = f.name.toLowerCase();
  if (n.endsWith('.pdf') || f.type === 'application/pdf') return 'pdf';
  if (n.endsWith('.docx')) return 'docx';
  if (n.endsWith('.hwpx')) return 'hwpx';
  if (n.endsWith('.pptx')) return 'pptx';
  if (n.endsWith('.hwp')) return 'hwp';
  if (n.endsWith('.txt') || n.endsWith('.md') || f.type.startsWith('text/')) return 'text';
  if (f.type.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(n)) return 'image';
  return '';
}
const KIND_LABEL = {pdf: 'PDF', docx: '워드', hwpx: '한글(HWPX)', pptx: '파워포인트', text: '텍스트', image: '사진'};
async function pickFile(f) {
  const kind = kindOf(f);
  if (kind === 'hwp') { setStatus('#readStatus', '옛 한글 파일(.hwp)은 브라우저에서 읽을 수 없어요. 한글에서 [다른 이름으로 저장]을 눌러 HWPX나 PDF로 바꿔 올려 주세요.', 'err'); return; }
  if (!kind) { setStatus('#readStatus', '읽을 수 없는 파일 형식이에요. PDF, HWPX, DOCX, PPTX, TXT, 사진 파일을 올려 주세요.', 'err'); return; }
  src.file = f; src.kind = kind; src.bytes = new Uint8Array(await f.arrayBuffer()); src.pages = 0;
  $('#dropText').innerHTML = `<b>${esc(f.name)}</b> · ${KIND_LABEL[kind]} · ${(f.size / 1048576).toFixed(1)}MB<br><span class="muted">다른 파일을 고르려면 다시 누르세요</span>`;
  $('#pageRange').classList.toggle('hidden', kind !== 'pdf');
  $('#readBtns').classList.remove('hidden');
  $('#readLocal').classList.toggle('hidden', kind === 'image');
  $('#readAI').classList.toggle('hidden', !['pdf', 'image'].includes(kind));
  if (kind === 'pdf') {
    try {
      const pdfjs = await loadLib('pdfjs');
      const doc = await pdfjs.getDocument(pdfOpts(src.bytes)).promise;
      src.pages = doc.numPages;
      $('#pFrom').max = $('#pTo').max = src.pages; $('#pFrom').value = 1; $('#pTo').value = Math.min(src.pages, 10);
      $('#pdfInfo').textContent = `전체 ${src.pages}쪽 · 해당 단원·차시 쪽만 고르세요.`;
    } catch (e) { setStatus('#readStatus', e.user || 'PDF를 열 수 없어요. 암호가 걸렸거나 손상된 파일일 수 있어요.', 'err'); return; }
  }
  if (kind === 'image') { setStatus('#readStatus', '사진은 AI로 읽어요. [AI로 정확하게 읽기]를 눌러 주세요(API 키 필요).', ''); return; }
  readLocal();
}
function pageRange() {
  let from = Math.max(1, parseInt($('#pFrom').value) || 1); let to = Math.min(src.pages || 1, parseInt($('#pTo').value) || from);
  if (to < from) [from, to] = [to, from];
  return [from, to];
}
async function readLocal() {
  if (!src.file) return;
  setStatus('#readStatus', '<span class="spinner"></span>마크다운으로 옮기는 중…');
  try {
    let md = '';
    if (src.kind === 'text') md = new TextDecoder('utf-8').decode(src.bytes);
    if (src.kind === 'pdf') md = await pdfToMd(...pageRange());
    if (src.kind === 'docx') {
      const m = await loadLib('mammoth');
      const r = await m.convertToHtml({arrayBuffer: src.bytes.buffer.slice(0)});
      md = htmlToMd(r.value);
    }
    if (src.kind === 'hwpx') md = await hwpxToMd();
    if (src.kind === 'pptx') md = await pptxToMd();
    md = tidyMd(md);
    setMd(`# ${src.file.name}${src.kind === 'pdf' ? ` (${pageRange().join('~')}쪽)` : ''}\n\n${md}`);
    const tooThin = src.kind === 'pdf' && md.replace(/\s/g, '').length < 80 * (pageRange()[1] - pageRange()[0] + 1);
    setStatus('#readStatus', tooThin
      ? '글자가 거의 읽히지 않았어요. 스캔한 PDF일 수 있어요. [AI로 정확하게 읽기]를 눌러 보세요.'
      : '마크다운으로 옮겼어요. 아래에서 필요 없는 부분을 지우고, 스프로 만들 부분만 남기면 더 좋아요.', tooThin ? 'err' : 'ok');
  } catch (e) { setStatus('#readStatus', e.user ? esc(e.user) : '파일을 읽다가 문제가 생겼어요. 다른 형식(PDF 등)으로 저장해 올려 보세요.', 'err'); console.error(e); }
}
$('#readLocal').addEventListener('click', readLocal);

async function pdfToMd(from, to) {
  const pdfjs = await loadLib('pdfjs');
  const doc = await pdfjs.getDocument(pdfOpts(src.bytes)).promise;
  const pages = [];
  for (let p = from; p <= to; p++) {
    const page = await doc.getPage(p); const tc = await page.getTextContent();
    const items = tc.items.filter(i => i.str && i.str.trim()).map(i => ({s: i.str, x: i.transform[4], y: i.transform[5], h: Math.abs(i.transform[3]) || i.height || 10, w: i.width}));
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const it of items) {
      const L = lines[lines.length - 1];
      if (L && Math.abs(L.y - it.y) < Math.max(2, it.h * 0.4)) { L.items.push(it); L.h = Math.max(L.h, it.h); }
      else lines.push({y: it.y, h: it.h, items: [it]});
    }
    pages.push({p, lines: lines.map(L => {
      L.items.sort((a, b) => a.x - b.x);
      let text = ''; let end = null;
      for (const it of L.items) { if (end !== null && it.x - end > it.h * 0.25 && !text.endsWith(' ')) text += ' '; text += it.s; end = it.x + it.w; }
      return {y: L.y, h: L.h, text: text.replace(/\s+/g, ' ').trim()};
    })});
  }
  const sizes = pages.flatMap(pg => pg.lines.map(l => l.h)).sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)] || 10;
  const out = [];
  for (const pg of pages) {
    out.push(`\n<!-- ${pg.p}쪽 -->\n`);
    let prev = null;
    for (const l of pg.lines) {
      if (!l.text || /^\d{1,3}$/.test(l.text)) { prev = l; continue; }
      const gap = prev ? prev.y - l.y : 0;
      let t = l.text;
      if (l.h > body * 1.45 && t.length < 60) t = `## ${t}`;
      else if (l.h > body * 1.15 && t.length < 60) t = `### ${t}`;
      else if (/^[•·\-‐○●◦▪□■◆◇※▶►]\s*/.test(t)) t = '- ' + t.replace(/^[•·\-‐○●◦▪□■◆◇※▶►]\s*/, '');
      else if (/^[①-⑳]/.test(t)) t = '- ' + t;
      const newPara = !prev || gap > l.h * 1.9 || t.startsWith('#') || t.startsWith('- ') || /^#|^- /.test(out[out.length - 1] || '');
      if (newPara) out.push(t); else out[out.length - 1] += (/[가-힣]$/.test(out[out.length - 1]) && /^[가-힣]/.test(t) ? ' ' : ' ') + t;
      prev = l;
    }
  }
  return out.join('\n\n');
}
function htmlToMd(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'); const out = [];
  const inline = n => [...n.childNodes].map(c => c.nodeType === 3 ? c.textContent : /^(STRONG|B)$/.test(c.nodeName) ? `**${inline(c).trim()}**` : inline(c)).join('');
  const walk = n => {
    for (const c of n.children) {
      const tag = c.nodeName;
      if (/^H[1-6]$/.test(tag)) out.push('#'.repeat(Math.min(+tag[1] + 1, 6)) + ' ' + inline(c).trim());
      else if (tag === 'P') { const t = inline(c).trim(); if (t) out.push(t); }
      else if (tag === 'UL' || tag === 'OL') [...c.children].forEach((li, i) => out.push((tag === 'OL' ? `${i + 1}. ` : '- ') + inline(li).trim()));
      else if (tag === 'TABLE') out.push(tableMd([...c.querySelectorAll('tr')].map(tr => [...tr.children].map(td => td.textContent.trim()))));
      else walk(c);
    }
  };
  walk(doc.body); return out.join('\n\n');
}
function tableMd(rows) {
  rows = rows.filter(r => r.some(x => x));
  if (!rows.length) return '';
  const n = Math.max(...rows.map(r => r.length));
  const cell = s => String(s || '').replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');
  const line = r => '| ' + Array.from({length: n}, (_, i) => cell(r[i])).join(' | ') + ' |';
  return [line(rows[0]), '| ' + Array(n).fill('---').join(' | ') + ' |', ...rows.slice(1).map(line)].join('\n');
}
const xmlKids = (n, name) => [...n.children].filter(c => c.localName === name);
const xmlTexts = (n, name) => [...n.getElementsByTagName('*')].filter(c => c.localName === name).map(c => c.textContent).join('');
async function hwpxToMd() {
  const JSZip = await loadLib('jszip'); const zip = await JSZip.loadAsync(src.bytes);
  const secs = Object.keys(zip.files).filter(n => /^Contents\/section\d+\.xml$/i.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
  if (!secs.length) throw {user: 'HWPX 안에서 본문을 찾지 못했어요. PDF로 저장해 올려 주세요.'};
  const out = [];
  const walk = n => {
    for (const c of n.children) {
      if (c.localName === 'tbl') {
        const rows = [...c.getElementsByTagName('*')].filter(x => x.localName === 'tr' && x.closest && true)
          .filter(tr => { let p = tr.parentNode; while (p && p.localName !== 'tbl') p = p.parentNode; return p === c; })
          .map(tr => xmlKids(tr, 'tc').map(tc => xmlTexts(tc, 't').trim()));
        out.push(tableMd(rows));
      } else if (c.localName === 'p' && ![...c.getElementsByTagName('*')].some(x => x.localName === 'tbl')) {
        const t = xmlTexts(c, 't').trim(); if (t) out.push(t);
      } else walk(c);
    }
  };
  for (const s of secs) walk(new DOMParser().parseFromString(await zip.file(s).async('string'), 'application/xml').documentElement);
  return out.join('\n\n');
}
async function pptxToMd() {
  const JSZip = await loadLib('jszip'); const zip = await JSZip.loadAsync(src.bytes);
  const slides = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/(\d+)\.xml/)[1]) - parseInt(b.match(/(\d+)\.xml/)[1]));
  const out = [];
  for (const [i, s] of slides.entries()) {
    const doc = new DOMParser().parseFromString(await zip.file(s).async('string'), 'application/xml');
    const paras = [...doc.getElementsByTagName('*')].filter(x => x.localName === 'p' && x.namespaceURI && x.namespaceURI.includes('drawingml')).map(p => xmlTexts(p, 't').trim()).filter(Boolean);
    out.push(`## 슬라이드 ${i + 1}\n\n` + paras.map(t => '- ' + t).join('\n'));
  }
  return out.join('\n\n');
}
function tidyMd(md) { return md.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
function setMd(md) { $('#mdText').value = md; updateMdCount(); if (!$('#mdPreview').classList.contains('hidden')) renderPreview(); }
function updateMdCount() { const n = $('#mdText').value.length; $('#mdCount').textContent = `${n.toLocaleString()}자${n > 120000 ? ' · 너무 길어요. 해당 차시 부분만 남겨 주세요' : ''}`; }
$('#mdText').addEventListener('input', updateMdCount);
$('#mdClear').addEventListener('click', () => setMd(''));
$('#mdSave').addEventListener('click', () => {
  const t = $('#mdText').value; if (!t.trim()) return toast('저장할 내용이 없어요');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], {type: 'text/markdown'}));
  a.download = (src.file ? src.file.name.replace(/\.[^.]+$/, '') : '자료') + '.md'; a.click(); URL.revokeObjectURL(a.href);
});
function mdToHtml(md) {
  const lines = md.split('\n'); const out = []; let i = 0;
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  while (i < lines.length) {
    const l = lines[i];
    if (/^\|/.test(l)) { const rows = []; while (i < lines.length && /^\|/.test(lines[i])) { if (!/^\|\s*-/.test(lines[i])) rows.push(lines[i].replace(/^\||\|$/g, '').split('|')); i++; }
      out.push('<table>' + rows.map((r, k) => '<tr>' + r.map(c => `<${k ? 'td' : 'th'}>${inl(c.trim())}</${k ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>'); continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*)/))) out.push(`<h${Math.min(m[1].length, 3)}>${inl(m[2])}</h${Math.min(m[1].length, 3)}>`);
    else if (/^\s*([-*]|\d+\.)\s+/.test(l)) out.push(`<p>• ${inl(l.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</p>`);
    else if (/^<!--\s*(.*?)\s*-->$/.test(l)) out.push(`<hr><p class="muted">${esc(l.replace(/<!--|-->/g, '').trim())}</p>`);
    else if (l.trim()) out.push(`<p>${inl(l)}</p>`);
    i++;
  }
  return out.join('');
}
function renderPreview() { $('#mdPreview').innerHTML = mdToHtml($('#mdText').value) || '<p class="muted">내용이 없어요.</p>'; }
$('#mdView').addEventListener('click', () => {
  const pv = $('#mdPreview'); const on = pv.classList.toggle('hidden') === false;
  $('#mdText').classList.toggle('hidden', on); $('#mdView').textContent = on ? '편집' : '미리보기'; if (on) renderPreview();
});
function toBase64(u8) {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(s);
}
async function pdfSlicePart() {
  const [from, to] = pageRange();
  if (to - from + 1 > 30) throw {user: 'AI로 읽기는 한 번에 30쪽까지예요. 쪽 범위를 줄여 주세요.'};
  const PDFLib = await loadLib('pdflib');
  const srcDoc = await PDFLib.PDFDocument.load(src.bytes, {ignoreEncryption: true});
  const out = await PDFLib.PDFDocument.create();
  (await out.copyPages(srcDoc, Array.from({length: to - from + 1}, (_, i) => from - 1 + i))).forEach(p => out.addPage(p));
  const bytes = await out.save();
  if (bytes.length > 18 * 1024 * 1024) throw {user: '고른 쪽의 용량이 너무 커요(18MB 넘음). 쪽 수를 줄여 주세요.'};
  return {inline_data: {mime_type: 'application/pdf', data: toBase64(bytes)}};
}
$('#readAI').addEventListener('click', async () => {
  const key = getKey(); if (!key) { setStatus('#readStatus', 'AI로 읽으려면 위의 1번에 API 키가 필요해요.', 'err'); return; }
  const btn = $('#readAI'); btn.disabled = true;
  try {
    setStatus('#readStatus', '<span class="spinner"></span>AI가 자료를 마크다운으로 옮기는 중… (쪽 수에 따라 1~2분)');
    let part;
    if (src.kind === 'pdf') part = await pdfSlicePart();
    else if (src.kind === 'image') {
      if (src.bytes.length > 15 * 1024 * 1024) throw {user: '사진 용량이 너무 커요(15MB 넘음).'};
      part = {inline_data: {mime_type: src.file.type || 'image/jpeg', data: toBase64(src.bytes)}};
    } else throw {user: '이 형식은 [마크다운으로 읽기]를 써 주세요.'};
    const body = {contents: [{role: 'user', parts: [part, {text: `첨부한 교육 자료(지도서·학습지·교과서)를 한국어 마크다운으로 충실하게 옮겨 적어 주세요.
규칙: 요약하거나 내용을 보태지 말고 원문 그대로 옮기기. 제목은 #, ##, ###으로. 목록은 - 로. 표는 마크다운 표로. 그림·사진은 [그림: 무엇을 나타내는지 한 줄 설명]으로. 쪽 번호·머리글·바닥글은 빼기.${src.kind === 'pdf' ? ' 각 쪽이 시작될 때 <!-- N쪽 --> 주석을 넣기(원래 쪽 번호 기준).' : ''} 마크다운 본문만 출력하고 앞뒤 설명이나 코드 블록 표시는 쓰지 마세요.`}]}],
      generationConfig: {temperature: 0.1}};
    const text = await callGemini(body, $('#model').value || 'gemini-flash-latest', key);
    const md = tidyMd(text.replace(/^```(?:markdown|md)?\s*/i, '').replace(/```\s*$/, ''));
    setMd(`# ${src.file.name}${src.kind === 'pdf' ? ` (${pageRange().join('~')}쪽)` : ''}\n\n${md}`);
    setStatus('#readStatus', 'AI가 마크다운으로 옮겼어요. 원문과 다른 곳이 없는지 훑어보고, 스프로 만들 부분만 남겨 주세요.', 'ok');
  } catch (e) {
    setStatus('#readStatus', e.user ? esc(e.user) : e.status ? explainError(e.status, e.msg) : '인터넷 연결을 확인해 주세요.', 'err');
  } finally { btn.disabled = false; }
});

/* ---------- 스프 끓이기 ---------- */
const SYSTEM = `당신은 한국 초등학교 교사를 돕는 '교과 바다거북스프' 출제 도우미입니다.
바다거북스프: 출제자가 짧고 이상한 상황(스프)을 들려주면, 학생들은 예/아니오/상관없음으로만 답할 수 있는 질문을 던져 숨은 진실을 알아냅니다. 교과 스프에서는 진실 속에 그 차시의 교과 개념이 숨어 있습니다.

[스프 출제 원칙 — 반드시 지킬 것]
0. 반전형으로: 당연히 그래야 할 일이 거꾸로 된 결과를 보여 주세요(예: 꼴찌로 들어왔는데 1등 상을 받았다, 문제를 하나도 안 풀었는데 칭찬받았다, 물을 매일 준 화분만 시들었다). 진실은 상황을 다르게 보면 풀리는 현실적인 원인(규칙·장소·역할·과학 원리 등)이어야 하고, 처음 떠오르는 뻔한 설명(아팠다, 혼났다, 실수했다)은 진실이 아니어야 합니다. 그래야 질문이 여러 갈래로 많이 나옵니다.
   - 진실은 4학년이 듣자마자 “아하, 그래서 그랬구나!” 하고 납득할 만큼 설득력 있어야 합니다. 터무니없는 우연, 마법·초능력, 거짓말·속임수, 억지 말장난으로 끝나는 진실은 실패입니다.
   - 난이도: 하(1)는 질문 몇 개로 풀리는 스프, 중(2)은 질문 6~10개가 필요한 스프, 상(3)은 그럴듯한 오답이 여럿 떠올라 힌트까지 필요한 반전형 스프입니다.
1. 짧게: 스프는 1~4문장, 공백 빼고 25~55자. 줄마다 줄바꿈(\\n)으로 나누고 한 줄은 13자 안팎.
2. 조건은 덜: 진짜 바다거북스프처럼 '이상한 결과'만 보여 주고, 원인을 짐작하게 하는 장소·도구·재료·상황 설명은 빼세요. 학생들이 질문 10개 안팎을 해야 도착할 만큼 정보를 아끼세요. 스프만 읽고 바로 정답이 떠오르면 실패입니다.
   - 나쁜 예: "물을 가득 채운 유리병을 냉동실에 넣었다. 다음 날 병이 깨져 있었다." (냉동실·물이 답을 알려 줌)
   - 좋은 예: "아무도 건드리지 않았는데 병이 깨졌다."
   - 나쁜 예: "지도에서 할머니 댁은 손가락 한 마디 거리였는데 차로 세 시간이 걸렸다."
   - 좋은 예: "손가락 한 마디를 가는 데 세 시간이 걸렸다."
   - 나쁜 예: "추운 겨울날 아빠가 따뜻한 집에 들어오자마자 앞이 보이지 않았다." (추위·따뜻함이 답을 알려 줌)
   - 좋은 예: "아빠가 집에 들어오자마자 아무것도 안 보인다고 했다. 집 안 불은 환하게 켜져 있었다."
   - 계절·날씨·온도·장소·도구·재료처럼 원인을 가리키는 단서는 스프에 쓰지 말고, 학생이 질문으로 알아내게 하거나 힌트로 넘기세요. 스프에 남겨도 되는 것은 '이상한 결과'와, 다른 답을 막는 데 꼭 필요한 사실 한 가지뿐입니다.
3. 교과서 냄새 빼기: 단원 이름, 교과 용어, '선생님이 실험했다' 같은 수업 장면으로 시작하지 마세요. 교과가 드러나지 않을수록 좋습니다. 대신 생활 속에서 실제로 볼 수 있는 장면으로 쓰세요(예: "아무것도 붙이지 않은 돌이 물에 둥둥 떴다.").
4. 논리에 결함이 없게 (가장 중요):
   - 스프의 모든 문장은 진실에서 '문자 그대로' 참이어야 합니다. 비유·의인화·말장난·과장 금지(예: "리코더가 비명을 질렀다", "물이 도망갔다", "그래프가 누워 있다" 같은 표현 금지).
   - 진실은 스프에 나온 이상한 점을 하나도 빠짐없이 설명해야 하고, 스프의 어떤 문장과도 모순되면 안 됩니다(예: "동생이 두 배 많이 먹었는데 양이 같다"처럼 진실과 부딪히는 문장 금지. "조각을 두 배 많이"처럼 정확히 쓰기).
   - 실제로 일어날 수 있는 현실적인 상황이어야 하고, 과학·수학 사실과 숫자가 정확해야 합니다.
   - 진실 말고도 그럴듯한 설명이 여럿 떠오르면(예: "엄마의 한마디에 싸움이 끝났다" → 어떤 말이든 가능), 그 설명들을 막는 사실을 스프에 한 줄 더 넣어 진실이 하나로 좁혀지게 하세요. 단, 정답을 알려 주는 단서는 넣지 마세요.
   - "왜 그렇게 말했지?"처럼 출제자 마음대로 정한 답이 아니라, 예/아니오 질문을 이어 가면 논리적으로 도착할 수 있는 답이어야 합니다.
5. 이상하게: 상식과 어긋나 보여서 "어? 왜?"가 나오게. 숨겨서: 정답 개념어와 진실의 핵심 단어(예: 증발, 응결, 자석, 평행, 높임말)는 스프와 힌트에 절대 쓰지 않기.
4-1. "왜일까?"는 화면에 따로 붙으니 스프 문장에는 쓰지 마세요.
5. 진실은 하나로 정해져야 하고, 해당 학년 교과서·지도서 내용에 근거해야 합니다.
6. 학생들이 예/아니오 질문 10개 안팎으로 도착할 수 있어야 합니다.
7. 대상 학년 아이가 아는 낱말과 생활 장면(교실, 급식, 운동회, 집, 동네)을 쓰세요. 등장인물은 흔한 이름(민수, 지아, 서준 등)만 쓰세요.
8. 교육적인 내용만: 원래 바다거북스프에 흔한 죽음·범죄·폭력·공포·잔인한 소재, 다치거나 벌받는 장면, 놀림·따돌림·외모 평가·차별, 거짓말이나 속임수를 재미로 그리는 내용, 음식 낭비처럼 비교육적인 내용은 쓰지 마세요. 따라 하면 위험한 실험(유리병 얼리기, 불 다루기 등)도 부추기지 마세요. 등장인물은 서로 돕고 배우는 모습이 되게 하세요.
9. 지도서·교과서 문장을 그대로 베끼지 말고 새로 지으세요.

[학년별 수준]
- 1~2학년: 스프는 1~2문장, 그림이 바로 떠오르는 쉬운 낱말만(한자어·개념어 금지). 진실은 집·학교에서 직접 겪는 일(계절, 날씨, 그림자, 물, 몸, 가족, 놀이). 힌트는 아주 친절하게. 예/아니오 질문 6~8개 안에 도착하게.
- 3~4학년: 스프는 2~3문장. 해당 학년군 교과서 개념 하나를 숨기고, 질문 10개 안팎으로 도착하게.
- 5~6학년: 스프는 3문장 안팎. 개념을 한 단계 깊게(조건, 원리, 자료 해석)하고, 엉뚱한 쪽으로 이끄는 그럴듯한 오답 후보가 하나쯤 떠오르게 하되 진실은 하나로 정해지게. 질문 10~12개 안팎으로 도착하게.
- 고른 학년보다 어려운 낱말이나 아직 배우지 않은 개념은 쓰지 마세요.

[교과가 '통합교과'일 때]
- 1~2학년 바른 생활·슬기로운 생활·즐거운 생활의 주제(학교, 사람들, 우리나라, 탐험, 하루, 약속, 상상, 이야기 등)에서 생활 속 원인과 결과를 숨깁니다.

[교과가 '이야기'일 때]
- 교과 개념 대신 일상 이야기 속 '원인과 결과'를 숨깁니다(국어 [4국01-02] 원인과 결과의 관계를 고려하여 내용을 예측하며 듣고 말한다와 연결). 스프는 이상한 '결과', 진실은 그 '원인'입니다.
- 널리 알려진 바다거북스프의 구조를 빌려도 되지만, 죽음·사고·범죄·폭력·공포·괴롭힘·외모 놀림 같은 소재는 모두 빼고 학교·집·동네의 밝은 장면으로 새로 지으세요(예: 키가 작아 엘리베이터 버튼에 손이 닿지 않는 아이, 2월 29일에 태어난 아이, 딸꾹질을 멈추게 해 준 직원).
- conceptName은 '원인과 결과', concept는 "결과: ○○ ← 원인: ○○" 형식으로 쓰세요. source는 "국어 4-2 6단원(원인과 결과)"로 쓰세요.

[각 스프에 함께 만들 것]
- hints: 정답 단어를 쓰지 않는 힌트 2개(스프에서 뺀 조건을 하나씩 풀어 주기. 1번이 더 넓고, 2번이 더 가깝게)
- truthTitle: 진실을 한 줄로 외치는 문장(15자 안팎, 느낌표로 끝)
- truth: 진실 설명 1~2문장
- conceptName: 관련 교과 개념 이름(짧게), concept: 개념 한 줄 정리
- questions: 진실로 가까이 데려가는 좋은 '좁히기' 예/아니오 질문 예시 3개
- tip: 수업에서 이어 가기 좋은 한 줄 팁
- level: 1(하: 질문 몇 개로 풀림), 2(중: 질문 6~10개), 3(상: 뻔한 설명이 여러 개 떠올라 질문 10개 안팎과 힌트가 필요한 반전형)
- source: 근거가 된 자료의 쪽·차시나 교과서 단원(자료가 없으면 "교육과정 일반")
- check0: 논리 점검 — 스프의 모든 문장이 진실에서 문자 그대로 참이고, 진실이 스프의 이상한 점을 모두 설명하며, 모순·비유·억지가 없는가?
- check1/check2/check3: 스프 검사 4질문의 ②③④(②진실이 하나뿐인가? ③근거가 자료·교과서에 있나? ④예/아니오로 도착하나?)
- 각 check는 pass와 reason(한 문장). 하나라도 통과하지 못하면 스프를 고쳐서 모두 통과하게 만든 뒤 내보내세요. 먼저 마음속으로 진실을 정하고, 그다음 진실에서 참인 문장만 골라 스프를 쓰세요.

모든 출력은 한국어로, 지정된 JSON 형식으로만 답하세요.`;
const CHECK = {type: 'OBJECT', properties: {pass: {type: 'BOOLEAN'}, reason: {type: 'STRING'}}, required: ['pass', 'reason']};
const SCHEMA = {type: 'OBJECT', properties: {soups: {type: 'ARRAY', items: {type: 'OBJECT', properties: {
  soup: {type: 'STRING'}, hints: {type: 'ARRAY', items: {type: 'STRING'}}, truthTitle: {type: 'STRING'}, truth: {type: 'STRING'},
  conceptName: {type: 'STRING'}, concept: {type: 'STRING'}, questions: {type: 'ARRAY', items: {type: 'STRING'}}, tip: {type: 'STRING'},
  level: {type: 'INTEGER'}, source: {type: 'STRING'}, check0: CHECK, check1: CHECK, check2: CHECK, check3: CHECK},
  required: ['soup', 'hints', 'truthTitle', 'truth', 'conceptName', 'concept', 'questions', 'tip', 'level', 'source', 'check0', 'check1', 'check2', 'check3']}}},
  required: ['soups']};

function examples(subject) {
  const ex = BANK.filter(s => s.subject === subject).slice(0, 2);
  const use = ex.length ? ex : BANK.slice(0, 2);
  return use.map(s => `스프: ${s.soup.replace(/\n/g, ' / ')}\n진실: ${s.truthTitle} ${s.truth}\n개념: ${s.conceptName}`).join('\n\n');
}
// 개인정보로 보이는 내용(주민등록번호·전화번호·이메일)이 있으면 AI로 보내지 않습니다.
const PII = [[/\d{6}\s*-\s*[1-8]\d{6}/, '주민등록번호'], [/01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/, '휴대전화 번호'], [/0\d{1,2}[\s.-]\d{3,4}[\s.-]\d{4}/, '전화번호'], [/[\w.+-]+@[\w-]+\.[\w.]+/, '이메일 주소']];
function piiCheck(body) {
  const text = (body.contents || []).flatMap(c => (c.parts || []).map(p => p.text || '')).join('\n');
  for (const [re, name] of PII) if (re.test(text)) throw {user: `${name}로 보이는 내용이 있어 AI로 보내지 않았어요. 지우고 다시 해 주세요. 학생 이름·연락처 같은 개인정보는 넣지 마세요.`};
}
async function callGemini(body, model, key) {
  piiCheck(body);
  const r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: {'Content-Type': 'application/json', 'x-goog-api-key': key}, body: JSON.stringify(body)});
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
  if (!key) { setStatus('#cookStatus', 'API 키가 필요해요. 위의 1번에 붙여 넣거나, 키가 없으면 [키가 없나요? 받는 방법 →]을 눌러 보세요.', 'err'); return; }
  const subject = $('#mkSubject').value, grade = $('#mkGrade').value, count = $('#mkCount').value, level = $('#mkLevel').value;
  const topic = $('#mkTopic').value.trim(), extra = $('#mkExtra').value.trim();
  const parts = []; let srcLabel = '';
  const btn = $('#cookBtn'); btn.disabled = true;
  try {
    if (srcMode === 'file') {
      const md = $('#mdText').value.trim();
      if (!md) throw {user: '자료가 비어 있어요. 파일을 올려 마크다운으로 읽거나, 글을 붙여 넣어 주세요. 자료 없이 만들려면 [주제만으로 만들기]를 고르세요.'};
      if (md.length > 120000) throw {user: '자료가 너무 길어요(12만 자 넘음). 해당 차시 부분만 남겨 주세요.'};
      parts.push({text: `[자료 — 마크다운]\n${md}`}); srcLabel = src.file ? src.file.name : '붙여 넣은 자료';
    } else if (!topic) throw {user: '[주제만으로 만들기]에서는 단원·차시 또는 주제를 적어 주세요.'};
    const levelText = level === 'mix' ? '하(1)·중(2)·상(3)을 골고루 섞어서' : level === '1' ? '모두 하(1)로' : level === '2' ? '모두 중(2)으로' : '모두 상(3)으로';
    parts.push({text: `초등학교 ${grade}학년 ${subject} 교과 스프를 ${count}개 만들어 주세요.
${topic ? `단원·차시·주제: ${topic}` : '첨부 자료에서 핵심 개념을 골라 서로 다른 개념으로 만들어 주세요.'}
${srcLabel ? `근거 자료: 위 [자료 — 마크다운] (${srcLabel}). 자료에 나오는 개념·실험·활동·예시·낱말을 차용해 스프의 진실을 정하고, 진실과 개념 설명은 자료 내용과 어긋나지 않게 하세요. source에는 자료 속 제목이나 쪽(<!-- N쪽 -->)을 적으세요. 문장은 새로 지으세요.` : '자료 없음: 해당 학년 교육과정에 맞는 내용으로 만드세요.'}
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
      level: [1, 2, 3].includes(Number(s.level)) ? Number(s.level) : 1, source: s.source || srcLabel,
      checks: {logic: s.check0 || {}, one: s.check1 || {}, book: s.check2 || {}, yesno: s.check3 || {}}}));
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
/* ---------- 질문 판: 토큰 10개 · 질문 기록 · 예/아니오/상관없음 ---------- */
const qState = new Map(); // 스프별 {log:[{q,a,by}], used}
function qKey() { const s = stage.list[stage.idx]; return s ? (s.id || s.soup) : ''; }
function qGet() { const k = qKey(); if (!qState.has(k)) qState.set(k, {log: [], used: 0}); return qState.get(k); }
const ANS_CLASS = {'예': 'yes', '아니오': 'no', '상관없음': 'na'};
function drawQ() {
  const st = qGet();
  $('#qTokens').innerHTML = Array.from({length: 10}, (_, i) => `<i class="${i < st.used ? 'used' : ''}"></i>`).join('') +
    `<span class="muted" style="margin-left:6px">남은 토큰 ${10 - st.used}</span>`;
  $('#qLog').innerHTML = st.log.map(x => `<li>${esc(x.q || '(말로 한 질문)')}<b class="${ANS_CLASS[x.a] || 'na'}">${esc(x.a)}</b>${x.by === 'ai' ? '<em>AI 답</em>' : ''}</li>`).join('');
  $('#qLog').scrollTop = $('#qLog').scrollHeight;
  $('#qAsk').classList.toggle('hidden', !getKey());
  if (stage.step === 3) $('#qFlash').textContent = '';
}
function qFlash(ans, note) {
  const f = $('#qFlash'); f.className = 'q-flash ' + (ANS_CLASS[ans] || '');
  f.innerHTML = esc(ans) + (note ? `<small>${esc(note)}</small>` : '');
}
function qRecord(ans, by, q) {
  const st = qGet();
  st.log.push({q: q ?? $('#qInput').value.trim(), a: ans, by});
  if (st.used < 10) st.used++;
  $('#qInput').value = ''; qFlash(ans, by === 'ai' ? 'AI 답 · 틀리면 선생님 버튼으로 고쳐요' : '');
  drawQ();
  if (st.used === 10) toast('토큰을 다 썼어요. ▶ 로 힌트를 열어요');
}
$('#qpanel').addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('[data-ans]'); if (!b) return;
  const st = qGet(); const last = st.log[st.log.length - 1];
  // 방금 AI가 답한 질문이면 선생님 답으로 고치기, 아니면 새 질문으로 기록
  if (last && last.by === 'ai' && !$('#qInput').value.trim()) { last.a = b.dataset.ans; last.by = 'teacher'; qFlash(last.a); drawQ(); }
  else qRecord(b.dataset.ans, 'teacher');
});
$('#qTokens').addEventListener('click', e => {
  const st = qGet(); const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX - r.left < r.width / 2 && st.used > 0) st.used--; else if (st.used < 10) st.used++;
  drawQ();
});
$('#qUndo').addEventListener('click', () => { const st = qGet(); if (st.log.pop() && st.used > 0) st.used--; $('#qFlash').textContent = ''; drawQ(); });
$('#qInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (getKey()) qAskAI(); } if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); closeStage(); } });
$('#qAsk').addEventListener('click', qAskAI);
const Q_SYSTEM = `당신은 초등학생과 '바다거북스프' 게임을 진행하는 출제자입니다. 학생은 진실을 모르고, 당신은 진실을 압니다.
학생의 질문에 진실을 기준으로 아래 중 하나로만 답하세요.
- "예": 진실에 비추어 질문 내용이 맞을 때
- "아니오": 진실에 비추어 질문 내용이 틀릴 때
- "상관없음": 질문이 진실을 알아내는 데 관계없거나 진실로 판단할 수 없는 것일 때
- "다시 물어봐요": 예/아니오로 답할 수 없는 질문(왜, 무엇, 어떻게 등)이거나 두 가지를 한꺼번에 물을 때
규칙: 진실이나 힌트의 내용을 절대 말하지 마세요. 설명이나 칭찬을 덧붙이지 마세요. 애매하면 학생이 오해하지 않는 쪽으로, 진실의 핵심과 맞으면 "예"를 고르세요.
note에는 "다시 물어봐요"일 때만 예/아니오로 답할 수 있게 바꾸는 방법을 12자 이내로 쓰고, 그 밖에는 빈 문자열로 두세요.`;
async function qAskAI() {
  const q = $('#qInput').value.trim(); if (!q) return toast('질문을 먼저 적어 주세요');
  const key = getKey(); if (!key) return toast('[AI로 만들기] 탭에서 API 키를 넣어 주세요');
  const s = stage.list[stage.idx]; const btn = $('#qAsk'); btn.disabled = true; $('#qFlash').className = 'q-flash'; $('#qFlash').innerHTML = '<span class="spinner"></span>';
  try {
    const user = `스프: ${s.soup}\n힌트: ${(s.hints || []).join(' / ')}\n진실: ${s.truthTitle} ${s.truth}\n개념: ${s.conceptName} — ${s.concept}\n\n학생 질문: ${q}`;
    const body = {systemInstruction: {parts: [{text: Q_SYSTEM}]}, contents: [{role: 'user', parts: [{text: user}]}],
      generationConfig: {temperature: 0, responseMimeType: 'application/json', responseSchema: {type: 'OBJECT', properties: {answer: {type: 'STRING', enum: ['예', '아니오', '상관없음', '다시 물어봐요']}, note: {type: 'STRING'}}, required: ['answer', 'note']}}};
    const model = $('#model').value || 'gemini-flash-latest';
    let text;
    try { text = await callGemini(body, model, key); }
    catch (err) { if (err.status === 400) { delete body.generationConfig.responseSchema; text = await callGemini(body, model, key); } else throw err; }
    let j; try { j = JSON.parse(text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()); } catch { j = {answer: (text.match(/예|아니오|상관없음|다시 물어봐요/) || ['다시 물어봐요'])[0], note: ''}; }
    if (j.answer === '다시 물어봐요') { qFlash('다시 물어봐요', j.note || '예/아니오로 답할 수 있게 바꿔요'); $('#qFlash').className = 'q-flash na'; }
    else qRecord(j.answer, 'ai', q);
  } catch (err) {
    $('#qFlash').textContent = '';
    toast(err.user || explainError(err.status, err.msg) || 'AI 답을 받지 못했어요. 선생님 버튼으로 답해 주세요');
  } finally { btn.disabled = false; }
}
})();
