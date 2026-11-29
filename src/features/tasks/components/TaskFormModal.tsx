import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useState, useEffect } from 'react';
import { Modal, TextInput, Select, Button } from '../../../shared/ui';
import { Task, TaskSaveResult, User } from '../../../types';
import { defaultTaskSchedule, taskScheduleError } from '../../../shared/utils/dates';
import { TaskScheduleFields } from './TaskScheduleFields';

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  currentUser: User;
  initialDueDate?: string;
  initialAssigneeId?: string;
  relatedRecord?: Task['relatedRecord'];
  relatedRecords?: NonNullable<Task['relatedRecord']>[];
  onAddTask: CRMContextType['addTask'];
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  onClose,
  users,
  currentUser,
  initialDueDate,
  initialAssigneeId,
  relatedRecord,
  relatedRecords,
  onAddTask,
}) => {
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskTime, setTaskTime] = useState(() => defaultTaskSchedule().dueTime);
  const [taskDate, setTaskDate] = useState(() => defaultTaskSchedule().dueDate);
  const [error, setError] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskType, setTaskType] = useState<Task['type']>('follow-up');
  const [recordKey, setRecordKey] = useState('');
  const [taskAssigneeId, setTaskAssigneeId] = useState(currentUser.id);

  useEffect(() => {
    if (!isOpen) return;
    const schedule = defaultTaskSchedule();
    setTaskTime(schedule.dueTime);
    setTaskDate(initialDueDate || schedule.dueDate);
    setError('');
    setTaskAssigneeId(initialAssigneeId || currentUser.id);
    setRecordKey(relatedRecord ? `${relatedRecord.type}:${relatedRecord.id}` : '');
  }, [isOpen, currentUser.id, initialDueDate, initialAssigneeId, relatedRecord?.id, relatedRecord?.type]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) { setError('Enter a task title.'); return; }
    const assignee = users.find((u) => u.id === taskAssigneeId) || currentUser;
    const scheduleError = taskScheduleError(taskDate, taskTime);
    if (scheduleError) { setError(scheduleError); return; }
    const result = await onAddTask({
      title: taskTitle.trim(),
      description: taskDesc,
      dueTime: taskTime,
      dueDate: taskDate,
      status: 'pending',
      priority: taskPriority,
      type: taskType,
      relatedRecord: relatedRecord || relatedRecords?.find((record) => `${record.type}:${record.id}` === recordKey),
      assigneeId: assignee.id,
      assigneeName: assignee.name,
    });
    if (!result.success) { setError(result.error || 'Could not save task.'); return; }
    onClose();
    setTaskTitle('');
    setTaskDesc('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schedule New Task (I01)">
      <form onSubmit={handleCreate} className="space-y-4">
        <TextInput
          label="Task Title *"
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          placeholder="e.g. Send technical specs to Skyline Group"
          required
        />
        <TextInput
          label="Description"
          value={taskDesc}
          onChange={(e) => setTaskDesc(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Task type" value={taskType} onChange={(event) => setTaskType(event.target.value as Task['type'])}>
            <option value="follow-up">Follow-up</option><option value="call">Call</option><option value="meeting">Meeting</option><option value="email">Email</option><option value="other">Other</option>
          </Select>
          <Select label="Priority" value={taskPriority} onChange={(event) => setTaskPriority(event.target.value as Task['priority'])}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </Select>
        </div>
        {relatedRecords && <Select label="Linked record" value={recordKey} onChange={(event) => setRecordKey(event.target.value)}>
          <option value="">No linked record</option>
          {relatedRecords.map((record) => <option key={`${record.type}:${record.id}`} value={`${record.type}:${record.id}`}>{record.title}</option>)}
        </Select>}
        <TaskScheduleFields idPrefix="new-task" dueDate={taskDate} dueTime={taskTime} onDateChange={setTaskDate} onTimeChange={setTaskTime} error={error} />
        <div>
          <Select
            label="Assignee"
            value={taskAssigneeId}
            onChange={(e) => setTaskAssigneeId(e.target.value)}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Create Task
          </Button>
        </div>
      </form>
    </Modal>
  );
};
