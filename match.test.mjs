import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { effectiveStatus, evaluate, rank, buildPlan, buildICS, todayISO } from './match.js';

const data = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const by = (id) => data.scholarships.find((s) => s.id === id);
const TODAY = '2026-12-18';

test('keçmiş tarix avtomatik bağlıdır, son gün açıqdır', () => {
  const s = by('stipendium-hungaricum');
  assert.equal(effectiveStatus(s, '2027-01-15'), 'open');
  assert.equal(effectiveStatus(s, '2027-01-16'), 'closed');
  assert.equal(effectiveStatus(by('daad-masters'), TODAY), 'closed');
  assert.equal(effectiveStatus(by('turkiye-burslari'), TODAY), 'check');
  assert.equal(effectiveStatus(by('erasmus-mundus'), TODAY), 'varies');
});

test('şərti olmayan təqaüd uyğunsuz sayılmır', () => {
  const r = evaluate(by('stipendium-hungaricum'), { level: 'master', language: 'none' }, TODAY);
  assert.equal(r.verdict, 'unknown');
  assert.equal(r.checks[0].state, 'unverified');
});

test('boş profil heç nəyi "çatmır" saymır', () => {
  for (const s of data.scholarships) {
    assert.ok(!evaluate(s, {}, TODAY).checks.some((c) => c.state === 'missing'), s.id);
  }
});

test('dövlət proqramı: çatmayan şərtlər göstərilir', () => {
  const s = by('az-state-2022-2028');
  const r = evaluate(s, { level: 'master', language: 'B2', gpa: '80', admission: 'no' }, TODAY);
  assert.equal(r.verdict, 'gap');
  assert.equal(r.checks.filter((c) => c.state === 'missing').length, 3);
  assert.equal(evaluate(s, { level: 'master', language: 'C1', gpa: '81', admission: 'yes' }, TODAY).verdict, 'fit');
});

test('imtahan balı ixtisas qrupuna görə', () => {
  const s = by('az-state-2022-2028');
  const p = { level: 'bachelor', language: 'C1', admission: 'yes', exam: '450' };
  assert.equal(evaluate(s, { ...p, field: 'stem' }, TODAY).verdict, 'fit');
  assert.equal(evaluate(s, { ...p, field: 'other' }, TODAY).verdict, 'gap');
  assert.equal(evaluate(s, p, TODAY).verdict, 'unknown');
});

test('DAAD: qəbul sonraya qala bilər', () => {
  const profile = { level: 'master', language: 'B2', bachelor: 'yes', gradYear: '2024', admission: 'no', livedInGermany: 'no' };
  const r = evaluate(by('daad-masters'), profile, TODAY);
  assert.ok(!r.checks.some((c) => c.state === 'missing'));
  assert.ok(r.checks.some((c) => c.state === 'later'));
});

test('səviyyə uyğun deyilsə sona düşür', () => {
  const list = rank(data.scholarships, { level: 'phd' }, TODAY);
  assert.equal(list.at(-1).verdict, 'level');
  assert.equal(list[0].s.id, 'stipendium-hungaricum');
});

test('plan: gecikmiş addımlar bu günə çəkilir, keçmiş tarix üçün plan yoxdur', () => {
  const plan = buildPlan('2027-01-15', TODAY);
  assert.equal(plan.at(-1).date, '2027-01-15');
  assert.ok(plan.every((s) => s.date >= TODAY));
  assert.ok(plan[0].late);
  assert.deepEqual(plan.map((s) => s.date), plan.map((s) => s.date).sort());
  assert.deepEqual(buildPlan('2026-10-30', TODAY), []);
  assert.deepEqual(buildPlan(null, TODAY), []);
});

test('ics formatı', () => {
  const s = by('stipendium-hungaricum');
  const ics = buildICS(s, buildPlan(s.deadline, TODAY), new Date('2026-12-18T10:00:00Z'));
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 9);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270115\r\nDTEND;VALUE=DATE:20270116'));
  assert.ok(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75));
});

test('yerli tarix və data bütövlüyü', () => {
  assert.equal(todayISO(new Date(2026, 0, 5)), '2026-01-05');
  for (const s of [...data.scholarships, ...data.resources]) {
    assert.ok(s.sources.length && s.sources.every((x) => x.url.startsWith('https://') && x.verifiedOn), s.id);
  }
});
