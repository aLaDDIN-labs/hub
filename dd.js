/* Drug Discovery: 화합물 ID · Project · SMILES 를 넣으면 구조·물성(RDKit, 브라우저)과 ADMET-AI 거미줄 지도를 보여 줘요. */
import { $, esc, icon, sb, state } from './core.js';

const MOL_ICON = 'M12 3l7.5 4.3v8.6L12 20.2l-7.5-4.3V7.3zM12 9.2v5.6M7.4 11.6L12 9.2l4.6 2.4';
export const DD_ICON = MOL_ICON;
const PAGE = 8;
const dd = { items: [], sel: null, q: '', proj: '', page: 1, editing: null, mounted: false };
state.dd = dd.items;

/* ---------- RDKit (저장소에 넣어 둔 파일만 불러와요) ---------- */
let RD = null, rdP = null;
export function getRD() {
  if (RD) return Promise.resolve(RD);
  if (!rdP) rdP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = './RDKit_minimal.js';
    s.onload = () => window.initRDKitModule({ locateFile: () => './RDKit_minimal.wasm' }).then((m) => { RD = m; res(m); }).catch(rej);
    s.onerror = () => rej(new Error('구조 엔진을 불러오지 못했어요'));
    document.head.appendChild(s);
  });
  return rdP;
}
const r1 = (x, n) => (x == null || Number.isNaN(x) ? null : Number(Number(x).toFixed(n == null ? 2 : n)));
export function calc(rd, smi) {
  const m = rd.get_mol(smi); if (!m) return null;
  if (!m.is_valid()) { m.delete(); return null; }
  try {
    const d = JSON.parse(m.get_descriptors());
    const p = { can: m.get_smiles(), mw: r1(d.amw, 2), exact: r1(d.exactmw, 3), logp: r1(d.CrippenClogP, 2), tpsa: r1(d.tpsa, 1), hbd: d.NumHBD, hba: d.NumHBA, rotb: d.NumRotatableBonds, rings: d.NumRings, arom: d.NumAromaticRings, heavy: d.NumHeavyAtoms, fsp3: r1(d.FractionCSP3, 2), mr: r1(d.CrippenMR, 1) };
    p.lip = (p.mw > 500 ? 1 : 0) + (p.logp > 5 ? 1 : 0) + (p.hbd > 5 ? 1 : 0) + (p.hba > 10 ? 1 : 0);
    return p;
  } finally { m.delete(); }
}
export function svgOf(rd, smi, w, h) {
  const m = rd.get_mol(smi); if (!m || !m.is_valid()) { if (m) m.delete(); return ''; }
  try { return m.get_svg_with_highlights(JSON.stringify({ width: w, height: h, clearBackground: false, bondLineWidth: 2, padding: 0.08 })); } finally { m.delete(); }
}

/* ---------- ADMET 거미줄 ---------- */
const CAT = { A: ['흡수', '#6FAF8E'], D: ['분포', '#5AA6B5'], M: ['대사', '#E0A233'], E: ['배설', '#9A86D8'], T: ['독성', '#E0735F'] };
export const AXES = [['HIA_Hou', 'HIA', 'A'], ['Caco2_Wang', 'Caco-2', 'A'], ['Solubility_AqSolDB', '용해도', 'A'], ['Pgp_Broccatelli', 'P-gp', 'A'],
  ['BBB_Martins', 'BBB', 'D'], ['PPBR_AZ', '단백결합', 'D'], ['VDss_Lombardo', 'VDss', 'D'],
  ['CYP3A4_Veith', 'CYP3A4', 'M'], ['CYP2D6_Veith', 'CYP2D6', 'M'], ['CYP2C9_Veith', 'CYP2C9', 'M'], ['Clearance_Hepatocyte_AZ', '청소율', 'M'],
  ['Half_Life_Obach', '반감기', 'E'],
  ['hERG', 'hERG', 'T'], ['AMES', 'AMES', 'T'], ['DILI', 'DILI', 'T'], ['ClinTox', 'ClinTox', 'T'], ['LD50_Zhu', 'LD50', 'T']];
export function radarSvg(ad, active) {
  const CX = 320, CY = 258, R = 175, N = AXES.length; const pts = [], labs = [];
  const ang = (i) => i / N * 2 * Math.PI - Math.PI / 2;
  AXES.forEach((a, i) => {
    const e = ad && ad[a[0]]; const v = e && e[1] != null ? Math.max(0, Math.min(100, e[1])) : null; const an = ang(i);
    const x = CX + R * (v == null ? 0 : v / 100) * Math.cos(an), y = CY + R * (v == null ? 0 : v / 100) * Math.sin(an);
    pts.push([x, y, v]);
    const c = Math.cos(an); const ex = Math.abs(c) < 0.3 && i % 2 ? 18 : 0; const lx = CX + (R + 22 + ex) * Math.cos(an), ly = CY + (R + 22 + ex) * Math.sin(an);
    labs.push('<text data-ax="' + i + '" x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + (c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle') + '" font-size="13" font-weight="' + (active === i ? 700 : 500) + '" fill="' + CAT[a[2]][1] + '" style="cursor:pointer">' + esc(a[1]) + (v == null ? '' : ' <tspan fill="#7D7D69" font-weight="400">' + Math.round(v) + '</tspan>') + '</text>');
  });
  const poly = pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const dots = pts.map((p, i) => (p[2] == null ? '' : '<circle data-ax="' + i + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (active === i ? 7 : 4.5) + '" fill="' + CAT[AXES[i][2]][1] + '" style="cursor:pointer"/>')).join('');
  const rings = [100, 75, 50, 25].map((q, k) => '<circle cx="' + CX + '" cy="' + CY + '" r="' + (R * q / 100) + '" fill="' + (k % 2 ? '#FBF6E8' : '#F1E9D4') + '"/>').join('');
  return '<svg viewBox="0 0 640 530" width="100%" style="max-width:640px;display:block;margin:0 auto" role="img" aria-label="ADMET 거미줄 지도: DrugBank 승인 약물 대비 백분위">' + rings +
    '<text x="' + CX + '" y="' + (CY - R * 0.5 + 4) + '" text-anchor="middle" font-size="10" fill="#B5AE95">50</text><text x="' + CX + '" y="' + (CY - R + 4) + '" text-anchor="middle" font-size="10" fill="#B5AE95">100</text>' +
    '<polygon points="' + poly + '" fill="rgba(245,154,0,.28)" stroke="#F59A00" stroke-width="2" stroke-linejoin="round"/>' + dots + labs.join('') + '</svg>';
}
const fmt = (x) => (x == null ? '-' : Math.abs(x) >= 100 ? Number(x).toFixed(0) : Number(Number(x).toPrecision(3)).toString());

/* ---------- 데이터 ---------- */
export async function loadCompounds() {
  const { data, error } = await sb.from('compounds').select('*').order('compound_id', { ascending: true });
  if (error) { dd.err = error.message; return; }
  dd.items.length = 0; (data || []).forEach((x) => dd.items.push(x)); dd.err = '';
}
const projects = () => [...new Set([...(state.projects || []).map((p) => p.name), ...dd.items.map((i) => i.project)].filter(Boolean))];
function visible() {
  const q = dd.q.trim().toLowerCase();
  return dd.items.filter((i) => (!dd.proj || i.project === dd.proj) && (!q || [i.compound_id, i.project, i.smiles].join(' ').toLowerCase().includes(q)));
}

/* ---------- 화면 ---------- */
function mount() {
  if (dd.mounted) return; dd.mounted = true;
  $('dd-root').innerHTML =
    '<div style="display:flex;flex-direction:column;gap:22px">' +
    '<div class="hero" style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-end;justify-content:space-between"><div style="flex:1 1 480px;min-width:0"><h1>Drug Discovery</h1><p>화합물 ID, Project, SMILES를 넣으면 구조와 물성이 바로 나와요. ADMET-AI 결과 파일을 올리면 거미줄 지도가 그려져요.</p>' +
    '<div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:10px"><button class="btn" type="button" id="dd-add">+ 화합물 추가</button><label class="btn ghost" for="dd-csv" style="height:46px;font-size:14px;display:inline-flex;align-items:center;cursor:pointer">ADMET-AI 결과 올리기 (.csv)</label><input type="file" id="dd-csv" accept=".csv,text/csv" hidden><button class="btn ghost" type="button" id="dd-export" style="height:46px;font-size:14px">ADMET-AI 입력 CSV 받기</button></div></div>' +
    '<div style="flex:0 0 170px;display:flex;flex-direction:column;align-items:center;gap:6px;margin:0 auto"><div style="background:#FFFDF7;border-radius:20px;padding:9px 14px;font-size:13px">구조를 그려 볼까요?</div><img class="mascot" src="./inv.png" alt="" width="150" style="display:block;height:auto"></div></div>' +
    '<div class="inv-top"><aside class="card side" aria-label="Project"><div class="t">Project</div><div id="dd-projs" class="scroll"></div></aside>' +
    '<div class="card listcard"><div class="bar"><h2 id="dd-title" style="display:flex;align-items:center;gap:12px;margin:0;font-family:var(--hf);font-weight:600;font-size:30px"></h2><span class="muted" style="font-size:13px" id="dd-sub"></span><input type="search" id="dd-search" placeholder="ID, Project, SMILES 검색" aria-label="화합물 검색"></div>' +
    '<div class="table"><div class="thead"><span>ID</span><span>SMILES</span><span>Project</span><span>물성</span><span>ADMET</span></div><div id="dd-rows" class="scroll"></div></div>' +
    '<div class="listfoot"><span class="muted" id="dd-note" style="font-size:12px" role="status"></span><div id="dd-pager" class="pager" hidden></div></div></div></div>' +
    '<section class="card" id="dd-detail" aria-label="화합물 상세"></section></div>';
  $('dd-add').addEventListener('click', () => openForm(null));
  $('dd-search').addEventListener('input', (e) => { dd.q = e.target.value; dd.page = 1; render(); });
  $('dd-projs').addEventListener('click', (e) => { const b = e.target.closest('[data-pj]'); if (b) { dd.proj = b.dataset.pj; dd.page = 1; dd.sel = null; render(); } });
  $('dd-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { dd.sel = b.dataset.id; dd.ax = null; render(); } });
  $('dd-pager').addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (b) { dd.page += Number(b.dataset.pg); render(); } });
  $('dd-csv').addEventListener('change', onCsv);
  $('dd-export').addEventListener('click', exportCsv);
  $('dd-detail').addEventListener('click', onDetailClick);
  mountDialog();
}
export async function openDD() {
  mount(); render();
  try { await getRD(); } catch (e) { $('dd-note').textContent = e.message; return; }
  await loadCompounds(); render();
}
function render() {
  const rows = visible(); const all = dd.items;
  const pj = projects();
  $('dd-projs').innerHTML = [['', '전체', all.length]].concat(pj.map((p) => [p, p, all.filter((i) => i.project === p).length])).map((a) =>
    '<button type="button" class="mod' + (dd.proj === a[0] ? ' on' : '') + '" data-pj="' + esc(a[0]) + '"><span class="ico" style="background:#C9B8F0">' + icon(MOL_ICON, 19) + '</span><span class="lbl">' + esc(a[1]) + '</span><span class="cnt">' + a[2] + '</span></button>').join('');
  $('dd-title').innerHTML = '<span class="ico big" style="background:#C9B8F0">' + icon(MOL_ICON, 24) + '</span>' + esc(dd.proj || 'All compounds');
  $('dd-sub').textContent = 'ID · Project · SMILES';
  if (!rows.some((r) => r.id === dd.sel)) dd.sel = rows.length ? rows[0].id : null;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)); dd.page = Math.min(Math.max(1, dd.page), pages);
  const slice = rows.slice((dd.page - 1) * PAGE, dd.page * PAGE);
  $('dd-rows').innerHTML = slice.map((r) => { const p = r.props || {};
    return '<button type="button" class="row' + (r.id === dd.sel ? ' on' : '') + '" data-id="' + r.id + '"><span class="muted">' + esc(r.compound_id) + '</span><span class="nm"><span class="ico sm" style="background:#C9B8F0">' + icon(MOL_ICON, 15) + '</span><span class="tx">' + esc(r.smiles) + '</span></span><span class="tx">' + esc(r.project || '-') + '</span><span class="tx">' + (p.mw ? 'MW ' + p.mw + ' · cLogP ' + p.logp : '-') + '</span><span>' + (r.admet ? '완료' : '<span class="muted">대기</span>') + '</span></button>'; }).join('');
  $('dd-note').textContent = dd.err ? '불러오지 못했어요: ' + dd.err : rows.length ? rows.length + '개 화합물' : '화합물이 없어요. "+ 화합물 추가"로 넣어 보세요.';
  $('dd-pager').hidden = rows.length <= PAGE;
  $('dd-pager').innerHTML = '<button type="button" class="btn ghost" data-pg="-1" ' + (dd.page <= 1 ? 'disabled' : '') + ' aria-label="이전 쪽">◀</button><span>' + dd.page + ' / ' + pages + '</span><button type="button" class="btn ghost" data-pg="1" ' + (dd.page >= pages ? 'disabled' : '') + ' aria-label="다음 쪽">▶</button>';
  renderDetail(rows.find((r) => r.id === dd.sel));
}
function renderDetail(r) {
  const box = $('dd-detail');
  if (!r) { box.innerHTML = '<div class="muted">화합물을 고르면 아래에 구조와 ADMET 지도가 나와요.</div>'; return; }
  const p = r.props || {}; const rd = RD;
  const svg = rd ? svgOf(rd, r.smiles, 340, 260) : '<div class="muted">구조 엔진을 불러오는 중이에요…</div>';
  const tiles = [['MW', p.mw], ['cLogP', p.logp], ['TPSA', p.tpsa], ['HBD', p.hbd], ['HBA', p.hba], ['회전 결합', p.rotb], ['고리', p.rings], ['방향족 고리', p.arom], ['중원자', p.heavy], ['Fsp3', p.fsp3], ['Lipinski 위반', p.lip], ['정확 질량', p.exact]]
    .map((t) => '<div class="ptile"><span>' + t[0] + '</span><b>' + (t[1] == null ? '-' : t[1]) + '</b></div>').join('');
  const info = '<div class="dinfo"><div class="dhead"><span class="ico big" style="background:#C9B8F0">' + icon(MOL_ICON, 26) + '</span><span class="chip">' + esc(r.project || 'Project 없음') + '</span></div><h3>' + esc(r.compound_id) + '</h3>' +
    '<div class="muted" style="word-break:break-all;font-size:12px;line-height:1.5">' + esc(r.smiles) + '</div><div class="ptiles">' + tiles + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost" id="dd-edit">수정</button><button type="button" class="btn ghost" id="dd-copy">SMILES 복사</button>' + (state.isAdmin ? '<button type="button" class="btn ghost" id="dd-del">삭제 (admin)</button>' : '') + '</div><div class="muted" id="dd-msg" style="font-size:12px"></div></div>';
  const st = '<div class="dstr"><div class="mtitle">구조</div><div class="strbox">' + svg + '</div></div>';
  let sp;
  if (r.admet) {
    const act = dd.ax != null ? AXES[dd.ax] : null; const e = act && r.admet[act[0]];
    const hint = act ? '<b>' + esc(act[1]) + '</b> <span class="muted">(' + esc(act[0]) + ' · ' + CAT[act[2]][0] + ')</span><div style="margin-top:3px">예측값 ' + fmt(e && e[0]) + ' · DrugBank 승인 약물 대비 ' + (e && e[1] != null ? Math.round(e[1]) + ' 백분위' : '-') + '</div>' : '바깥쪽일수록 승인 약물 대비 값이 높아요. 독성 축(hERG·AMES·DILI·ClinTox)은 높을수록 불리해요. 점이나 이름을 눌러 보세요.';
    const all = Object.keys(r.admet).map((k) => '<div class="arow"><span class="tx">' + esc(k) + '</span><span>' + fmt(r.admet[k][0]) + '</span><span class="muted">' + (r.admet[k][1] == null ? '-' : Math.round(r.admet[k][1])) + '</span></div>').join('');
    sp = '<div class="dspider"><div class="mtitle">ADMET-AI 거미줄 <span class="chip">DrugBank 백분위</span></div>' + radarSvg(r.admet, dd.ax) +
      '<div class="legend">' + Object.values(CAT).map((c) => '<span><i style="background:' + c[1] + '"></i>' + c[0] + '</span>').join('') + '</div><div class="mbox">' + hint + '</div>' +
      '<details class="adall"><summary>전체 예측값 ' + Object.keys(r.admet).length + '개 보기</summary><div class="ahead"><span>항목</span><span>예측값</span><span>백분위</span></div><div class="alist">' + all + '</div></details></div>';
  } else {
    sp = '<div class="dspider"><div class="mtitle">ADMET-AI 거미줄</div><div class="mbox" style="line-height:1.7">아직 ADMET-AI 결과가 없어요.<br>① 위쪽 <b>ADMET-AI 입력 CSV 받기</b>로 파일을 받고<br>② 랩 서버에서 <code>admet_ai --data_path in.csv --save_path out.csv --smiles_column smiles</code> 를 실행한 뒤<br>③ <b>ADMET-AI 결과 올리기</b>에 out.csv를 올리면 이 자리에 그려져요.</div></div>';
  }
  box.innerHTML = info + st + sp;
}
function onDetailClick(e) {
  const r = dd.items.find((x) => x.id === dd.sel); if (!r) return;
  const ax = e.target.closest('[data-ax]');
  if (ax) { const i = Number(ax.dataset.ax); dd.ax = dd.ax === i ? null : i; renderDetail(r); return; }
  if (e.target.closest('#dd-edit')) openForm(r);
  else if (e.target.closest('#dd-copy')) { navigator.clipboard.writeText(r.smiles).then(() => { $('dd-msg').textContent = 'SMILES를 복사했어요.'; }, () => { $('dd-msg').textContent = '복사하지 못했어요.'; }); }
  else if (e.target.closest('#dd-del')) del(r);
}
async function del(r) {
  if (!confirm('"' + r.compound_id + '" 화합물을 삭제할까요?')) return;
  const { error } = await sb.from('compounds').delete().eq('id', r.id);
  if (error) { $('dd-msg').textContent = '삭제하지 못했어요: ' + error.message; return; }
  await loadCompounds(); render();
}

/* ---------- 추가 · 수정 ---------- */
function mountDialog() {
  const d = document.createElement('dialog'); d.id = 'dd-dialog';
  d.innerHTML = '<form id="dd-form"><h3 id="dd-ftitle">화합물 추가</h3>' +
    '<div id="dd-single"><label>화합물 ID<input name="cid" maxlength="60" placeholder="예: ALD-0001" autocomplete="off"></label>' +
    '<label>Project<input name="project" maxlength="60" list="dd-pjlist" placeholder="예: MGD" autocomplete="off"></label><datalist id="dd-pjlist"></datalist>' +
    '<label>SMILES<textarea name="smiles" rows="3" maxlength="2000" spellcheck="false" placeholder="예: CC(=O)Oc1ccccc1C(=O)O"></textarea></label><div class="strprev" id="dd-prev"></div></div>' +
    '<div id="dd-bulk" hidden><label>여러 개 한꺼번에 (한 줄에 하나: ID, Project, SMILES — 탭이나 쉼표로 구분)<textarea name="bulk" rows="8" spellcheck="false" placeholder="ALD-0001, MGD, CC(=O)Oc1ccccc1C(=O)O"></textarea></label></div>' +
    '<div class="msg" id="dd-fmsg" role="status"></div><div class="actions"><button type="button" class="btn ghost" id="dd-bulkbtn">여러 개 붙여넣기</button><button type="button" class="btn ghost" id="dd-cancel">취소</button><button type="submit" class="btn" style="height:40px;font-size:16px">저장</button></div></form>';
  document.body.appendChild(d);
  const f = $('dd-form');
  f.elements.smiles.addEventListener('input', previewSoon);
  $('dd-cancel').addEventListener('click', () => d.close());
  $('dd-bulkbtn').addEventListener('click', () => { const b = $('dd-bulk').hidden; $('dd-bulk').hidden = !b; $('dd-single').hidden = b; $('dd-bulkbtn').textContent = b ? '하나씩 입력' : '여러 개 붙여넣기'; });
  f.addEventListener('submit', onSubmit);
}
let pt = 0;
function previewSoon() { clearTimeout(pt); pt = setTimeout(async () => {
  const s = $('dd-form').elements.smiles.value.trim(); const box = $('dd-prev');
  if (!s) { box.innerHTML = ''; return; }
  const rd = await getRD(); const p = calc(rd, s);
  box.innerHTML = p ? svgOf(rd, s, 300, 200) + '<div class="muted" style="font-size:12px;text-align:center">MW ' + p.mw + ' · cLogP ' + p.logp + ' · TPSA ' + p.tpsa + '</div>' : '<div class="muted" style="font-size:12px;padding:8px">SMILES를 읽지 못했어요. 다시 확인해 주세요.</div>';
}, 250); }
async function openForm(r) {
  await getRD().catch(() => {});
  dd.editing = r || null; const f = $('dd-form'); f.reset();
  $('dd-pjlist').innerHTML = projects().map((p) => '<option value="' + esc(p) + '">').join('');
  $('dd-ftitle').textContent = r ? '수정 · ' + r.compound_id : '화합물 추가';
  $('dd-single').hidden = false; $('dd-bulk').hidden = true; $('dd-bulkbtn').hidden = !!r; $('dd-bulkbtn').textContent = '여러 개 붙여넣기';
  $('dd-fmsg').textContent = ''; $('dd-prev').innerHTML = '';
  if (r) { f.elements.cid.value = r.compound_id; f.elements.project.value = r.project || ''; f.elements.smiles.value = r.smiles; previewSoon(); }
  $('dd-dialog').showModal();
}
async function onSubmit(e) {
  e.preventDefault(); const f = $('dd-form'); const msg = $('dd-fmsg'); const rd = await getRD();
  if (!$('dd-bulk').hidden) {
    const lines = f.elements.bulk.value.split('\n').map((l) => l.trim()).filter(Boolean); const out = []; const bad = [];
    lines.forEach((l, i) => { const a = (l.includes('\t') ? l.split('\t') : l.split(',')).map((x) => x.trim()); if (a.length < 3 || !a[0] || !a[2]) { bad.push(i + 1); return; } const p = calc(rd, a[2]); if (!p) { bad.push(i + 1); return; } out.push({ compound_id: a[0], project: a[1] || null, smiles: a[2], props: p }); });
    if (bad.length) { msg.textContent = bad.join(', ') + '번째 줄을 읽지 못했어요. "ID, Project, SMILES" 형식인지 확인해 주세요.'; return; }
    if (!out.length) { msg.textContent = '넣을 줄이 없어요.'; return; }
    msg.textContent = out.length + '개 저장하는 중이에요…';
    const { error } = await sb.from('compounds').insert(out);
    if (error) { msg.textContent = '저장하지 못했어요: ' + error.message + (/duplicate|unique/i.test(error.message) ? ' (이미 있는 ID가 있어요)' : ''); return; }
    $('dd-dialog').close(); await loadCompounds(); render(); return;
  }
  const cid = f.elements.cid.value.trim(), project = f.elements.project.value.trim(), smiles = f.elements.smiles.value.trim();
  if (!cid || !smiles) { msg.textContent = '화합물 ID와 SMILES를 적어 주세요.'; return; }
  const p = calc(rd, smiles); if (!p) { msg.textContent = 'SMILES를 읽지 못했어요.'; return; }
  msg.textContent = '저장하는 중이에요…';
  let res;
  if (dd.editing) {
    const upd = { compound_id: cid, project: project || null, smiles, props: p };
    if (smiles !== dd.editing.smiles) upd.admet = null; /* 구조가 바뀌면 이전 ADMET 결과는 무효 */
    res = await sb.from('compounds').update(upd).eq('id', dd.editing.id).select().single();
  } else res = await sb.from('compounds').insert({ compound_id: cid, project: project || null, smiles, props: p }).select().single();
  if (res.error) { msg.textContent = '저장하지 못했어요: ' + res.error.message + (/duplicate|unique/i.test(res.error.message) ? ' (이미 있는 ID예요)' : ''); return; }
  $('dd-dialog').close(); await loadCompounds(); dd.sel = res.data ? res.data.id : dd.sel; dd.page = 1; render();
}

/* ---------- ADMET-AI 입출력 ---------- */
export function parseCsv(text) {
  const rows = []; let r = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || r.length) { r.push(f); rows.push(r); }
  return rows.filter((x) => x.some((y) => y !== ''));
}
function exportCsv() {
  const need = dd.items.filter((i) => !i.admet); const src = need.length ? need : dd.items;
  if (!src.length) { alert('내려받을 화합물이 없어요.'); return; }
  const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
  const csv = 'compound_id,smiles\n' + src.map((i) => q(i.compound_id) + ',' + q(i.smiles)).join('\n') + '\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'admet_ai_input.csv'; document.body.appendChild(a); a.click(); a.remove();
  $('dd-note').textContent = (need.length ? 'ADMET 결과가 없는 ' + need.length + '개' : '전체 ' + src.length + '개') + '를 admet_ai_input.csv로 받았어요.';
}
async function onCsv(e) {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const note = $('dd-note');
  try {
    if (file.size > 20 * 1024 * 1024) throw new Error('파일이 너무 커요 (20 MB 이하).');
    const rows = parseCsv(await file.text()); if (rows.length < 2) throw new Error('내용이 비어 있어요.');
    const head = rows[0].map((h) => h.trim()); const lc = head.map((h) => h.toLowerCase());
    const idc = ['compound_id', 'compound id', 'id', 'name'].map((k) => lc.indexOf(k)).find((i) => i >= 0);
    const smc = lc.indexOf('smiles');
    if ((idc == null || idc < 0) && smc < 0) throw new Error('compound_id 또는 smiles 열이 있어야 해요.');
    const keys = head.filter((h) => head.includes(h + '_drugbank_approved_percentile'));
    if (!keys.length) throw new Error('ADMET-AI 결과 열을 찾지 못했어요. admet_ai로 만든 CSV인지 확인해 주세요.');
    const rd = await getRD(); const byId = new Map(dd.items.map((i) => [i.compound_id.toLowerCase(), i])); const byCan = new Map(dd.items.map((i) => [(i.props && i.props.can) || '', i]));
    const num = (x) => { const v = parseFloat(x); return Number.isFinite(v) ? Number(v.toFixed(4)) : null; };
    const jobs = []; let miss = 0;
    rows.slice(1).forEach((row) => {
      let hit = idc != null && idc >= 0 ? byId.get((row[idc] || '').trim().toLowerCase()) : null;
      if (!hit && smc >= 0) { const m = rd.get_mol((row[smc] || '').trim()); if (m && m.is_valid()) hit = byCan.get(m.get_smiles()); if (m) m.delete(); }
      if (!hit) { miss++; return; }
      const ad = {}; keys.forEach((k) => { ad[k] = [num(row[head.indexOf(k)]), num(row[head.indexOf(k + '_drugbank_approved_percentile')])]; });
      jobs.push([hit.id, ad]);
    });
    note.textContent = jobs.length + '개 저장하는 중이에요…'; let fail = '';
    for (let i = 0; i < jobs.length; i += 10) {
      const rs = await Promise.all(jobs.slice(i, i + 10).map((j) => sb.from('compounds').update({ admet: j[1] }).eq('id', j[0])));
      const bad = rs.find((x) => x.error); if (bad) { fail = bad.error.message; break; }
    }
    await loadCompounds(); render();
    $('dd-note').textContent = fail ? '일부 저장하지 못했어요: ' + fail : jobs.length + '개에 ADMET 결과를 연결했어요.' + (miss ? ' (ID나 SMILES가 맞지 않아 ' + miss + '개는 건너뛰었어요)' : '');
  } catch (err) { note.textContent = '읽지 못했어요: ' + err.message; }
}
