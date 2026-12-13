import { $ } from './core.js';
import { esc, sb, state } from './core.js';
import { t } from './i18n.js';
import { avLetter, pname } from './members.js';
import { avColor, loadProjects, memberById, pickable, projName, statusBtn, toggleTask, weekKey, weekLabel } from './weekly.js';

/* ---------- 계획 화면 : 연구원별 누적 할일 + 프로젝트 마일스톤 ---------- */
export async function openPlan() {
  $('plan-body').innerHTML = '<div class="muted" style="padding:12px">불러오는 중…</div>';
  const [t, m] = await Promise.all([
    sb.from('weekly_tasks').select('id,member_id,week_start,project_id,title,status,created_at').order('week_start', { ascending: false }).order('created_at').limit(3000),
    sb.from('milestones').select('*').order('start_month'),
    loadProjects()
  ]);
  state.allTasks = t.data || []; state.miles = m.data || [];
  if (!state.planMember) state.planMember = state.meId || 'all';
  renderPlan();
}
export const PSEG = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
export function renderPlan() {
  $('plan-tabs').innerHTML = [['tasks', '연구원별 할일'], ['ms', '프로젝트 마일스톤']].map((x) => '<button type="button" data-pt="' + x[0] + '" aria-pressed="' + (state.planTab === x[0]) + '" style="' + PSEG(state.planTab === x[0]) + '">' + x[1] + '</button>').join('');
  $('plan-body').innerHTML = state.planTab === 'tasks' ? planTasksHtml() : planMilesHtml();
}
export function planTasksHtml() {
  const byM = new Map();
  state.allTasks.forEach((x) => { if (!byM.has(x.member_id)) byM.set(x.member_id, []); byM.get(x.member_id).push(x); });
  const cur = (state.members || []).filter((m) => m.current_status === 'member');
  const chips = [{ id: 'all', label: '전체' }].concat(cur.map((m) => ({ id: m.id, label: m.nickname || pname(m) })));
  const sel = state.planMember;
  const bar = '<div style="display:flex;flex-wrap:wrap;gap:8px">' + chips.map((c) => '<button type="button" data-pm="' + c.id + '" aria-pressed="' + (sel === c.id) + '" style="border:none;border-radius:18px;height:36px;padding:0 16px;font-size:13px;background:' + (sel === c.id ? '#214132' : '#F1E9D4') + ';color:' + (sel === c.id ? '#FFFDF7' : '#214132') + '">' + esc(c.label) + '</button>').join('') + '</div>';
  let ids = sel === 'all' ? [...byM.keys()] : [sel];
  const order = (state.members || []).map((m) => m.id);
  ids.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (!ids.length) return bar + '<div class="muted" style="padding:12px 2px">아직 기록된 할일이 없어요.</div>';
  return bar + ids.map((id) => {
    const m = memberById(id) || { name_en: '?' }; const list = byM.get(id) || [];
    const done = list.filter((x) => x.status === 'done').length;
    const weeks = new Map(); list.forEach((x) => { if (!weeks.has(x.week_start)) weeks.set(x.week_start, []); weeks.get(x.week_start).push(x); });
    const head = '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="width:38px;height:38px;border-radius:19px;background:' + avColor(id) + ';display:flex;align-items:center;justify-content:center;font-weight:700">' + esc(avLetter(m)) + '</span><span style="font-family:var(--hf);font-weight:600;font-size:20px">' + esc(m.nickname || pname(m)) + '</span><span class="muted" style="font-size:13px">완료 ' + done + ' / 전체 ' + list.length + '</span></div>';
    const body = list.length ? [...weeks.entries()].map(([ws, arr]) => '<div style="border-top:1px solid #ECE4D0;padding-top:10px"><div class="muted" style="font-size:12px;margin-bottom:6px">' + weekLabel(ws) + (ws === weekKey() ? ' · 이번 주' : '') + '</div>' + arr.map((g) => '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:5px 0"><span style="font-size:12px;padding:3px 10px;border-radius:12px;background:#EFE7D2;color:#59594B">' + esc(projName(g.project_id)) + '</span><span style="flex:1 1 200px;font-size:14px' + (g.status === 'done' ? ';color:#7D7D69;text-decoration:line-through' : '') + '">' + esc(g.title) + '</span>' + statusBtn(g) + '</div>').join('') + '</div>').join('') : '<div class="muted" style="font-size:13px">아직 기록이 없어요.</div>';
    return '<article class="card" style="display:flex;flex-direction:column;gap:12px">' + head + body + '</article>';
  }).join('');
}
export const MONTHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
function ownerBadge(id) {
  const m = id ? memberById(id) : null;
  const nm = m ? (m.nickname || pname(m)) : '';
  return '<span title="' + esc(nm ? nm + ' 님이 올림' : '') + '" style="flex:none;width:22px;height:22px;border-radius:11px;background:' + (id ? avColor(id) : '#EFE7D2') + ';display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#214132">' + esc(m ? avLetter(m) : '·') + '</span>';
}
export function planMilesHtml() {
  const y = state.planYear; const nowM = (new Date().getFullYear() === y) ? new Date().getMonth() + 1 : 0;
  const mf = state.msFilter;
  const yearAll = state.miles.filter((x) => x.year === y);
  const list = mf === 'all' ? yearAll : yearAll.filter((x) => x.created_by === mf);
  const owners = [...new Set(yearAll.map((x) => x.created_by).filter(Boolean))].filter((id) => id !== state.meId);
  const chips = [['all', '전체']].concat(state.meId ? [[state.meId, '내 마일스톤']] : []).concat(owners.map((id) => { const m = memberById(id); return [id, m ? (m.nickname || pname(m)) : '?']; }));
  const fbar = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' + chips.map((c) => '<button type="button" data-mf="' + c[0] + '" aria-pressed="' + (mf === c[0]) + '" style="border:none;border-radius:16px;height:32px;padding:0 14px;font-size:12px;background:' + (mf === c[0] ? '#214132' : '#F1E9D4') + ';color:' + (mf === c[0] ? '#FFFDF7' : '#214132') + '">' + esc(c[1]) + '</button>').join('') + '</div>';
  const ctl = '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><div class="seg"><button type="button" data-py="-1" aria-label="이전 해">◀</button><button type="button" disabled style="color:#214132;font-weight:700;padding:0 10px">' + y + '</button><button type="button" data-py="1" aria-label="다음 해">▶</button></div><button type="button" class="btn" id="ms-add" style="height:40px;font-size:15px">+ 마일스톤</button>' +
    (state.isAdmin ? '<span style="display:flex;gap:6px;margin-left:auto"><input id="proj-new" maxlength="40" placeholder="새 프로젝트 이름" aria-label="새 프로젝트 이름" style="height:40px;border:none;border-radius:20px;padding:0 14px;background:#F1E9D4;font-size:13px"><button type="button" class="btn ghost" id="proj-add">프로젝트 추가</button></span>' : '') + '</div>';
  const grid = 'display:grid;grid-template-columns:minmax(150px,200px) repeat(12,minmax(48px,1fr));align-items:center';
  const lines = 'background-image:repeating-linear-gradient(90deg,transparent 0,transparent calc(100%/12 - 1px),#EFE7D2 calc(100%/12 - 1px),#EFE7D2 calc(100%/12))';
  const header = '<div style="' + grid + ';position:sticky;top:0"><div></div>' + MONTHS.map((m, i) => '<div style="text-align:center;font-size:12px;padding:6px 0;color:' + (i + 1 === nowM ? '#214132;font-weight:700;background:#FFE9C7;border-radius:10px' : '#7D7D69') + '">' + m + '월</div>').join('') + '</div>';
  const projs = state.projects.filter((p) => list.some((x) => x.project_id === p.id) || (mf === 'all' && p.name !== '기타' && (!p.owner_id || p.owner_id === state.meId)));
  const rows = projs.map((p) => {
    const ms = list.filter((x) => x.project_id === p.id);
    const avg = ms.length ? Math.round(ms.reduce((a, x) => a + x.progress, 0) / ms.length) : null;
    let h = '<div style="display:flex;align-items:baseline;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid #ECE4D0"><span style="font-family:var(--hf);font-weight:600;font-size:18px">' + esc(p.name) + '</span><span class="muted" style="font-size:12px">' + (avg === null ? '마일스톤 없음' : '평균 진행 ' + avg + '%') + '</span></div>';
    h += ms.map((x) => '<div style="' + grid + ';margin-top:6px"><button type="button" data-ms="' + x.id + '" title="눌러서 수정" style="text-align:left;border:none;background:none;font-size:13px;line-height:1.35;padding:6px 8px 6px 0;color:#214132;display:flex;align-items:center;gap:8px">' + ownerBadge(x.created_by) + '<span>' + esc(x.title) + '</span></button>' +
      '<div style="grid-column:2 / span 12;display:grid;grid-template-columns:repeat(12,1fr);height:34px;' + lines + '"><button type="button" data-ms="' + x.id + '" aria-label="' + esc(x.title) + ' 진행 ' + x.progress + '%" style="grid-column:' + x.start_month + ' / ' + (x.target_month + 1) + ';border:none;padding:0;margin:4px 2px;border-radius:14px;background:#F1E9D4;position:relative;overflow:hidden;text-align:left"><span style="position:absolute;inset:0;width:' + x.progress + '%;min-width:' + (x.progress > 0 ? '14px' : '0') + ';background:' + (x.progress >= 100 ? '#214132' : '#F59A00') + ';border-radius:14px"></span><span style="position:relative;font-size:12px;font-weight:600;padding:0 10px;white-space:nowrap;line-height:26px;color:' + (x.progress >= 100 || x.progress > 55 ? '#FFFDF7' : '#214132') + '">' + x.progress + '%' + (x.target_month > x.start_month ? ' · ~' + x.target_month + '월' : '') + '</span></button></div></div>').join('');
    return h;
  }).join('');
  return '<article class="card" style="display:flex;flex-direction:column;gap:6px">' + ctl + fbar + '<div style="overflow-x:auto;margin-top:8px"><div style="min-width:820px">' + header + (rows || '<div class="muted" style="padding:12px">프로젝트가 아직 없어요.</div>') + '</div></div><div class="muted" style="font-size:12px;margin-top:6px">막대는 시작~목표 달 구간이고, 채워진 정도가 현재 진행도예요. 막대를 누르면 수정할 수 있어요.</div></article>';
}
$('plan-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-pt]'); if (b) { state.planTab = b.dataset.pt; renderPlan(); } });
$('plan-body').addEventListener('click', async (e) => {
  const mfb = e.target.closest('[data-mf]'); if (mfb) { state.msFilter = mfb.dataset.mf; return renderPlan(); }
  const pm = e.target.closest('[data-pm]'); if (pm) { state.planMember = pm.dataset.pm; return renderPlan(); }
  const tg = e.target.closest('[data-tg]'); if (tg) return toggleTask(tg.dataset.tg);
  const py = e.target.closest('[data-py]'); if (py) { state.planYear += Number(py.dataset.py); return renderPlan(); }
  if (e.target.closest('#ms-add')) return openMs(null);
  const ms = e.target.closest('[data-ms]'); if (ms) return openMs(state.miles.find((x) => x.id === ms.dataset.ms));
  if (e.target.closest('#proj-add')) {
    const name = $('proj-new').value.trim(); if (!name) return;
    const { error } = await sb.from('projects').insert({ name, sort: 100 });
    if (error) { $('proj-new').value = ''; $('proj-new').placeholder = error.code === '23505' ? '이미 있는 이름이에요' : '추가 실패'; return; }
    await loadProjects(); renderPlan();
  }
});
export let msEditing = null;
export function openMs(m) {
  msEditing = m || null;
  $('ms-title').textContent = m ? '마일스톤 수정' : '마일스톤 추가';
  $('ms-msg').textContent = '';
  const f = $('ms-form'); f.reset();
  f.project_id.innerHTML = pickable().map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('');
  ['start_month', 'target_month'].forEach((k) => { f[k].innerHTML = MONTHS.map((x) => '<option value="' + x + '">' + x + '월</option>').join(''); });
  if (m) { f.project_id.value = m.project_id; f.elements.title.value = m.title; f.start_month.value = m.start_month; f.target_month.value = m.target_month; f.progress.value = m.progress; }
  else { const nm = new Date().getMonth() + 1; f.start_month.value = nm; f.target_month.value = Math.min(12, nm + 2); f.progress.value = 0; }
  $('ms-progress-val').textContent = f.progress.value + '%';
  $('ms-del').hidden = !(m && state.isAdmin);
  $('ms-dialog').showModal();
}
$('ms-form').progress.addEventListener('input', (e) => { $('ms-progress-val').textContent = e.target.value + '%'; });
$('ms-cancel').addEventListener('click', () => $('ms-dialog').close());
$('ms-del').addEventListener('click', async () => {
  if (!msEditing || !confirm('이 마일스톤을 지울까요?')) return;
  const { error } = await sb.from('milestones').delete().eq('id', msEditing.id);
  if (error) { $('ms-msg').textContent = '지우지 못했어요: ' + error.message; return; }
  state.miles = state.miles.filter((x) => x.id !== msEditing.id); $('ms-dialog').close(); renderPlan();
});
$('ms-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = $('ms-form');
  const row = { project_id: f.project_id.value, title: f.elements.title.value.trim(), year: state.planYear, start_month: Number(f.start_month.value), target_month: Number(f.target_month.value), progress: Number(f.progress.value) };
  if (!row.title) { $('ms-msg').textContent = '마일스톤 이름을 적어 주세요.'; return; }
  if (row.start_month > row.target_month) { $('ms-msg').textContent = '시작 달이 목표 달보다 늦을 수 없어요.'; return; }
  if (msEditing) row.year = msEditing.year;
  $('ms-msg').textContent = '저장 중…';
  const q = msEditing ? sb.from('milestones').update(row).eq('id', msEditing.id) : sb.from('milestones').insert(row);
  const { error } = await q;
  if (error) { $('ms-msg').textContent = '저장하지 못했어요: ' + error.message; return; }
  const m = await sb.from('milestones').select('*').order('start_month'); state.miles = m.data || [];
  $('ms-dialog').close(); renderPlan();
});
