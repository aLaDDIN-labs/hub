import { $ } from './core.js';
import { esc, icon, sb, state } from './core.js';
import { arcsSvg, cfgFromItem, computeParts } from './clonemap.js';
import { parseDna, sha256, snapSvg, snapInfo, visibleFeats, isMinor } from './snapgene.js';
import { renderHome } from './home.js';
import { t } from './i18n.js';
import { go } from './nav.js';
import { DD_ICON } from './dd.js';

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
  if (mod === 'clone') {
    let mx = 0; state.items.forEach((i) => { const m = /^KRICT_DK(\d+)$/.exec(i.code || ''); if (m) mx = Math.max(mx, Number(m[1])); });
    if (mx) return 'KRICT_DK' + String(mx + 1).padStart(3, '0');
  }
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
  }).join('') + '<button type="button" class="mod" data-go="dd"><span class="ico" style="background:#C9B8F0">' + icon(DD_ICON, 19) + '</span><span class="lbl">Drug Discovery</span><span class="cnt">' + ((state.dd || []).length) + '</span></button>';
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
  $('rows').innerHTML = slice.map((r) => '<button type="button" class="row' + (r.id === state.sel ? ' on' : '') + '" data-id="' + r.id + '"><span class="muted">' + esc(r.code) + '</span><span class="nm"><span class="ico sm" style="background:' + cur.color + '">' + icon(cur.icon, 15) + '</span><span class="tx">' + esc(r.name) + '</span>' + (r.meta && r.meta.need_order ? '<span class="chip ord">주문 필요</span>' : '') + '</span><span class="tx">' + esc(r.detail) + '</span><span class="tx">' + esc(placeText(r)) + '</span><span class="tx">' + esc(r.owner_name || '-') + '</span></button>').join('');
  $('list-note').textContent = rows.length ? rows.length + '개 항목' : '항목이 없어요. "+ 항목 추가"로 넣어 보세요.';
  $('pager').hidden = rows.length <= PAGE_SIZE;
  $('pager').innerHTML = '<button type="button" class="btn ghost" data-pg="-1" ' + (state.page <= 1 ? 'disabled' : '') + ' aria-label="이전 쪽">◀</button><span>' + state.page + ' / ' + pages + '</span><button type="button" class="btn ghost" data-pg="1" ' + (state.page >= pages ? 'disabled' : '') + ' aria-label="다음 쪽">▶</button>';
  renderDetail(rows.find((r) => r.id === state.sel));
}
let mapPick = ''; let showMinor = false;
const SHEET = [['origin', '유래'], ['gene', '유전자'], ['aa_range', '아미노산 범위'], ['tag', '태그'], ['vector', '벡터'], ['enzyme', '제한효소'], ['pcr_template', 'PCR 주형'], ['primer', '프라이머'], ['seq_primer', '시퀀싱 프라이머'], ['method', '클로닝 방법'], ['seq_info', '시퀀싱 정보'], ['ref', '참고']];
function sheetHtml(r) {
  const sh = r.meta && r.meta.sheet; if (!sh) return '';
  const rows = SHEET.filter((k) => sh[k[0]]).map((k) => '<div><dt>' + k[1] + '</dt><dd>' + esc(sh[k[0]]) + '</dd></div>').join('');
  return rows ? '<dl class="dsheet">' + rows + '</dl>' : '';
}
function orderBtn(r) {
  const on = !!(r.meta && r.meta.need_order);
  const since = on && r.meta.need_order_at ? ' <span style="font-weight:400;opacity:.8">' + (new Date(r.meta.need_order_at).getMonth() + 1) + '/' + new Date(r.meta.need_order_at).getDate() + '부터</span>' : '';
  return '<button type="button" class="btn ghost order' + (on ? ' on' : '') + '" id="order-btn" aria-pressed="' + on + '">' + (on ? '주문 필요 · 도착하면 해제' + since : '주문 필요로 표시') + '</button>';
}
export function renderDetail(r) {
  const cur = current();
  if (!r) { $('detail').innerHTML = '<div class="muted">항목을 고르면 아래에 자세히 나와요.</div>'; return; }
  const sample = r.meta && r.meta.sample ? '<span class="chip warm">예시 데이터</span>' : '';
  const info = '<div class="dinfo"><div class="dhead"><span class="ico big" style="background:' + cur.color + '">' + icon(cur.icon, 26) + '</span><span class="chip">' + esc(r.code) + '</span>' + sample + '</div>' +
    '<h3>' + esc(r.name) + '</h3><div class="muted">' + esc(r.detail) + '</div>' +
    '<dl><div><dt>담당</dt><dd>' + esc(r.owner_name || '-') + '</dd></div><div><dt>메모</dt><dd>' + esc(r.notes || '-') + '</dd></div><div><dt>마지막 수정</dt><dd>' + esc(new Date(r.updated_at).toLocaleDateString('ko-KR')) + '</dd></div></dl>' +
    sheetHtml(r) + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (r.module === 'chemical' ? orderBtn(r) : '') + '<button type="button" class="btn ghost" id="edit-btn">보관 위치 수정</button>' + (state.isAdmin ? '<button type="button" class="btn ghost" id="del-btn">삭제 (admin)</button>' : '') + '</div></div>';
  const store = '<div class="dstore"><div class="mtitle">보관 위치</div>' +
    '<div class="crumbs">' + [r.storage_unit ? esc(r.storage_unit) + (unitTemp(r.storage_unit) ? ' <span class="muted">' + unitTemp(r.storage_unit) + '</span>' : '') : '', r.storage_slot ? esc(r.storage_slot) : '', r.box_name ? esc(r.box_name) : '', r.location ? '<b>' + esc(r.location) + '</b> 칸' : ''].filter(Boolean).join('<span class="sep">›</span>') + (r.storage_unit || r.storage_slot || r.box_name || r.location ? '' : '<span class="muted">아직 적지 않았어요. "보관 위치 수정"으로 넣어 주세요.</span>') + '</div>' +
    (CELL.test((r.location || '').trim()) ? boxGridHtml(r.location) : '<div class="muted" style="font-size:12px">칸을 A1~I9 형식으로 적으면 상자 격자에 표시돼요.</div>') + '</div>';
  let map = '';
  if (r.module === 'clone') {
    map = '<div class="dmap" id="dmap">' + mapInner(r) + '</div>';
  }
  $('detail').innerHTML = info + store + map;
  $('edit-btn').addEventListener('click', () => openForm(r));
  const ob = $('order-btn');
  if (ob) ob.addEventListener('click', async () => {
    const on = !!(r.meta && r.meta.need_order); const meta = { ...(r.meta || {}) };
    if (on) { delete meta.need_order; delete meta.need_order_at; meta.last_arrived_at = new Date().toISOString(); } else { meta.need_order = true; meta.need_order_at = new Date().toISOString(); }
    ob.disabled = true;
    const { error } = await sb.from('inventory_items').update({ meta }).eq('id', r.id);
    if (error) { ob.disabled = false; alert('저장하지 못했어요: ' + error.message); return; }
    await loadItems();
  });
  const del = $('del-btn');
  if (del) del.addEventListener('click', async () => {
    if (!confirm('"' + r.name + '" 항목을 삭제할까요?')) return;
    const { error } = await sb.from('inventory_items').delete().eq('id', r.id);
    if (error) { alert(t('e_del') + error.message); return; }
    await loadItems();
  });
}
function snapBar(r) {
  const has = r.meta && r.meta.map;
  return '<div class="snapbar"><label class="btn ghost" for="snap-file">' + (has ? 'SnapGene 파일 다시 올리기' : 'SnapGene 파일 올리기 (.dna)') + '</label><input type="file" id="snap-file" accept=".dna" hidden>' +
    (r.file_name ? '<button type="button" class="btn ghost" id="snap-dl">원본 .dna 받기</button>' : '') + '<span class="muted" id="snap-msg" style="font-size:12px"></span></div>';
}
function mapInner(r) {
  const m = r.meta && r.meta.map;
  if (m) return snapHtml(r, m) + snapBar(r);
  const g = cfgFromItem(r);
  return (g ? mapHtml(r, g) : '<div class="muted" style="font-size:13px;line-height:1.6">벡터맵 정보가 없어요. SnapGene 파일(.dna)을 올리면 실제 지도가 그려져요.</div>') + snapBar(r);
}
function snapHtml(r, m) {
  const fs = visibleFeats(m, showMinor); const act = mapPick && mapPick[0] === 'f' ? m.feats[Number(mapPick.slice(1))] : null;
  const list = fs.map((f) => '<div data-pk="f' + f.i + '" class="mfeat' + (('f' + f.i) === mapPick ? ' on' : '') + '"><span class="dot" style="background:' + esc(f.c) + '"></span><span class="mn">' + esc(f.n) + '</span><span class="muted">' + f.s[0][0] + '–' + f.s[f.s.length - 1][1] + '</span></div>').join('');
  const nm = m.feats.filter(isMinor).length;
  return '<div class="mtitle">SnapGene 지도 <span class="chip">' + m.len + ' bp</span></div><div class="mbody"><div class="mcirc" style="flex-basis:440px">' + snapSvg(m, mapPick, showMinor) + '</div><div class="mside"><div class="mbox">' + snapInfo(m, act) + '</div>' +
    (nm ? '<label class="muted" style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="snap-minor"' + (showMinor ? ' checked' : '') + '> 프라이머·결합 자리 ' + nm + '개 보기</label>' : '') +
    '<div class="mlist">' + list + '</div></div></div>';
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
  const r = state.items.find((x) => x.id === state.sel); if (!r) return;
  if (r.meta && r.meta.map) { $('dmap').innerHTML = mapInner(r); return; }
  const g = cfgFromItem(r); if (g) $('dmap').innerHTML = mapInner(r);
});
$('detail').addEventListener('change', async (e) => {
  const r = state.items.find((x) => x.id === state.sel); if (!r) return;
  if (e.target.id === 'snap-minor') { showMinor = e.target.checked; $('dmap').innerHTML = mapInner(r); return; }
  if (e.target.id !== 'snap-file' || !e.target.files[0]) return;
  const file = e.target.files[0]; const msg = $('snap-msg');
  if (file.size > 5 * 1024 * 1024) { msg.textContent = '5 MB보다 커서 올릴 수 없어요.'; return; }
  try {
    msg.textContent = '파일을 읽는 중이에요…';
    const buf = await file.arrayBuffer(); const m = parseDna(buf); const hash = await sha256(buf);
    const safe = file.name.replace(/[^\w.\-]+/g, '_'); const path = r.code + '/' + hash.slice(0, 8) + '_' + safe;
    msg.textContent = '원본을 보관하는 중이에요…'; let kept = true;
    const up = await sb.storage.from('snapgene').upload(path, file, { upsert: true, contentType: 'application/octet-stream' });
    if (up.error) kept = false;
    const meta = { ...(r.meta || {}), map: m, mapFile: { name: file.name, size: file.size, at: new Date().toISOString() } };
    const upd = { meta, file_hash: hash }; if (kept) upd.file_name = path;
    const { error } = await sb.from('inventory_items').update(upd).eq('id', r.id);
    if (error) { msg.textContent = '저장하지 못했어요: ' + error.message; return; }
    mapPick = ''; await loadItems();
    $('snap-msg').textContent = kept ? '올렸어요. 원본은 보관함에, 지도와 요약은 DB에 저장됐어요.' : '지도 요약만 저장했어요. 원본 보관은 실패했어요: ' + up.error.message;
  } catch (err) { msg.textContent = '읽지 못했어요: ' + err.message; }
});
$('detail').addEventListener('click', async (e) => {
  if (!e.target.closest('#snap-dl')) return;
  const r = state.items.find((x) => x.id === state.sel); if (!r || !r.file_name) return;
  const { data, error } = await sb.storage.from('snapgene').createSignedUrl(r.file_name, 60);
  if (error) { $('snap-msg').textContent = '받지 못했어요: ' + error.message; return; }
  const a = document.createElement('a'); a.href = data.signedUrl; a.download = r.file_name.split('/').pop(); document.body.appendChild(a); a.click(); a.remove();
});
$('mods').addEventListener('click', (e) => { if (e.target.closest('[data-go="dd"]')) { go('dd'); return; } const b = e.target.closest('[data-mod]'); if (b) { state.mod = b.dataset.mod; state.sel = null; state.page = 1; mapPick = ''; render(); } });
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
