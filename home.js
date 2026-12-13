import { addNote } from './weekly.js';
import { $ } from './core.js';
import { esc, icon, state } from './core.js';
import { t } from './i18n.js';
import { render } from './inventory.js';
import { go } from './nav.js';
import { addProject, addTask, deleteProject, deleteTask, renderWeek, toggleTask } from './weekly.js';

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
    title: '계산 결과', sub: 'RunPod와 랩 서버 기록 (예시 화면 · 준비 중)', cta: '준비 중', hotName: '계산 결과',
    items: [
      { title: '[작업 이름]', text: '도킹 · 랩 서버 · 실행 중', tag: '실행 중', bg: '#D6E6D2' },
      { title: '[작업 이름]', text: 'MD · RunPod · 완료', tag: '완료', bg: '#D6E6D2' },
      { title: '[작업 이름]', text: '스코어링 · 랩 서버 · 대기', tag: '대기', bg: '#D6E6D2' } ] },
  { key: 'note', label: '랩노트 위키', sub: '노트 검색 · 질문', bg: '#7FB5B0', icon: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
    who: 'Owly', color: '#3F7F72', say: '노트에서 찾고 싶은 게 있으면 물어보세요!',
    title: '랩노트 위키', sub: '최근 노트 (예시 화면 · 준비 중)', cta: '준비 중', hotName: '랩노트 위키',
    items: [
      { title: 'BLI kinetics · TEAD4_plate01', text: '2026-12-10 · 화합물 여섯 개를 피팅했고 서명 후 검토를 기다려요.', tag: 'BLI', bg: '#EDE8D4' },
      { title: '[노트 제목]', text: '[작성일] · [요약 한 줄]', tag: '자유 작성', bg: '#EDE8D4' },
      { title: '[노트 제목]', text: '[작성일] · [요약 한 줄]', tag: 'FP assay', bg: '#EDE8D4' } ] },
  { key: 'chat', label: '프로젝트 채널', sub: '프로젝트별 대화', bg: '#A9D08C', icon: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    who: 'Chatty', color: '#4B9A5A', say: '오늘 새 이야기가 있어요. 채널을 열어 볼까요?',
    title: '프로젝트 채널', sub: '이번 주 현황과 프로젝트 단계 (채널 대화는 예시 · 준비 중)', cta: '이번 주 현황 열기', go: 'status', hotName: '프로젝트 채널',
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

    '<section aria-label="이번 주 목표" style="display:flex;flex-wrap:wrap;gap:20px;align-items:stretch">' +
    '<div style="flex:999 1 640px;min-width:0;background:#FFFDF7;border-radius:32px;padding:24px;display:flex;flex-direction:column;gap:16px;box-shadow:0 8px 24px rgba(120,95,40,.10)">' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div><h2 style="margin:0;' + JUA + 'font-weight:400;font-size:30px">이번 주 목표</h2>' +
    '<div id="wk-sub" style="font-size:13px;color:#7D7D69;margin-top:3px"></div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><button type="button" id="status-link" style="font-size:13px;color:#214132;background:#F6F3E9;border:none;border-radius:18px;padding:0 16px;height:44px">이번 주 현황 →</button><button type="button" id="plan-link" style="font-size:13px;color:#214132;background:#F6F3E9;border:none;border-radius:18px;padding:0 16px;height:44px">전체 계획 보기 →</button>' +
    '<div id="hviews" role="group" aria-label="보기" style="display:flex;background:#F6F3E9;border-radius:22px;padding:4px"></div></div></div>' +
    '<div id="hmembers" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px"></div></div>' +

    '<aside class="dark" style="flex:1 1 320px;max-width:400px;min-width:0;background:#2B2350;color:#FFFFFF;box-shadow:0 4px 0 rgba(43,35,80,0.18);border-radius:32px;padding:24px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box">' +
    '<div><div style="' + JUA + 'font-size:24px">내 한 주 적기</div><div style="font-size:12px;color:#E6DCFF;margin-top:3px">월요일에 한 번, 한 줄이면 충분해요 (여러 개 추가할 수 있어요)</div></div>' +
    '<div style="font-size:13px;color:#E6DCFF">프로젝트</div>' +
    '<div id="hpicks" role="group" aria-label="프로젝트 선택" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
    '<div id="pp-row" hidden style="display:flex;gap:8px"><input id="pp-input" type="text" maxlength="40" placeholder="내 프로젝트 이름 (나만 지울 수 있어요)" aria-label="새 프로젝트 이름" style="flex:1;min-width:0;height:42px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"><button type="button" id="pp-add" style="height:42px;border-radius:21px;border:none;background:#FFD9A0;color:#214132;font-size:14px;font-weight:600;padding:0 16px;flex:none">만들기</button></div>' +
    '<div style="display:flex;gap:8px"><input id="wk-input" type="text" maxlength="200" placeholder="이번 주 하고 싶은 것" aria-label="이번 주 하고 싶은 것" style="flex:1;min-width:0;height:46px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"><button type="button" id="wk-add" style="height:46px;border-radius:23px;border:none;background:#F59A00;color:#214132;' + JUA + 'font-size:16px;padding:0 20px;flex:none">추가</button></div>' +
    '<div id="wk-msg" role="status" style="font-size:12px;color:#FFD9A0"></div>' +
    '<div id="wk-mine" style="display:flex;flex-direction:column;gap:8px"></div>' +
    '<div style="height:1px;background:#4A3F85"></div>' +
    '<label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:#E6DCFF">금요일에, 하고 싶을 때만 · 이번 주 알게 된 것 (Enter로 저장 · 선택한 프로젝트에 붙어요)<input id="wn-input" type="text" maxlength="300" placeholder="예상 밖의 결과나 바뀐 방향도 좋아요" style="height:46px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"></label>' +
    '<div style="background:#3D3470;border-radius:18px;padding:14px;font-size:13px;line-height:1.6;color:#F1ECFF">목표는 지도이지 계약이 아니에요. 계획이 바뀌어도 이유를 쓰지 않아도 돼요. 바뀐 방향이 다음 주의 아이디어가 돼요.</div></aside></section>' +

    '<section style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:12px;justify-content:space-between">' +
    '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><h2 id="ptitle" style="margin:0;' + JUA + 'font-weight:400;font-size:30px"></h2><span id="psub" style="font-size:13px;color:#7D7D69"></span></div>' +
    '<button type="button" id="pcta" style="font-size:13px;color:#214132;background:#FFFDF7;border:none;box-shadow:0 4px 12px rgba(120,95,40,.12);border-radius:18px;padding:9px 18px"></button></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:stretch"><div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:14px"><div id="pitems" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px"></div></div>' +
    '<aside style="flex:1 1 300px;max-width:400px;min-width:0;display:flex;flex-direction:column;gap:14px"><div style="' + CARD + ';gap:12px"><div style="' + JUA + 'font-size:20px">이번 주 한눈에</div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>등록된 항목</span><b id="stat-total">-</b></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>실행 중인 계산</span><b>[N]</b></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>계획 밖에서 나온 것</span><b>[N]</b></div></div>' +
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
  $('pp-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addProject(); } });
  $('wn-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addNote(); } });
  $('wk-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTask(); } });
  const hero = $('hub-hero');
  hero.addEventListener('pointermove', (e) => {
    const r = st.getBoundingClientRect();
    st.style.setProperty('--px', Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)).toFixed(3));
    st.style.setProperty('--py', Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => { st.style.setProperty('--px', '0'); st.style.setProperty('--py', '0'); });

  root.addEventListener('click', (e) => {
    const hot = e.target.closest('.hot'); if (hot) return choose(hot.dataset.k);
    const mod = e.target.closest('[data-hm]'); if (mod) return choose(mod.dataset.hm);
    const vw = e.target.closest('[data-hv]'); if (vw) { hs.view = vw.dataset.hv; return renderHomeData(); }
    const pk = e.target.closest('[data-hp]'); if (pk) { hs.pick = pk.dataset.hp; return renderHomeData(); }
    const tg = e.target.closest('[data-tg]'); if (tg) return toggleTask(tg.dataset.tg);
    const dl = e.target.closest('[data-tdel]'); if (dl) return deleteTask(dl.dataset.tdel);
    if (e.target.closest('[data-pnew]')) { const r = $('pp-row'); r.hidden = !r.hidden; if (!r.hidden) $('pp-input').focus(); return; }
    const pd = e.target.closest('[data-pdel]'); if (pd) return deleteProject(pd.dataset.pdel);
    if (e.target.closest('#pp-add')) return addProject();
    if (e.target.closest('#wk-add')) return addTask();
    if (e.target.closest('#plan-link')) return go('plan');
    if (e.target.closest('#status-link')) return go('status');
    const dr = e.target.closest('[data-drawer]'); if (dr) { state.mod = dr.dataset.drawer; state.sel = null; state.q = ''; $('search').value = ''; render(); return go('app'); }
    if (e.target.closest('#pcta')) { const cur = HMODS.find((x) => x.key === hs.mod); if (cur.go) go(cur.go); }
  });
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
  const seg = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
  $('hviews').innerHTML = [['all', '전체'], ['mine', '내 목표']].map((v) => '<button type="button" data-hv="' + v[0] + '" aria-pressed="' + (hs.view === v[0]) + '" style="' + seg(hs.view === v[0]) + '">' + v[1] + '</button>').join('');
  renderWeek();
  $('ptitle').textContent = cur.title; $('psub').textContent = cur.sub; $('pcta').textContent = cur.cta; $('pcta').disabled = !cur.go; $('pcta').style.opacity = cur.go ? '1' : '.55';
  if (cur.drawers) {
    $('pitems').innerHTML = cur.drawers.map((d) => { const n = state.items.filter((i) => i.module === d.mod).length; return '<article class="hcard" data-drawer="' + d.mod + '" style="' + CARD + '"><div style="display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:20px;background:' + d.bg + ';flex:none"></span><span style="' + JUA + 'font-size:19px">' + d.title + '</span></div><div style="font-size:13px;line-height:1.6;color:#6A6A59">' + d.text + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 11px;border-radius:12px;background:#F6F3E9;color:#59594B">' + n + '개</span></div></article>'; }).join('');
  } else {
    $('pitems').innerHTML = cur.items.map((i) => '<article style="' + CARD + '"><div style="display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:20px;background:' + i.bg + ';flex:none"></span><span style="' + JUA + 'font-size:19px">' + esc(i.title) + '</span></div><div style="font-size:13px;line-height:1.6;color:#6A6A59">' + esc(i.text) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 11px;border-radius:12px;background:#F6F3E9;color:#59594B">' + esc(i.tag) + '</span></div></article>').join('');
  }
  $('stat-total').textContent = state.items.length + '개';
}
export function renderHome() { renderHomeData(); }
