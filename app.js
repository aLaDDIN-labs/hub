import { createClient } from './supabase.js';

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
const state = { items: [], mod: 'clone', sel: null, q: '', isAdmin: false, user: null, meId: null, projects: [], tasks: [], allTasks: [], miles: [], planTab: 'tasks', planMember: null, planYear: new Date().getFullYear() };
/* ---------- 언어 (한국어 / English) : 로그인, 메뉴, 멤버 화면부터 적용 ---------- */
const T = {
  ko: {
    nav_home: '홈', nav_inv: '인벤토리', nav_members: '멤버', logout: '로그아웃', search_ph: '시약, 스톡, 프로토콜 검색 (Enter)',
    login_title: '랩원 로그인', login_desc: '등록된 이메일을 적으면 로그인 코드를 보내 드려요.<br>비밀번호는 필요 없어요.', email_ph: '이메일', send_code: '로그인 코드 받기',
    code_desc: '메일에 온 숫자 코드를 이 화면에 입력하세요.<br>코드는 폰 등 어디서 확인해도 돼요.', code_ph: '코드', confirm: '확인',
    denied_title: '아직 등록되지 않았어요', denied_desc: '이 이메일은 랩원 목록에 없어요.<br>알라딘님께 등록을 요청해 주세요.',
    m_sending: '메일을 보내는 중이에요…', m_sent: '메일을 보냈어요. 코드를 입력하거나, 이 기기에서 메일의 링크를 눌러도 돼요.', m_fail: '보내지 못했어요. 잠시 뒤에 다시 해 주세요.',
    m_verifying: '확인하는 중이에요…', m_badcode: '코드가 맞지 않아요. 다시 확인해 주세요.',
    mem_title: '랩 멤버', mem_desc: '현재 멤버와 졸업생의 연락처를 모아 둔 목록이에요. 이 목록은 로그인한 랩 멤버만 볼 수 있어요.', mem_add: '+ 멤버 추가',
    f_member: '현재 멤버', f_alumni: '졸업생', f_all: '전체', mem_search_ph: '이름, 별명, 이메일 검색',
    count: (a, b) => '현재 ' + a + '명 · 졸업생 ' + b + '명', empty: '해당하는 멤버가 없어요.', edit: '수정', del: '삭제', admin: 'admin',
    d_add: '멤버 추가', d_edit: '멤버 수정', d_name_ko: '한글 이름 (Korean name)', d_name_en: '영어 이름 (English name)', d_nick: '별명 (nickname)', d_avatar: '아바타 글자 (선택, 1~2자)', d_email: '이메일 (현재 멤버는 필수 · 로그인에 쓰는 주소)',
    d_status: '현재 상태', d_phone: '전화번호', d_role: '권한', r_member: '일반 멤버', r_admin: 'admin (멤버 관리 가능)', cancel: '취소', save: '저장',
    e_name: '한글 이름이나 영어 이름 중 하나는 적어 주세요.', e_email: '현재 멤버는 이메일이 필요해요. (로그인에 쓰는 주소)', saving: '저장하는 중이에요…', e_save: '저장하지 못했어요: ', e_dup: '이미 등록된 이메일이에요.',
    e_load: '멤버 목록을 불러오지 못했어요: ', e_del: '삭제하지 못했어요: ',
    confirm_del: (n) => '"' + n + '" 멤버를 삭제할까요?\n삭제하면 이 사람은 더 이상 Hub에 들어올 수 없어요.', user_suffix: '님'
  },
  en: {
    nav_home: 'Home', nav_inv: 'Inventory', nav_members: 'Members', logout: 'Log out', search_ph: 'Search inventory (Enter)',
    login_title: 'Lab member login', login_desc: 'Enter your registered email and we will send you a login code.<br>No password needed.', email_ph: 'Email', send_code: 'Send login code',
    code_desc: 'Enter the numeric code from the email.<br>You can read the email on any device, such as your phone.', code_ph: 'Code', confirm: 'Confirm',
    denied_title: 'Not registered yet', denied_desc: 'This email is not on the lab member list.<br>Please ask the admin to register you.',
    m_sending: 'Sending the email…', m_sent: 'Email sent. Enter the code here, or open the link in the email on this device.', m_fail: 'Could not send the email. Please try again later.',
    m_verifying: 'Checking…', m_badcode: 'That code is not valid. Please check it again.',
    mem_title: 'Lab members', mem_desc: 'Contact list of current members and alumni. Only logged-in lab members can see it.', mem_add: '+ Add member',
    f_member: 'Current', f_alumni: 'Alumni', f_all: 'All', mem_search_ph: 'Name, nickname, email',
    count: (a, b) => a + ' current · ' + b + ' alumni', empty: 'No matching members.', edit: 'Edit', del: 'Delete', admin: 'admin',
    d_add: 'Add member', d_edit: 'Edit member', d_name_ko: 'Korean name', d_name_en: 'English name', d_nick: 'Nickname', d_avatar: 'Avatar letter (optional, 1-2 characters)', d_email: 'Email (required for current members, used to log in)',
    d_status: 'Status', d_phone: 'Phone number', d_role: 'Role', r_member: 'Member', r_admin: 'Admin (can manage members)', cancel: 'Cancel', save: 'Save',
    e_name: 'Please enter a Korean or English name.', e_email: 'Current members need an email (the one used to log in).', saving: 'Saving…', e_save: 'Could not save: ', e_dup: 'This email is already registered.',
    e_load: 'Could not load the member list: ', e_del: 'Could not delete: ',
    confirm_del: (n) => 'Delete "' + n + '"?\nThis person will no longer be able to enter the Hub.', user_suffix: ''
  }
};
let LANG = 'ko';
try { LANG = localStorage.getItem('hub-lang') || ((navigator.language || '').toLowerCase().startsWith('ko') ? 'ko' : 'en'); } catch (e) { LANG = 'ko'; }
const t = (k, ...args) => { const v = (T[LANG] && T[LANG][k] != null) ? T[LANG][k] : T.ko[k]; return typeof v === 'function' ? v(...args) : v; };
function applyLang() {
  document.documentElement.lang = LANG;
  $('logout-btn').title = t('logout'); $('logout-btn').setAttribute('aria-label', t('logout'));
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('#lang-seg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === LANG));
  if (state.name) $('user-name').textContent = state.name + t('user_suffix');
  if (state.members && state.members.length) state.members.sort((x, y) => (y.role === 'admin') - (x.role === 'admin') || (x.current_status === 'member' ? 0 : 1) - (y.current_status === 'member' ? 0 : 1) || pname(x).localeCompare(pname(y), LANG === 'ko' ? 'ko' : 'en'));
  if (typeof renderMembers === 'function' && state.members) renderMembers();
}
$('lang-seg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === LANG) return;
  LANG = b.dataset.lang;
  try { localStorage.setItem('hub-lang', LANG); } catch (err) { /* 저장 실패는 무시 */ }
  applyLang();
});



function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function icon(path, size) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="#214132" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
}
function show(id) {
  ['view-login', 'view-denied', 'view-home', 'view-app', 'view-members', 'view-plan'].forEach((v) => { $(v).hidden = v !== id; });
  const inApp = ['view-home', 'view-app', 'view-members', 'view-plan'].includes(id);
  $('nav').hidden = !inApp;
  $('userbox').hidden = !inApp;
  $('hsearch-wrap').hidden = !inApp;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', 'view-' + b.dataset.view === id));
}
function go(view) {
  show('view-' + view);
  try { if (view === 'plan') history.replaceState(null, '', '#plan'); else if (location.hash === '#plan') history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  if (view === 'home') { renderHomeData(); loadWeek().then(renderHomeData); }
  if (view === 'members') renderMembers();
  if (view === 'plan') openPlan();
}
$('nav').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); });

/* ---------- 로그인 ---------- */
let pendingEmail = '';
$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('login-email').value.trim();
  if (!email) return;
  $('login-msg').textContent = t('m_sending');
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true }
  });
  if (error) { $('login-msg').textContent = t('m_fail') + ' (' + error.message + ')'; return; }
  pendingEmail = email;
  $('code-step').hidden = false;
  $('login-code').focus();
  $('login-msg').textContent = t('m_sent');
});
async function verifyCode() {
  const token = $('login-code').value.trim();
  if (!pendingEmail || !token) return;
  $('login-msg').textContent = t('m_verifying');
  const { error } = await sb.auth.verifyOtp({ email: pendingEmail, token, type: 'email' });
  if (error) $('login-msg').textContent = t('m_badcode') + ' (' + error.message + ')';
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
  const me = await sb.from('lab_members').select('id,name_ko,name_en,nickname,avatar_letter').eq('email', (session.user.email || '').toLowerCase()).maybeSingle();
  state.name = (me.data && (me.data.nickname || me.data.name_ko || me.data.name_en)) || (session.user.email || '').split('@')[0];
  state.meId = (me.data && me.data.id) || null;
  state.avatar = (me.data && me.data.avatar_letter) || avLetter(me.data || { name_en: state.name });
  $('user-name').textContent = state.name + t('user_suffix');
  $('user-letter').textContent = state.avatar;
  await Promise.all([loadItems(), loadMembers(), loadProjects(), loadWeek()]);
  if (!state.started) { state.started = true; go(location.hash === '#plan' ? 'plan' : 'home'); }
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
    if (error) { alert(t('e_del') + error.message); return; }
    await loadItems();
  });
}

$('mods').addEventListener('click', (e) => { const b = e.target.closest('[data-mod]'); if (b) { state.mod = b.dataset.mod; state.sel = null; render(); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { state.sel = b.dataset.id; render(); } });
$('search').addEventListener('input', (e) => { state.q = e.target.value; render(); });

/* ---------- 홈 (디자인 보드 Hub를 그대로 옮김) ---------- */
const HMODS = [
  { key: 'inv', label: '인벤토리', sub: '시약 · 스톡 · 프로토콜', bg: '#FFB59A', icon: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
    who: 'Boxy', color: '#F59A00', say: '시약장 정리 끝! 필요한 서랍을 열어 볼까요?',
    title: '인벤토리', sub: '여섯 개의 서랍', cta: '인벤토리 열기', go: 'app', hotName: '인벤토리',
    drawers: [
      { title: 'Clone stock', text: '플라스미드와 글리세롤 스톡을 위치와 함께 관리해요.', bg: '#DCE8D8', mod: 'clone' },
      { title: 'Mammalian cell line', text: '세포주 바이알과 배양 이력을 한곳에서 봐요.', bg: '#FFDCC4', mod: 'cell' },
      { title: 'Antibody', text: '항체별 로트, 희석 조건, 재고를 정리해요.', bg: '#EDE8D4', mod: 'antibody' },
      { title: 'Chemical stock', text: '분말과 DMSO 스톡의 위치와 남은 양을 봐요.', bg: '#F8D6C4', mod: 'chemical' },
      { title: 'Compound library', text: '라이브러리 플레이트와 합성 화합물을 연결해요.', bg: '#E5DBC0', mod: 'library' },
      { title: 'Protocols', text: '버전이 있는 실험 프로토콜을 모아 둬요.', bg: '#DDE8C3', mod: 'protocol' } ] },
  { key: 'cmp', label: '계산 결과', sub: '도킹 · MD · 스코어링', bg: '#9CC9AE', icon: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
    who: 'Spark', color: '#3F8A63', say: '계산이 돌고 있어요. 끝난 결과부터 보여 줄게요!',
    title: '계산 결과', sub: 'RunPod와 랩 서버 기록 (예시 화면 · 준비 중)', cta: '준비 중', hotName: '계산 결과',
    items: [
      { title: '[작업 이름]', text: '도킹 · 랩 서버 · 실행 중', tag: '실행 중', bg: '#D6E6D2' },
      { title: '[작업 이름]', text: 'MD · RunPod · 완료', tag: '완료', bg: '#D6E6D2' },
      { title: '[작업 이름]', text: '스코어링 · 랩 서버 · 대기', tag: '대기', bg: '#D6E6D2' } ] },
  { key: 'note', label: '랩노트 위키', sub: '노트 검색 · 질문', bg: '#7FB5B0', icon: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
    who: 'Owly', color: '#3F7F72', say: '노트에서 찾고 싶은 게 있으면 물어보세요!',
    title: '랩노트 위키', sub: '최근 노트 (예시 화면 · 준비 중)', cta: '준비 중', hotName: '랩노트 위키',
    items: [
      { title: 'BLI kinetics · TEAD4_plate01', text: '2026-12-10 · 화합물 여섯 개를 피팅했고 서명 후 검토를 기다려요.', tag: 'BLI', bg: '#EDE8D4' },
      { title: '[노트 제목]', text: '[작성일] · [요약 한 줄]', tag: '자유 작성', bg: '#EDE8D4' },
      { title: '[노트 제목]', text: '[작성일] · [요약 한 줄]', tag: 'FP assay', bg: '#EDE8D4' } ] },
  { key: 'chat', label: '프로젝트 채널', sub: '프로젝트별 대화', bg: '#A9D08C', icon: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    who: 'Chatty', color: '#4B9A5A', say: '오늘 새 이야기가 있어요. 채널을 열어 볼까요?',
    title: '프로젝트 채널', sub: '채널별 최근 대화 (예시 화면 · 준비 중)', cta: '준비 중', hotName: '프로젝트 채널',
    items: [
      { title: '# TEAD4', text: '[멤버] · [최근 메시지 한 줄]', tag: '새 글 [N]', bg: '#DDEBD0' },
      { title: '# GSPT1', text: '[멤버] · [최근 메시지 한 줄]', tag: '새 글 [N]', bg: '#DDEBD0' },
      { title: '# 자유 이야기', text: '[멤버] · [최근 메시지 한 줄]', tag: '새 글 [N]', bg: '#DDEBD0' } ] }
];
const SW = 1748, SH = 700;
const HCHARS = {
  inv:  { src: './inv.png',  box: [0, 86, 608, 614],    body: [170, 230, 470, 650],  dur: '3.3s', dly: '-0.4s', dep: '8px' },
  cmp:  { src: './cmp.png',  box: [479, 63, 431, 637],  body: [510, 310, 880, 650],  dur: '3.7s', dly: '-1.6s', dep: '5px' },
  note: { src: './note.png', box: [793, 0, 503, 700],   body: [865, 230, 1255, 620], dur: '4.2s', dly: '-0.9s', dep: '10px' },
  chat: { src: './chat.png', box: [1191, 123, 557, 577], body: [1245, 300, 1555, 650], dur: '3.5s', dly: '-2.2s', dep: '6px' }
};
const HFLOATERS = [
  { src: './f1.png', box: [1, 0, 624, 263],    dur: '5.4s', dly: '-1s',  dep: '-14px' },
  { src: './f2.png', box: [1250, 0, 498, 263], dur: '6.2s', dly: '-3s',  dep: '-14px' },
  { src: './f3.png', box: [611, 0, 509, 177],  dur: '4.8s', dly: '-2s',  dep: '-18px' }
];
const STATE_STYLE = {
  doing: 'background:#214132;color:#FFFDF7;',
  done: 'background:#E9E1C9;color:#7D7D69;'
};
const STATE_LABEL = { doing: '진행 중', done: '완료' };
const hs = { mod: 'inv', view: 'all', pick: null };
const pc = (v, t) => (v / t * 100).toFixed(3) + '%';
const bs = (b) => 'left:' + pc(b[0], SW) + ';top:' + pc(b[1], SH) + ';width:' + pc(b[2], SW) + ';height:' + pc(b[3], SH) + ';';
const CARD = 'background:#FFFDF7;border-radius:26px;padding:20px;display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 24px rgba(120,95,40,.10)';
const JUA = "font-family:var(--hf);font-weight:600;";

function mountHome() {
  const root = $('home-root');
  if (!root || root.dataset.built) return;
  root.dataset.built = '1';
  root.innerHTML =
    '<section id="hub-hero" aria-label="캐릭터 홈" style="background:linear-gradient(#EDE8FF,#F7F4FF);border-radius:36px;overflow:hidden;display:flex;flex-direction:column">' +
    '<div style="position:relative;z-index:20;padding:34px 44px 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:14px"><div>' +
    '<h1 id="home-hello" style="margin:0;' + JUA + 'font-weight:400;font-size:46px;line-height:1.1">안녕하세요!</h1>' +
    '<p style="margin:10px 0 0;font-size:15px;color:#6A6A59">연구실 친구들이 기다리고 있어요. 눌러 보면 해당 공간으로 안내해 줘요.</p></div>' +
    '<span style="background:#FFFDF7;border-radius:22px;padding:11px 20px;font-size:13px;color:#6A6A59">친구에게 마우스를 올려 보세요</span></div>' +
    '<div id="hub-stage" style="position:relative;z-index:1;width:100%;aspect-ratio:1748/700;margin-top:-8px"><img src="./plate.png" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block"></div>' +
    '<div style="position:relative;z-index:30;padding:0 28px 22px;margin-top:-4px"><div style="background:#FFFDF7;border-radius:30px;padding:14px 24px;display:flex;align-items:center;gap:12px;font-size:15px;box-shadow:0 8px 24px rgba(120,95,40,.10)">' +
    '<span id="say-dot" style="width:14px;height:14px;border-radius:7px;flex:none"></span><span><b id="say-who" style="' + JUA + 'font-weight:400;font-size:17px"></b> <span style="color:#7D7D69">·</span> <span id="say-text"></span></span></div></div>' +
    '<div id="hmods" style="position:relative;z-index:30;padding:0 28px 28px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px"></div></section>' +

    '<section aria-label="이번 주 목표" style="display:flex;flex-wrap:wrap;gap:20px;align-items:stretch">' +
    '<div style="flex:999 1 640px;min-width:0;background:#FFFDF7;border-radius:32px;padding:24px;display:flex;flex-direction:column;gap:16px;box-shadow:0 8px 24px rgba(120,95,40,.10)">' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div><h2 style="margin:0;' + JUA + 'font-weight:400;font-size:30px">이번 주 목표</h2>' +
    '<div id="wk-sub" style="font-size:13px;color:#7D7D69;margin-top:3px"></div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><button type="button" id="plan-link" style="font-size:13px;color:#214132;background:#F6F3E9;border:none;border-radius:18px;padding:0 16px;height:44px">전체 계획 보기 →</button>' +
    '<div id="hviews" role="group" aria-label="보기" style="display:flex;background:#F6F3E9;border-radius:22px;padding:4px"></div></div></div>' +
    '<div id="hmembers" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px"></div></div>' +

    '<aside class="dark" style="flex:1 1 320px;max-width:400px;min-width:0;background:#2B2350;color:#FFFFFF;box-shadow:0 4px 0 rgba(43,35,80,0.18);border-radius:32px;padding:24px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box">' +
    '<div><div style="' + JUA + 'font-size:24px">내 한 주 적기</div><div style="font-size:12px;color:#E6DCFF;margin-top:3px">월요일에 한 번, 한 줄이면 충분해요 (여러 개 추가할 수 있어요)</div></div>' +
    '<div style="font-size:13px;color:#E6DCFF">프로젝트</div>' +
    '<div id="hpicks" role="group" aria-label="프로젝트 선택" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
    '<div style="display:flex;gap:8px"><input id="wk-input" type="text" maxlength="200" placeholder="이번 주 하고 싶은 것" aria-label="이번 주 하고 싶은 것" style="flex:1;min-width:0;height:46px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"><button type="button" id="wk-add" style="height:46px;border-radius:23px;border:none;background:#F59A00;color:#214132;' + JUA + 'font-size:16px;padding:0 20px;flex:none">추가</button></div>' +
    '<div id="wk-msg" role="status" style="font-size:12px;color:#FFD9A0"></div>' +
    '<div id="wk-mine" style="display:flex;flex-direction:column;gap:8px"></div>' +
    '<div style="height:1px;background:#4A3F85"></div>' +
    '<label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:#E6DCFF">금요일에, 하고 싶을 때만 · 이번 주 알게 된 것 (준비 중)<input type="text" disabled placeholder="예상 밖의 결과나 바뀐 방향도 좋아요" style="height:46px;box-sizing:border-box;border-radius:16px;border:none;background:#3D3470;padding:0 14px;font-family:inherit;font-size:14px;color:#FFFFFF"></label>' +
    '<div style="background:#3D3470;border-radius:18px;padding:14px;font-size:13px;line-height:1.6;color:#F1ECFF">목표는 지도이지 계약이 아니에요. 계획이 바뀌어도 이유를 쓰지 않아도 돼요. 바뀐 방향이 다음 주의 아이디어가 돼요.</div></aside></section>' +

    '<section style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:12px;justify-content:space-between">' +
    '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><h2 id="ptitle" style="margin:0;' + JUA + 'font-weight:400;font-size:30px"></h2><span id="psub" style="font-size:13px;color:#7D7D69"></span></div>' +
    '<button type="button" id="pcta" style="font-size:13px;color:#214132;background:#FFFDF7;border:none;box-shadow:0 4px 12px rgba(120,95,40,.12);border-radius:18px;padding:9px 18px"></button></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:stretch"><div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:14px"><div id="pitems" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px"></div></div>' +
    '<aside style="flex:1 1 300px;max-width:400px;min-width:0;display:flex;flex-direction:column;gap:14px"><div style="' + CARD + ';gap:12px"><div style="' + JUA + 'font-size:20px">이번 주 한눈에</div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>등록된 항목</span><b id="stat-total">-</b></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>실행 중인 계산</span><b>[N]</b></div>' +
    '<div style="display:flex;justify-content:space-between;font-size:14px;padding-top:10px;border-top:1px solid #F5F1E7"><span>계획 밖에서 나온 것</span><b>[N]</b></div></div>' +
    '<div style="background:#FFF1D6;border-radius:26px;padding:20px;display:flex;flex-direction:column;gap:8px;flex:1"><div style="' + JUA + 'font-size:18px">오늘의 한마디</div>' +
    '<div style="font-size:13px;line-height:1.6;color:#6A6A59">실패한 실험도 이 랩의 기록이에요. 결과가 예상과 달라도 랩노트에 그대로 남겨 두면 돼요.</div></div></aside></div></section>';

  /* 캐릭터 무대는 한 번만 만들고, 선택 표시만 바꿔요 */
  const st = $('hub-stage');
  HFLOATERS.forEach((f) => {
    const d = document.createElement('div');
    d.className = 'float';
    d.setAttribute('style', bs(f.box) + '--dur:' + f.dur + ';--dly:' + f.dly + ';--dep:' + f.dep + ';');
    d.innerHTML = '<img src="' + f.src + '" alt="">';
    st.appendChild(d);
  });
  HMODS.forEach((m) => {
    const c = HCHARS[m.key], b = c.box, body = c.body;
    const ox = ((body[0] + body[2]) / 2 - b[0]) / b[2] * 100, oy = (650 - b[1]) / b[3] * 100;
    const d = document.createElement('div');
    d.className = 'char'; d.id = 'c-' + m.key;
    d.setAttribute('style', bs(b) + 'transform-origin:' + ox.toFixed(1) + '% ' + oy.toFixed(1) + '%;--dur:' + c.dur + ';--dly:' + c.dly + ';--dep:' + c.dep + ';');
    d.innerHTML = '<img src="' + c.src + '" alt="">' +
      '<button type="button" class="hot" data-k="' + m.key + '" aria-label="' + esc(m.hotName) + '" style="left:' + ((body[0] - b[0]) / b[2] * 100).toFixed(2) + '%;top:' + ((body[1] - b[1]) / b[3] * 100).toFixed(2) + '%;width:' + ((body[2] - body[0]) / b[2] * 100).toFixed(2) + '%;height:' + ((body[3] - body[1]) / b[3] * 100).toFixed(2) + '%;"><span class="chip" style="background:#214132;color:#FFFDF7;border-radius:16px;padding:6px 14px;font-size:13px">' + esc(m.hotName) + '</span></button>';
    d.addEventListener('animationend', () => d.classList.remove('jump'));
    st.appendChild(d);
  });
  $('wk-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTask(); } });
  const hero = $('hub-hero');
  hero.addEventListener('pointermove', (e) => {
    const r = st.getBoundingClientRect();
    st.style.setProperty('--px', Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)).toFixed(3));
    st.style.setProperty('--py', Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => { st.style.setProperty('--px', '0'); st.style.setProperty('--py', '0'); });

  root.addEventListener('click', (e) => {
    const hot = e.target.closest('.hot'); if (hot) return choose(hot.dataset.k);
    const mod = e.target.closest('[data-hm]'); if (mod) return choose(mod.dataset.hm);
    const vw = e.target.closest('[data-hv]'); if (vw) { hs.view = vw.dataset.hv; return renderHomeData(); }
    const pk = e.target.closest('[data-hp]'); if (pk) { hs.pick = pk.dataset.hp; return renderHomeData(); }
    const tg = e.target.closest('[data-tg]'); if (tg) return toggleTask(tg.dataset.tg);
    const dl = e.target.closest('[data-tdel]'); if (dl) return deleteTask(dl.dataset.tdel);
    if (e.target.closest('#wk-add')) return addTask();
    if (e.target.closest('#plan-link')) return go('plan');
    const dr = e.target.closest('[data-drawer]'); if (dr) { state.mod = dr.dataset.drawer; state.sel = null; state.q = ''; $('search').value = ''; render(); return go('app'); }
    if (e.target.closest('#pcta')) { const cur = HMODS.find((x) => x.key === hs.mod); if (cur.go) go(cur.go); }
  });
}
function choose(key) {
  hs.mod = key;
  const el = $('c-' + key);
  if (el) { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump'); }
  renderHomeData();
}
function renderHomeData() {
  if (!$('home-root') || !$('home-root').dataset.built) return;
  const cur = HMODS.find((m) => m.key === hs.mod);
  $('home-hello').textContent = '안녕하세요, ' + (state.name || '') + '님!';
  $('say-dot').style.background = cur.color; $('say-who').textContent = cur.who; $('say-text').textContent = cur.say;
  $('hmods').innerHTML = HMODS.map((m) => {
    const on = m.key === hs.mod;
    return '<button type="button" class="hmod" data-hm="' + m.key + '" aria-pressed="' + on + '" style="display:flex;align-items:center;gap:14px;border:none;border-radius:26px;padding:16px 18px;color:#214132;background:' + m.bg + ';transform:' + (on ? 'translateY(-4px)' : 'none') + ';box-shadow:' + (on ? '0 14px 26px rgba(33,65,50,.32)' : '0 6px 14px rgba(33,65,50,.10)') + ';">' +
      '<span style="width:46px;height:46px;border-radius:23px;background:#FFFDF7;display:flex;align-items:center;justify-content:center;flex:none"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#214132" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + m.icon + '"/></svg></span>' +
      '<span style="text-align:left"><span style="display:block;' + JUA + 'font-size:19px">' + esc(m.label) + '</span><span style="display:block;font-size:12px;color:#59594B;margin-top:2px">' + esc(m.sub) + '</span></span></button>';
  }).join('');
  HMODS.forEach((m) => {
    const img = document.querySelector('#c-' + m.key + ' img'), chip = document.querySelector('#c-' + m.key + ' .chip');
    if (img) img.style.filter = m.key === hs.mod ? 'drop-shadow(0 0 14px rgba(255,255,255,0.95))' : '';
    if (chip) chip.style.opacity = m.key === hs.mod ? '1' : '';
  });
  const seg = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
  $('hviews').innerHTML = [['all', '전체'], ['mine', '내 목표']].map((v) => '<button type="button" data-hv="' + v[0] + '" aria-pressed="' + (hs.view === v[0]) + '" style="' + seg(hs.view === v[0]) + '">' + v[1] + '</button>').join('');
  renderWeek();
  $('ptitle').textContent = cur.title; $('psub').textContent = cur.sub; $('pcta').textContent = cur.cta; $('pcta').disabled = !cur.go; $('pcta').style.opacity = cur.go ? '1' : '.55';
  if (cur.drawers) {
    $('pitems').innerHTML = cur.drawers.map((d) => { const n = state.items.filter((i) => i.module === d.mod).length; return '<article class="hcard" data-drawer="' + d.mod + '" style="' + CARD + '"><div style="display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:20px;background:' + d.bg + ';flex:none"></span><span style="' + JUA + 'font-size:19px">' + d.title + '</span></div><div style="font-size:13px;line-height:1.6;color:#6A6A59">' + d.text + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 11px;border-radius:12px;background:#F6F3E9;color:#59594B">' + n + '개</span></div></article>'; }).join('');
  } else {
    $('pitems').innerHTML = cur.items.map((i) => '<article style="' + CARD + '"><div style="display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:20px;background:' + i.bg + ';flex:none"></span><span style="' + JUA + 'font-size:19px">' + esc(i.title) + '</span></div><div style="font-size:13px;line-height:1.6;color:#6A6A59">' + esc(i.text) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 11px;border-radius:12px;background:#F6F3E9;color:#59594B">' + esc(i.tag) + '</span></div></article>').join('');
  }
  $('stat-total').textContent = state.items.length + '개';
}
function renderHome() { renderHomeData(); }

/* ---------- 멤버 ---------- */
function pname(m) { return (LANG === 'ko' ? (m.name_ko || m.name_en) : (m.name_en || m.name_ko)) || m.email || ''; }
function oname(m) { const p = pname(m); const o = LANG === 'ko' ? m.name_en : m.name_ko; return o && o !== p ? o : ''; }
function avLetter(m) {
  if (m.avatar_letter) return m.avatar_letter;
  const s = [m.name_en, m.nickname, m.name_ko, m.email].filter(Boolean).join(' ');
  const lat = s.match(/[A-Za-z]/);
  return (lat ? lat[0] : (s.charAt(0) || '?')).toUpperCase();
}
state.members = []; state.mf = 'member'; state.mq = '';
async function loadMembers() {
  const { data, error } = await sb.from('lab_members').select('*');
  if (error) { $('mem-note').textContent = t('e_load') + error.message; return; }
  state.members = (data || []).slice().sort((x, y) =>
    (y.role === 'admin') - (x.role === 'admin') ||
    (x.current_status === 'member' ? 0 : 1) - (y.current_status === 'member' ? 0 : 1) ||
    pname(x).localeCompare(pname(y), LANG === 'ko' ? 'ko' : 'en'));
  renderMembers();
}
function renderMembers() {
  $('mem-add').hidden = !state.isAdmin;
  document.querySelectorAll('#mem-filter button').forEach((b) => b.classList.toggle('on', b.dataset.f === state.mf));
  const q = state.mq.trim().toLowerCase();
  const rows = state.members.filter((m) => (state.mf === 'all' || m.current_status === state.mf) && (!q || [m.name_ko, m.name_en, m.nickname, m.email || ''].join(' ').toLowerCase().includes(q)));
  const cnt = (s) => state.members.filter((m) => m.current_status === s).length;
  $('mem-note').textContent = t('count', cnt('member'), cnt('alumni'));
  $('mem-list').innerHTML = rows.length ? rows.map((m) => {
    const title = esc(pname(m)) + (m.nickname ? ' <span class="sub2">(' + esc(m.nickname) + ')</span>' : '');
    const other = oname(m) ? '<div class="sub2">' + esc(oname(m)) + '</div>' : '';
    const adm = m.role === 'admin' ? '<span class="chip warm">' + t('admin') + '</span>' : '';
    const st = m.current_status === 'alumni' ? '<span class="chip">' + t('f_alumni') + '</span>' : '<span class="chip">' + t('f_member') + '</span>';
    const phone = m.phone_number ? '<div class="sub2">' + esc(m.phone_number) + '</div>' : '';
    const ctl = state.isAdmin ? '<div class="row2"><button type="button" class="mini" data-medit="' + esc(m.id) + '">' + t('edit') + '</button><button type="button" class="mini" data-mdel="' + esc(m.id) + '">' + t('del') + '</button></div>' : '';
    return '<article class="mcard"><div class="top"><span class="av2">' + esc(avLetter(m)) + '</span><div><div class="nm2">' + title + '</div>' + other + '<div style="display:flex;gap:6px;margin-top:4px">' + st + adm + '</div></div></div>' +
      (m.email ? '<a href="mailto:' + esc(m.email) + '">' + esc(m.email) + '</a>' : '') + phone + ctl + '</article>';
  }).join('') : '<div class="muted" style="font-size:13px">' + t('empty') + '</div>';
}
$('mem-filter').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { state.mf = b.dataset.f; renderMembers(); } });
$('mem-search').addEventListener('input', (e) => { state.mq = e.target.value; renderMembers(); });
let memEditing = null;
function openMember(m) {
  memEditing = m ? m.id : null;
  $('mem-title').textContent = m ? t('d_edit') : t('d_add');
  $('mem-msg').textContent = '';
  const f = $('mem-form'); f.reset();
  if (m) { f.name_ko.value = m.name_ko || ''; f.name_en.value = m.name_en || ''; f.nickname.value = m.nickname || ''; f.avatar_letter.value = m.avatar_letter || ''; f.email.value = m.email || ''; f.current_status.value = m.current_status; f.phone_number.value = m.phone_number || ''; f.role.value = m.role; }
  $('mem-dialog').showModal();
}
$('mem-add').addEventListener('click', () => openMember(null));
$('mem-cancel').addEventListener('click', () => $('mem-dialog').close());
$('mem-list').addEventListener('click', async (e) => {
  const ed = e.target.closest('[data-medit]');
  if (ed) { openMember(state.members.find((m) => m.id === ed.dataset.medit)); return; }
  const dl = e.target.closest('[data-mdel]');
  if (dl) {
    const m = state.members.find((x) => x.id === dl.dataset.mdel);
    if (!m || !confirm(t('confirm_del', pname(m)))) return;
    const { error } = await sb.from('lab_members').delete().eq('id', m.id);
    if (error) { alert(t('e_del') + error.message); return; }
    await loadMembers();
  }
});
$('mem-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData($('mem-form'));
  const row = { name_ko: String(f.get('name_ko') || '').trim() || null, name_en: String(f.get('name_en') || '').trim() || null, nickname: String(f.get('nickname') || '').trim() || null, avatar_letter: String(f.get('avatar_letter') || '').trim() || null, email: String(f.get('email') || '').trim().toLowerCase() || null, current_status: f.get('current_status'), phone_number: String(f.get('phone_number') || '').trim() || null, role: f.get('role') };
  if (!row.name_ko && !row.name_en) { $('mem-msg').textContent = t('e_name'); return; }
  if (row.current_status === 'member' && !row.email) { $('mem-msg').textContent = t('e_email'); return; }
  $('mem-msg').textContent = t('saving');
  const { error } = memEditing ? await sb.from('lab_members').update(row).eq('id', memEditing) : await sb.from('lab_members').insert(row);
  if (error) { $('mem-msg').textContent = t('e_save') + (error.code === '23505' ? t('e_dup') : error.message); return; }
  $('mem-dialog').close();
  await loadMembers();
});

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

$('hsearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { state.q = e.target.value; $('search').value = e.target.value; render(); go('app'); } });

/* ---------- 주간 할일 (홈) ---------- */
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
function mondayOf(d) { const x = new Date((d || new Date()).getFullYear(), (d || new Date()).getMonth(), (d || new Date()).getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const weekKey = () => ymd(mondayOf());
function weekLabel(ws) { const a = new Date(ws + 'T00:00:00'); const b = new Date(a); b.setDate(b.getDate() + 6); return (a.getMonth() + 1) + '/' + a.getDate() + ' ~ ' + (b.getMonth() + 1) + '/' + b.getDate(); }
const projName = (id) => { const p = state.projects.find((x) => x.id === id); return p ? p.name : '기타'; };
const memberById = (id) => state.members.find((m) => m.id === id);
const AVCOL = ['#F8D6C4', '#FFDCC4', '#D6E6D2', '#EDE8D4', '#DDEBD0', '#E5DBC0'];
const avColor = (id) => { let h = 0; String(id).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 997; }); return AVCOL[h % AVCOL.length]; };
const canEdit = (task) => state.isAdmin || task.member_id === state.meId;

async function loadProjects() {
  const { data } = await sb.from('projects').select('id,name,sort').eq('active', true).order('sort');
  state.projects = data || [];
  if (!hs.pick && state.projects.length) hs.pick = state.projects[0].id;
}
async function loadWeek() {
  const { data } = await sb.from('weekly_tasks').select('id,member_id,week_start,project_id,title,status,created_at').eq('week_start', weekKey()).order('created_at');
  state.tasks = data || [];
}
function statusBtn(task, dark) {
  const st = '<span style="font-size:12px;padding:3px 10px;border-radius:12px;' + STATE_STYLE[task.status] + '">' + STATE_LABEL[task.status] + '</span>';
  return canEdit(task) ? '<button type="button" data-tg="' + task.id + '" title="눌러서 바꾸기" aria-label="' + esc(task.title) + ' 상태 바꾸기" style="border:none;background:none;padding:0">' + st + '</button>' : st;
}
function renderWeek() {
  if (!state.members) return;
  const sub = '이번 주 (' + weekLabel(weekKey()) + ') · 진행 중/완료 단추를 눌러 바꿀 수 있어요. 기한이나 지연 표시는 없어요';
  $('wk-sub').textContent = sub;
  const seg = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
  $('hviews').innerHTML = [['all', '전체'], ['mine', '내 목표']].map((v) => '<button type="button" data-hv="' + v[0] + '" aria-pressed="' + (hs.view === v[0]) + '" style="' + seg(hs.view === v[0]) + '">' + v[1] + '</button>').join('');
  const byMember = new Map();
  state.tasks.forEach((tk) => { if (!byMember.has(tk.member_id)) byMember.set(tk.member_id, []); byMember.get(tk.member_id).push(tk); });
  let ids = [...byMember.keys()];
  if (state.meId) { ids = ids.filter((x) => x !== state.meId); if (hs.view === 'mine' || byMember.has(state.meId)) ids.unshift(state.meId); }
  if (hs.view === 'mine') ids = state.meId ? [state.meId] : [];
  const order = (state.members || []).map((m) => m.id);
  const rest = ids.filter((x) => x !== state.meId).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  ids = (ids.includes(state.meId) ? [state.meId] : []).concat(rest);
  if (!ids.length) { $('hmembers').innerHTML = '<div style="grid-column:1/-1;font-size:14px;color:#7D7D69;padding:8px 2px">아직 적은 목표가 없어요. 오른쪽에서 한 줄 적어 보세요.</div>'; }
  else $('hmembers').innerHTML = ids.map((id) => {
    const m = memberById(id) || { name_en: '?' }; const goals = byMember.get(id) || [];
    return '<article style="background:#F6F0E1;border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;align-items:center;gap:10px"><span style="width:34px;height:34px;border-radius:17px;background:' + avColor(id) + ';color:#214132;display:flex;align-items:center;justify-content:center;' + JUA + 'font-size:16px">' + esc(avLetter(m)) + '</span><span style="font-size:15px;font-weight:500">' + esc(m.nickname || pname(m)) + '</span></div>' +
      (goals.length ? goals.map((g) => '<div style="display:flex;flex-direction:column;gap:7px;padding-top:11px;border-top:1px solid #ECE4D0"><div style="font-size:14px;line-height:1.5' + (g.status === 'done' ? ';color:#7D7D69;text-decoration:line-through' : '') + '">' + esc(g.title) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:12px;padding:3px 10px;border-radius:12px;background:#EFE7D2;color:#59594B">' + esc(projName(g.project_id)) + '</span>' + statusBtn(g) + '</div></div>').join('') : '<div style="font-size:13px;color:#7D7D69;padding-top:8px;border-top:1px solid #ECE4D0">이번 주에는 아직 적지 않았어요.</div>') + '</article>';
  }).join('');
  $('hpicks').innerHTML = state.projects.map((p) => { const on = hs.pick === p.id; return '<button type="button" data-hp="' + p.id + '" aria-pressed="' + on + '" style="border:none;border-radius:16px;padding:0 14px;height:34px;font-size:13px;background:' + (on ? '#FFFFFF' : '#3D3470') + ';color:' + (on ? '#2B2350' : '#FFFFFF') + ';">' + esc(p.name) + '</button>'; }).join('');
  const mine = state.tasks.filter((x) => x.member_id === state.meId);
  $('wk-mine').innerHTML = mine.length ? mine.map((g) => '<div style="display:flex;align-items:center;gap:8px;background:#3D3470;border-radius:16px;padding:8px 8px 8px 14px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.4;color:#FFFFFF' + (g.status === 'done' ? ';opacity:.6;text-decoration:line-through' : '') + '"><span style="color:#E6DCFF">[' + esc(projName(g.project_id)) + ']</span> ' + esc(g.title) + '</div>' + statusBtn(g) + '<button type="button" data-tdel="' + g.id + '" aria-label="삭제" title="삭제" style="border:none;background:none;color:#E6DCFF;font-size:18px;padding:0 6px">×</button></div>').join('') : '<div style="font-size:12px;color:#E6DCFF">아직 적은 것이 없어요.</div>';
}
async function addTask() {
  const inp = $('wk-input'); const title = inp.value.trim();
  const msg = $('wk-msg'); msg.textContent = '';
  if (!title) { msg.textContent = '하고 싶은 것을 한 줄 적어 주세요.'; return; }
  if (!state.meId) { msg.textContent = '내 멤버 정보를 찾지 못했어요. 알라딘님께 문의해 주세요.'; return; }
  if (!hs.pick) { msg.textContent = '프로젝트를 골라 주세요.'; return; }
  const { data, error } = await sb.from('weekly_tasks').insert({ member_id: state.meId, week_start: weekKey(), project_id: hs.pick, title }).select('id,member_id,week_start,project_id,title,status,created_at').single();
  if (error) { msg.textContent = '저장하지 못했어요: ' + error.message; return; }
  state.tasks.push(data); inp.value = ''; inp.focus(); renderWeek();
}
async function toggleTask(id) {
  const tk = [...state.tasks, ...state.allTasks].find((x) => x.id === id); if (!tk) return;
  const next = tk.status === 'done' ? 'doing' : 'done';
  const { error } = await sb.from('weekly_tasks').update({ status: next, done_at: next === 'done' ? new Date().toISOString() : null }).eq('id', id);
  if (error) { $('wk-msg').textContent = '바꾸지 못했어요: ' + error.message; return; }
  state.tasks.concat(state.allTasks).forEach((x) => { if (x.id === id) x.status = next; });
  renderWeek(); if (!$('view-plan').hidden) renderPlan();
}
async function deleteTask(id) {
  const { error } = await sb.from('weekly_tasks').delete().eq('id', id);
  if (error) { $('wk-msg').textContent = '지우지 못했어요: ' + error.message; return; }
  state.tasks = state.tasks.filter((x) => x.id !== id); state.allTasks = state.allTasks.filter((x) => x.id !== id); renderWeek();
}

/* ---------- 계획 화면 : 연구원별 누적 할일 + 프로젝트 마일스톤 ---------- */
async function openPlan() {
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
const PSEG = (on) => 'border:none;border-radius:18px;padding:0 16px;height:36px;font-size:13px;color:' + (on ? '#FFFDF7' : '#6A6A59') + ';background:' + (on ? '#214132' : 'transparent') + ';';
function renderPlan() {
  $('plan-tabs').innerHTML = [['tasks', '연구원별 할일'], ['ms', '프로젝트 마일스톤']].map((x) => '<button type="button" data-pt="' + x[0] + '" aria-pressed="' + (state.planTab === x[0]) + '" style="' + PSEG(state.planTab === x[0]) + '">' + x[1] + '</button>').join('');
  $('plan-body').innerHTML = state.planTab === 'tasks' ? planTasksHtml() : planMilesHtml();
}
function planTasksHtml() {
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
const MONTHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
function planMilesHtml() {
  const y = state.planYear; const nowM = (new Date().getFullYear() === y) ? new Date().getMonth() + 1 : 0;
  const list = state.miles.filter((x) => x.year === y);
  const ctl = '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><div class="seg"><button type="button" data-py="-1" aria-label="이전 해">◀</button><button type="button" disabled style="color:#214132;font-weight:700;padding:0 10px">' + y + '</button><button type="button" data-py="1" aria-label="다음 해">▶</button></div><button type="button" class="btn" id="ms-add" style="height:40px;font-size:15px">+ 마일스톤</button>' +
    (state.isAdmin ? '<span style="display:flex;gap:6px;margin-left:auto"><input id="proj-new" maxlength="40" placeholder="새 프로젝트 이름" aria-label="새 프로젝트 이름" style="height:40px;border:none;border-radius:20px;padding:0 14px;background:#F1E9D4;font-size:13px"><button type="button" class="btn ghost" id="proj-add">프로젝트 추가</button></span>' : '') + '</div>';
  const grid = 'display:grid;grid-template-columns:minmax(150px,200px) repeat(12,minmax(48px,1fr));align-items:center';
  const lines = 'background-image:repeating-linear-gradient(90deg,transparent 0,transparent calc(100%/12 - 1px),#EFE7D2 calc(100%/12 - 1px),#EFE7D2 calc(100%/12))';
  const header = '<div style="' + grid + ';position:sticky;top:0"><div></div>' + MONTHS.map((m, i) => '<div style="text-align:center;font-size:12px;padding:6px 0;color:' + (i + 1 === nowM ? '#214132;font-weight:700;background:#FFE9C7;border-radius:10px' : '#7D7D69') + '">' + m + '월</div>').join('') + '</div>';
  const projs = state.projects.filter((p) => p.name !== '기타' || list.some((x) => x.project_id === p.id));
  const rows = projs.map((p) => {
    const ms = list.filter((x) => x.project_id === p.id);
    const avg = ms.length ? Math.round(ms.reduce((a, x) => a + x.progress, 0) / ms.length) : null;
    let h = '<div style="display:flex;align-items:baseline;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid #ECE4D0"><span style="font-family:var(--hf);font-weight:600;font-size:18px">' + esc(p.name) + '</span><span class="muted" style="font-size:12px">' + (avg === null ? '마일스톤 없음' : '평균 진행 ' + avg + '%') + '</span></div>';
    h += ms.map((x) => '<div style="' + grid + ';margin-top:6px"><button type="button" data-ms="' + x.id + '" title="눌러서 수정" style="text-align:left;border:none;background:none;font-size:13px;line-height:1.35;padding:6px 8px 6px 0;color:#214132">' + esc(x.title) + '</button>' +
      '<div style="grid-column:2 / span 12;display:grid;grid-template-columns:repeat(12,1fr);height:34px;' + lines + '"><button type="button" data-ms="' + x.id + '" aria-label="' + esc(x.title) + ' 진행 ' + x.progress + '%" style="grid-column:' + x.start_month + ' / ' + (x.target_month + 1) + ';border:none;padding:0;margin:4px 2px;border-radius:14px;background:#F1E9D4;position:relative;overflow:hidden;text-align:left"><span style="position:absolute;inset:0;width:' + x.progress + '%;background:' + (x.progress >= 100 ? '#214132' : '#F59A00') + ';border-radius:14px"></span><span style="position:relative;font-size:12px;font-weight:600;padding:0 10px;color:' + (x.progress >= 100 || x.progress > 55 ? '#FFFDF7' : '#214132') + '">' + x.progress + '% · ~' + x.target_month + '월</span></button></div></div>').join('');
    return h;
  }).join('');
  return '<article class="card" style="display:flex;flex-direction:column;gap:6px">' + ctl + '<div style="overflow-x:auto;margin-top:8px"><div style="min-width:820px">' + header + (rows || '<div class="muted" style="padding:12px">프로젝트가 아직 없어요.</div>') + '</div></div><div class="muted" style="font-size:12px;margin-top:6px">막대는 시작~목표 달 구간이고, 채워진 정도가 현재 진행도예요. 막대를 누르면 수정할 수 있어요.</div></article>';
}
$('plan-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-pt]'); if (b) { state.planTab = b.dataset.pt; renderPlan(); } });
$('plan-body').addEventListener('click', async (e) => {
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
let msEditing = null;
function openMs(m) {
  msEditing = m || null;
  $('ms-title').textContent = m ? '마일스톤 수정' : '마일스톤 추가';
  $('ms-msg').textContent = '';
  const f = $('ms-form'); f.reset();
  f.project_id.innerHTML = state.projects.map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('');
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

mountHome();
applyLang();
