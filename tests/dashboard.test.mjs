import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './loadTs.mjs';
const { buildDashboard, dashboardRange, growth } = await loadTs(new URL('../src/features/dashboard/model/dashboardMetrics.ts', import.meta.url));
const now = new Date('2026-11-22T06:00:00Z');
const pipeline = { id: 'custom', name: 'Custom', stages: [{ id: 'discovery', name: 'Discovery', order: 0, color: '#6558DC' }, { id: 'closed-success', name: 'Approved', order: 1, color: '#28A76A', isWon: true }, { id: 'rejected', name: 'Rejected', order: 2, color: '#DB5867', isLost: true }] };
const lead = (id, extra = {}) => ({ id, name: id, company: 'Company', phone: '01712345678', email: '', source: 'Website', status: 'Qualified', ownerId: 'one', created: '2026-11-17', ...extra });
const deal = (id, extra = {}) => ({ id, pipelineId: 'custom', stageId: 'discovery', value: 100, ownerId: 'one', created: '2026-09-01', expectedClose: '2026-11-22', ...extra });
const user = { id: 'one', teamId: 'team', status: 'active', role: 'executive', targetThisMonth: 1000 };
const calculate = (extra = {}) => buildDashboard({ leads: [], deals: [], tasks: [], activities: [], pipelines: [pipeline], users: [user], teams: [{ id: 'team', name: 'Team' }], ownerIds: ['one'], period: 'month', now, ...extra });

test('Empty data produces real zero totals without sample-data fallbacks', () => {
  const data = calculate();
  assert.equal(data.newLeads, 0);
  assert.equal(data.openDeals, 0);
  assert.equal(data.openValue, 0);
  assert.equal(data.overdueTasks, 0);
  assert.deepEqual(data.sourceSegments, []);
});

test('New-lead counts use creation dates rather than the current lead status', () => {
  const data = calculate({ leads: [lead('qualified'), lead('old', { created: '2026-10-12' })] });
  assert.equal(data.newLeads, 1);
  assert.equal(data.previousLeads, 1);
  assert.equal(data.leadGrowth.label, '0%');
});

test('Custom stage metadata defines open, won and lost deals', () => {
  const data = calculate({ deals: [deal('open'), deal('won', { stageId: 'closed-success', value: 500, closedAt: '2026-11-20' }), deal('lost', { stageId: 'rejected', value: 900 })] });
  assert.equal(data.openDeals, 1);
  assert.equal(data.openValue, 100);
  assert.equal(data.wonCount, 1);
  assert.equal(data.wonValue, 500);
  assert.equal(data.funnelStages[0].count, 1);
});

test('Expected close dates are never substituted for missing actual win dates', () => {
  const data = calculate({ deals: [deal('missing', { stageId: 'closed-success' }), deal('history', { stageId: 'closed-success', stageHistory: [{ stageId: 'closed-success', stageName: 'Approved', changedAt: '2026-11-18T14:00:00' }] })] });
  assert.equal(data.wonCount, 1);
  assert.equal(data.missingWonDates, 1);
});

test('Closing-date filters include Bangladesh midnight and exclude neighbouring periods', () => {
  const records = [deal('start', { stageId: 'closed-success', closedAt: '2026-10-31T18:00:00Z' }), deal('before', { stageId: 'closed-success', closedAt: '2026-10-31T17:59:59Z' }), deal('next', { stageId: 'closed-success', closedAt: '2026-11-30T18:00:00Z' })];
  const data = calculate({ deals: records });
  assert.equal(data.wonCount, 1);
  assert.equal(data.wonGrowth.label, '0%');
});

test('Source percentages, team values and target achievement use the same records', () => {
  const data = calculate({ leads: [lead('a'), lead('b', { source: 'Referral' })], deals: [deal('win', { stageId: 'closed-success', value: 500, closedAt: '2026-11-20' })] });
  assert.equal(data.sourceSegments.reduce((sum, source) => sum + source.percent, 0), 100);
  assert.equal(data.teamRows[0].newLeads, 2);
  assert.equal(data.teamRows[0].value, 500);
  assert.equal(data.targetPercent, 50);
  assert.equal(calculate({ period: 'lastMonth' }).targetAvailable, false);
});

test('Period options and comparisons cross quarter and year boundaries correctly', () => {
  const range = dashboardRange('quarter', new Date('2026-12-31T18:00:00Z'));
  assert.equal(range.start, '2027-01-01');
  assert.equal(range.end, '2027-03-31');
  assert.equal(range.previous.start, '2026-10-01');
  assert.equal(growth(1, 0).label, 'New');
  assert.equal(growth(0, 4).label, '-100%');
  assert.equal(growth(0, 0).label, '0%');
});

test('Old unfinished tasks count as overdue while completed and future tasks do not', () => {
  const data = calculate({ tasks: [{ id: 'past', dueDate: '2026-11-20', dueTime: 'Today, 4:00 PM', status: 'pending' }, { id: 'done', dueDate: '2026-11-20', dueTime: '09:00', status: 'completed' }, { id: 'future', dueDate: '2026-11-23', dueTime: '09:00', status: 'overdue' }] });
  assert.equal(data.overdueTasks, 1);
});

const { selectAllowedOwnerIds, selectByOwnerScope } = await loadTs(new URL('../src/state/crm/selectors/visibilitySelectors.ts', import.meta.url));
test('Dashboard totals and targets follow executive, manager and admin record scopes', () => {
  const users = [user, { ...user, id: 'two' }, { ...user, id: 'three', teamId: 'other' }];
  const teams = [{ id: 'team', name: 'Team', memberIds: ['one', 'two'] }, { id: 'other', name: 'Other', memberIds: ['three'] }];
  const leads = users.map((owner) => lead(owner.id, { ownerId: owner.id }));
  const deals = users.map((owner) => deal(owner.id, { ownerId: owner.id }));
  for (const [role, expected] of [['executive', 1], ['manager', 2], ['admin', 3]]) {
    const currentUser = { ...user, role };
    const ownerIds = selectAllowedOwnerIds({ scopeMode: 'role_strict', currentUser, users, teams });
    const scope = (records) => selectByOwnerScope(records, (record) => record.ownerId, 'role_strict', role, ownerIds);
    const data = calculate({ leads: scope(leads), deals: scope(deals), users, teams, ownerIds });
    assert.equal(data.newLeads, expected);
    assert.equal(data.openDeals, expected);
    assert.equal(data.targetTotal, expected * 1000);
    assert.equal(data.teamRows.reduce((sum, team) => sum + team.newLeads, 0), expected);
  }
});

const { pipelineFunnel } = await loadTs(new URL('../src/features/dashboard/model/dashboardMetrics.ts', import.meta.url));
test('A pipeline funnel includes all its open stages without mixing other pipelines or closed deals', () => {
  const extraStages = Array.from({ length: 6 }, (_, order) => ({ id: `step-${order}`, name: `Step ${order}`, color: '#6558DC', order }));
  const custom = { ...pipeline, stages: [...extraStages, ...pipeline.stages] };
  const records = [deal('open'), deal('later', { stageId: 'step-5', value: 200 }), deal('other', { pipelineId: 'other' }), deal('won', { stageId: 'closed-success' })];
  const funnel = pipelineFunnel(records, custom);
  assert.equal(funnel.count, 2);
  assert.equal(funnel.value, 300);
  assert.equal(funnel.stages.length, 7);
  assert.equal(funnel.stages.reduce((sum, stage) => sum + stage.count, 0), funnel.count);
  assert.equal(funnel.stages.find((stage) => stage.name === 'Step 5').count, 1);
  assert.equal(pipelineFunnel(records).count, 0);
});
