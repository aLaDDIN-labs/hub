import { $, esc, sb, state } from './core.js';
import { HMODS, JUA, hs } from './home.js';
import { avLetter, pname } from './members.js';
import { bindPlanClicks, planMilesHtml, planTasksHtml } from './plan.js';
import { bindWeekly, loadNotes, loadProjects, loadWeek, memberById, projName, renderWeek, weekKey, weekLabel, weeklySectionHtml } from './weekly.js';

/* ---------- 프로젝트 채널 : 이번 주 목표 + 입력 + 마일스톤 + 연구원별 누적 할일 ---------- */
const AUTO = [
  { tag: 'EQ', title: '장비 예약', sub: '예약표에서 가져와요 (준비 중)', bg: '#FFB59A' },
  { tag: 'CP', title: '계산 작업', sub: 'RunPod와 랩 서버 실행 기록 (준비 중)', bg: '#9CC9AE' },
  { tag: 'IN', title: '인벤토리 변동', sub: '꺼낸 시약과 재고 알림 (준비 중)', bg: '#7FB5B0' },
  { tag: 'OT', title: 'Opentrons 실행', sub: '로봇 실행 기록 (준비 중)', bg: '#A9D08C' }
];
const CARDBG = 'background:#FFFDF7;border-radius:32px;padding:24px;box-shadow:0 8px 24px rgba(120,95,40,.10)';
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
}
export async function openChannel() {
  const root = $('channel-root');
  root.innerHTML = '<div class="muted" style="padding:12px">불러오는 중…</div>';
  const [tk, ms] = await Promise.all([
    sb.from('weekly_tasks').select('id,member_id,week_start,project_id,title,status,created_at').order('week_start', { ascending: false }).order('created_at').limit(3000),
    sb.from('milestones').select('*').order('start_month'),
    loadProjects(), loadWeek(), loadNotes()
  ]);
  state.allTasks = tk.data || []; state.miles = ms.data || [];
  if (!state.planMember) state.planMember = state.meId || 'all';
  renderChannel();
}
export function refreshChannel() { if (!$('view-channel').hidden) renderChannel(); }
export function renderChannel() {
  const root = $('channel-root'); if (!root || $('view-channel').hidden) return;
  const now = new Date();
  const hero = '<section style="background:linear-gradient(#F3E5C2,#F9F0DB);border-radius:36px;overflow:hidden;padding:30px 44px 24px;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-end;justify-content:space-between">' +
    '<div style="flex:1 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px"><div><h1 style="margin:0;font-family:var(--hf);font-weight:600;font-size:44px;line-height:1.1">프로젝트 채널</h1>' +
    '<p style="margin:10px 0 0;font-size:15px;line-height:1.6;color:#6A6A59;max-width:620px">이번 주 목표, 프로젝트 마일스톤, 연구원별 할일을 한곳에서 봐요. 목표는 지도이지 계약이 아니에요. 기한이나 지연 표시는 없어요.</p></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px"><span style="background:#FFFDF7;border-radius:18px;padding:8px 16px;font-size:13px">' + now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월 · ' + isoWeek(now) + '주차</span></div></div>' +
    '<div style="flex:0 0 170px;display:flex;flex-direction:column;align-items:center;gap:6px"><div style="background:#FFFDF7;border-radius:20px;padding:9px 14px;font-size:13px">오늘도 천천히 가요!</div><img class="mascot" src="./chat.png" alt="" width="150" style="display:block;height:auto"></div></section>';
  const goals = weeklySectionHtml('c', '');
  const miles = '<section aria-label="프로젝트 마일스톤" style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:28px">프로젝트 마일스톤</h2>' + planMilesHtml() + '</section>';
  const tasks = '<section aria-label="연구원별 할일" style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:28px">연구원별 누적 할일</h2>' + planTasksHtml() + '</section>';
  const notes = (state.notes || []).slice(0, 12);
  const noteHtml = notes.length ? notes.map((n) => { const m = memberById(n.member_id); const d = new Date(n.created_at);
    return '<div style="padding:12px 0;border-top:1px solid #F5F1E7"><div style="font-size:14px;line-height:1.5">' + esc(n.text) + '</div><div style="font-size:12px;color:#7D7D69;margin-top:2px">' + esc(m ? (m.nickname || pname(m)) : '?') + (n.project_id ? ' · ' + esc(projName(n.project_id)) : '') + ' · ' + (d.getMonth() + 1) + '/' + d.getDate() + '</div></div>'; }).join('') : '<div style="font-size:13px;color:#7D7D69;padding:12px 0;border-top:1px solid #F5F1E7">아직 기록이 없어요. 위 입력창 아래 "계획 밖에서 나온 것"에 적으면 여기 모여요.</div>';
  const auto = AUTO.map((a) => '<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #F5F1E7"><span style="width:38px;height:38px;border-radius:19px;background:' + a.bg + ';color:#214132;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex:none">' + a.tag + '</span><span style="flex:1;min-width:0"><span style="display:block;font-size:14px;font-weight:600">' + a.title + '</span><span style="display:block;font-size:12px;color:#7D7D69">' + a.sub + '</span></span></div>').join('');
  const bx = 'flex:1 1 380px;min-width:0;background:#FFFDF7;border-radius:28px;padding:22px;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 24px rgba(120,95,40,.10)';
  const bottom = '<section style="display:flex;flex-wrap:wrap;gap:20px"><div style="' + bx + '"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:22px">계획 밖에서 나온 것</h2><div style="font-size:12px;color:#7D7D69;margin-bottom:6px">계획에 없었지만 새로 생긴 일과 생각이에요.</div>' + noteHtml + '</div>' +
    '<div style="' + bx + '"><h2 style="margin:0;font-family:var(--hf);font-weight:600;font-size:22px">자동으로 모이는 것</h2><div style="font-size:12px;color:#7D7D69;margin-bottom:6px">입력 없이 기록에서 가져와요 (예시 화면 · 준비 중)</div>' + auto + '</div></section>';
  root.innerHTML = hero + goals + miles + tasks + bottom;
  renderWeek();
}
bindWeekly($('channel-root'));
bindPlanClicks($('channel-root'));

/* ---------- 준비 중 페이지 (계산 결과 · 랩노트 위키) ---------- */
export function openSoon(key) {
  const m = HMODS.find((x) => x.key === key); if (!m) return;
  $('soon-root-' + key).innerHTML = '<div class="hero" style="margin-bottom:16px"><h1>' + esc(m.title) + '</h1><p>' + esc(m.sub) + '</p></div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px">' + m.items.map((it) => '<article style="background:' + it.bg + ';border-radius:24px;padding:18px;display:flex;flex-direction:column;gap:6px"><span style="align-self:flex-start;font-size:11px;padding:2px 10px;border-radius:10px;background:#FFFDF7">' + esc(it.tag) + '</span><div style="font-weight:600">' + esc(it.title) + '</div><div style="font-size:13px;color:#59594B;line-height:1.5">' + esc(it.text) + '</div></article>').join('') + '</div>' +
    '<div class="muted" style="font-size:13px">이 공간은 준비 중이에요. 위 카드는 예시예요.</div>';
}
