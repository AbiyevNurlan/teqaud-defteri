// Uyğunluq, son tarix, hazırlıq planı və .ics məntiqi (DOM-suz, test olunan hissə).

export const LEVELS = { associate: 'Subbakalavr', bachelor: 'Bakalavr', master: 'Magistratura', phd: 'Doktorantura', research: 'Tədqiqat' };
const CEFR = ['none', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const DAY = 86400000;

const toMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso, n) => new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((toMs(to) - toMs(from)) / DAY);

// İstifadəçinin yerli tarixi
export function todayISO(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

// Son tarix günü hələ açıqdır; keçmiş tarix data-dakı statusdan asılı olmayaraq "bağlı"dır.
export function effectiveStatus(s, today) {
  if (s.deadline && s.deadline < today) return 'closed';
  return ['open', 'closed', 'varies'].includes(s.status) ? s.status : 'check';
}

const empty = (v) => v === undefined || v === null || v === '';
const check = (state, label, detail = '') => ({ state, label, detail });
const threshold = (value, min, label) => {
  if (empty(value)) return check('ask', label);
  return Number(value) >= min ? check('ok', label) : check('missing', label, `Sizdə ${value}`);
};

// state: ok | missing | later | ask (profil boşdur) | unverified (data-da yoxdur)
export function evaluate(s, profile, today) {
  const level = profile.level || '';
  const levelMatch = !level || !s.levels?.length || s.levels.includes(level);
  const r = s.rules || {};
  const checks = [];

  if (r.language === 'C1') {
    const have = CEFR.indexOf(profile.language);
    const label = 'Tədris dilində ən azı C1 sertifikatı';
    if (have < 0) checks.push(check('ask', label));
    else if (have >= CEFR.indexOf('C1')) checks.push(check('ok', label));
    else checks.push(check('missing', label, have === 0 ? 'Sertifikatınız yoxdur' : `Sizdə ${profile.language}`));
  } else if (r.language === 'proof') {
    const label = 'Tədris dili biliyinin sübutu';
    if (empty(profile.language)) checks.push(check('ask', label));
    else if (profile.language === 'none') checks.push(check('missing', label, 'Sertifikatınız yoxdur'));
    else checks.push(check('unverified', label, 'Tələb olunan səviyyə yoxlanmayıb'));
  }

  const gpaMin = r.gpaMin?.[level];
  if (gpaMin != null) checks.push(threshold(profile.gpa, gpaMin, `ÜOMG ${gpaMin} və yuxarı`));

  const exam = r.examMin?.[level];
  if (exam) {
    const min = exam[profile.field];
    if (min) checks.push(threshold(profile.exam, min, `Qəbul imtahanında ən azı ${min} bal`));
    else checks.push(check('ask', `Qəbul imtahanında ${exam.stem} və ya ${exam.other} bal (ixtisas qrupuna görə)`));
  }

  if (r.bachelorDegree && (!level || level === 'master')) {
    const label = 'Bakalavr dərəcəsi (maliyyələşmə başlayanadək)';
    const max = r.bachelorDegree.maxAgeYears;
    if (empty(profile.bachelor)) checks.push(check('ask', label));
    else if (profile.bachelor === 'no') checks.push(check('missing', label));
    else if (profile.bachelor === 'finishing') checks.push(check('later', label, 'Vaxtında bitirməlisiniz'));
    else if (max && !empty(profile.gradYear) && Number(today.slice(0, 4)) - Number(profile.gradYear) > max) {
      // yalnız il bilinir və qayda "adətən" sözü ilədir, ona görə uyğunsuz saymırıq
      checks.push(check('later', label, `Diplom adətən ${max} ildən köhnə olmamalıdır`));
    } else checks.push(check('ok', label));
  }

  if (r.admission) {
    const later = r.admission === 'before_funding';
    const label = later ? 'Universitetə qəbul (maliyyələşmədən əvvəl)' : 'Universitetdən qəbul (müraciət zamanı)';
    if (profile.admission === 'yes') checks.push(check('ok', label));
    else if (empty(profile.admission)) checks.push(check('ask', label));
    else checks.push(check(later ? 'later' : 'missing', label));
  }

  if (r.maxMonthsInCountry) {
    const label = `Almaniyada ${r.maxMonthsInCountry} aydan çox yaşamamaq`;
    if (empty(profile.livedInGermany)) checks.push(check('ask', label));
    else checks.push(check(profile.livedInGermany === 'yes' ? 'missing' : 'ok', label));
  }

  if (!checks.length) checks.push(check('unverified', 'Seçim şərtləri ətraflı yoxlanmayıb'));

  let verdict = 'fit';
  if (!levelMatch) verdict = 'level';
  else if (checks.some((c) => c.state === 'missing')) verdict = 'gap';
  else if (checks.some((c) => c.state === 'ask' || c.state === 'unverified')) verdict = 'unknown';
  return { verdict, checks, levelMatch };
}

const VERDICT_ORDER = { fit: 0, unknown: 1, gap: 2, level: 3 };
const STATUS_ORDER = { open: 0, varies: 1, check: 2, closed: 3 };

export function rank(list, profile, today) {
  return list
    .map((s) => ({ s, status: effectiveStatus(s, today), ...evaluate(s, profile, today) }))
    .sort((a, b) =>
      (a.verdict === 'level') - (b.verdict === 'level') ||
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict] ||
      a.s.name.localeCompare(b.s.name));
}

const STEPS = [
  [90, 'Rəsmi şərtləri oxuyun və sənəd siyahısı hazırlayın'],
  [75, 'Dil imtahanına yazılın və ya sertifikatı yoxlayın'],
  [60, 'Proqram və universitet seçin'],
  [45, 'Tövsiyə məktublarını istəyin'],
  [30, 'Motivasiya məktubunun ilk variantını yazın'],
  [21, 'Sənədlərin tərcümə və təsdiqini tamamlayın'],
  [10, 'Ərizəni doldurun və yoxlatdırın'],
  [3, 'Müraciəti göndərin (son günü gözləməyin)'],
  [0, 'Rəsmi son tarix'],
];

// Keçmiş və ya naməlum tarix üçün plan yoxdur. Gecikmiş addımlar bu günə çəkilir.
export function buildPlan(deadline, today) {
  if (!deadline || deadline < today) return [];
  return STEPS.map(([before, title]) => {
    const ideal = addDays(deadline, -before);
    const late = ideal < today;
    return { date: late ? today : ideal, title, late };
  });
}

const escapeText = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// RFC 5545: sətir 75 oktetdən uzun olmamalıdır
function fold(line) {
  const enc = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 75) { out += '\r\n '; size = 1; }
    out += ch;
    size += n;
  }
  return out;
}

export function buildICS(s, plan, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ymd = (iso) => iso.replace(/-/g, '');
  const source = s.sources?.[0]?.url || '';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//edu//teqaud-plani//AZ', 'CALSCALE:GREGORIAN'];
  plan.forEach((step, i) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${s.id}-${i}-${ymd(s.deadline)}@teqaud-plani`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(step.date)}`,
      `DTEND;VALUE=DATE:${ymd(addDays(step.date, 1))}`,
      `SUMMARY:${escapeText(`${s.name}: ${step.title}`)}`,
      `DESCRIPTION:${escapeText(`Rəsmi saytdan təsdiqləyin: ${source}`)}`,
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
