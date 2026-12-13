import { createClient } from './supabase.js';

// 공개해도 되는 값이에요(publishable key). 데이터는 로그인 + RLS 권한으로 보호돼요.
export const SUPABASE_URL = 'https://rmjlsjqctogrdnnmyini.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_dVwij-CjDqySdL9hBKuXRA_wPtiO-Gy';
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

export const $ = (id) => document.getElementById(id);
export const state = { items: [], mod: 'clone', sel: null, q: '', isAdmin: false, user: null, meId: null, projects: [], tasks: [], allTasks: [], miles: [], planTab: 'tasks', msFilter: 'all', notes: [], planMember: null, planYear: new Date().getFullYear() };
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function icon(path, size) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="#214132" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
}
