import { $ } from './core.js';
import { renderHomeData } from './home.js';
import { renderMembers } from './members.js';
import { openPlan } from './plan.js';
import { loadWeek } from './weekly.js';

export function show(id) {
  ['view-loading', 'view-login', 'view-denied', 'view-home', 'view-app', 'view-members', 'view-plan'].forEach((v) => { $(v).hidden = v !== id; });
  const inApp = ['view-home', 'view-app', 'view-members', 'view-plan'].includes(id);
  $('nav').hidden = !inApp;
  $('userbox').hidden = !inApp;
  $('hsearch-wrap').hidden = !inApp;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', 'view-' + b.dataset.view === id));
}
export function go(view) {
  show('view-' + view);
  try { if (view === 'plan') history.replaceState(null, '', '#plan'); else if (location.hash === '#plan') history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  if (view === 'home') { renderHomeData(); loadWeek().then(renderHomeData); }
  if (view === 'members') renderMembers();
  if (view === 'plan') openPlan();
}
$('nav').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); });
