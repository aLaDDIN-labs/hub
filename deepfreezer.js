/* DeepFreezer: 서랍(4층 × 4칸) → 서랍 하나에 상자 20개(앞→뒤 4칸 × 위→아래 5단), 상자는 9 × 9 칸 */
import { $, esc, sb, state } from './core.js';
import { render as renderInventory } from './inventory.js';
import { pname } from './members.js';

const CATS = [
  { k: 'clone', label: '클론', tint: '#DDEBD6', dot: '#7FB06C' },
  { k: 'cell', label: '세포주', tint: '#FBE3C4', dot: '#E9A24A' },
  { k: 'ab', label: '항체', tint: '#D3E9E6', dot: '#4F9C96' },
  { k: 'chem', label: '시약', tint: '#F8D9D1', dot: '#E07A64' },
  { k: 'lib', label: '라이브러리', tint: '#EADFB9', dot: '#B89A3E' },
  { k: 'etc', label: '기타', tint: '#E4DEF3', dot: '#8F7CC4' }
];
const CAT = Object.fromEntries(CATS.map((c) => [c.k, c]));
const fz = { freezer: null, drawers: {}, boxes: {}, sel: null, box: null, q: '', mounted: false, err: '', editing: null };
const key = (f, c, d, l) => f + '-' + c + '-' + d + '-' + l;
const dkey = (f, c) => f + '-' + c;
const pad = (n) => (n < 10 ? '00' : n < 100 ? '0' : '') + n;

function memberName(id) {
  const m = (state.members || []).find((x) => x.id === id);
  return m ? (m.nickname || pname(m)) : '';
}
const ownLabel = (id) => memberName(id) || '담당 미지정';
const dims = () => ({ F: fz.freezer ? fz.freezer.floors : 4, C: fz.freezer ? fz.freezer.cols : 4, D: fz.freezer ? fz.freezer.depths : 4, L: fz.freezer ? fz.freezer.levels : 5 });
const perDrawer = () => { const x = dims(); return x.D * x.L; };

/* ---------- 데이터 ---------- */
export async function loadFreezer() {
  const f = await sb.from('freezers').select('*').order('sort_order', { ascending: true }).limit(1);
  if (f.error) { fz.err = '냉동고 정보를 불러오지 못했어요: ' + f.error.message; return; }
  fz.freezer = (f.data && f.data[0]) || null;
  if (!fz.freezer) { fz.err = '등록된 냉동고가 없어요.'; return; }
  const [d, b] = await Promise.all([
    sb.from('freezer_drawers').select('*').eq('freezer_id', fz.freezer.id),
    sb.from('freezer_boxes').select('*').eq('freezer_id', fz.freezer.id).limit(2000)
  ]);
  if (d.error || b.error) { fz.err = '서랍 정보를 불러오지 못했어요: ' + ((d.error || b.error).message); return; }
  fz.drawers = {}; (d.data || []).forEach((r) => { fz.drawers[dkey(r.floor, r.col)] = r; });
  fz.boxes = {}; (b.data || []).forEach((r) => { fz.boxes[key(r.floor, r.col, r.depth, r.level)] = r; });
  fz.err = '';
}
export async function openFreezer() {
  mount(); render();
  await loadFreezer(); render();
}

/* ---------- 계산 ---------- */
function boxText(b) { return [b.name, b.code, CAT[b.category] ? CAT[b.category].label : '', ownLabel(b.owner_member_id)].join(' ').toLowerCase(); }
function hit(b) { const q = fz.q.trim().toLowerCase(); return !!(b && q && boxText(b).indexOf(q) >= 0); }
function drawerStats(f, c) {
  const x = dims(); let used = 0, match = 0; const cells = [];
  for (let l = 1; l <= x.L; l++) for (let d = 1; d <= x.D; d++) {
    const b = fz.boxes[key(f, c, d, l)];
    let bg = '#E1EAED', op = '';
    if (b) {
      used++; bg = (CAT[b.category] || CAT.etc).dot;
      if (fz.q.trim()) { if (hit(b)) { match++; bg = '#F59A00'; } else op = 'opacity:.3;'; }
    }
    cells.push('<i style="background:' + bg + ';' + op + '"></i>');
  }
  return { used, match, cells: cells.join('') };
}

/* ---------- 화면 ---------- */
function mount() {
  if (fz.mounted) return; fz.mounted = true;
  $('df-root').innerHTML =
    '<div style="display:flex;flex-direction:column;gap:22px">' +
    '<div class="hero" style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-end;justify-content:space-between"><div style="flex:1 1 480px;min-width:0"><h1>DeepFreezer</h1><p>서랍을 누르면 꺼내서 상자를 가로로 볼 수 있어요. 서랍은 4층 × 4칸이고, 서랍 하나에 상자가 20개(앞→뒤 4칸 × 위→아래 5단) 들어가요.</p>' +
    '<div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><input type="search" id="df-search" placeholder="상자 이름, 코드, 담당자로 찾기" aria-label="상자 검색" style="width:min(420px,100%);height:48px;border-radius:24px;border:none;background:#FFFDF7;box-shadow:0 3px 10px rgba(33,65,50,.12);padding:0 18px;font-size:14px"><span class="chip warm" id="df-sample" hidden>예시 데이터 포함</span><button type="button" class="btn ghost" id="df-clear" data-act="clearsample" hidden>예시 상자 지우기</button></div></div>' +
    '<div style="flex:0 0 170px;display:flex;flex-direction:column;align-items:center;gap:6px;margin:0 auto"><div style="background:#FFFDF7;border-radius:20px;padding:9px 14px;font-size:13px">서랍을 눌러 볼래요?</div><img class="mascot" src="./inv.png" alt="" width="130" style="display:block;height:auto"></div></div>' +
    '<div class="stats" id="df-stats"></div>' +
    '<div id="df-err" class="msg" role="status"></div>' +
    '<section style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start"><div id="df-cab" style="flex:0 0 470px;max-width:100%"></div><div id="df-right" style="flex:1 1 520px;min-width:0;display:flex;flex-direction:column;gap:16px"></div></section></div>';
  $('df-search').addEventListener('input', (e) => { fz.q = e.target.value; render(); });
  $('df-root').addEventListener('click', onClick);
  mountDialog();
}

function render() {
  if (!fz.mounted) return;
  const x = dims(); const total = x.F * x.C * perDrawer();
  let used = 0, sample = 0;
  Object.keys(fz.boxes).forEach((k) => { used++; if (fz.boxes[k].meta && fz.boxes[k].meta.sample) sample++; });
  $('df-err').textContent = fz.err;
  $('df-sample').hidden = !sample; $('df-clear').hidden = !sample;
  const stat = (l, n, s) => '<div class="stat" style="gap:4px"><span class="l">' + l + '</span><span class="n" style="font-size:30px">' + n + (s ? ' <span style="font-size:15px;font-weight:500;color:var(--muted)">' + s + '</span>' : '') + '</span></div>';
  $('df-stats').innerHTML = stat('보관 중인 상자', used, '/ ' + total) + stat('빈 칸', total - used, '') + stat('서랍', x.F * x.C, x.F + '층 × ' + x.C + '칸') + stat('보관 온도', fz.freezer ? esc(fz.freezer.temp_label) : '-80 °C', '');
  renderCab(); renderRight();
}

function renderCab() {
  const x = dims(); const q = fz.q.trim(); let h = '';
  for (let f = 1; f <= x.F; f++) {
    h += '<div class="df-floor"><span class="df-fl">' + f + '층</span>';
    for (let c = 1; c <= x.C; c++) {
      const s = drawerStats(f, c); const dr = fz.drawers[dkey(f, c)] || {};
      const on = fz.sel && fz.sel.f === f && fz.sel.c === c;
      const nm = memberName(dr.owner_member_id);
      h += '<button type="button" class="df-drawer' + (on ? ' on' : '') + (q && !s.match ? ' dim' : '') + '" data-dr="' + f + '-' + c + '" aria-pressed="' + on + '" aria-label="' + f + '층 ' + c + '번 서랍, ' + esc(nm || '담당 미지정') + ', 상자 ' + s.used + '개">' +
        '<span class="df-hnd"></span><span class="df-mini">' + s.cells + '</span>' +
        '<span class="df-lab">' + f + '-' + c + ' · ' + (on ? '꺼냄' : s.used + '/' + perDrawer()) + '</span>' +
        '<span class="df-own' + (nm ? '' : ' none') + '" title="' + esc(nm || '담당 미지정') + '">' + esc(nm || '담당 미지정') + '</span>' +
        (s.match ? '<span class="df-badge">' + s.match + '</span>' : '') + '</button>';
    }
    h += '</div>';
  }
  $('df-cab').innerHTML = '<div class="df-cab" aria-label="DeepFreezer 앞면"><div class="df-head"><span style="font-weight:700;font-size:16px">' + esc(fz.freezer ? fz.freezer.name : 'DeepFreezer') + '</span><span style="display:flex;align-items:center;gap:10px"><b style="color:#FFC54D;font-size:20px">' + esc(fz.freezer ? fz.freezer.temp_label : '-80 °C') + '</b><i style="width:10px;height:10px;border-radius:5px;background:#8FD6A0;display:block"></i></span></div>' + h +
    '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#35504A;padding:0 8px 2px"><span>위 1층 → 아래 ' + x.F + '층</span><span>칸 하나 = 상자 하나 · 아래는 담당 연구원</span></div></div>';
}

function renderRight() {
  const root = $('df-right');
  if (!fz.sel) {
    root.innerHTML = '<div class="card" style="padding:40px 30px;display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:center;min-height:360px"><img class="mascot" src="./inv.png" alt="" width="130" style="display:block;height:auto"><div style="display:flex;flex-direction:column;gap:8px;max-width:340px"><h2 class="h2" style="margin:0">서랍을 하나 눌러 보세요</h2><span class="muted" style="font-size:14px;line-height:1.6">왼쪽 앞면에서 서랍을 누르면 이쪽으로 꺼내져요. 꺼낸 서랍은 가로로 놓여서 상자 20개의 이름과 담당자, 남은 양을 한눈에 볼 수 있어요.</span></div></div>';
    return;
  }
  const x = dims(); const { f, c } = fz.sel; const dr = fz.drawers[dkey(f, c)] || {};
  const counts = {}; CATS.forEach((k) => { counts[k.k] = 0; });
  let used = 0, rows = '';
  const head = ['<span></span>'];
  for (let d = 1; d <= x.D; d++) head.push('<span style="text-align:center">깊이 ' + d + (d === 1 ? ' · 앞' : d === x.D ? ' · 뒤' : '') + '</span>');
  for (let l = 1; l <= x.L; l++) {
    let r = '<div class="df-r"><span class="df-axis" style="display:flex;align-items:center">' + l + '단</span>';
    for (let d = 1; d <= x.D; d++) {
      const k = key(f, c, d, l); const b = fz.boxes[k]; const isSel = fz.box === k; const q = fz.q.trim();
      if (b) {
        used++; counts[b.category] = (counts[b.category] || 0) + 1;
        const cat = CAT[b.category] || CAT.etc; const isHit = hit(b);
        const nm = memberName(b.owner_member_id);
        r += '<button type="button" class="df-tile' + (isSel ? ' sel' : '') + '" data-bx="' + k + '" style="background:' + (isHit ? '#FFD98F' : cat.tint) + ';' + (q && !isHit ? 'opacity:.4;' : '') + '" aria-pressed="' + isSel + '" aria-label="깊이 ' + d + ', ' + l + '단, ' + esc(b.name) + ', 담당 ' + esc(nm || '미지정') + '">' +
          '<span class="lid" style="background:' + cat.dot + '"></span><span class="bxbody"><span class="bxtop"><span class="bxcode">' + esc(b.code) + '</span><span class="bxown" title="' + esc(nm || '담당 미지정') + '">' + esc(nm ? Array.from(nm)[0] : '–') + '</span></span><span class="bxname">' + esc(b.name) + '</span><span class="bxgauge"><span style="display:block;height:5px;border-radius:3px;background:' + cat.dot + ';width:' + Math.round(b.filled / 81 * 100) + '%"></span></span></span></button>';
      } else {
        r += '<button type="button" class="df-tile empty' + (isSel ? ' sel' : '') + '" data-bx="' + k + '" aria-pressed="' + isSel + '" aria-label="깊이 ' + d + ', ' + l + '단, 비어 있는 칸"><span style="font-size:12px;font-weight:500;color:#6B6653">비어 있는 칸</span></button>';
      }
    }
    rows += r + '</div>';
  }
  const chips = ['<button type="button" class="df-chip' + (!dr.owner_member_id ? ' on' : '') + '" data-owner="">미지정</button>'].concat(
    (state.members || []).filter((m) => m.current_status === 'member').map((m) => '<button type="button" class="df-chip' + (dr.owner_member_id === m.id ? ' on' : '') + '" data-owner="' + m.id + '">' + esc(m.nickname || pname(m)) + '</button>')).join('');
  const legend = CATS.map((k) => '<span class="df-leg"><i style="background:' + k.dot + '"></i>' + k.label + ' <b>' + (counts[k.k] || 0) + '</b></span>').join('');
  root.innerHTML = '<div class="card df-pull" style="display:flex;flex-direction:column;gap:18px;padding:26px">' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between"><div style="display:flex;flex-direction:column;gap:4px"><h2 class="h2" style="margin:0">' + f + '층 · ' + c + '번 서랍</h2><span class="muted" style="font-size:13px">손잡이 쪽이 왼쪽이에요. 가로로 앞 → 뒤 ' + x.D + '칸, 위에서 아래로 ' + x.L + '단이에요.</span></div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="chip" style="font-size:13px;font-weight:700;padding:8px 14px;border-radius:16px">상자 ' + used + ' / ' + perDrawer() + '</span><button type="button" class="btn ghost" data-act="close">서랍 닫기</button></div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center" aria-label="서랍 담당 연구원"><span style="font-size:13px;font-weight:700;margin-right:4px">서랍 담당</span>' + chips + '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px" aria-label="상자 종류">' + legend + '</div>' +
    '<div style="overflow-x:auto;padding-bottom:6px"><div class="df-tray"><div class="df-front"><span style="width:10px;height:70px;border-radius:5px;background:#9FB2B8;display:block"></span><span style="font-size:13px;font-weight:700;writing-mode:vertical-rl">' + f + '-' + c + ' 서랍 앞면</span></div><div class="df-grid"><div class="df-r df-axis" style="font-weight:700">' + head.join('') + '</div>' + rows + '</div></div></div>' +
    '<div id="df-detail"></div></div>';
  renderDetail();
}

function renderDetail() {
  const box = $('df-detail'); if (!box || !fz.sel) return;
  if (!fz.box) { box.innerHTML = '<div class="df-det"><span class="muted" style="font-size:14px">상자를 누르면 여기에 자세히 나와요.</span></div>'; return; }
  const [f, c, d, l] = fz.box.split('-').map(Number); const b = fz.boxes[fz.box];
  const crumb = esc((fz.freezer ? fz.freezer.name : 'DeepFreezer') + ' › ' + f + '층 › ' + c + '번 서랍 › 깊이 ' + d + ' › ' + l + '단');
  if (!b) {
    box.innerHTML = '<div class="df-det"><div style="display:flex;flex-direction:column;gap:10px"><span class="muted" style="font-size:12px">' + crumb + '</span><h3 style="margin:0;font-size:22px">비어 있는 칸이에요</h3><span class="muted" style="font-size:13px">여기에 상자를 넣으면 위치가 기록돼요.</span><div><button type="button" class="btn" data-act="add" style="height:44px;font-size:16px">+ 상자 넣기</button></div></div></div>';
    return;
  }
  const cat = CAT[b.category] || CAT.etc; let dots = '';
  for (let i = 0; i < 81; i++) dots += '<i style="background:' + (i < b.filled ? cat.dot : '#E9E2CD') + '"></i>';
  const item = b.inventory_item_id ? (state.items || []).find((i) => i.id === b.inventory_item_id) : null;
  const when = b.updated_at ? new Date(b.updated_at) : null;
  box.innerHTML = '<div class="df-det"><div style="flex:1 1 300px;min-width:0;display:flex;flex-direction:column;gap:10px"><span class="muted" style="font-size:12px">' + crumb + '</span>' +
    '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0;font-size:22px;line-height:1.2">' + esc(b.name) + '</h3><span class="chip" style="display:inline-flex;align-items:center;gap:6px;background:#FFFDF7"><i style="width:10px;height:10px;border-radius:5px;background:' + cat.dot + ';display:block"></i>' + cat.label + '</span>' + (b.meta && b.meta.sample ? '<span class="chip warm">예시</span>' : '') + '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;font-size:13px"><span class="df-pill">코드 <b>' + esc(b.code) + '</b></span><span class="df-pill">담당 <b>' + esc(memberName(b.owner_member_id) || '미지정') + '</b></span><span class="df-pill">내용물 <b>' + b.filled + ' / 81</b></span>' + (when ? '<span class="df-pill">마지막 수정 <b>' + (when.getMonth() + 1) + '/' + when.getDate() + '</b></span>' : '') + '</div>' +
    (b.note ? '<div class="muted" style="font-size:13px;line-height:1.6">' + esc(b.note) + '</div>' : '') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">' + (item ? '<button type="button" class="btn" data-act="item" data-item="' + item.id + '" style="height:40px;font-size:13px">인벤토리에서 내용 보기</button>' : '') +
    '<button type="button" class="btn ghost" data-act="edit">수정 · 위치 옮기기</button><button type="button" class="btn ghost" data-act="del">상자 비우기</button></div></div>' +
    '<div style="flex:0 0 auto;display:flex;flex-direction:column;gap:6px;align-items:center"><div class="df-box" style="background:' + cat.tint + '"><span class="lid" style="background:' + cat.dot + ';height:16px;border-radius:0"></span><div style="padding:8px 12px 14px;display:flex;flex-direction:column;gap:8px;align-items:center"><b style="font-size:15px">' + esc(b.code) + '</b><div class="df-dots" aria-label="상자 안 9 × 9 칸">' + dots + '</div></div></div><span class="muted" style="font-size:12px">9 × 9 상자 안의 채워진 칸</span></div></div>';
}

/* ---------- 클릭 ---------- */
async function onClick(e) {
  const dr = e.target.closest('[data-dr]');
  if (dr) { const [f, c] = dr.dataset.dr.split('-').map(Number); fz.sel = (fz.sel && fz.sel.f === f && fz.sel.c === c) ? null : { f, c }; fz.box = null; render(); return; }
  const bx = e.target.closest('[data-bx]'); if (bx) { fz.box = bx.dataset.bx; renderRight(); return; }
  const ow = e.target.closest('[data-owner]');
  if (ow && fz.sel) {
    const r = fz.drawers[dkey(fz.sel.f, fz.sel.c)]; if (!r) return;
    const val = ow.dataset.owner || null;
    const { error } = await sb.from('freezer_drawers').update({ owner_member_id: val, updated_at: new Date().toISOString() }).eq('id', r.id);
    if (error) { $('df-err').textContent = '담당자를 바꾸지 못했어요: ' + error.message; return; }
    r.owner_member_id = val; $('df-err').textContent = ''; render(); return;
  }
  const act = e.target.closest('[data-act]'); if (!act) return;
  const a = act.dataset.act;
  if (a === 'close') { fz.sel = null; fz.box = null; render(); }
  else if (a === 'clearsample') {
    if (!confirm('예시로 넣어 둔 상자를 모두 지울까요?\n직접 넣은 상자는 그대로 남아요.')) return;
    const { error } = await sb.from('freezer_boxes').delete().eq('meta->>sample', 'true');
    if (error) { $('df-err').textContent = '지우지 못했어요: ' + error.message; return; }
    fz.box = null; await loadFreezer(); render();
  } else if (a === 'add') openBoxForm(null, fz.box);
  else if (a === 'edit') openBoxForm(fz.boxes[fz.box], fz.box);
  else if (a === 'del') {
    const b = fz.boxes[fz.box]; if (!b || !confirm('"' + b.name + '" 상자를 비울까요?\n이 칸의 기록만 지워지고, 인벤토리 항목은 그대로 남아요.')) return;
    const { error } = await sb.from('freezer_boxes').delete().eq('id', b.id);
    if (error) { $('df-err').textContent = '지우지 못했어요: ' + error.message; return; }
    delete fz.boxes[fz.box]; render();
  } else if (a === 'item') {
    const it = (state.items || []).find((i) => i.id === act.dataset.item); if (!it) return;
    state.mod = it.module; state.sel = it.id; state.q = ''; const s = $('search'); if (s) s.value = ''; state.pageFollow = true;
    document.querySelector('#nav [data-view="app"]').click(); renderInventory();
  }
}

/* ---------- 상자 추가 · 수정 ---------- */
function mountDialog() {
  const dlg = document.createElement('dialog'); dlg.id = 'df-dialog';
  dlg.innerHTML = '<form id="df-form"><h3 id="df-title">상자 넣기</h3>' +
    '<label><span>이름</span><input name="name" maxlength="80" required placeholder="예: 클론 스톡 3"></label>' +
    '<div style="display:flex;gap:10px"><label style="flex:1"><span>코드</span><input name="code" maxlength="30"></label><label style="flex:1"><span>종류</span><select name="category"></select></label></div>' +
    '<div style="display:flex;gap:10px"><label style="flex:1"><span>담당 연구원</span><select name="owner"></select></label><label style="flex:1"><span>내용물 (0~81칸)</span><input name="filled" type="number" min="0" max="81" value="0"></label></div>' +
    '<div style="display:flex;gap:8px"><label style="flex:1"><span>층</span><select name="floor"></select></label><label style="flex:1"><span>칸</span><select name="col"></select></label><label style="flex:1"><span>깊이</span><select name="depth"></select></label><label style="flex:1"><span>단</span><select name="level"></select></label></div>' +
    '<label><span>연결할 인벤토리 항목 (선택)</span><select name="item"></select></label>' +
    '<label><span>메모</span><input name="note" maxlength="200"></label>' +
    '<div class="msg" id="df-msg" role="status"></div><div class="actions"><button type="button" class="btn ghost" id="df-cancel">취소</button><button type="submit" class="btn" style="height:40px;font-size:16px">저장</button></div></form>';
  document.body.appendChild(dlg);
  $('df-cancel').addEventListener('click', () => dlg.close());
  $('df-form').addEventListener('submit', saveBox);
}
const opts = (arr, cur) => arr.map((a) => '<option value="' + esc(a[0]) + '"' + (String(a[0]) === String(cur) ? ' selected' : '') + '>' + esc(a[1]) + '</option>').join('');
const seq = (n) => Array.from({ length: n }, (_, i) => [i + 1, i + 1]);
function nextCode() { let m = 0; Object.values(fz.boxes).forEach((b) => { const n = /^DF-(\d+)$/.exec(b.code || ''); if (n) m = Math.max(m, Number(n[1])); }); return 'DF-' + pad(m + 1); }
function openBoxForm(b, posKey) {
  const x = dims(); const f = $('df-form'); fz.editing = b ? b.id : null;
  const [pf, pc, pd, pl] = (posKey || (b ? key(b.floor, b.col, b.depth, b.level) : '1-1-1-1')).split('-').map(Number);
  $('df-title').textContent = b ? '상자 수정' : '상자 넣기';
  f.category.innerHTML = opts(CATS.map((k) => [k.k, k.label]), b ? b.category : 'etc');
  const dOwner = (fz.drawers[dkey(pf, pc)] || {}).owner_member_id || '';
  f.owner.innerHTML = opts([['', '미지정']].concat((state.members || []).filter((m) => m.current_status === 'member' || m.id === (b && b.owner_member_id)).map((m) => [m.id, m.nickname || pname(m)])), b ? (b.owner_member_id || '') : dOwner);
  f.floor.innerHTML = opts(seq(x.F), pf); f.col.innerHTML = opts(seq(x.C), pc); f.depth.innerHTML = opts(seq(x.D), pd); f.level.innerHTML = opts(seq(x.L), pl);
  f.item.innerHTML = opts([['', '연결 안 함']].concat((state.items || []).map((i) => [i.id, (i.code || '') + ' · ' + (i.name || '')])), b ? (b.inventory_item_id || '') : '');
  f.name.value = b ? b.name : ''; f.code.value = b ? b.code : nextCode(); f.filled.value = b ? b.filled : 0; f.note.value = b ? (b.note || '') : '';
  $('df-msg').textContent = ''; $('df-dialog').showModal();
}
async function saveBox(e) {
  e.preventDefault(); const f = e.target; const msg = $('df-msg');
  const name = f.name.value.trim(); if (!name) { msg.textContent = '이름을 적어 주세요.'; return; }
  const row = {
    freezer_id: fz.freezer.id, floor: Number(f.floor.value), col: Number(f.col.value), depth: Number(f.depth.value), level: Number(f.level.value),
    name, code: f.code.value.trim() || nextCode(), category: f.category.value, owner_member_id: f.owner.value || null,
    filled: Math.max(0, Math.min(81, Number(f.filled.value) || 0)), inventory_item_id: f.item.value || null, note: f.note.value.trim() || null, updated_at: new Date().toISOString()
  };
  msg.textContent = '저장하는 중이에요…';
  const q = fz.editing ? sb.from('freezer_boxes').update(row).eq('id', fz.editing) : sb.from('freezer_boxes').insert(row);
  const { error } = await q.select().single();
  if (error) { msg.textContent = error.code === '23505' ? '그 자리에 이미 다른 상자가 있어요. 다른 칸을 골라 주세요.' : '저장하지 못했어요: ' + error.message; return; }
  $('df-dialog').close(); await loadFreezer();
  fz.sel = { f: row.floor, c: row.col }; fz.box = key(row.floor, row.col, row.depth, row.level); render();
}
