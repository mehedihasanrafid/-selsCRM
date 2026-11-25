import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './loadTs.mjs';
const { validateLead } = await loadTs(new URL('../src/features/leads/model/leadValidation.ts', import.meta.url));
const { findDuplicateMatch } = await loadTs(new URL('../src/state/crm/selectors/visibilitySelectors.ts', import.meta.url));
const { createLeadContactCompanyActions } = await loadTs(new URL('../src/state/crm/actions/leadContactCompanyActions.ts', import.meta.url));
const owner = { id: 'owner', name: 'Owner', status: 'active' };
const input = { name: ' Person ', company: ' Company ', phone: '01712-345678', email: ' PERSON@EXAMPLE.COM ', source: 'Website', status: 'New', ownerId: owner.id, ownerName: owner.name };

function harness(initial = [], contacts = []) {
  const state = { leads: initial, audit: [], activity: [], toasts: [] };
  const set = (key) => (update) => { state[key] = typeof update === 'function' ? update(state[key]) : update; };
  const actions = () => createLeadContactCompanyActions({ currentUser: owner, users: [owner], customFields: [], leads: state.leads, contacts, companies: [], pipelines: [], setLeads: set('leads'), setAuditLogs: set('audit'), setTrashItems() {}, setContacts() {}, setCompanies() {}, setDeals() {},
    checkDuplicate: (phone, email, id) => findDuplicateMatch(state.leads, contacts, phone, email, id), logActivity: (activity) => state.activity.push(activity), showToast: (message) => state.toasts.push(message) });
  return { state, actions };
}

test('Accepted phone formats and email whitespace are normalized consistently', () => {
  for (const phone of ['01712345678', '01712-345678', '+8801712345678', '8801712345678', '008801712345678']) {
    const { data, errors } = validateLead({ ...input, phone });
    assert.deepEqual(errors, {});
    assert.equal(data.phone, '+8801712345678');
    assert.equal(data.email, 'person@example.com');
    assert.equal(data.name, 'Person');
  }
});

test('Malformed phone numbers, email and whitespace-only required fields are rejected', () => {
  const { errors } = validateLead({ ...input, name: ' ', company: ' ', phone: 'abc01712345678', email: 'invalid@' });
  assert.ok(errors.name && errors.company && errors.phone && errors.email);
  assert.deepEqual(validateLead({ ...input, email: '' }).errors, {});
});

test('Required custom fields preserve zero and unchecked checkbox values', () => {
  const fields = [{ name: 'seats', label: 'Seats', type: 'number', required: true, entityType: 'lead' }, { name: 'approved', label: 'Approved', type: 'checkbox', required: true, entityType: 'lead' }];
  assert.ok(validateLead(input, fields).errors['customFields.seats']);
  assert.deepEqual(validateLead({ ...input, customFields: { seats: 0, approved: false } }, fields).errors, {});
});

test('Duplicate phone or email across contacts and leads creates no record, log or success message', () => {
  for (const [leads, contacts] of [[[{ ...input, id: 'existing', created: '2026-11-01', ownerName: 'Another owner' }], []], [[], [{ id: 'contact', name: 'Existing contact', companyName: 'Company', phone: '+8801712345678', email: '', ownerName: 'Another owner' }]]]) {
    const { state, actions } = harness(leads, contacts);
    const before = JSON.stringify(state);
    const result = actions().addLead(input);
    assert.equal(result.success, false);
    assert.ok(result.duplicate);
    assert.equal(JSON.stringify(state), before);
  }
  const { actions } = harness([{ ...input, id: 'existing', phone: '01812345678', email: ' person@example.com ' }]);
  assert.equal(actions().addLead(input).duplicate.matchedField, 'email');
});

test('A successful save adds one normalized record, activity and audit event', () => {
  const { state, actions } = harness();
  const result = actions().addLead(input);
  assert.equal(result.success, true);
  assert.equal(state.leads.length, 1);
  assert.equal(state.leads[0].phone, '+8801712345678');
  assert.equal(state.audit.length, 1);
  assert.equal(state.activity.length, 1);
  assert.equal(actions().addLead(input).success, false);
  assert.equal(state.leads.length, 1);
});

test('Editing an unchanged identity remains valid, including legacy converted duplicates', () => {
  const existing = { ...input, id: 'lead', created: '2026-11-01' };
  const { actions, state } = harness([existing], [{ id: 'contact', name: 'Same person', companyName: 'Company', phone: '+8801712345678', email: 'person@example.com', ownerName: 'Owner' }]);
  assert.equal(actions().updateLead('lead', { name: 'Updated name', phone: '01712345678', email: 'person@example.com' }).success, true);
  assert.equal(state.leads[0].id, existing.id);
  assert.equal(state.leads[0].created, existing.created);
});

test('Editing a phone/email to another record’s identity is blocked without changes', () => {
  const existing = { ...input, id: 'lead', created: '2026-11-01' };
  const other = { ...input, id: 'other', phone: '+8801812345678', email: 'other@example.com' };
  const { actions, state } = harness([existing, other]);
  const before = JSON.stringify(state.leads);
  assert.equal(actions().updateLead('lead', { phone: '01812345678' }).success, false);
  assert.equal(actions().updateLead('lead', { email: 'OTHER@example.com' }).success, false);
  assert.equal(JSON.stringify(state.leads), before);
});

test('Inactive/missing owners and invalid input cannot reach the save action', () => {
  const { state, actions } = harness();
  assert.equal(actions().addLead({ ...input, ownerId: 'missing' }).success, false);
  assert.equal(actions().addLead({ ...input, phone: '12' }).success, false);
  assert.equal(state.leads.length, 0);
});
