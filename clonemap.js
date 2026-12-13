/* 클론 빌더와 인벤토리 상세가 같이 쓰는 벡터 데이터와 원형 지도 */
export const VECS = [
  { id: 'VT-01', name: 'pET28a(+)', size: 5369, res: 'KanR', prom: 'T7', note: 'His-tag 발현 기본 벡터' },
  { id: 'VT-02', name: 'pET-SUMO', size: 5643, res: 'KanR', prom: 'T7', note: 'SUMO 융합 정제용' },
  { id: 'VT-03', name: 'pGEX-6P-1', size: 4984, res: 'AmpR', prom: 'tac', note: 'GST 융합, 3C 절단' },
  { id: 'VT-04', name: 'pcDNA3.1', size: 5428, res: 'AmpR', prom: 'CMV', note: '포유류 세포 발현' },
  { id: 'VT-05', name: 'pLKO.1', size: 7052, res: 'AmpR', prom: 'U6', note: 'shRNA 렌티바이러스' }
];
const TAGLEN = { His6: 18, EGFP: 720, SUMO: 306, TRX: 327, MBP: 1131, GST: 654, FLAG: 24, HA: 27 };
export const NTAGS = ['none', 'His6', 'EGFP', 'SUMO', 'TRX', 'MBP', 'GST', 'FLAG', 'HA'].map((k) => ({ k, label: k === 'none' ? '없음' : k, len: TAGLEN[k] || 0, color: k === 'none' ? '#E3DCFF' : k === 'EGFP' ? '#7FD6CB' : '#A9B8FF' }));
export const CTAGS = ['none', 'His6', 'EGFP', 'FLAG', 'HA'].map((k) => ({ k, label: k === 'none' ? '없음' : k, len: TAGLEN[k] || 0, color: k === 'none' ? '#E3DCFF' : k === 'EGFP' ? '#7FD6CB' : '#B5D17F' }));
export const PROTS = [{ k: 'none', label: '없음', len: 0 }, { k: 'TEV', label: 'TEV', len: 21 }, { k: '3C', label: '3C (PreScission)', len: 24 }, { k: 'Thrombin', label: 'Thrombin', len: 18 }];
export const TAGDESC = {
  His6: '금속(Ni-NTA) 친화 정제에 쓰는 짧은 태그예요. 단백질 성질에 거의 영향이 없어요.',
  EGFP: '녹색 형광 단백질이에요. 발현과 위치를 형광으로 바로 확인할 수 있어요. 크기가 커서(약 27 kDa) 접힘에 영향을 줄 수 있어요.',
  SUMO: '용해도를 높이고, SUMO 프로테아제로 자리를 정확히 잘라 낼 수 있어요.',
  TRX: '티오레독신이에요. 대장균에서 용해도를 높이는 융합 태그예요.',
  MBP: '용해도를 크게 높이는 큰 태그예요(약 42 kDa). 아밀로스 레진으로 정제해요.',
  GST: '글루타티온 레진으로 정제해요. 이량체를 만들 수 있어서 결합 실험에는 주의해요.',
  FLAG: '항체로 검출·정제하는 짧은 에피토프 태그예요.',
  HA: '항체로 검출하는 짧은 에피토프 태그예요. 웨스턴, 면역염색에 많이 써요.'
};
export const PRODESC = {
  TEV: 'ENLYFQ↓G 자리를 잘라요. 4°C에서도 잘 작동하고 특이성이 높아요.',
  '3C': 'LEVLFQ↓GP 자리를 잘라요. 저온에서 효율이 좋아요.',
  Thrombin: 'LVPR↓GS 자리를 잘라요. 단백질 안쪽을 잘라 버리지 않는지 확인해야 해요.'
};
export const PROMDESC = {
  T7: 'T7 RNA 중합효소가 전사를 시작하는 자리예요. BL21(DE3) 같은 DE3 균주에서 IPTG로 켜요.',
  tac: 'IPTG로 켜지는 대장균 프로모터예요.',
  CMV: '포유류 세포에서 강하게 발현시키는 프로모터예요.',
  U6: 'shRNA 같은 짧은 RNA를 만드는 프로모터예요.'
};
export function insertLen(s) {
  const t = (s || '').replace(/[\s\d>]/g, '');
  if (!t) return { n: 0, kind: 'none' };
  return /^[ACGTUacgtu]+$/.test(t) ? { n: t.length, kind: 'DNA' } : { n: t.length * 3, kind: '단백질' };
}
/* cfg = { vec, nt, pr, ct, gname, insN, kind } -> 조각 목록 */
export function computeParts(cfg) {
  const vec = VECS[cfg.vec] || VECS[0];
  const nt = NTAGS.find((t) => t.k === cfg.nt) || NTAGS[0];
  const ct = CTAGS.find((t) => t.k === cfg.ct) || CTAGS[0];
  let pr = PROTS.find((t) => t.k === cfg.pr) || PROTS[0];
  if (nt.k === 'none') pr = PROTS[0];
  const insN = cfg.insN || 0;
  const parts = [];
  parts.push({ key: 'prom', name: vec.prom + ' 프로모터', type: '프로모터', len: 100, color: '#FFD27A', desc: PROMDESC[vec.prom] || '전사를 시작하는 자리예요.' });
  if (nt.len) parts.push({ key: 'nt', name: nt.label + ' (N-말단 태그)', type: '태그', len: nt.len, color: nt.color, side: 'N', desc: TAGDESC[nt.k] });
  if (pr.len) parts.push({ key: 'pr', name: pr.label + ' 절단 자리', type: '절단 자리', len: pr.len, color: '#FF9CC4', desc: PRODESC[pr.k] });
  parts.push({ key: 'ins', name: cfg.gname || '내 서열', type: '내 서열', len: insN, color: '#F59A00', desc: insN ? '내가 넣은 ' + (cfg.kind || 'DNA') + ' 서열이에요. 약 ' + insN + ' bp, 단백질로는 약 ' + Math.round(insN / 3) + ' aa예요.' : '서열을 넣어 주세요.' });
  if (ct.len) parts.push({ key: 'ct', name: ct.label + ' (C-말단 태그)', type: '태그', len: ct.len, color: ct.color, side: 'C', desc: TAGDESC[ct.k] });
  parts.push({ key: 'term', name: '터미네이터', type: '터미네이터', len: 100, color: '#C9A8F0', desc: '전사를 끝내는 자리예요. mRNA가 안정해지는 데도 도움이 돼요.' });
  parts.push({ key: 'bb', name: vec.res + ' · ori · 백본', type: '백본', len: vec.size - 200, color: '#E3DCFF', desc: vec.res + ' 선택 마커와 복제 원점(ori)이 들어 있는 벡터 본체예요. ' + vec.name.replace('(+)', '') + ' 템플릿 그대로예요.' });
  let total = 0; parts.forEach((p) => { total += p.len; });
  let start = 1; parts.forEach((p) => { p.start = start; p.end = start + p.len - 1; start += p.len; });
  return { parts, total, vec, nt, ct, pr };
}
/* 인벤토리 항목에서 지도 설정을 얻어요. 빌더로 만든 건 meta.builder, 예시 데이터는 글자에서 추정 */
export function cfgFromItem(it) {
  const b = it.meta && it.meta.builder;
  if (b) return { cfg: { vec: b.vec, nt: b.nt, pr: b.pr, ct: b.ct, gname: b.gname, insN: b.insN, kind: b.kind }, guessed: false };
  const d = (it.detail || '');
  let vi = VECS.findIndex((v) => d.toLowerCase().includes(v.name.replace('(+)', '').toLowerCase()));
  if (vi < 0) return null;
  const hasTag = (k) => new RegExp('\\b' + k + '(6)?\\b', 'i').test(d);
  const tagK = ['His6', 'EGFP', 'SUMO', 'TRX', 'MBP', 'GST', 'FLAG', 'HA'].find((k) => hasTag(k === 'His6' ? 'His' : k)) || 'none';
  const protK = /TEV/i.test(d) ? 'TEV' : /3C/i.test(d) ? '3C' : /thrombin/i.test(d) ? 'Thrombin' : 'none';
  return { cfg: { vec: vi, nt: tagK, pr: tagK === 'none' ? 'none' : protK, ct: 'none', gname: it.name, insN: 900, kind: 'DNA' }, guessed: true };
}
export function arcsSvg(res, active, size) {
  const C = 2 * Math.PI * 90; let pos = 0;
  const arcs = res.parts.map((p) => {
    const on = p.key === active; const L = Math.max(p.len / res.total * C, 0.8);
    const s = '<circle data-pk="' + p.key + '" cx="130" cy="130" r="90" fill="none" stroke="' + p.color + '" stroke-width="' + (on ? 32 : 24) + '" stroke-dasharray="' + (L - 1.2).toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-pos).toFixed(2) + '" transform="rotate(-90 130 130)" style="cursor:pointer"><title>' + p.name + '</title></circle>';
    pos += p.len / res.total * C; return s;
  }).join('');
  return '<svg viewBox="0 0 260 260" width="100%" style="max-width:' + (size || 260) + 'px;display:block;margin:0 auto" role="img" aria-label="플라스미드 원형 지도">' +
    '<circle cx="130" cy="130" r="90" fill="none" stroke="#F6F0DE" stroke-width="24"/>' + arcs +
    '<text x="130" y="124" text-anchor="middle" font-family="Outfit,sans-serif" font-size="15" font-weight="600" fill="#214132" style="pointer-events:none">' + res.vec.name.replace('(+)', '') + '</text>' +
    '<text x="130" y="144" text-anchor="middle" font-family="Outfit,sans-serif" font-size="13" fill="#7D7D69" style="pointer-events:none">' + res.total + ' bp</text></svg>';
}
