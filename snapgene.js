/* SnapGene .dna 읽기 + 실제 피처 원형 지도. 서열 자체는 DB에 저장하지 않고 요약(피처·절단 자리)만 만들어요. */
const ENZ = [['BamHI','GGATCC',1],['EcoRI','GAATTC',1],['XhoI','CTCGAG',1],['NdeI','CATATG',2],['HindIII','AAGCTT',1],['NotI','GCGGCCGC',2],['SalI','GTCGAC',1],['KpnI','GGTACC',5],['SacI','GAGCTC',5],['NcoI','CCATGG',1],['XbaI','TCTAGA',1],['SpeI','ACTAGT',1],['PstI','CTGCAG',5],['SmaI','CCCGGG',3],['NheI','GCTAGC',1],['MluI','ACGCGT',1],['SgfI','GCGATCGC',5],['BglII','AGATCT',1],['EcoRV','GATATC',3],['ClaI','ATCGAT',2],['NsiI','ATGCAT',5],['AgeI','ACCGGT',1],['AscI','GGCGCGCC',2],['PacI','TTAATTAA',5],['ApaI','GGGCCC',5],['SphI','GCATGC',5],['AvrII','CCTAGG',1],['BstBI','TTCGAA',2],['PmeI','GTTTAAAC',4],['SwaI','ATTTAAAT',4],['FseI','GGCCGGCC',6],['BsrGI','TGTACA',1],['BspEI','TCCGGA',1],['NruI','TCGCGA',3],['StuI','AGGCCT',3],['ScaI','AGTACT',3],['SnaBI','TACGTA',3],['BclI','TGATCA',1],['HpaI','GTTAAC',3]];
const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const xml = (s) => new DOMParser().parseFromString(s, 'text/xml');
export function uniqueCutters(seq, circ) {
  const n = seq.length; const ext = circ ? seq + seq.slice(0, 12) : seq; const out = [];
  ENZ.forEach(([name, site, cut]) => {
    let c = 0, at = -1, i = -1;
    while ((i = ext.indexOf(site, i + 1)) >= 0) { if (i < n) { c++; at = i; } if (c > 1) break; }
    if (c === 1) out.push([name, ((at + cut) % n) + 1]);
  });
  return out.sort((a, b) => a[1] - b[1]);
}
const fixColor = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return '#999999'; const v = parseInt(m[1], 16); return ((v >> 16) > 232 && ((v >> 8) & 255) > 232 && (v & 255) > 232) ? '#BDB58E' : '#' + m[1].toLowerCase(); };
export function parseDna(buf) {
  const dv = new DataView(buf); const u8 = new Uint8Array(buf); let p = 0; const pk = {};
  if (u8.length < 20 || u8[0] !== 9) throw new Error('SnapGene .dna 파일이 아니에요.');
  while (p + 5 <= u8.length) {
    const t = u8[p]; const len = dv.getUint32(p + 1, false); const a = p + 5; const b = a + len;
    if (b > u8.length) break;
    if (!(t in pk)) pk[t] = u8.subarray(a, b);
    p = b;
  }
  if (!pk[0]) throw new Error('서열 정보를 찾지 못했어요.');
  const dec = (x) => new TextDecoder('utf-8').decode(x);
  const flags = pk[0][0]; const seq = dec(pk[0].subarray(1)).toUpperCase(); const circ = !!(flags & 1);
  const feats = [];
  if (pk[10]) {
    xml(dec(pk[10])).querySelectorAll('Feature').forEach((f) => {
      const segs = [...f.querySelectorAll('Segment')].map((s) => (s.getAttribute('range') || '').split('-').map(Number)).filter((r) => r.length === 2 && r[0] > 0 && r[1] > 0);
      if (!segs.length) return;
      const seg0 = f.querySelector('Segment'); let note = '';
      f.querySelectorAll('Q').forEach((q) => { if (!note && q.getAttribute('name') === 'note') { const v = q.querySelector('V'); note = strip(v && v.getAttribute('text')); } });
      feats.push({ n: f.getAttribute('name') || '(이름 없음)', t: f.getAttribute('type') || '', d: Number(f.getAttribute('directionality')) || 0, s: segs, c: fixColor(seg0 && seg0.getAttribute('color')), note: note.slice(0, 200) });
    });
  }
  const primers = [];
  if (pk[5]) xml(dec(pk[5])).querySelectorAll('Primer').forEach((q) => { const b = q.querySelector('BindingSite'); primers.push({ n: q.getAttribute('name') || '', loc: b ? b.getAttribute('location') || '' : '', st: b ? b.getAttribute('boundStrand') || '' : '' }); });
  let desc = '';
  if (pk[6]) { const m = /<Description>([\s\S]*?)<\/Description>/.exec(dec(pk[6])); if (m) desc = strip(m[1]).slice(0, 300); }
  return { len: seq.length, circ, feats, primers: primers.slice(0, 40), cut: uniqueCutters(seq, circ), desc };
}
export async function sha256(buf) { const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }

/* ---------- 지도 ---------- */
const BIND = /primer_bind|protein_bind|misc_binding|misc_feature|source|rep_origin_x/;
export const isMinor = (f) => /primer_bind|protein_bind|misc_binding/.test(f.t);
const E = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function visibleFeats(m, showMinor) {
  return m.feats.map((f, i) => ({ ...f, i })).filter((f) => f.t !== 'source' && (showMinor || !isMinor(f)));
}
function spread(items, gap, key) { // 각도 겹침 완화
  const a = items.slice().sort((x, y) => x[key] - y[key]);
  for (let k = 1; k < a.length; k++) if (a[k][key] - a[k - 1][key] < gap) a[k][key] = a[k - 1][key] + gap;
  return a;
}
export function snapSvg(m, active, showMinor) {
  const CX = 320, CY = 215, R = 140, L = m.len; const ang = (pos) => (pos - 0.5) / L * 2 * Math.PI - Math.PI / 2;
  const pt = (a, r) => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  const fs = visibleFeats(m, showMinor); let arcs = '', labs = [];
  fs.forEach((f) => {
    f.s.forEach((sg, si) => {
      let a0 = ang(sg[0]) - 0.5 / L * 2 * Math.PI, a1 = ang(sg[1]) + 0.5 / L * 2 * Math.PI; if (sg[1] < sg[0]) a1 += 2 * Math.PI;
      const minor = isMinor(f); const r = minor ? R - 14 : R; const w = minor ? 7 : 16; const on = ('f' + f.i) === active;
      const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); const large = (a1 - a0) > Math.PI ? 1 : 0;
      arcs += '<path data-pk="f' + f.i + '" d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="' + E(f.c) + '" stroke-width="' + (on ? w + 6 : w) + '" style="cursor:pointer"/>';
      if (si === 0 && !minor) labs.push({ i: f.i, a: (a0 + a1) / 2, n: f.n, c: f.c });
      if (!minor && f.d && si === f.s.length - 1 && f.d === 1 || (!minor && f.d === 2 && si === 0) || (!minor && f.d === 3)) {
        const fwd = f.d !== 2; const ae = fwd ? a1 : a0; const dir = fwd ? 1 : -1; const [tx, ty] = pt(ae + dir * 0.07, r); const [bx, by] = pt(ae, r + w / 2 + 3); const [cx, cy] = pt(ae, r - w / 2 - 3);
        arcs += '<polygon data-pk="f' + f.i + '" points="' + bx.toFixed(1) + ',' + by.toFixed(1) + ' ' + tx.toFixed(1) + ',' + ty.toFixed(1) + ' ' + cx.toFixed(1) + ',' + cy.toFixed(1) + '" fill="' + E(f.c) + '" style="cursor:pointer"/>';
      }
    });
  });
  // 바깥 라벨: 위쪽(오른쪽 절반/왼쪽 절반)으로 나눠 겹침 완화
  labs = labs.map((l) => ({ ...l, a: ((l.a + Math.PI / 2) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) })).sort((x, y) => x.a - y.a);
  const big = labs.slice(0, 40); let lab = '';
  [big.filter((l) => l.a < Math.PI), big.filter((l) => l.a >= Math.PI)].forEach((side, si) => {
    const sp = spread(side, 0.13, 'a'); sp.forEach((l) => {
      const a = l.a - Math.PI / 2; const [x1, y1] = pt(a, R + 11); const [x2, y2] = pt(a, R + 26); const right = si === 0; const tx = x2 + (right ? 4 : -4);
      lab += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#B5AE95" stroke-width="1"/><text data-pk="f' + l.i + '" x="' + tx.toFixed(1) + '" y="' + (y2 + 4).toFixed(1) + '" text-anchor="' + (right ? 'start' : 'end') + '" font-size="13" fill="#214132" style="cursor:pointer">' + E(l.n.length > 18 ? l.n.slice(0, 17) + '…' : l.n) + '</text>';
    });
  });
  // 안쪽: 한 번만 자르는 효소
  let cuts = m.cut.map((c) => ({ n: c[0], pos: c[1], a: ((ang(c[1]) + Math.PI / 2) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) }));
  if (cuts.length > 10) cuts = cuts.filter((_, k) => k % Math.ceil(cuts.length / 10) === 0);
  let cl = '';
  cuts.forEach((c) => { const a = c.a - Math.PI / 2; const [x1, y1] = pt(a, R - 10); const [x2, y2] = pt(a, R - 24); const [tx, ty] = pt(a, R - 38); cl += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#7D7D69" stroke-width="1"/><text x="' + tx.toFixed(1) + '" y="' + (ty + 3).toFixed(1) + '" text-anchor="middle" font-size="11" fill="#7D7D69">' + c.n + '</text>'; });
  return '<svg viewBox="0 0 640 430" width="100%" style="max-width:560px;display:block;margin:0 auto" role="img" aria-label="플라스미드 원형 지도">' +
    '<circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="none" stroke="#F6F0DE" stroke-width="16"/>' + arcs + lab + cl +
    '<text x="' + CX + '" y="' + (CY - 4) + '" text-anchor="middle" font-size="14" font-weight="600" fill="#214132" style="pointer-events:none">' + (m.circ ? '원형' : '선형') + '</text>' +
    '<text x="' + CX + '" y="' + (CY + 14) + '" text-anchor="middle" font-size="12" fill="#7D7D69" style="pointer-events:none">' + L + ' bp</text></svg>';
}
export function snapInfo(m, f) {
  if (!f) return '지도의 색 조각이나 아래 목록을 눌러 보세요.';
  const r = f.s.map((s) => s[0] + '–' + s[1]).join(', '); const ln = f.s.reduce((a, s) => a + (s[1] >= s[0] ? s[1] - s[0] + 1 : m.len - s[0] + 1 + s[1]), 0);
  return '<b>' + E(f.n) + '</b> · ' + E(f.t) + ' · ' + ln + ' bp<div class="muted" style="margin-top:2px">' + r + (f.d === 1 ? ' · 정방향 →' : f.d === 2 ? ' · 역방향 ←' : '') + '</div>' + (f.note ? '<div style="margin-top:4px">' + E(f.note) + '</div>' : '');
}
