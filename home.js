import { $ } from './core.js';
import { esc, icon, state } from './core.js';
import { t } from './i18n.js';
import { render } from './inventory.js';
import { go } from './nav.js';
import { bindWeekly, renderWeek, weeklySectionHtml } from './weekly.js';

/* ---------- 홈 (디자인 보드 Hub를 그대로 옮김) ---------- */
export const HMODS = [
  { key: 'inv', label: '인벤토리', sub: '시약 · 스톡 · 프로토콜', bg: '#FFB59A', icon: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
    who: 'Boxy', color: '#F59A00', say: '시약장 정리 끝! 필요한 서랍을 열어 볼까요?',
    title: '인벤토리', sub: '여섯 개의 서랍', cta: '인벤토리 열기', go: 'app', hotName: '인벤토리',
    drawers: [
      { title: 'Clone stock', text: '플라스미드와 글리세롤 스톡을 위치와 함께 관리해요.', bg: '#DCE8D8', mod: 'clone' },
      { title: 'Mammalian cell line', text: '세포주 바이알과 배양 이력을 한곳에서 봐요.', bg: '#FFDCC4', mod: 'cell' },
      { title: 'Antibody', text: '항체별 로트, 희석 조건, 재고를 정리해요.', bg: '#EDE8D4', mod: 'antibody' },
      { title: 'Chemical stock', text: '분말과 DMSO 스톡의 위치와 남은 양을 봐요.', bg: '#F8D6C4', mod: 'chemical' },
      { title: 'Compound library', text: '라이브러리 플레이트와 합성 화합물을 연결해요.', bg: '#E5DBC0', mod: 'library' },
      { title: 'Protocols', text: '버전이 있는 실험 프로토콜을 모아 둬요.', bg: '#DDE8C3', mod: 'protocol' } ] },
  { key: 'cmp', label: '계산 결과', sub: '도킹 · MD · 스코어링', bg: '#9CC9AE', icon: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
    who: 'Spark', color: '#3F8A63', say: '계산이 돌고 있어요. 끝난 결과부터 보여 줄게요!',
    title: '계산 결과', sub: 'RunPod와 랩 서버 기록 (예시 화면 · 준비 중)', cta: '계산 결과 열기', go: 'cmp', hotName: '계산 결과',
    items: [
      { title: '[작업 이름]', text: '도킹 · 랩 서버 · 실행 중', tag: '실행 중', bg: '#D6E6D2' },
      { title: '[작업 이름]', text: 'MD · RunPod · 완료', tag: '완료', bg: '#D6E6D2' },
      { title: '[작업 이름]', text: '스코어링 · 랩 서버 · 대기', tag: '대기', bg: '#D6E6D2' } ] },
  { key: 'note', label: '랩노트 위키', sub: '노트 검색 · 질문', bg: '#7FB5B0', icon: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
    who: 'Owly', color: '#3F7F72', say: '노트에서 찾고 싶은 게 있으면 물어보세요!',
    title: '랩노트 위키', sub: '최근 노트 (예시 화면 · 준비 중)', cta: '랩노트 위키 열기', go: 'note', hotName: '랩노트 위키',
    items: [
      { title: 'BLI kinetics · TEAD4_plate01', text: '2026-12-10 · 화합물 여섯 개를 피팅했고 서명 후 검토를 기다려요.', tag: 'BLI', bg: '#EDE8D4' },
      { title: '[노트 제목]', text: '[작성일] · [요약 한 줄]', tag: '자유 작성', bg: '#EDE8D4' },
      { title: '[노트 제목]', text: '[작성일] · [요약 한 줄]', tag: 'FP assay', bg: '#EDE8D4' } ] },
  { key: 'chat', label: '프로젝트 채널', sub: '프로젝트별 대화', bg: '#A9D08C', icon: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    who: 'Chatty', color: '#4B9A5A', say: '오늘 새 이야기가 있어요. 채널을 열어 볼까요?',
    title: '프로젝트 채널', sub: '이번 주 목표 · 마일스톤 · 할일 (채널 대화는 예시 · 준비 중)', cta: '프로젝트 채널 열기', go: 'channel', hotName: '프로젝트 채널',
    items: [
      { title: '# TEAD4', text: '[멤버] · [최근 메시지 한 줄]', tag: '새 글 [N]', bg: '#DDEBD0' },
      { title: '# GSPT1', text: '[멤버] · [최근 메시지 한 줄]', tag: '새 글 [N]', bg: '#DDEBD0' },
      { title: '# 자유 이야기', text: '[멤버] · [최근 메시지 한 줄]', tag: '새 글 [N]', bg: '#DDEBD0' } ] }
];
export const SW = 1748, SH = 700;
export const HCHARS = {
  inv:  { src: './inv.png',  box: [0, 86, 608, 614],    body: [170, 230, 470, 650],  dur: '3.3s', dly: '-0.4s', dep: '8px' },
  cmp:  { src: './cmp.png',  box: [479, 63, 431, 637],  body: [510, 310, 880, 650],  dur: '3.7s', dly: '-1.6s', dep: '5px' },
  note: { src: './note.png', box: [793, 0, 503, 700],   body: [865, 230, 1255, 620], dur: '4.2s', dly: '-0.9s', dep: '10px' },
  chat: { src: './chat.png', box: [1191, 123, 557, 577], body: [1245, 300, 1555, 650], dur: '3.5s', dly: '-2.2s', dep: '6px' }
};
export const HFLOATERS = [
  { src: './f1.png', box: [1, 0, 624, 263],    dur: '5.4s', dly: '-1s',  dep: '-14px' },
  { src: './f2.png', box: [1250, 0, 498, 263], dur: '6.2s', dly: '-3s',  dep: '-14px' },
  { src: './f3.png', box: [611, 0, 509, 177],  dur: '4.8s', dly: '-2s',  dep: '-18px' }
];
export const STATE_STYLE = {
  doing: 'background:#214132;color:#FFFDF7;',
  done: 'background:#E9E1C9;color:#7D7D69;'
};
export const STATE_LABEL = { doing: '진행 중', done: '완료' };
export const hs = { mod: 'inv', view: 'all', pick: null };
export const pc = (v, t) => (v / t * 100).toFixed(3) + '%';
export const bs = (b) => 'left:' + pc(b[0], SW) + ';top:' + pc(b[1], SH) + ';width:' + pc(b[2], SW) + ';height:' + pc(b[3], SH) + ';';
export const CARD = 'background:#FFFDF7;border-radius:26px;padding:20px;display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 24px rgba(120,95,40,.10)';
export const JUA = "font-family:var(--hf);font-weight:600;";

export function mountHome() {
  const root = $('home-root');
  if (!root || root.dataset.built) return;
  root.dataset.built = '1';
  root.innerHTML =
    '<section id="hub-hero" aria-label="캐릭터 홈" style="background:linear-gradient(#EDE8FF,#F7F4FF);border-radius:36px;overflow:hidden;display:flex;flex-direction:column">' +
    '<div style="position:relative;z-index:20;padding:34px 44px 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:14px"><div>' +
    '<h1 id="home-hello" style="margin:0;' + JUA + 'font-weight:400;font-size:46px;line-height:1.1">안녕하세요!</h1>' +
    '<p style="margin:10px 0 0;font-size:15px;color:#6A6A59">연구실 친구들이 기다리고 있어요. 눌러 보면 해당 공간으로 안내해 줘요.</p></div>' +
    '<span style="background:#FFFDF7;border-radius:22px;padding:11px 20px;font-size:13px;color:#6A6A59">친구에게 마우스를 올려 보세요</span></div>' +
    '<div id="hub-stage" style="position:relative;z-index:1;width:100%;aspect-ratio:1748/700;margin-top:-8px"><img src="./plate.png" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block"></div>' +
    '<div style="position:relative;z-index:30;padding:0 28px 22px;margin-top:-4px"><div style="background:#FFFDF7;border-radius:30px;padding:14px 24px;display:flex;align-items:center;gap:12px;font-size:15px;box-shadow:0 8px 24px rgba(120,95,40,.10)">' +
    '<span id="say-dot" style="width:14px;height:14px;border-radius:7px;flex:none"></span><span><b id="say-who" style="' + JUA + 'font-weight:400;font-size:17px"></b> <span style="color:#7D7D69">·</span> <span id="say-text"></span></span></div></div>' +
    '<div id="hmods" style="position:relative;z-index:30;padding:0 28px 28px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px"></div></section>' +

    weeklySectionHtml('h', '<button type="button" data-go="channel" style="font-size:13px;color:#214132;background:#F6F3E9;border:none;border-radius:18px;padding:0 16px;height:44px">프로젝트 채널 →</button>') +
    '<section style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:12px;justify-content:space-between">' +
    '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><h2 id="ptitle" style="margin:0;' + JUA + 'font-weight:400;font-size:30px"></h2><span id="psub" style="font-size:13px;color:#7D7D69"></span></div>' +
    '<button type="button" id="pcta" style="font-size:13px;color:#214132;background:#FFFDF7;border:none;box-shadow:0 4px 12px rgba(120,95,40,.12);border-radius:18px;padding:9px 18px"></button></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:stretch"><div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:14px"><div id="pitems" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px"></div></div>' +
    '<aside style="flex:1 1 300px;max-width:400px;min-width:0;display:flex;flex-direction:column;gap:14px"><div style="' + CARD + ';gap:12px"><div style="' + JUA + 'font-size:20px">이번 주 한눈에</div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>등록된 항목</span><b id="stat-total">-</b></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>실행 중인 계산</span><b>[N]</b></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>계획 밖에서 나온 것</span><b>[N]</b></div></div>' +
    '<div id="order-alert"></div>' +
    '<div style="background:#FFF1D6;border-radius:26px;padding:20px;display:flex;flex-direction:column;gap:8px;flex:1"><div style="' + JUA + 'font-size:18px">오늘의 한마디</div>' +
    '<div style="font-size:13px;line-height:1.6;color:#6A6A59">실패한 실험도 이 랩의 기록이에요. 결과가 예상과 달라도 랩노트에 그대로 남겨 두면 돼요.</div></div></aside></div></section>';

  /* 캐릭터 무대는 한 번만 만들고, 선택 표시만 바꿔요 */
  const st = $('hub-stage');
  HFLOATERS.forEach((f) => {
    const d = document.createElement('div');
    d.className = 'float';
    d.setAttribute('style', bs(f.box) + '--dur:' + f.dur + ';--dly:' + f.dly + ';--dep:' + f.dep + ';');
    d.innerHTML = '<img src="' + f.src + '" alt="">';
    st.appendChild(d);
  });
  HMODS.forEach((m) => {
    const c = HCHARS[m.key], b = c.box, body = c.body;
    const ox = ((body[0] + body[2]) / 2 - b[0]) / b[2] * 100, oy = (650 - b[1]) / b[3] * 100;
    const d = document.createElement('div');
    d.className = 'char'; d.id = 'c-' + m.key;
    d.setAttribute('style', bs(b) + 'transform-origin:' + ox.toFixed(1) + '% ' + oy.toFixed(1) + '%;--dur:' + c.dur + ';--dly:' + c.dly + ';--dep:' + c.dep + ';');
    d.innerHTML = '<img src="' + c.src + '" alt="">' +
      '<button type="button" class="hot" data-k="' + m.key + '" aria-label="' + esc(m.hotName) + '" style="left:' + ((body[0] - b[0]) / b[2] * 100).toFixed(2) + '%;top:' + ((body[1] - b[1]) / b[3] * 100).toFixed(2) + '%;width:' + ((body[2] - body[0]) / b[2] * 100).toFixed(2) + '%;height:' + ((body[3] - body[1]) / b[3] * 100).toFixed(2) + '%;"><span class="chip" style="background:#214132;color:#FFFDF7;border-radius:16px;padding:6px 14px;font-size:13px">' + esc(m.hotName) + '</span></button>';
    d.addEventListener('animationend', () => d.classList.remove('jump'));
    st.appendChild(d);
  });
  const hero = $('hub-hero');
  hero.addEventListener('pointermove', (e) => {
    const r = st.getBoundingClientRect();
    st.style.setProperty('--px', Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)).toFixed(3));
    st.style.setProperty('--py', Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => { st.style.setProperty('--px', '0'); st.style.setProperty('--py', '0'); });

  root.addEventListener('mouseover', (e) => {
    const t2 = e.target.closest('.hot,[data-hm]'); if (!t2) return;
    const k = t2.dataset.k || t2.dataset.hm; if (k && k !== hs.mod) choose(k);
  });
  root.addEventListener('click', (e) => {
    const t2 = e.target.closest('.hot,[data-hm]');
    if (t2) { const k = t2.dataset.k || t2.dataset.hm; const m = HMODS.find((x) => x.key === k); hs.mod = k; if (m && m.go) return go(m.go); return choose(k); }
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const dr = e.target.closest('[data-drawer]'); if (dr) { state.mod = dr.dataset.drawer; state.sel = null; state.q = ''; $('search').value = ''; render(); return go('app'); }
    if (e.target.closest('#pcta')) { const cur = HMODS.find((x) => x.key === hs.mod); if (cur.go) go(cur.go); }
  });
  bindWeekly(root);
}
export function choose(key) {
  hs.mod = key;
  const el = $('c-' + key);
  if (el) { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump'); }
  renderHomeData();
}
export function renderHomeData() {
  if (!$('home-root') || !$('home-root').dataset.built) return;
  const cur = HMODS.find((m) => m.key === hs.mod);
  $('home-hello').textContent = '안녕하세요, ' + (state.name || '') + '님!';
  $('say-dot').style.background = cur.color; $('say-who').textContent = cur.who; $('say-text').textContent = cur.say;
  $('hmods').innerHTML = HMODS.map((m) => {
    const on = m.key === hs.mod;
    return '<button type="button" class="hmod" data-hm="' + m.key + '" aria-pressed="' + on + '" style="display:flex;align-items:center;gap:14px;border:none;border-radius:26px;padding:16px 18px;color:#214132;background:' + m.bg + ';transform:' + (on ? 'translateY(-4px)' : 'none') + ';box-shadow:' + (on ? '0 14px 26px rgba(33,65,50,.32)' : '0 6px 14px rgba(33,65,50,.10)') + ';">' +
      '<span style="width:46px;height:46px;border-radius:23px;background:#FFFDF7;display:flex;align-items:center;justify-content:center;flex:none"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#214132" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + m.icon + '"/></svg></span>' +
      '<span style="text-align:left"><span style="display:block;' + JUA + 'font-size:19px">' + esc(m.label) + '</span><span style="display:block;font-size:12px;color:#59594B;margin-top:2px">' + esc(m.sub) + '</span></span></button>';
  }).join('');
  HMODS.forEach((m) => {
    const img = document.querySelector('#c-' + m.key + ' img'), chip = document.querySelector('#c-' + m.key + ' .chip');
    if (img) img.style.filter = m.key === hs.mod ? 'drop-shadow(0 0 14px rgba(255,255,255,0.95))' : '';
    if (chip) chip.style.opacity = m.key === hs.mod ? '1' : '';
  });
  renderWeek();
  $('ptitle').textContent = cur.title; $('psub').textContent = cur.sub; $('pcta').textContent = cur.cta; $('pcta').disabled = !cur.go; $('pcta').style.opacity = cur.go ? '1' : '.55';
  if (cur.drawers) {
    $('pitems').innerHTML = cur.drawers.map((d) => { const n = state.items.filter((i) => i.module === d.mod).length; return '<article class="hcard" data-drawer="' + d.mod + '" style="' + CARD + '"><div style="display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:20px;background:' + d.bg + ';flex:none"></span><span style="' + JUA + 'font-size:19px">' + d.title + '</span></div><div style="font-size:13px;line-height:1.6;color:#6A6A59">' + d.text + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 11px;border-radius:12px;background:#F6F3E9;color:#59594B">' + n + '개</span></div></article>'; }).join('');
  } else {
    $('pitems').innerHTML = cur.items.map((i) => '<article style="' + CARD + '"><div style="display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:20px;background:' + i.bg + ';flex:none"></span><span style="' + JUA + 'font-size:19px">' + esc(i.title) + '</span></div><div style="font-size:13px;line-height:1.6;color:#6A6A59">' + esc(i.text) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 11px;border-radius:12px;background:#F6F3E9;color:#59594B">' + esc(i.tag) + '</span></div></article>').join('');
  }
  $('stat-total').textContent = state.items.length + '개';
  renderOrderAlert();
}
function renderOrderAlert() {
  const box = $('order-alert'); if (!box) return;
  const list = state.items.filter((i) => i.module === 'chemical' && i.meta && i.meta.need_order);
  if (!list.length) { box.innerHTML = ''; return; }
  const shown = list.slice(0, 6);
  box.innerHTML = '<div style="background:#FFE3D6;border-radius:26px;padding:20px;display:flex;flex-direction:column;gap:10px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><div style="' + JUA + 'font-size:18px;color:#7A3418">주문이 필요해요</div><b style="font-size:14px;color:#7A3418">' + list.length + '개</b></div>' +
    '<div style="display:flex;flex-direction:column;gap:6px">' + shown.map((i) => '<button type="button" data-order="' + i.id + '" style="text-align:left;border:none;background:#FFFDF7;border-radius:16px;padding:9px 14px;font-size:13px;color:#3B3B30;box-shadow:0 3px 10px rgba(120,60,20,.10)">' + esc(i.name) + (i.detail ? ' <span style="color:#7D7D69">· ' + esc(i.detail) + '</span>' : '') + '</button>').join('') + '</div>' +
    (list.length > shown.length ? '<div style="font-size:12px;color:#7A3418">외 ' + (list.length - shown.length) + '개 더 있어요</div>' : '') +
    '<div style="font-size:12px;color:#8A5A44">물품이 도착하면 Chemical stock에서 해제해 주세요.</div></div>';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-order]'); if (!b) return;
  state.mod = 'chemical'; state.sel = b.dataset.order; state.q = ''; { const si = document.getElementById('search'); if (si) si.value = ''; } state.pageFollow = true;
  go('app'); render();
});
export function renderHome() { renderHomeData(); }
