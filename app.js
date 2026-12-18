import { LEVELS, rank, buildPlan, buildICS, todayISO, formatDate, daysBetween } from './match.js';

const KEY = 'teqaud-profile-v1';
const COUNTRIES = { HU: 'Macarıstan', TR: 'Türkiyə', GB: 'Böyük Britaniya', DE: 'Almaniya', EU: 'Avropa İttifaqı' };
const STATUS = { open: 'Açıq', closed: 'Bağlı', check: 'Tarixi yoxlayın', varies: 'Proqramdan asılı' };
const VERDICT = { fit: 'Yoxlanan şərtlərə uyğunsunuz', unknown: 'Dəqiqləşdirmək lazımdır', gap: 'Çatmayan şərt var', level: 'Bu səviyyə üçün deyil' };
const MARK = { ok: ['✓', 'Var'], missing: ['✕', 'Çatmır'], later: ['→', 'Sonradan'], ask: ['?', 'Profildə yazın'], unverified: ['○', 'Yoxlanmayıb'] };

const form = document.getElementById('form');
const list = document.getElementById('list');
const summary = document.getElementById('summary');
const openPlans = new Set();
let data;

// Mətn yalnız textContent / mətn düyünü kimi yazılır
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node[k] = v;
  node.append(...children.filter(Boolean));
  return node;
}

const readProfile = () => Object.fromEntries(new FormData(form));

function store(profile) {
  try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* yaddaş bağlıdırsa profil saxlanmır */ }
}

function restore() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* pozulmuş qeyd nəzərə alınmır */ }
  for (const [name, value] of Object.entries(saved)) {
    const field = form.elements.namedItem(name);
    if (!field) continue;
    field.value = value;
    if (field.tagName === 'SELECT' && field.selectedIndex < 0) field.value = '';
  }
}

function toggleFields(level) {
  for (const label of form.querySelectorAll('[data-for]')) label.hidden = Boolean(level) && label.dataset.for !== level;
}

const sources = (items) => el('ul', { className: 'sources' }, ...items.map((src) => {
  const url = new URL(src.url);
  if (url.protocol !== 'https:') return null;
  return el('li', {},
    el('a', { href: url.href, target: '_blank', rel: 'noopener noreferrer', textContent: `Mənbə: ${url.hostname.replace(/^www2?\./, '')} ↗` }),
    el('span', { textContent: ` · yoxlanıb ${formatDate(src.verifiedOn)}` }));
}));

function download(s, plan) {
  const url = URL.createObjectURL(new Blob([buildICS(s, plan)], { type: 'text/calendar;charset=utf-8' }));
  el('a', { href: url, download: `${s.id}-plan.ics` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function planBlock(s, status, today) {
  const plan = status === 'closed' ? [] : buildPlan(s.deadline, today);
  if (!plan.length) {
    return el('p', { className: 'noplan', textContent: status === 'closed'
      ? 'Bu dövr bağlıdır. Növbəti dövrün tarixi yoxlanmayıb; rəsmi saytı izləyin.'
      : 'Dəqiq son tarix olmadığı üçün plan qurulmur.' });
  }
  const button = el('button', { type: 'button', className: 'action', textContent: 'Təqvimə əlavə et (.ics)' });
  button.addEventListener('click', () => download(s, plan));
  const details = el('details', { open: openPlans.has(s.id) },
    el('summary', { textContent: `Hazırlıq planı · ${daysBetween(today, s.deadline)} gün qalıb` }),
    el('ol', { className: 'plan' }, ...plan.map((step) => el('li', { className: step.late ? 'late' : '' },
      el('time', { dateTime: step.date, textContent: step.late ? 'İndi' : formatDate(step.date) }),
      el('span', { textContent: step.title })))),
    el('p', { className: 'hint', textContent: 'Plan ümumi tövsiyədir, proqramın rəsmi tələbi deyil.' }),
    button);
  details.addEventListener('toggle', () => { if (details.open) openPlans.add(s.id); else openPlans.delete(s.id); });
  return details;
}

function entry({ s, status, verdict, checks }, today) {
  const facts = [
    ['Son tarix', s.deadline ? formatDate(s.deadline) : s.window || 'Yoxlanmayıb'],
    ['Səviyyə', s.levels.map((l) => LEVELS[l] || l).join(', ')],
    ['Qarşılayır', s.covers?.length ? s.covers.join(', ') : 'Yoxlanmayıb'],
    ['Məbləğ', s.amount ? `${s.amount.value} ${s.amount.currency}${s.amount.period === 'month' ? ' / ay' : ''}` : 'Yoxlanmayıb'],
  ];
  return el('li', { className: `entry is-${status} v-${verdict}` },
    el('div', { className: 'tags' },
      el('span', { className: 'status', textContent: STATUS[status] }),
      el('span', { textContent: s.country ? COUNTRIES[s.country] || s.country : 'Xaricdə təhsil' }),
      s.cycle && el('span', { textContent: s.cycle })),
    el('h3', { textContent: s.name }),
    el('p', { className: 'verdict', textContent: VERDICT[verdict] }),
    el('dl', {}, ...facts.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))),
    verdict !== 'level' && el('ul', { className: 'checks' }, ...checks.map((c) => el('li', { className: c.state },
      el('span', { className: 'mark', textContent: MARK[c.state][0], ariaHidden: 'true' }),
      el('span', {}, el('b', { textContent: `${MARK[c.state][1]}: ` }), c.label, c.detail && el('small', { textContent: c.detail }))))),
    s.requirements?.note && el('p', { className: 'note', textContent: s.requirements.note }),
    s.notes && el('p', { className: 'note', textContent: s.notes }),
    verdict !== 'level' && planBlock(s, status, today),
    sources(s.sources),
    el('p', { className: 'confirm', textContent: 'Müraciətdən əvvəl rəsmi saytdan təsdiqləyin.' }));
}

function render() {
  const profile = readProfile();
  const today = todayISO();
  toggleFields(profile.level);
  const ranked = rank(data.scholarships, profile, today);
  list.replaceChildren(...ranked.map((r) => entry(r, today)));
  const matching = ranked.filter((r) => r.verdict !== 'level');
  const open = matching.filter((r) => r.status === 'open').length;
  summary.textContent = `Seçdiyiniz səviyyə üzrə təqaüd sayı: ${matching.length}. Açıq və son tarixi təsdiqlənmiş: ${open}.`;
}

async function start() {
  restore();
  try {
    const response = await fetch('data.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(String(response.status));
    data = await response.json();
  } catch {
    summary.textContent = 'Məlumat yüklənmədi. Səhifəni yerli server və ya GitHub Pages üzərindən açın.';
    return;
  }
  document.getElementById('updated').textContent = `Data: ${formatDate(data.updated)}`;
  document.getElementById('resources').replaceChildren(...data.resources.map((r) => el('li', {},
    el('h3', { textContent: r.name }),
    el('p', { textContent: r.notes }),
    sources(r.sources))));
  form.addEventListener('input', () => { store(readProfile()); render(); });
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(() => {
    try { localStorage.removeItem(KEY); } catch { /* yaddaş bağlıdır */ }
    render();
  }));
  render();
}

start();
