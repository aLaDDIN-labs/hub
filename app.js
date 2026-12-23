import { $ } from './core.js';
import { sb, state } from './core.js';
import { mountHome } from './home.js';
import { applyLang, t } from './i18n.js';
import { loadCompounds } from './dd.js';
import { loadItems } from './inventory.js';
import { avLetter, loadMembers } from './members.js';
import { go, show } from './nav.js';
import { loadProjects, loadWeek } from './weekly.js';

/* ---------- 로그인 ---------- */
export let pendingEmail = '';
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
export async function verifyCode() {
  const token = $('login-code').value.trim();
  if (!pendingEmail || !token) return;
  $('login-msg').textContent = t('m_verifying');
  const { error } = await sb.auth.verifyOtp({ email: pendingEmail, token, type: 'email' });
  if (error) $('login-msg').textContent = t('m_badcode') + ' (' + error.message + ')';
}
$('code-btn').addEventListener('click', verifyCode);
$('login-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); verifyCode(); } });
['logout-btn', 'denied-logout'].forEach((id) => $(id).addEventListener('click', async () => { await sb.auth.signOut(); }));

export async function boot(session) {
  if (!session) { state.started = false; show('view-login'); return; }
  if (!state.started) show('view-loading');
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
  await Promise.all([loadItems(), loadMembers(), loadProjects(), loadWeek(), loadCompounds()]);
  if (!state.started) { state.started = true; go(['#channel', '#plan', '#status'].includes(location.hash) ? 'channel' : 'home'); }
}
sb.auth.onAuthStateChange((_evt, session) => { setTimeout(() => boot(session), 0); });


mountHome();
applyLang();

$('brand-home').addEventListener('click', () => go('home'));
