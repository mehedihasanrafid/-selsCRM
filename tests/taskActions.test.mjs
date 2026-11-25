import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './loadTs.mjs';
const { createTaskMeetingActivityActions } = await loadTs(new URL('../src/state/crm/actions/taskMeetingActivityActions.ts', import.meta.url));

function harness(initial = []) {
  const state = { tasks: initial, messages: [] };
  const actions = () => createTaskMeetingActivityActions({
    currentUser: { id: 'owner', name: 'Owner' }, tasks: state.tasks, meetings: [],
    setTasks: (change) => { state.tasks = change(state.tasks); },
    setMeetings() {}, setActivities() {}, setAttachments() {}, setNotifications() {},
    showToast: (message, type) => state.messages.push({ message, type }),
  });
  return { state, actions };
}
const input = { title: ' Follow up ', dueDate: '2099-01-01', dueTime: '14:30', status: 'pending', assigneeId: 'owner', assigneeName: 'Owner', priority: 'medium', type: 'follow-up' };

test('Task saves preserve the selected date and store a normalized clock time', () => {
  const { state, actions } = harness();
  assert.equal(actions().addTask({ ...input, dueTime: 'Tomorrow, 2:30 PM' }).success, true);
  assert.equal(state.tasks[0].dueDate, input.dueDate);
  assert.equal(state.tasks[0].dueTime, '14:30');
  assert.equal(state.tasks[0].title, 'Follow up');
  assert.equal(state.tasks[0].status, 'pending');
});

test('Invalid dates, times and empty titles cannot create or replace tasks', () => {
  const { state, actions } = harness([{ ...input, id: 'existing' }]);
  for (const invalid of [{ dueDate: '2026-02-30' }, { dueTime: '25:00' }, { dueTime: '' }, { title: ' ' }]) {
    assert.equal(actions().addTask({ ...input, ...invalid }).success, false);
    assert.equal(actions().updateTask('existing', invalid).success, false);
  }
  assert.equal(state.tasks.length, 1);
  assert.deepEqual(state.tasks[0], { ...input, id: 'existing' });
  assert.equal(actions().updateTask('missing', input).success, false);
});

test('Rescheduling and completion derive a task status from its actual deadline', () => {
  const { state, actions } = harness([{ ...input, id: 'existing' }]);
  assert.equal(actions().updateTask('existing', { dueDate: '2000-01-01' }).success, true);
  assert.equal(state.tasks[0].status, 'overdue');
  actions().toggleTaskComplete('existing');
  assert.equal(state.tasks[0].status, 'completed');
  assert.equal(actions().updateTask('existing', { title: 'Completed task' }).success, true);
  assert.equal(state.tasks[0].status, 'completed');
  actions().toggleTaskComplete('existing');
  actions().updateTask('existing', { dueDate: '2099-01-01' });
  assert.equal(state.tasks[0].status, 'pending');
});
