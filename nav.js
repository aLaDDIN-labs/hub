import { openClone } from './clone.js';
import { openDD } from './dd.js';
import { openFreezer } from './deepfreezer.js';
import { openChannel, openSoon } from './channel.js';
import { $ } from './core.js';
import { renderHomeData } from './home.js';
import { renderMembers } from './members.js';
import { loadWeek } from './weekly.js';

export function show(id) {
  ['view-loading', 'view-login', 'view-denied', 'view-home', 'view-app', 'view-members', 'view-clone', 'view-dd', 'view-freezer', 'view-channel', 'view-cmp', 'view-note'].forEach((v) => { $(v).hidden = v !== id; });
  const inApp = ['view-home', 'view-app', 'view-members', 'view-clone', 'view-dd', 'view-freezer', 'view-channel', 'view-cmp', 'view-note'].includes(id);
  $('nav').hidden = !inApp;
  $('userbox').hidden = !inApp;
  $('hsearch-wrap').hidden = !inApp;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', 'view-' + b.dataset.view === id || ((id === 'view-clone' || id === 'view-dd') && b.dataset.view === 'app')));
}
export function go(view) {
  show('view-' + view);
  try { if (view === 'channel') history.replaceState(null, '', '#channel'); else if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 무시 */ }
  if (view === 'home') { renderHomeData(); loadWeek().then(renderHomeData); }
  if (view === 'members') renderMembers();
  if (view === 'clone') openClone();
  if (view === 'dd') openDD();
  if (view === 'freezer') openFreezer();
  if (view === 'channel') openChannel();
  if (view === 'cmp' || view === 'note') openSoon(view);
}
$('nav').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); });
