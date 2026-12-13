import { $ } from './core.js';
import { esc, icon, sb, state } from './core.js';
import { arcsSvg, cfgFromItem, computeParts } from './clonemap.js';
import { renderHome } from './home.js';
import { t } from './i18n.js';
import { go } from './nav.js';

export const MODS = [
  { key: 'clone', label: 'Clone stock', group: '분자 · 플라스미드', color: '#9CC9AE', col: '벡터 / 태그', icon: 'M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9M9.5 6h5M8 12h8M9.5 18h5' },
  { key: 'cell', label: 'Mammalian cell line', group: '세포', color: '#F0C96B', col: '계대 / 상태', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z' },
  { key: 'antibody', label: 'Antibody', group: '시약', color: '#7FB5B0', col: '숙주 / 용도', icon: 'M12 21v-8M12 13L5.5 4M12 13l6.5-9' },
  { key: 'chemical', label: 'Chemical stock', group: '시약', color: '#EE9C8A', col: '형태 / 양', icon: 'M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3M7.5 15h9' },
  { key: 'library', label: 'Compound library', group: '스크리닝', color: '#C9B27A', col: '플레이트 / 형식', icon: 'M3 5h18v14H3zM3 10h18M3 14.5h18M9 5v14M15 5v14' },
  { key: 'protocol', label: 'Protocols', group: '문서', color: '#B9C97F', col: '종류 / 버전', icon: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7' }
];
const PFX = { clone: 'CL', cell: 'CE', antibody: 'AB', chemical: 'CH', library: 'LB', protocol: 'PR' };
export const PAGE_SIZE = 8;
export const UNITS = [['LN2 tank', '−196℃'], ['DeepFreeze', '−80℃'], ['냉동고', '−20℃'], ['냉장고', '4℃'], ['실온', '선반·서랍']];
export const unitTemp = (u) => { const x = UNITS.find((a) => a[0] === u); return x ? x[1] : ''; };
export function placeText(r) { return [r.storage_unit, r.box_name, r.location].filter(Boolean).join(' · ') || '-'; }
const CELL = /^([A-Ia-i])\s*([1-9])$/;
export function boxGridHtml(loc) {
  const m = CELL.exec((loc || '').trim()); const row = m ? m[1].toUpperCase().charCodeAt(0) - 65 : -1; const col = m ? Number(m[2]) - 1 : -1;
  let h = '<div class="bgrid" role="img" aria-label="상자 격자, 선택한 위치가 주황색으로 표시돼요"><span></span>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<span class="ax">' + n + '</span>').join('');
  for (let r = 0; r < 9; r++) { h += '<span class="ax">' + String.fromCharCode(65 + r) + '</span>'; for (let c = 0; c < 9; c++) h += '<i class="' + (r === row && c === col ? 'me' : '') + '"></i>'; }
  return h + '</div>';
}
export function nextCode(mod) {
  const p = PFX[mod] || 'IT'; let max = 0;
  state.items.filter((i) => i.module === mod).forEach((i) => { const m = new RegExp('^' + p + '-(\\d+)$').exec(i.code || ''); if (m) max = Math.max(max, Number(m[1])); });
  return p + '-' + String(max + 1).padStart(4, '0');
}
/* ---------- 데이터 ---------- */
export async function loadItems() {
  const { data, error } = await sb.from('inventory_items').select('*').order('code', { ascending: true });
  if (error) { $('list-note').textContent = '불러오지 못했어요: ' + error.message; return; }
  state.items = data || [];
  render();
  renderHome();
}
export function current() { return MODS.find((m) => m.key === state.mod); }
export function visible() {
  const q = state.q.trim().toLowerCase();
  return state.items.filter((i) => i.module === state.mod && (!q || [i.code, i.name, i.detail, i.location, i.owner_name, i.storage_unit, i.storage_slot, i.box_name].join(' ').toLowerCase().includes(q)));
}

/* ---------- 화면 ---------- */
export function render() {
  const cur = current();
  $('mods').innerHTML = MODS.map((m) => {
    const n = state.items.filter((i) => i.module === m.key).length;
    const on = m.key === state.mod;
    return '<button type="button" class="mod' + (on ? ' on' : '') + '" data-mod="' + m.key + '" aria-pressed="' + on + '"><span class="ico" style="background:' + m.color + '">' + icon(m.icon, 19) + '</span><span class="lbl">' + esc(m.label) + '</span><span class="cnt">' + n + '</span></button>';
  }).join('');
  $('mod-title').innerHTML = '<span class="ico big" style="background:' + cur.color + '">' + icon(cur.icon, 24) + '</span>' + esc(cur.label);
  $('mod-group').textContent = cur.group;
  $('col-detail').textContent = cur.col;
  $('clone-btn').hidden = state.mod !== 'clone';
  const rows = visible();
  if (!rows.some((r) => r.id === state.sel)) state.sel = rows.length ? rows[0].id : null;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const selIdx = rows.findIndex((r) => r.id === state.sel);
  if (state.pageFollow && selIdx >= 0) { state.page = Math.floor(selIdx / PAGE_SIZE) + 1; }
  state.pageFollow = false;
  state.page = Math.min(Math.max(1, state.page || 1), pages);
  const slice = rows.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
  $('rows').innerHTML = slice.map((r) => '<button type="button" class="row' + (r.id === state.sel ? ' on' : '') + '" data-id="' + r.id + '"><span class="muted">' + esc(r.code) + '</span><span class="nm"><span class="ico sm" style="background:' + cur.color + '">' + icon(cur.icon, 15) + '</span><span class="tx">' + esc(r.name) + '</span></span><span class="tx">' + esc(r.detail) + '</span><span class="tx">' + esc(placeText(r)) + '</span><span class="tx">' + esc(r.owner_name || '-') + '</span></button>').join('');
  $('list-note').textContent = rows.length ? rows.length + '개 항목' : '항목이 없어요. "+ 항목 추가"로 넣어 보세요.';
  $('pager').hidden = rows.length <= PAGE_SIZE;
  $('pager').innerHTML = '<button type="button" class="btn ghost" data-pg="-1" ' + (state.page <= 1 ? 'disabled' : '') + ' aria-label="이전 쪽">◀</button><span>' + state.page + ' / ' + pages + '</span><button type="button" class="btn ghost" data-pg="1" ' + (state.page >= pages ? 'disabled' : '') + ' aria-label="다음 쪽">▶</button>';
  renderDetail(rows.find((r) => r.id === state.sel));
}
let mapPick = '';
export function renderDetail(r) {
  const cur = current();
  if (!r) { $('detail').innerHTML = '<div class="muted">항목을 고르면 아래에 자세히 나와요.</div>'; return; }
  const sample = r.meta && r.meta.sample ? '<span class="chip warm">예시 데이터</span>' : '';
  const info = '<div class="dinfo"><div class="dhead"><span class="ico big" style="background:' + cur.color + '">' + icon(cur.icon, 26) + '</span><span class="chip">' + esc(r.code) + '</span>' + sample + '</div>' +
    '<h3>' + esc(r.name) + '</h3><div class="muted">' + esc(r.detail) + '</div>' +
    '<dl><div><dt>담당</dt><dd>' + esc(r.owner_name || '-') + '</dd></div><div><dt>메모</dt><dd>' + esc(r.notes || '-') + '</dd></div><div><dt>마지막 수정</dt><dd>' + esc(new Date(r.updated_at).toLocaleDateString('ko-KR')) + '</dd></div></dl>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost" id="edit-btn">보관 위치 수정</button>' + (state.isAdmin ? '<button type="button" class="btn ghost" id="del-btn">삭제 (admin)</button>' : '') + '</div></div>';
  const store = '<div class="dstore"><div class="mtitle">보관 위치</div>' +
    '<div class="crumbs">' + [r.storage_unit ? esc(r.storage_unit) + (unitTemp(r.storage_unit) ? ' <span class="muted">' + unitTemp(r.storage_unit) + '</span>' : '') : '', r.storage_slot ? esc(r.storage_slot) : '', r.box_name ? esc(r.box_name) : '', r.location ? '<b>' + esc(r.location) + '</b> 칸' : ''].filter(Boolean).join('<span class="sep">›</span>') + (r.storage_unit || r.storage_slot || r.box_name || r.location ? '' : '<span class="muted">아직 적지 않았어요. "보관 위치 수정"으로 넣어 주세요.</span>') + '</div>' +
    (CELL.test((r.location || '').trim()) ? boxGridHtml(r.location) : '<div class="muted" style="font-size:12px">칸을 A1~I9 형식으로 적으면 상자 격자에 표시돼요.</div>') + '</div>';
  let map = '';
  if (r.module === 'clone') {
    const g = cfgFromItem(r);
    map = '<div class="dmap" id="dmap">' + (g ? mapHtml(r, g) : '<div class="muted" style="font-size:13px;line-height:1.6">벡터맵 정보가 없어요. 클론 빌더로 만든 항목이나 벡터 이름이 상세에 적힌 항목은 지도를 보여 줘요.</div>') + '</div>';
  }
  $('detail').innerHTML = info + store + map;
  $('edit-btn').addEventListener('click', () => openForm(r));
  const del = $('del-btn');
  if (del) del.addEventListener('click', async () => {
    if (!confirm('"' + r.name + '" 항목을 삭제할까요?')) return;
    const { error } = await sb.from('inventory_items').delete().eq('id', r.id);
    if (error) { alert(t('e_del') + error.message); return; }
    await loadItems();
  });
}
function mapHtml(r, g) {
  const res = computeParts(g.cfg); const ap = res.parts.find((p) => p.key === mapPick);
  const list = res.parts.map((p) => '<div data-pk="' + p.key + '" class="mfeat' + (p.key === mapPick ? ' on' : '') + '"><span class="dot" style="background:' + p.color + '"></span><span class="mn">' + esc(p.name) + '</span><span class="muted">' + (p.len ? p.start + '–' + p.end : '–') + '</span></div>').join('');
  const box = ap ? '<b>' + esc(ap.name) + '</b> · ' + ap.len + ' bp<div style="margin-top:4px">' + esc(ap.desc) + '</div>' : '지도의 색 조각이나 아래 목록을 눌러 보세요.';
  return '<div class="mtitle">벡터맵' + (g.guessed ? ' <span class="chip warm">예시 · 상세 글에서 추정</span>' : '') + '</div>' +
    '<div class="mbody"><div class="mcirc">' + arcsSvg(res, mapPick, 240) + '</div><div class="mside"><div class="mbox">' + box + '</div><div class="mlist">' + list + '</div></div></div>';
}
$('detail').addEventListener('click', (e) => {
  const p = e.target.closest('#dmap [data-pk]'); if (!p) return;
  mapPick = mapPick === p.dataset.pk ? '' : p.dataset.pk;
  const r = state.items.find((x) => x.id === state.sel); const g = r && cfgFromItem(r);
  if (g) $('dmap').innerHTML = mapHtml(r, g);
});
$('mods').addEventListener('click', (e) => { const b = e.target.closest('[data-mod]'); if (b) { state.mod = b.dataset.mod; state.sel = null; state.page = 1; mapPick = ''; render(); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { state.sel = b.dataset.id; mapPick = ''; render(); } });
$('pager').addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (b) { state.page = (state.page || 1) + Number(b.dataset.pg); render(); } });
$('clone-btn').addEventListener('click', () => go('clone'));
$('search').addEventListener('input', (e) => { state.q = e.target.value; state.page = 1; render(); });

/* ---------- 항목 추가 · 보관 위치 수정 ---------- */
let editing = null;
function fillUnits() { const sel = $('add-form').elements.storage_unit; if (!sel.options.length) sel.innerHTML = '<option value="">(선택 안 함)</option>' + UNITS.map((u) => '<option value="' + u[0] + '">' + u[0] + ' (' + u[1] + ')</option>').join(''); }
export function openForm(r) {
  editing = r || null; fillUnits();
  const f = $('add-form'); f.reset();
  $('add-title').textContent = r ? '보관 위치 수정 · ' + r.code : current().label + ' 추가';
  $('add-msg').textContent = '';
  ['name', 'detail', 'owner_name', 'notes'].forEach((k) => { f.elements[k].closest('label').hidden = !!r && k !== 'notes' ? true : false; });
  if (r) { ['storage_unit', 'storage_slot', 'box_name', 'location', 'notes'].forEach((k) => { f.elements[k].value = r[k] || ''; }); f.elements.name.required = false; }
  else f.elements.name.required = true;
  $('add-dialog').showModal();
}
$('add-btn').addEventListener('click', () => openForm(null));
$('add-cancel').addEventListener('click', () => $('add-dialog').close());
$('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData($('add-form')); const g = (k) => String(f.get(k) || '').trim();
  const place = { storage_unit: g('storage_unit') || null, storage_slot: g('storage_slot') || null, box_name: g('box_name') || null, location: g('location') };
  if (editing) {
    $('add-msg').textContent = '저장하는 중이에요…';
    const { error } = await sb.from('inventory_items').update({ ...place, notes: g('notes') }).eq('id', editing.id);
    if (error) { $('add-msg').textContent = '저장하지 못했어요: ' + error.message; return; }
    $('add-dialog').close(); state.sel = editing.id; await loadItems(); return;
  }
  const row = { module: state.mod, code: nextCode(state.mod), name: g('name'), detail: g('detail'), owner_name: g('owner_name'), notes: g('notes'), ...place };
  if (!row.name) { $('add-msg').textContent = '이름을 적어 주세요.'; return; }
  $('add-msg').textContent = '저장하는 중이에요…';
  const { data, error } = await sb.from('inventory_items').insert(row).select().single();
  if (error) { $('add-msg').textContent = '저장하지 못했어요: ' + error.message; return; }
  $('add-dialog').close();
  state.sel = data.id; state.pageFollow = true;
  await loadItems();
});

$('hsearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { state.q = e.target.value; state.page = 1; $('search').value = e.target.value; render(); go('app'); } });
