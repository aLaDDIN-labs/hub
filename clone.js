import { $, esc, sb, state } from './core.js';
import { CTAGS, NTAGS, PROTS, VECS, arcsSvg, computeParts, insertLen } from './clonemap.js';
import { UNITS, loadItems, nextCode } from './inventory.js';
import { go } from './nav.js';

/* ---------- 클론 빌더 : 벡터에 태그와 내 서열을 끼워 플라스미드 만들기 ---------- */
const SAMPLE = 'ATGGCTAGCATGACTGGTGGACAGCAAATGGGTCGGGATCTGTACGACGATGACGATAAGGATCGATGGGGATCCGAATTCGAGCTCCGTCGACAAGCTTGCGGCCGC';
const cb = { vec: 0, nt: 'His6', pr: 'TEV', ct: 'none', seq: SAMPLE, gname: 'TARGET-1', pin: '', hov: '', msg: '', drag: '' };
const CARD = 'background:#FFFDF7;border-radius:32px;padding:24px;box-shadow:0 8px 24px rgba(120,95,40,.10)';
const chip = (on) => 'border:none;border-radius:18px;padding:0 15px;height:36px;font-size:13px;background:' + (on ? '#214132' : '#F1E9D4') + ';color:' + (on ? '#FFFDF7' : '#214132') + ';';
const inCtags = (k) => CTAGS.some((x) => x.k === k);

function model() {
  const ins = insertLen(cb.seq);
  const r = computeParts({ vec: cb.vec, nt: cb.nt, pr: cb.pr, ct: cb.ct, gname: cb.gname, insN: ins.n, kind: ins.kind });
  const tagBits = [];
  if (r.nt.k !== 'none') tagBits.push(r.nt.label + (r.pr.k !== 'none' ? '-' + r.pr.k : ''));
  if (r.ct.k !== 'none') tagBits.push(r.ct.label + ' (C)');
  r.ins = ins;
  r.tagTxt = tagBits.length ? tagBits.join(' · ') : '태그 없음';
  r.plasmidName = r.vec.name.replace('(+)', '') + '-' + (r.nt.k !== 'none' ? r.nt.label + (r.pr.k !== 'none' ? '-' + r.pr.k + '-' : '-') : '') + (cb.gname || 'insert') + (r.ct.k !== 'none' ? '-' + r.ct.label : '');
  return r;
}
function checks(r) {
  const out = []; const ins = r.ins;
  if (ins.kind === 'none') return [['!', '#C7761A', '서열을 넣어 주세요.']];
  const orf = r.nt.len + r.pr.len + ins.n + r.ct.len;
  out.push(orf % 3 === 0 ? ['✓', '#3E8E5A', '태그와 내 서열이 같은 읽기틀로 이어져요. (' + orf + ' bp)'] : ['!', '#C7761A', '이어 붙인 길이가 3의 배수가 아니에요. 읽기틀이 어긋날 수 있어요.']);
  if (ins.kind === '단백질') out.push(['i', '#7D7D69', '단백질 서열이라 대장균 코돈으로 바꿔 넣어요. 길이는 대략값이에요.']);
  const t = (cb.seq || '').replace(/\s/g, '').toUpperCase();
  if (ins.kind === 'DNA' && !/(TAA|TAG|TGA)$/.test(t) && r.ct.k === 'none') out.push(['!', '#C7761A', '끝에 종결 코돈이 없어요.']);
  if (ins.kind === 'DNA' && /GGATCC|GAATTC|CATATG|CTCGAG/.test(t)) out.push(['i', '#7D7D69', '서열 안에 BamHI, EcoRI, NdeI, XhoI 자리가 있어요.']);
  return out;
}
function applyDrop(zone, p) {
  const m = /^([TPF]):(.+)$/.exec(p || ''); if (!m) return;
  const t = m[1], k = m[2]; const done = (o, msg) => { Object.assign(cb, o, { pin: '', msg: msg || '' }); renderAll(); };
  if (t === 'T' && k !== 'none') {
    if (zone === 'N') done({ nt: k, pr: cb.pr === 'none' ? 'TEV' : cb.pr }, k + ' 을(를) N-말단에 놓았어요.');
    else if (zone === 'C') { if (inCtags(k)) done({ ct: k }, k + ' 을(를) C-말단에 놓았어요.'); else { cb.msg = k + ' 은(는) N-말단에서만 써요.'; renderPreview(); } }
  } else if (t === 'P') {
    if (zone === 'OUT') return;
    if (cb.nt === 'none') { cb.msg = 'N-말단 태그를 먼저 놓아 주세요.'; renderPreview(); } else done({ pr: k }, k + ' 절단 자리로 바꿨어요.');
  } else if (t === 'F') {
    const cur = k === 'N' ? cb.nt : cb.ct;
    if (zone === 'OUT') done(k === 'N' ? { nt: 'none', pr: 'none' } : { ct: 'none' }, cur + ' 태그를 뺐어요.');
    else if (zone !== k) {
      if (zone === 'C') { if (inCtags(cur)) done({ ct: cur, nt: 'none', pr: 'none' }, cur + ' 을(를) C-말단으로 옮겼어요.'); else { cb.msg = cur + ' 은(는) N-말단에서만 써요.'; renderPreview(); } }
      else done({ nt: cur, pr: cb.pr === 'none' ? 'TEV' : cb.pr, ct: 'none' }, cur + ' 을(를) N-말단으로 옮겼어요.');
    }
  }
}
const drg = (p, label, on, extra) => '<button type="button" draggable="true" data-drag="' + p + '" data-pick="' + p + '" aria-pressed="' + on + '" style="' + chip(on) + (extra || '') + '">' + esc(label) + '</button>';
function leftHtml() {
  const r = model();
  const vecs = VECS.map((v, i) => { const on = i === cb.vec; return '<button type="button" data-vec="' + i + '" aria-pressed="' + on + '" style="text-align:left;border:none;border-radius:22px;padding:14px 16px;color:#214132;font-family:inherit;background:' + (on ? '#FFE9C7' : '#F6F0DE') + ';box-shadow:' + (on ? '0 6px 14px rgba(245,154,0,.22)' : 'none') + '"><div style="font-weight:700;font-size:14px">' + esc(v.name) + '</div><div style="font-size:12px;color:#7D7D69;margin-top:2px">' + v.size + ' bp · ' + v.res + ' · ' + v.prom + '</div><div style="font-size:12px;margin-top:4px">' + esc(v.note) + '</div></button>'; }).join('');
  const sec = (n, title, body) => '<div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:center;gap:10px"><span style="width:28px;height:28px;border-radius:14px;background:#214132;color:#FFFDF7;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px">' + n + '</span><span style="font-family:var(--hf);font-weight:600;font-size:20px">' + title + '</span></div>' + body + '</div>';
  const lab = (t) => '<div style="font-size:13px;font-weight:700;color:#7D7D69;margin-bottom:8px">' + t + '</div>';
  return '<div style="' + CARD + ';display:flex;flex-direction:column;gap:22px">' +
    sec(1, '벡터 고르기', '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">' + vecs + '</div>') +
    sec(2, '태그와 내 서열', '<div>' + lab('N-말단 태그') + '<div role="group" style="display:flex;flex-wrap:wrap;gap:6px">' + NTAGS.map((t) => drg('T:' + t.k, t.label, t.k === cb.nt)).join('') + '</div></div>' +
      '<div>' + lab('절단 자리 (태그 제거용)') + '<div role="group" style="display:flex;flex-wrap:wrap;gap:6px">' + PROTS.map((t) => drg('P:' + t.k, t.label, t.k === r.pr.k, cb.nt === 'none' && t.k !== 'none' ? 'opacity:.45;' : '')).join('') + '</div></div>' +
      '<div><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:8px"><label for="cb-name" style="font-size:13px;font-weight:700;color:#7D7D69">내 서열</label><input id="cb-name" type="text" value="' + esc(cb.gname) + '" aria-label="삽입 서열 이름" style="width:200px;height:38px;border-radius:19px;border:none;background:#F1E9D4;padding:0 14px;font-size:13px"></div>' +
      '<textarea id="cb-seq" aria-label="삽입 서열" spellcheck="false" style="width:100%;height:120px;box-sizing:border-box;border-radius:20px;border:none;background:#F6F0DE;padding:14px 16px;font-family:inherit;font-size:13px;letter-spacing:1px;line-height:1.6;color:#214132;resize:vertical">' + esc(cb.seq) + '</textarea>' +
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:12px;color:#7D7D69"><span>DNA(ACGT) 또는 단백질 서열을 붙여 넣어요</span><span id="cb-seqinfo"></span></div></div>' +
      '<div>' + lab('C-말단 태그') + '<div role="group" style="display:flex;flex-wrap:wrap;gap:6px">' + CTAGS.map((t) => drg('T:' + t.k, t.label, t.k === cb.ct)).join('') + '</div></div>') + '</div>';
}
function previewHtml() {
  const r = model(); const act = cb.hov || cb.pin; const ap = r.parts.find((p) => p.key === act);
  const zone = (z, label) => '<div data-zone="' + z + '" style="border-radius:16px;height:150px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:11px;line-height:1.4;color:#7D7D69;text-align:center;background:#FFFDF7;box-shadow:0 4px 12px rgba(120,95,40,.08)"><span style="font-size:20px;font-weight:600;color:#214132">' + z + '</span>' + label + '</div>';
  const feats = r.parts.map((p) => { const tag = !!p.side; return '<div ' + (tag ? 'draggable="true" data-drag="F:' + p.side + '" ' : '') + 'data-pk="' + p.key + '" style="display:flex;align-items:center;gap:10px;padding:8px;border-top:1px solid #F1E9D4;font-size:13px;border-radius:10px;cursor:' + (tag ? 'grab' : 'pointer') + ';background:' + (p.key === act ? '#F6F0DE' : 'transparent') + '"><span style="width:12px;height:12px;border-radius:6px;background:' + p.color + ';flex:none"></span><span style="flex:1;min-width:0">' + esc(p.name) + '</span><span style="color:#7D7D69;font-size:12px">' + (p.len ? p.start + '–' + p.end : '–') + '</span><span style="color:#A9A38C;font-size:12px;width:12px">' + (tag ? '⠿' : '') + '</span></div>'; }).join('');
  const info = ap ? '<div style="display:flex;align-items:center;gap:8px"><span style="width:14px;height:14px;border-radius:7px;background:' + ap.color + '"></span><span style="font-family:var(--hf);font-weight:600;font-size:17px;word-break:break-all">' + esc(ap.name) + '</span><span style="margin-left:auto;font-size:12px;color:#7D7D69">' + ap.len + ' bp · ' + ap.start + '–' + ap.end + '</span></div><div style="font-size:13px;line-height:1.55">' + esc(ap.desc) + '</div><div style="font-size:12px;color:#7D7D69">' + (ap.side ? '끌어서 ' + (ap.side === 'N' ? 'C' : 'N') + '-말단으로 옮기거나 빼기 칸에 놓을 수 있어요.' : ap.type) + '</div>' + (ap.side ? '<button type="button" data-rm="' + ap.side + '" style="align-self:flex-start;height:32px;border-radius:16px;border:none;background:#F1E9D4;color:#214132;font-size:12px;padding:0 14px">이 태그 빼기</button>' : '')
    : '<div style="font-family:var(--hf);font-weight:600;font-size:17px">조각을 눌러 보세요</div><div style="font-size:13px;line-height:1.55">지도의 색 조각이나 아래 구성 요소에 마우스를 올리면 설명이 나와요. 눌러 두면 고정돼요.</div><div style="font-size:12px;color:#7D7D69">태그는 끌어서 N, C 칸에 놓을 수 있어요.</div>';
  const ck = checks(r).map((c) => '<div style="display:flex;gap:8px;font-size:13px;line-height:1.5"><span style="flex:none;font-weight:700;color:' + c[1] + '">' + c[0] + '</span><span>' + esc(c[2]) + '</span></div>').join('');
  return '<div style="' + CARD + ';display:flex;flex-direction:column;gap:16px">' +
    '<div style="display:flex;align-items:center;gap:10px"><span style="width:30px;height:30px;border-radius:15px;background:#214132;color:#FFFDF7;display:flex;align-items:center;justify-content:center;font-weight:700">3</span><span style="font-family:var(--hf);font-weight:600;font-size:21px">만들어진 플라스미드</span></div>' +
    '<div><h3 style="margin:0;font-family:var(--hf);font-weight:600;font-size:24px;line-height:1.25;word-break:break-all">' + esc(r.plasmidName) + '</h3><div style="font-size:13px;color:#7D7D69;margin-top:4px">' + r.total + ' bp · ' + r.vec.res + ' · ' + r.vec.prom + '</div></div>' +
    '<div style="background:#F6F0DE;border-radius:24px;padding:12px;display:flex;flex-direction:column;gap:8px"><div style="display:grid;grid-template-columns:74px 1fr 74px;gap:8px;align-items:center">' + zone('N', '태그를<br>끌어 놓기') + '<div id="cb-map">' + arcsSvg(r, act) + '</div>' + zone('C', '태그를<br>끌어 놓기') + '</div>' +
    '<div data-zone="OUT" style="border-radius:16px;height:34px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#7D7D69;background:#FFFDF7;box-shadow:0 4px 12px rgba(120,95,40,.08)">태그를 끌어서 여기에 놓으면 빠져요</div><div role="status" style="font-size:12px;color:#59594B;min-height:16px;text-align:center">' + esc(cb.msg) + '</div></div>' +
    '<div role="status" style="background:#FBF8EE;border-radius:20px;padding:14px 16px;min-height:110px;display:flex;flex-direction:column;gap:6px">' + info + '</div>' +
    '<div><div style="font-family:var(--hf);font-weight:600;font-size:16px;margin-bottom:6px">구성 요소 <span style="font-family:inherit;font-weight:400;font-size:12px;color:#7D7D69">눌러서 설명, 태그는 끌어서 옮겨요</span></div>' + feats + '</div>' +
    '<div style="background:#F6F0DE;border-radius:20px;padding:12px 14px;display:flex;flex-direction:column;gap:6px">' + ck + '</div>' +
    '<div style="display:flex;flex-direction:column;gap:8px"><button type="button" id="cb-export" class="btn ghost" style="height:46px;border-radius:23px;font-weight:700">구성 요약 내려받기 (.txt)</button><div style="font-size:12px;color:#7D7D69;line-height:1.5">.dna / GenBank 파일은 벡터 전체 서열이 필요해서 NAS 연동 뒤에 열려요 (준비 중).</div></div>' +
    '<div style="background:#FFE9C7;border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:12px"><div style="font-family:var(--hf);font-weight:600;font-size:17px">Clone stock에 넣기</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#7D7D69">담당<input id="cb-owner" type="text" value="' + esc(state.name || '') + '" style="height:38px;border-radius:19px;border:none;padding:0 14px;font-size:13px"></label>' +
    '<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#7D7D69">보관 장비<select id="cb-unit" style="height:38px;border-radius:19px;border:none;padding:0 14px;font-size:13px;background:#FFFDF7;color:#214132"><option value="">(선택 안 함)</option>' + UNITS.map((u) => '<option value="' + u[0] + '">' + u[0] + ' (' + u[1] + ')</option>').join('') + '</select></label><label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#7D7D69">랙 / 선반<input id="cb-slot" type="text" placeholder="예: DF-1 · 2번 랙" style="height:38px;border-radius:19px;border:none;padding:0 14px;font-size:13px"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#7D7D69">샘플 박스 이름<input id="cb-box" type="text" placeholder="예: Sample box 3" style="height:38px;border-radius:19px;border:none;padding:0 14px;font-size:13px"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#7D7D69">박스 안 칸<input id="cb-loc" type="text" placeholder="예: B4" style="height:38px;border-radius:19px;border:none;padding:0 14px;font-size:13px"></label></div>' +
    '<div style="font-size:12px;color:#59594B">벡터 / 태그: ' + esc(r.vec.name.replace('(+)', '') + ' · ' + r.tagTxt) + '</div>' +
    '<button type="button" id="cb-add" class="btn" style="height:48px;font-size:18px">인벤토리에 넣기</button><div id="cb-addmsg" role="status" style="font-size:13px;min-height:18px"></div></div></div>';
}
export function openClone() {
  const root = $('clone-root');
  if (!root.dataset.built) {
    root.dataset.built = '1';
    root.innerHTML = '<div class="hero" style="margin-bottom:6px;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px"><div style="flex:1 1 480px;min-width:0"><h1>클론 빌더</h1><p>랩 템플릿 벡터에 태그와 내 서열을 골라 끼우면 플라스미드가 만들어져요. 만든 뒤 바로 Clone stock에 넣을 수 있어요.</p><div style="margin-top:14px"><button type="button" class="btn ghost" id="cb-back">← 인벤토리</button></div></div><div style="flex:0 0 170px;display:flex;flex-direction:column;align-items:center;gap:6px;margin:0 auto"><div style="background:#FFFDF7;border-radius:20px;padding:9px 14px;font-size:13px">벡터를 골라 볼까요?</div><img class="mascot" src="./inv.png" alt="" width="150" style="display:block;height:auto"></div></div><div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start"><div id="cb-left" style="flex:1 1 520px;min-width:0"></div><div id="cb-right" style="flex:1 1 440px;max-width:560px;min-width:0"></div></div>';
    bind(root);
  }
  renderAll();
}
function renderAll() { $('cb-left').innerHTML = leftHtml(); renderPreview(); seqInfo(); }
function renderPreview() { const ids = ['cb-owner', 'cb-unit', 'cb-slot', 'cb-box', 'cb-loc']; const keep = ids.map((i) => ($(i) ? $(i).value : null)); $('cb-right').innerHTML = previewHtml(); ids.forEach((i, k) => { if (keep[k] !== null && $(i)) $(i).value = keep[k]; }); }
function seqInfo() { const e = $('cb-seqinfo'); if (e) { const i = insertLen(cb.seq); e.textContent = i.kind === 'none' ? '비어 있어요' : i.kind + ' · 약 ' + i.n + ' bp'; } }
function bind(root) {
  root.addEventListener('click', async (e) => {
    if (e.target.closest('#cb-back')) return go('app');
    const v = e.target.closest('[data-vec]'); if (v) { Object.assign(cb, { vec: Number(v.dataset.vec), pin: '', hov: '', msg: '' }); return renderAll(); }
    const pk = e.target.closest('[data-pick]');
    if (pk && !e.target.closest('#cb-right [data-pk]')) {
      const [t, k] = pk.dataset.pick.split(':'); const patch = { pin: '', hov: '', msg: '' };
      if (t === 'P') { if (cb.nt === 'none') return; patch.pr = k; }
      else { const inC = pk.closest('[role=group]') === [...root.querySelectorAll('#cb-left [role=group]')][2]; if (inC) patch.ct = k; else { patch.nt = k; if (k === 'none') patch.pr = 'none'; else if (cb.pr === 'none') patch.pr = 'TEV'; } }
      Object.assign(cb, patch); return renderAll();
    }
    const rm = e.target.closest('[data-rm]'); if (rm) return applyDrop('OUT', 'F:' + rm.dataset.rm);
    const part = e.target.closest('[data-pk]'); if (part) { cb.pin = cb.pin === part.dataset.pk ? '' : part.dataset.pk; return renderPreview(); }
    if (e.target.closest('#cb-export')) return exportTxt();
    if (e.target.closest('#cb-add')) return addToStock();
  });
  root.addEventListener('mouseover', (e) => { const p = e.target.closest('#cb-right [data-pk]'); const k = p ? p.dataset.pk : ''; if (k !== cb.hov) { cb.hov = k; renderPreviewKeep(); } });
  root.addEventListener('input', (e) => {
    if (e.target.id === 'cb-seq') { cb.seq = e.target.value; seqInfo(); renderPreviewKeep(); }
    if (e.target.id === 'cb-name') { cb.gname = e.target.value; renderPreviewKeep(); }
  });
  root.addEventListener('dragstart', (e) => { const d = e.target.closest('[data-drag]'); if (d) { cb.drag = d.dataset.drag; try { e.dataTransfer.setData('text/plain', cb.drag); e.dataTransfer.effectAllowed = 'move'; } catch (x) { /* 무시 */ } } });
  root.addEventListener('dragover', (e) => { if (e.target.closest('[data-zone]')) e.preventDefault(); });
  root.addEventListener('drop', (e) => { const z = e.target.closest('[data-zone]'); if (!z) return; e.preventDefault(); const p = cb.drag || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : ''); cb.drag = ''; applyDrop(z.dataset.zone, p); });
}
function renderPreviewKeep() { const a = document.activeElement; const id = a && a.id; renderPreview(); if (id && $(id)) $(id).focus(); }
function exportTxt() {
  const r = model();
  const lines = ['aLaDDIN Hub 클론 빌더 구성 요약', r.plasmidName, r.total + ' bp · ' + r.vec.name + ' (' + r.vec.res + ', ' + r.vec.prom + ')', ''];
  r.parts.forEach((p) => lines.push(p.name.padEnd(28) + (p.len ? p.start + '..' + p.end : '-') + '\t' + p.len + ' bp'));
  lines.push('', '삽입 서열 (' + (cb.gname || 'insert') + ')', (cb.seq || '').replace(/\s/g, ''));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' })); a.download = r.plasmidName + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function addToStock() {
  const r = model(); const msg = $('cb-addmsg');
  if (r.ins.kind === 'none') { msg.textContent = '내 서열을 먼저 넣어 주세요.'; return; }
  msg.textContent = '저장하는 중이에요…';
  const code = nextCode('clone');
  const row = { module: 'clone', code, name: r.plasmidName, detail: r.vec.name.replace('(+)', '') + ' · ' + r.tagTxt, location: $('cb-loc').value.trim(), storage_unit: $('cb-unit').value || null, storage_slot: $('cb-slot').value.trim() || null, box_name: $('cb-box').value.trim() || null, owner_name: $('cb-owner').value.trim(),
    notes: '클론 빌더로 만듦 · 삽입 ' + r.ins.kind + ' 약 ' + r.ins.n + ' bp · 전체 ' + r.total + ' bp',
    meta: { builder: { vec: cb.vec, nt: cb.nt, pr: r.pr.k, ct: cb.ct, gname: cb.gname, insN: r.ins.n, kind: r.ins.kind, total: r.total }, seq: (cb.seq || '').replace(/\s/g, '').slice(0, 20000) } };
  const { data, error } = await sb.from('inventory_items').insert(row).select().single();
  if (error) { msg.textContent = '저장하지 못했어요: ' + error.message; return; }
  state.mod = 'clone'; state.sel = data.id; state.q = ''; state.page = 1;
  await loadItems();
  msg.textContent = code + ' 로 Clone stock에 넣었어요. 인벤토리에서 벡터맵을 볼 수 있어요.';
}
