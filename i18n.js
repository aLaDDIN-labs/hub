import { $ } from './core.js';
import { state } from './core.js';
import { current } from './inventory.js';
import { pname, renderMembers } from './members.js';

/* ---------- 언어 (한국어 / English) : 로그인, 메뉴, 멤버 화면부터 적용 ---------- */
export const T = {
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
export let LANG = 'ko';
try { LANG = localStorage.getItem('hub-lang') || ((navigator.language || '').toLowerCase().startsWith('ko') ? 'ko' : 'en'); } catch (e) { LANG = 'ko'; }
export const t = (k, ...args) => { const v = (T[LANG] && T[LANG][k] != null) ? T[LANG][k] : T.ko[k]; return typeof v === 'function' ? v(...args) : v; };
export function applyLang() {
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
