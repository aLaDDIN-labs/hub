import { $ } from './core.js';
import { esc, sb, state } from './core.js';
import { LANG, t } from './i18n.js';

/* ---------- 멤버 ---------- */
export function pname(m) { return (LANG === 'ko' ? (m.name_ko || m.name_en) : (m.name_en || m.name_ko)) || m.email || ''; }
export function oname(m) { const p = pname(m); const o = LANG === 'ko' ? m.name_en : m.name_ko; return o && o !== p ? o : ''; }
export function avLetter(m) {
  if (m.avatar_letter) return m.avatar_letter;
  const s = [m.name_en, m.nickname, m.name_ko, m.email].filter(Boolean).join(' ');
  const lat = s.match(/[A-Za-z]/);
  return (lat ? lat[0] : (s.charAt(0) || '?')).toUpperCase();
}
state.members = []; state.mf = 'member'; state.mq = '';
export async function loadMembers() {
  const { data, error } = await sb.from('lab_members').select('*');
  if (error) { $('mem-note').textContent = t('e_load') + error.message; return; }
  state.members = (data || []).slice().sort((x, y) =>
    (y.role === 'admin') - (x.role === 'admin') ||
    (x.current_status === 'member' ? 0 : 1) - (y.current_status === 'member' ? 0 : 1) ||
    pname(x).localeCompare(pname(y), LANG === 'ko' ? 'ko' : 'en'));
  renderMembers();
}
export function renderMembers() {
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
export let memEditing = null;
export function openMember(m) {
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
