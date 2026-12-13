import { $, esc, sb, state } from './core.js';
import { JUA, hs } from './home.js';
import { avColor, loadNotes, loadProjects, loadWeek, memberById, projName, weekKey, weekLabel, weekMembersHtml } from './weekly.js';
import { avLetter, pname } from './members.js';

/* ---------- 이번 주 현황 (Project 디자인 보드) : 요약 카드 줄은 뺐어요 ---------- */
export const STAGES = [
  { name: '아이디어', color: '#F8D6C4' }, { name: '히트 탐색', color: '#FFDCC4' }, { name: '최적화', color: '#D6E6D2' },
  { name: '검증', color: '#EDE8D4' }, { name: '논문 작성', color: '#DDEBD0' }
];
const PTAGS = ['전체', '분해체', '스크리닝', '플랫폼'];
const AUTO = [
  { tag: 'EQ', title: '장비 예약', sub: '예약표에서 가져와요 (준비 중)', bg: '#FFB59A' },
  { tag: 'CP', title: '계산 작업', sub: 'RunPod와 랩 서버 실행 기록 (준비 중)', bg: '#9CC9AE' },
  { tag: 'IN', title: '인벤토리 변동', sub: '꺼낸 시약과 재고 알림 (준비 중)', bg: '#7FB5B0' },
  { tag: 'OT', title: 'Opentrons 실행', sub: '로봇 실행 기록 (준비 중)', bg: '#A9D08C' }
];
const ss = { tag: '전체' };
const CARDBG = 'background:#FFFDF7;border-radius:32px;padding:24px;box-shadow:0 8px 24px rgba(120,95,40,.10)';

function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
}
export async function openStatus() {
  $('status-root').innerHTML = '<div class="muted" style="padding:12px">불러오는 중…</div>';
  await Promise.all([loadProjects(), loadWeek(), loadNotes()]);
  renderStatus();
}
export function renderStatus() {
  const root = $('status-root'); if (!root || $('view-status').hidden) return;
  const now = new Date();
  const seg = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
  const views = [['all', '전체'], ['mine', '내 목표']].map((v) => '<button type="button" data-sv="' + v[0] + '" aria-pressed="' + (hs.view === v[0]) + '" style="' + seg(hs.view === v[0]) + '">' + v[1] + '</button>').join('');
  const tags = PTAGS.map((t) => { const on = ss.tag === t; return '<button type="button" data-st="' + t + '" aria-pressed="' + on + '" style="border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;background:' + (on ? '#214132' : '#F1E9D4') + ';color:' + (on ? '#FFFDF7' : '#214132') + '">' + t + '</button>'; }).join('');
  const hero = '<section style="background:linear-gradient(#F3E5C2,#F9F0DB);border-radius:36px;overflow:hidden;padding:30px 44px 24px;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-end;justify-content:space-between">' +
    '<div style="flex:1 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px"><div><h1 style="margin:0;font-family:var(--hf);font-weight:600;font-size:44px;line-height:1.1">이번 주 현황</h1>' +
    '<p style="margin:10px 0 0;font-size:15px;line-height:1.6;color:#6A6A59;max-width:620px">목표는 지도이지 계약이 아니에요. 계획이 바뀌어도 괜찮고, 기한이나 지연 표시는 없어요.</p></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px"><span style="background:#FFFDF7;border-radius:18px;padding:8px 16px;font-size:13px">' + now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월 · ' + isoWeek(now) + '주차</span>' +
    '<button type="button" data-sgo="home" style="border:none;background:#FFFDF7;border-radius:18px;padding:8px 16px;font-size:13px;color:#214132">← 홈에서 이번 주 적기</button>' +
    '<button type="button" data-sgo="plan" style="border:none;background:#FFFDF7;border-radius:18px;padding:8px 16px;font-size:13px;color:#214132">전체 계획 보기 →</button></div></div>' +
    '<div style="flex:0 0 170px;display:flex;flex-direction:column;align-items:center;gap:6px"><div style="background:#FFFDF7;border-radius:20px;padding:9px 14px;font-size:13px">오늘도 천천히 가요!</div><img class="mascot" src="./chat.png" alt="" width="150" style="display:block;height:auto"></div></section>';
  const goals = '<section aria-label="이번 주 목표" style="' + CARDBG + ';display:flex;flex-direction:column;gap:16px"><div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:28px">이번 주 목표</h2>' +
    '<div style="font-size:13px;color:#7D7D69;margin-top:3px">이번 주 (' + weekLabel(weekKey()) + ') · 상태는 멤버가 가볍게 바꿀 수 있어요</div></div><div role="group" aria-label="보기" style="display:flex;background:#F6F3E9;border-radius:22px;padding:4px">' + views + '</div></div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px">' + weekMembersHtml() + '</div></section>';
  const peopleBy = new Map();
  state.tasks.forEach((tk) => { if (!tk.project_id) return; if (!peopleBy.has(tk.project_id)) peopleBy.set(tk.project_id, new Set()); peopleBy.get(tk.project_id).add(tk.member_id); });
  const visible = state.projects.filter((p) => (!p.owner_id || p.owner_id === state.meId || state.isAdmin) && p.name !== '기타' && (ss.tag === '전체' || p.tag === ss.tag));
  const cols = STAGES.map((s) => '<div style="background:#F4F0E5;border-radius:26px;padding:14px;display:flex;flex-direction:column;gap:10px;min-height:160px"><div style="font-family:var(--hf);font-weight:600;font-size:16px;padding:2px 6px;display:flex;align-items:center;gap:8px"><span style="width:12px;height:12px;border-radius:6px;background:' + s.color + '"></span>' + s.name + '</div>' +
    visible.filter((p) => (p.stage || '아이디어') === s.name).map((p) => { const n = peopleBy.has(p.id) ? peopleBy.get(p.id).size : 0; const can = state.isAdmin || p.owner_id === state.meId;
      return '<' + (can ? 'button type="button" data-pj="' + p.id + '" title="눌러서 단계 바꾸기"' : 'div') + ' style="text-align:left;border:none;background:#FFFDF7;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:7px;width:100%;color:#214132;box-shadow:0 4px 12px rgba(120,95,40,.08)"><span style="font-size:14px;font-weight:600">' + esc(p.name) + '</span>' +
        (p.note ? '<span style="font-size:12px;color:#7D7D69;line-height:1.5">' + esc(p.note) + '</span>' : '') +
        '<span style="display:flex;flex-wrap:wrap;gap:5px">' + (p.tag ? '<span style="font-size:11px;padding:2px 9px;border-radius:10px;background:#FFDCC4">' + esc(p.tag) + '</span>' : '') + '<span style="font-size:11px;padding:2px 9px;border-radius:10px;background:#F6F3E9;color:#59594B">이번 주 ' + n + '명</span>' + (p.owner_id ? '<span style="font-size:11px;padding:2px 9px;border-radius:10px;background:#F6F3E9;color:#59594B">개인</span>' : '') + '</span></' + (can ? 'button' : 'div') + '>'; }).join('') + '</div>').join('');
  const stage = '<section aria-label="프로젝트 단계" style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px"><div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:28px">프로젝트는 지금 어디쯤?</h2><span style="font-size:13px;color:#7D7D69">퍼센트 대신 지금 있는 단계만 보여요 · 내 프로젝트(admin은 전체)는 눌러서 바꿔요</span></div>' +
    '<div role="group" aria-label="프로젝트 거르기" style="display:flex;flex-wrap:wrap;gap:6px">' + tags + '</div></div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">' + cols + '</div></section>';
  const notes = (state.notes || []).slice(0, 12);
  const noteHtml = notes.length ? notes.map((n) => { const m = memberById(n.member_id); const d = new Date(n.created_at);
    return '<div style="padding:12px 0;border-top:1px solid #F5F1E7"><div style="font-size:14px;line-height:1.5">' + esc(n.text) + '</div><div style="font-size:12px;color:#7D7D69;margin-top:2px">' + esc(m ? (m.nickname || pname(m)) : '?') + (n.project_id ? ' · ' + esc(projName(n.project_id)) : '') + ' · ' + (d.getMonth() + 1) + '/' + d.getDate() + '</div></div>'; }).join('') : '<div style="font-size:13px;color:#7D7D69;padding:10px 0;border-top:1px solid #F5F1E7">아직 없어요. 홈의 "금요일에 알게 된 것"에 적으면 여기에 모여요.</div>';
  const auto = AUTO.map((a) => '<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #F5F1E7"><span style="width:38px;height:38px;border-radius:19px;background:' + a.bg + ';color:#214132;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex:none">' + a.tag + '</span><span style="flex:1;min-width:0"><span style="display:block;font-size:14px">' + a.title + '</span><span style="display:block;font-size:12px;color:#7D7D69">' + a.sub + '</span></span></div>').join('');
  const bottom = '<section style="display:flex;flex-wrap:wrap;gap:20px"><div style="flex:1 1 380px;min-width:0;background:#FFFDF7;border-radius:28px;padding:22px;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 24px rgba(120,95,40,.10)"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:22px">계획 밖에서 나온 것</h2><div style="font-size:12px;color:#7D7D69;margin-bottom:6px">예상과 달랐던 결과도 이 랩의 자산이에요</div>' + noteHtml + '</div>' +
    '<div style="flex:1 1 380px;min-width:0;background:#FFFDF7;border-radius:28px;padding:22px;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 24px rgba(120,95,40,.10)"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:22px">자동으로 모이는 것</h2><div style="font-size:12px;color:#7D7D69;margin-bottom:6px">입력 없이 기록에서 가져와요 (예시 화면 · 준비 중)</div>' + auto + '</div></section>';
  root.innerHTML = hero + goals + stage + bottom;
}
let pjEditing = null;
function openPj(p) {
  pjEditing = p; const f = $('pj-form'); f.reset();
  $('pj-title').textContent = p.name; $('pj-msg').textContent = '';
  f.stage.value = p.stage || '아이디어'; f.tag.value = p.tag || ''; f.note.value = p.note || '';
  $('pj-dialog').showModal();
}
$('pj-cancel').addEventListener('click', () => $('pj-dialog').close());
$('pj-form').addEventListener('submit', async (e) => {
  e.preventDefault(); if (!pjEditing) return;
  const f = $('pj-form'); const row = { stage: f.stage.value, tag: f.tag.value || null, note: f.note.value.trim() || null };
  $('pj-msg').textContent = '저장 중…';
  const { error } = await sb.from('projects').update(row).eq('id', pjEditing.id);
  if (error) { $('pj-msg').textContent = '저장하지 못했어요: ' + error.message; return; }
  Object.assign(pjEditing, row); $('pj-dialog').close(); renderStatus();
});
$('status-root').addEventListener('click', async (e) => {
  const sv = e.target.closest('[data-sv]'); if (sv) { hs.view = sv.dataset.sv; return renderStatus(); }
  const st = e.target.closest('[data-st]'); if (st) { ss.tag = st.dataset.st; return renderStatus(); }
  const pj = e.target.closest('[data-pj]'); if (pj) { const p = state.projects.find((x) => x.id === pj.dataset.pj); if (p) openPj(p); return; }
  const tg = e.target.closest('[data-tg]'); if (tg) { const { toggleTask } = await import('./weekly.js'); return toggleTask(tg.dataset.tg); }
  const go2 = e.target.closest('[data-sgo]'); if (go2) { const { go } = await import('./nav.js'); return go(go2.dataset.sgo); }
});
