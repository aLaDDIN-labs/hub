import { refreshChannel } from './channel.js';
import { $ } from './core.js';
import { esc, sb, state } from './core.js';
import { JUA, STATE_LABEL, STATE_STYLE, hs } from './home.js';
import { avLetter, pname } from './members.js';

/* ---------- 주간 할일 (홈) ---------- */
export const pad2 = (n) => String(n).padStart(2, '0');
export const ymd = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
export function mondayOf(d) { const x = new Date((d || new Date()).getFullYear(), (d || new Date()).getMonth(), (d || new Date()).getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
export const weekKey = () => ymd(mondayOf());
export function weekLabel(ws) { const a = new Date(ws + 'T00:00:00'); const b = new Date(a); b.setDate(b.getDate() + 6); return (a.getMonth() + 1) + '/' + a.getDate() + ' ~ ' + (b.getMonth() + 1) + '/' + b.getDate(); }
export const pickable = () => state.projects.filter((p) => !p.owner_id || p.owner_id === state.meId);
export const projName = (id) => { const p = state.projects.find((x) => x.id === id); return p ? p.name : '기타'; };
export const memberById = (id) => state.members.find((m) => m.id === id);
export const AVCOL = ['#F8D6C4', '#FFDCC4', '#D6E6D2', '#EDE8D4', '#DDEBD0', '#E5DBC0'];
export const avColor = (id) => { let h = 0; String(id).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 997; }); return AVCOL[h % AVCOL.length]; };
export const canEdit = (task) => state.isAdmin || task.member_id === state.meId;

export async function loadProjects() {
  const { data } = await sb.from('projects').select('id,name,sort,owner_id').eq('active', true).order('sort');
  state.projects = data || [];
  const pk = pickable();
  if ((!hs.pick || !pk.some((p) => p.id === hs.pick)) && pk.length) hs.pick = pk[0].id;
}
export async function loadWeek() {
  const { data } = await sb.from('weekly_tasks').select('id,member_id,week_start,project_id,title,status,created_at').eq('week_start', weekKey()).order('created_at');
  state.tasks = data || [];
}
export function statusBtn(task, dark) {
  const st = '<span style="font-size:12px;padding:3px 10px;border-radius:12px;' + STATE_STYLE[task.status] + '">' + STATE_LABEL[task.status] + '</span>';
  return canEdit(task) ? '<button type="button" data-tg="' + task.id + '" title="눌러서 바꾸기" aria-label="' + esc(task.title) + ' 상태 바꾸기" style="border:none;background:none;padding:0">' + st + '</button>' : st;
}
export function weekMembersHtml() {
  const byMember = new Map();
  state.tasks.forEach((tk) => { if (!byMember.has(tk.member_id)) byMember.set(tk.member_id, []); byMember.get(tk.member_id).push(tk); });
  let ids = [...byMember.keys()];
  if (state.meId) { ids = ids.filter((x) => x !== state.meId); if (hs.view === 'mine' || byMember.has(state.meId)) ids.unshift(state.meId); }
  if (hs.view === 'mine') ids = state.meId ? [state.meId] : [];
  const order = (state.members || []).map((m) => m.id);
  const rest = ids.filter((x) => x !== state.meId).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  ids = (ids.includes(state.meId) ? [state.meId] : []).concat(rest);
  if (!ids.length) return '<div style="grid-column:1/-1;font-size:14px;color:#7D7D69;padding:8px 2px">아직 적은 목표가 없어요. 홈의 "내 한 주 적기"에서 한 줄 적어 보세요.</div>';
  return ids.map((id) => {
    const m = memberById(id) || { name_en: '?' }; const goals = byMember.get(id) || [];
    return '<article style="background:#F6F0E1;border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;align-items:center;gap:10px"><span style="width:34px;height:34px;border-radius:17px;background:' + avColor(id) + ';color:#214132;display:flex;align-items:center;justify-content:center;' + JUA + 'font-size:16px">' + esc(avLetter(m)) + '</span><span style="font-size:15px;font-weight:500">' + esc(m.nickname || pname(m)) + '</span></div>' +
      (goals.length ? goals.map((g) => '<div style="display:flex;flex-direction:column;gap:7px;padding-top:11px;border-top:1px solid #ECE4D0"><div style="font-size:14px;line-height:1.5' + (g.status === 'done' ? ';color:#7D7D69;text-decoration:line-through' : '') + '">' + esc(g.title) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 10px;border-radius:12px;background:#EFE7D2;color:#59594B">' + esc(projName(g.project_id)) + '</span>' + statusBtn(g) + '</div></div>').join('') : '<div style="font-size:13px;color:#7D7D69;padding-top:8px;border-top:1px solid #ECE4D0">이번 주에는 아직 적지 않았어요.</div>') + '</article>';
  }).join('');
}
export function weeklySectionHtml(p, linkHtml) {
  return (
    '<section aria-label="이번 주 목표" data-wp="' + p + '" style="display:flex;flex-wrap:wrap;gap:20px;align-items:stretch">' +
    '<div style="flex:999 1 640px;min-width:0;background:#FFFDF7;border-radius:32px;padding:24px;display:flex;flex-direction:column;gap:16px;box-shadow:0 8px 24px rgba(120,95,40,.10)">' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div><h2 style="margin:0;' + JUA + 'font-weight:400;font-size:30px">이번 주 목표</h2>' +
    '<div id="' + p + '-sub" style="font-size:13px;color:#7D7D69;margin-top:3px"></div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">' + linkHtml + '' +
    '<div id="' + p + '-views" role="group" aria-label="보기" style="display:flex;background:#F6F3E9;border-radius:22px;padding:4px"></div></div></div>' +
    '<div id="' + p + '-members" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px"></div></div>' +

    '<aside class="dark" style="flex:1 1 320px;max-width:400px;min-width:0;background:#2B2350;color:#FFFFFF;box-shadow:0 4px 0 rgba(43,35,80,0.18);border-radius:32px;padding:24px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box">' +
    '<div><div style="' + JUA + 'font-size:24px">내 한 주 적기</div><div style="font-size:12px;color:#E6DCFF;margin-top:3px">월요일에 한 번, 한 줄이면 충분해요 (여러 개 추가할 수 있어요)</div></div>' +
    '<div style="font-size:13px;color:#E6DCFF">프로젝트</div>' +
    '<div id="' + p + '-picks" role="group" aria-label="프로젝트 선택" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
    '<div id="' + p + '-pprow" hidden style="display:flex;gap:8px"><input id="' + p + '-ppin" type="text" maxlength="40" placeholder="내 프로젝트 이름 (나만 지울 수 있어요)" aria-label="새 프로젝트 이름" style="flex:1;min-width:0;height:42px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"><button type="button" data-pp-add="1" style="height:42px;border-radius:21px;border:none;background:#FFD9A0;color:#214132;font-size:14px;font-weight:600;padding:0 16px;flex:none">만들기</button></div>' +
    '<div style="display:flex;gap:8px"><input id="' + p + '-input" type="text" maxlength="200" placeholder="이번 주 하고 싶은 것" aria-label="이번 주 하고 싶은 것" style="flex:1;min-width:0;height:46px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"><button type="button" data-wk-add="1" style="height:46px;border-radius:23px;border:none;background:#F59A00;color:#214132;' + JUA + 'font-size:16px;padding:0 20px;flex:none">추가</button></div>' +
    '<div id="' + p + '-msg" role="status" style="font-size:12px;color:#FFD9A0"></div>' +
    '<div id="' + p + '-mine" style="display:flex;flex-direction:column;gap:8px"></div>' +
    '<div style="height:1px;background:#4A3F85"></div>' +
    '<label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:#E6DCFF">금요일에, 하고 싶을 때만 · 이번 주 알게 된 것 (Enter로 저장 · 선택한 프로젝트에 붙어요)<input id="' + p + '-wnin" type="text" maxlength="300" placeholder="예상 밖의 결과나 바뀐 방향도 좋아요" style="height:46px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"></label>' +
    '<div style="background:#3D3470;border-radius:18px;padding:14px;font-size:13px;line-height:1.6;color:#F1ECFF">목표는 지도이지 계약이 아니에요. 계획이 바뀌어도 이유를 쓰지 않아도 돼요. 바뀐 방향이 다음 주의 아이디어가 돼요.</div></aside></section>'
  );
}

function paintWeek() {
  if (!state.members) return;
  const sub = '이번 주 (' + weekLabel(weekKey()) + ') · 진행 중/완료 단추를 눌러 바꿀 수 있어요. 기한이나 지연 표시는 없어요';
  W('sub').textContent = sub;
  const seg = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
  W('views').innerHTML = [['all', '전체'], ['mine', '내 목표']].map((v) => '<button type="button" data-hv="' + v[0] + '" aria-pressed="' + (hs.view === v[0]) + '" style="' + seg(hs.view === v[0]) + '">' + v[1] + '</button>').join('');
  W('members').innerHTML = weekMembersHtml();
  W('picks').innerHTML = pickable().map((p) => { const on = hs.pick === p.id; const mine = p.owner_id && p.owner_id === state.meId; return '<span style="display:inline-flex;align-items:center;border-radius:16px;background:' + (on ? '#FFFFFF' : '#3D3470') + ';"><button type="button" data-hp="' + p.id + '" aria-pressed="' + on + '" title="' + (mine ? '내 프로젝트' : '') + '" style="border:none;background:none;border-radius:16px;padding:0 ' + (mine ? '4px 0 14px' : '14px') + ';height:34px;font-size:13px;color:' + (on ? '#2B2350' : '#FFFFFF') + ';">' + esc(p.name) + '</button>' + (mine ? '<button type="button" data-pdel="' + p.id + '" aria-label="' + esc(p.name) + ' 지우기" title="이 프로젝트 지우기" style="border:none;background:none;height:34px;padding:0 10px 0 4px;font-size:14px;color:' + (on ? '#2B2350' : '#E6DCFF') + '">×</button>' : '') + '</span>'; }).join('') + '<button type="button" data-pnew="1" style="border:none;border-radius:16px;padding:0 14px;height:34px;font-size:13px;background:transparent;color:#FFD9A0;box-shadow:inset 0 0 0 1px #6A5FA8">+ 새 프로젝트</button>';
  const mine = state.tasks.filter((x) => x.member_id === state.meId);
  W('mine').innerHTML = mine.length ? mine.map((g) => '<div style="display:flex;align-items:center;gap:8px;background:#3D3470;border-radius:16px;padding:8px 8px 8px 14px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.4;color:#FFFFFF' + (g.status === 'done' ? ';opacity:.6;text-decoration:line-through' : '') + '"><span style="color:#E6DCFF">[' + esc(projName(g.project_id)) + ']</span> ' + esc(g.title) + '</div>' + statusBtn(g) + '<button type="button" data-tdel="' + g.id + '" aria-label="삭제" title="삭제" style="border:none;background:none;color:#E6DCFF;font-size:18px;padding:0 6px">×</button></div>').join('') : '<div style="font-size:12px;color:#E6DCFF">아직 적은 것이 없어요.</div>';
}

let wp = 'h';
const W = (id) => $(wp + '-' + id);
export function renderWeek() {
  const keep = wp;
  ['h', 'c'].forEach((p) => { wp = p; if (W('members')) paintWeek(); });
  wp = keep;
}

export async function addProject() {
  const P = wp; const g = (id) => $(P + '-' + id);
  const inp = g('ppin'); const name = inp.value.trim(); const msg = g('msg'); msg.textContent = '';
  if (!name) return;
  if (!state.meId) { msg.textContent = '내 멤버 정보를 찾지 못했어요.'; return; }
  const dup = pickable().find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (dup) { hs.pick = dup.id; inp.value = ''; g('pprow').hidden = true; return renderWeek(); }
  const { data, error } = await sb.from('projects').insert({ name, sort: 500, owner_id: state.meId }).select('id,name,sort,owner_id').single();
  if (error) { msg.textContent = '프로젝트를 만들지 못했어요: ' + error.message; return; }
  state.projects.push(data); hs.pick = data.id; inp.value = ''; g('pprow').hidden = true; renderWeek();
}
export async function deleteProject(id) {
  const P = wp; const p = state.projects.find((x) => x.id === id); if (!p) return;
  if (!confirm('"' + p.name + '" 프로젝트를 지울까요?\n이 프로젝트에 적은 할일은 "기타"로 표시되고, 마일스톤은 함께 지워져요.')) return;
  const { error } = await sb.from('projects').delete().eq('id', id);
  if (error) { $(P + '-msg').textContent = '지우지 못했어요: ' + error.message; return; }
  state.projects = state.projects.filter((x) => x.id !== id); state.miles = state.miles.filter((x) => x.project_id !== id);
  if (hs.pick === id) { const pk = pickable(); hs.pick = pk.length ? pk[0].id : null; }
  await loadWeek(); renderWeek(); refreshChannel();
}
export async function addTask() {
  const P = wp; const g = (id) => $(P + '-' + id);
  const inp = g('input'); const title = inp.value.trim();
  const msg = g('msg'); msg.textContent = '';
  if (!title) { msg.textContent = '하고 싶은 것을 한 줄 적어 주세요.'; return; }
  if (!state.meId) { msg.textContent = '내 멤버 정보를 찾지 못했어요. 알라딘님께 문의해 주세요.'; return; }
  if (!hs.pick) { msg.textContent = '프로젝트를 골라 주세요.'; return; }
  const { data, error } = await sb.from('weekly_tasks').insert({ member_id: state.meId, week_start: weekKey(), project_id: hs.pick, title }).select('id,member_id,week_start,project_id,title,status,created_at').single();
  if (error) { msg.textContent = '저장하지 못했어요: ' + error.message; return; }
  state.tasks.push(data); state.allTasks.unshift(data); inp.value = ''; inp.focus(); renderWeek(); refreshChannel();
}
export async function toggleTask(id) {
  const P = wp;
  const tk = [...state.tasks, ...state.allTasks].find((x) => x.id === id); if (!tk) return;
  const next = tk.status === 'done' ? 'doing' : 'done';
  const { error } = await sb.from('weekly_tasks').update({ status: next, done_at: next === 'done' ? new Date().toISOString() : null }).eq('id', id);
  if (error) { const m = $(P + '-msg'); if (m) m.textContent = '바꾸지 못했어요: ' + error.message; return; }
  state.tasks.concat(state.allTasks).forEach((x) => { if (x.id === id) x.status = next; });
  renderWeek(); refreshChannel();
}
export async function deleteTask(id) {
  const P = wp;
  const { error } = await sb.from('weekly_tasks').delete().eq('id', id);
  if (error) { const m = $(P + '-msg'); if (m) m.textContent = '지우지 못했어요: ' + error.message; return; }
  state.tasks = state.tasks.filter((x) => x.id !== id); state.allTasks = state.allTasks.filter((x) => x.id !== id); renderWeek(); refreshChannel();
}
export async function loadNotes() {
  const { data } = await sb.from('weekly_notes').select('id,member_id,week_start,project_id,text,created_at').order('created_at', { ascending: false }).limit(60);
  state.notes = data || [];
}
export async function addNote() {
  const P = wp; const g = (id) => $(P + '-' + id);
  const inp = g('wnin'); const text = inp.value.trim(); const msg = g('msg'); msg.textContent = '';
  if (!text) return;
  if (!state.meId) { msg.textContent = '내 멤버 정보를 찾지 못했어요.'; return; }
  const { error } = await sb.from('weekly_notes').insert({ member_id: state.meId, week_start: weekKey(), project_id: hs.pick || null, text });
  if (error) { msg.textContent = '저장하지 못했어요: ' + error.message; return; }
  inp.value = ''; msg.textContent = '기록했어요. 프로젝트 채널의 "계획 밖에서 나온 것"에 모여요.';
  await loadNotes(); refreshChannel();
}

/* 홈과 프로젝트 채널이 같은 입력 패널을 써요 (p = 'h' 홈, 'c' 채널) */
export function bindWeekly(root) {
  root.addEventListener('click', (e) => {
    const sec = e.target.closest('[data-wp]'); if (!sec) return;
    wp = sec.dataset.wp;
    const vw = e.target.closest('[data-hv]'); if (vw) { hs.view = vw.dataset.hv; return renderWeek(); }
    const pk = e.target.closest('[data-hp]'); if (pk) { hs.pick = pk.dataset.hp; return renderWeek(); }
    const tg = e.target.closest('[data-tg]'); if (tg) return toggleTask(tg.dataset.tg);
    const dl = e.target.closest('[data-tdel]'); if (dl) return deleteTask(dl.dataset.tdel);
    if (e.target.closest('[data-pnew]')) { const r = W('pprow'); r.hidden = !r.hidden; if (!r.hidden) W('ppin').focus(); return; }
    const pd = e.target.closest('[data-pdel]'); if (pd) return deleteProject(pd.dataset.pdel);
    if (e.target.closest('[data-pp-add]')) return addProject();
    if (e.target.closest('[data-wk-add]')) return addTask();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const sec = e.target.closest('[data-wp]'); if (!sec) return;
    wp = sec.dataset.wp;
    const id = e.target.id || '';
    if (id.endsWith('-ppin')) { e.preventDefault(); addProject(); }
    else if (id.endsWith('-input')) { e.preventDefault(); addTask(); }
    else if (id.endsWith('-wnin')) { e.preventDefault(); addNote(); }
  });
}
