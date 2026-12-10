import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// 공개해도 되는 값이에요(publishable key). 데이터는 로그인 + RLS 권한으로 보호돼요.
const SUPABASE_URL = 'https://rmjlsjqctogrdnnmyini.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dVwij-CjDqySdL9hBKuXRA_wPtiO-Gy';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const MODS = [
  { key: 'clone', label: 'Clone stock', group: '분자 · 플라스미드', color: '#9CC9AE', col: '벡터 / 태그', icon: 'M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9M9.5 6h5M8 12h8M9.5 18h5' },
  { key: 'cell', label: 'Mammalian cell line', group: '세포', color: '#F0C96B', col: '계대 / 상태', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z' },
  { key: 'antibody', label: 'Antibody', group: '시약', color: '#7FB5B0', col: '숙주 / 용도', icon: 'M12 21v-8M12 13L5.5 4M12 13l6.5-9' },
  { key: 'chemical', label: 'Chemical stock', group: '시약', color: '#EE9C8A', col: '형태 / 양', icon: 'M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3M7.5 15h9' },
  { key: 'library', label: 'Compound library', group: '스크리닝', color: '#C9B27A', col: '플레이트 / 형식', icon: 'M3 5h18v14H3zM3 10h18M3 14.5h18M9 5v14M15 5v14' },
  { key: 'protocol', label: 'Protocols', group: '문서', color: '#B9C97F', col: '종류 / 버전', icon: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7' }
];

const $ = (id) => document.getElementById(id);
const state = { items: [], mod: 'clone', sel: null, q: '', isAdmin: false, user: null };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function icon(path, size) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="#214132" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
}
function show(id) {
  ['view-login', 'view-denied', 'view-home', 'view-app'].forEach((v) => { $(v).hidden = v !== id; });
  const inApp = id === 'view-home' || id === 'view-app';
  $('nav').hidden = !inApp;
  $('userbox').hidden = !inApp;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', 'view-' + b.dataset.view === id));
}
function go(view) { show('view-' + view); if (view === 'home') renderHome(); }
$('nav').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); });

/* ---------- 로그인 ---------- */
let pendingEmail = '';
$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('login-email').value.trim();
  if (!email) return;
  $('login-msg').textContent = '메일을 보내는 중이에요…';
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true }
  });
  if (error) { $('login-msg').textContent = '보내지 못했어요. 잠시 뒤에 다시 해 주세요. (' + error.message + ')'; return; }
  pendingEmail = email;
  $('code-step').hidden = false;
  $('login-code').focus();
  $('login-msg').textContent = '메일을 보냈어요. 코드를 입력하거나, 이 기기에서 메일의 링크를 눌러도 돼요.';
});
async function verifyCode() {
  const token = $('login-code').value.trim();
  if (!pendingEmail || !token) return;
  $('login-msg').textContent = '확인하는 중이에요…';
  const { error } = await sb.auth.verifyOtp({ email: pendingEmail, token, type: 'email' });
  if (error) $('login-msg').textContent = '코드가 맞지 않아요. 다시 확인해 주세요. (' + error.message + ')';
}
$('code-btn').addEventListener('click', verifyCode);
$('login-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); verifyCode(); } });
['logout-btn', 'denied-logout'].forEach((id) => $(id).addEventListener('click', async () => { await sb.auth.signOut(); }));

async function boot(session) {
  if (!session) { state.started = false; show('view-login'); return; }
  state.user = session.user;
  const mem = await sb.rpc('is_lab_member');
  if (mem.error || mem.data !== true) { $('denied-email').textContent = session.user.email || ''; show('view-denied'); return; }
  const adm = await sb.rpc('is_lab_admin');
  state.isAdmin = adm.data === true;
  const me = await sb.from('lab_members').select('display_name').eq('email', (session.user.email || '').toLowerCase()).maybeSingle();
  state.name = (me.data && me.data.display_name) || (session.user.email || '').split('@')[0];
  $('user-name').textContent = state.name + '님';
  $('user-letter').textContent = state.name.charAt(0).toUpperCase();
  $('home-hello').textContent = '안녕하세요, ' + state.name + '님!';
  await loadItems();
  if (!state.started) { state.started = true; go('home'); }
}
sb.auth.onAuthStateChange((_evt, session) => { setTimeout(() => boot(session), 0); });

/* ---------- 데이터 ---------- */
async function loadItems() {
  const { data, error } = await sb.from('inventory_items').select('*').order('code', { ascending: true });
  if (error) { $('list-note').textContent = '불러오지 못했어요: ' + error.message; return; }
  state.items = data || [];
  render();
  renderHome();
}
function current() { return MODS.find((m) => m.key === state.mod); }
function visible() {
  const q = state.q.trim().toLowerCase();
  return state.items.filter((i) => i.module === state.mod && (!q || [i.code, i.name, i.detail, i.location, i.owner_name].join(' ').toLowerCase().includes(q)));
}

/* ---------- 화면 ---------- */
function render() {
  const cur = current();
  $('mods').innerHTML = MODS.map((m) => {
    const n = state.items.filter((i) => i.module === m.key).length;
    const on = m.key === state.mod;
    return '<button type="button" class="mod' + (on ? ' on' : '') + '" data-mod="' + m.key + '" aria-pressed="' + on + '"><span class="ico" style="background:' + m.color + '">' + icon(m.icon, 19) + '</span><span class="lbl">' + esc(m.label) + '</span><span class="cnt">' + n + '</span></button>';
  }).join('');
  $('mod-title').innerHTML = '<span class="ico big" style="background:' + cur.color + '">' + icon(cur.icon, 24) + '</span>' + esc(cur.label);
  $('mod-group').textContent = cur.group;
  $('col-detail').textContent = cur.col;
  const rows = visible();
  if (!rows.some((r) => r.id === state.sel)) state.sel = rows.length ? rows[0].id : null;
  $('rows').innerHTML = rows.map((r) => '<button type="button" class="row' + (r.id === state.sel ? ' on' : '') + '" data-id="' + r.id + '"><span class="muted">' + esc(r.code) + '</span><span class="nm"><span class="ico sm" style="background:' + cur.color + '">' + icon(cur.icon, 16) + '</span>' + esc(r.name) + '</span><span>' + esc(r.detail) + '</span><span><span class="chip">' + esc(r.location || '-') + '</span></span><span>' + esc(r.owner_name) + '</span></button>').join('');
  $('list-note').textContent = rows.length ? rows.length + '개 항목' : '항목이 없어요. "+ 항목 추가"로 넣어 보세요.';
  renderDetail(rows.find((r) => r.id === state.sel));
}
function renderDetail(r) {
  const cur = current();
  if (!r) { $('detail').innerHTML = '<div class="muted">항목을 고르면 여기에 자세히 나와요.</div>'; return; }
  const sample = r.meta && r.meta.sample ? '<span class="chip warm">예시 데이터</span>' : '';
  $('detail').innerHTML =
    '<div class="dhead"><span class="ico big" style="background:' + cur.color + '">' + icon(cur.icon, 26) + '</span><span class="chip">' + esc(r.code) + '</span>' + sample + '</div>' +
    '<h3>' + esc(r.name) + '</h3><div class="muted">' + esc(r.detail) + '</div>' +
    '<dl><div><dt>보관 위치</dt><dd>' + esc(r.location || '-') + '</dd></div><div><dt>담당</dt><dd>' + esc(r.owner_name || '-') + '</dd></div><div><dt>메모</dt><dd>' + esc(r.notes || '-') + '</dd></div><div><dt>마지막 수정</dt><dd>' + esc(new Date(r.updated_at).toLocaleDateString('ko-KR')) + '</dd></div></dl>' +
    (state.isAdmin ? '<button type="button" class="btn ghost" id="del-btn">삭제 (admin)</button>' : '');
  const del = $('del-btn');
  if (del) del.addEventListener('click', async () => {
    if (!confirm('"' + r.name + '" 항목을 삭제할까요?')) return;
    const { error } = await sb.from('inventory_items').delete().eq('id', r.id);
    if (error) { alert('삭제하지 못했어요: ' + error.message); return; }
    await loadItems();
  });
}

$('mods').addEventListener('click', (e) => { const b = e.target.closest('[data-mod]'); if (b) { state.mod = b.dataset.mod; state.sel = null; render(); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { state.sel = b.dataset.id; render(); } });
$('search').addEventListener('input', (e) => { state.q = e.target.value; render(); });

/* ---------- 홈 ---------- */
function renderHome() {
  $('stats').innerHTML = MODS.map((m) => {
    const n = state.items.filter((i) => i.module === m.key).length;
    return '<button type="button" class="stat" data-mod="' + m.key + '"><span class="ico big" style="background:' + m.color + '">' + icon(m.icon, 24) + '</span><span class="n">' + n + '</span><span class="l">' + esc(m.label) + '</span></button>';
  }).join('');
  const recent = state.items.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6);
  $('recent').innerHTML = recent.length ? recent.map((r) => {
    const m = MODS.find((x) => x.key === r.module) || MODS[0];
    return '<button type="button" class="rec" data-mod="' + r.module + '" data-id="' + r.id + '"><span class="ico sm" style="background:' + m.color + '">' + icon(m.icon, 16) + '</span><span class="muted">' + esc(r.code) + '</span><span class="nm">' + esc(r.name) + '</span><span class="chip">' + esc(r.location || '-') + '</span></button>';
  }).join('') : '<div class="muted" style="font-size:13px">아직 항목이 없어요.</div>';
}
function openFromHome(e) {
  const b = e.target.closest('[data-mod]');
  if (!b) return;
  state.mod = b.dataset.mod; state.sel = b.dataset.id || null; state.q = ''; $('search').value = '';
  render(); go('app');
}
$('stats').addEventListener('click', openFromHome);
$('recent').addEventListener('click', openFromHome);
$('home-add').addEventListener('click', () => { go('app'); $('add-btn').click(); });

/* ---------- 항목 추가 ---------- */
$('add-btn').addEventListener('click', () => { $('add-title').textContent = current().label + ' 추가'; $('add-msg').textContent = ''; $('add-form').reset(); $('add-dialog').showModal(); });
$('add-cancel').addEventListener('click', () => $('add-dialog').close());
$('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData($('add-form'));
  const row = { module: state.mod, name: String(f.get('name') || '').trim(), detail: String(f.get('detail') || '').trim(), location: String(f.get('location') || '').trim(), owner_name: String(f.get('owner_name') || '').trim(), notes: String(f.get('notes') || '').trim() };
  if (!row.name) { $('add-msg').textContent = '이름을 적어 주세요.'; return; }
  $('add-msg').textContent = '저장하는 중이에요…';
  const { data, error } = await sb.from('inventory_items').insert(row).select().single();
  if (error) { $('add-msg').textContent = '저장하지 못했어요: ' + error.message; return; }
  $('add-dialog').close();
  state.sel = data.id;
  await loadItems();
});
