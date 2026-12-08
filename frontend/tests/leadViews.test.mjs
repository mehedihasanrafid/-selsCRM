import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './loadTs.mjs';
const { DEFAULT_LEAD_FILTERS: defaults, filterLeads, leadDateBounds, leadDateError, dhakaDateKey, readSavedLeadViews } =
  await loadTs(new URL('../src/features/leads/model/leadFilters.ts', import.meta.url));

const lead = (id, created, extra = {}) => ({
  id, created, name: `Person ${id}`, company: 'Example Ltd', phone: '+8801712345678', email: `${id}@example.com`,
  source: 'Website', status: 'New', ownerId: 'owner-1', ...extra,
});
const ids = (leads) => leads.map((item) => item.id);

test('Today uses Bangladesh midnight boundaries regardless of the browser timezone', () => {
  const now = new Date('2026-11-20T18:30:00Z');
  const records = [
    lead('before', '2026-11-20T17:59:59.999Z'),
    lead('start', '2026-11-20T18:00:00Z'),
    lead('local', '2026-11-21T00:30:00'),
    lead('end', '2026-11-21T17:59:59.999Z'),
    lead('after', '2026-11-21T18:00:00Z'),
  ];
  assert.deepEqual(ids(filterLeads(records, { ...defaults, datePreset: 'today' }, now)).sort(), ['end', 'local', 'start']);
});

test('Custom date ranges include both selected days and exclude their neighbours', () => {
  const records = ['2026-11-15', '2026-11-16', '2026-11-18', '2026-11-19'].map((date) => lead(date, date));
  assert.deepEqual(ids(filterLeads(records, { ...defaults, datePreset: 'custom', dateFrom: '2026-11-16', dateTo: '2026-11-18' })).sort(), ['2026-11-16', '2026-11-18']);
});

test('Missing, reversed and impossible ranges do not silently show all leads', () => {
  for (const [dateFrom, dateTo] of [['', '2026-11-18'], ['2026-11-19', '2026-11-18'], ['2026-02-30', '2026-03-02']]) {
    const filters = { ...defaults, datePreset: 'custom', dateFrom, dateTo };
    assert.ok(leadDateError(filters));
    assert.deepEqual(filterLeads([lead('one', '2026-11-17')], filters), []);
  }
  assert.equal(dhakaDateKey('2026-02-30'), '');
});

test('Week starts on Sunday and month handles leap years and year boundaries', () => {
  assert.deepEqual(leadDateBounds({ ...defaults, datePreset: 'week' }, new Date('2026-11-21T12:00:00Z')), ['2026-11-15', '2026-11-21']);
  assert.deepEqual(leadDateBounds({ ...defaults, datePreset: 'week' }, new Date('2026-11-21T18:00:00Z')), ['2026-11-22', '2026-11-28']);
  assert.deepEqual(leadDateBounds({ ...defaults, datePreset: 'month' }, new Date('2028-02-15T12:00:00Z')), ['2028-02-01', '2028-02-29']);
  assert.deepEqual(leadDateBounds({ ...defaults, datePreset: 'month' }, new Date('2026-12-31T18:00:00Z')), ['2027-01-01', '2027-01-31']);
});

test('Search, owner, status, source and date filters combine without modifying records', () => {
  const records = [
    lead('match', '2026-11-17', { status: 'Qualified' }),
    lead('owner', '2026-11-17', { status: 'Qualified', ownerId: 'owner-2' }),
    lead('source', '2026-11-17', { status: 'Qualified', source: 'Referral' }),
    lead('status', '2026-11-17'),
    lead('date', '2026-11-16', { status: 'Qualified' }),
  ];
  const before = JSON.stringify(records);
  assert.deepEqual(ids(filterLeads(records, { ...defaults, search: '  example  ', owner: 'owner-1', status: 'Qualified', source: 'Website', datePreset: 'custom', dateFrom: '2026-11-17', dateTo: '2026-11-17' })), ['match']);
  assert.equal(JSON.stringify(records), before);
  assert.equal(filterLeads(records, { ...defaults, search: '01712-345678' }).length, 5);
});

test('Sort order is preserved in a saved view and no additional records are introduced', () => {
  const records = [lead('low', '2026-11-16', { leadScore: 20 }), lead('high', '2026-11-17', { leadScore: 90 })];
  const [view] = readSavedLeadViews(JSON.stringify([{ id: 'saved-score', name: 'Priority', filters: { ...defaults, sort: 'score' } }]));
  assert.deepEqual(ids(filterLeads(records, view.filters)), ['high', 'low']);
});

test('Saved relative dates remain relative when reopened on a later day', () => {
  const [view] = readSavedLeadViews(JSON.stringify([{ id: 'saved-today', name: 'Today', filters: { ...defaults, datePreset: 'today' } }]));
  const records = [lead('first', '2026-11-20'), lead('second', '2026-11-21')];
  assert.deepEqual(ids(filterLeads(records, view.filters, new Date('2026-11-20T06:00:00Z'))), ['first']);
  assert.deepEqual(ids(filterLeads(records, view.filters, new Date('2026-11-21T06:00:00Z'))), ['second']);
});

test('Damaged browser storage and invalid saved views are ignored safely', () => {
  assert.deepEqual(readSavedLeadViews('{broken'), []);
  assert.deepEqual(readSavedLeadViews('{}'), []);
  const valid = { id: 'saved-one', name: '  Qualified  ', filters: { ...defaults, status: 'Qualified' } };
  const views = readSavedLeadViews(JSON.stringify([null, {}, valid, valid, { ...valid, id: 'saved-invalid', filters: { ...defaults, source: 'Invalid' } }]));
  assert.equal(views.length, 1);
  assert.equal(views[0].name, 'Qualified');
});
