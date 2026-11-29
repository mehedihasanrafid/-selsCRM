import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, TextInput, Select, Button } from '../../../shared/ui';
import { Task, TaskSaveResult, User } from '../../../types';
import { clockTime, taskScheduleError } from '../../../shared/utils/dates';
import { TaskScheduleFields } from './TaskScheduleFields';

interface TaskDetailModalProps {
  selectedTask: Task | null;
  onChangeSelectedTask: (task: Task | null) => void;
  users: User[];
  onDeleteTask: CRMContextType['deleteTask'];
  onToggleTaskComplete: CRMContextType['toggleTaskComplete'];
  onUpdateTask: CRMContextType['updateTask'];
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  selectedTask,
  onChangeSelectedTask,
  users,
  onDeleteTask,
  onToggleTaskComplete,
  onUpdateTask,
}) => {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  useEffect(() => setError(''), [selectedTask?.id]);
  if (!selectedTask) return null;

  return (
    <Modal
      isOpen={!!selectedTask}
      onClose={() => onChangeSelectedTask(null)}
      title="Task Detail (D24)"
      description={`Task ID: ${selectedTask.id}`}
    >
      <div className="space-y-4 text-xs">
        <TextInput
          label="Task Title"
          value={selectedTask.title}
          onChange={(e) =>
            onChangeSelectedTask({ ...selectedTask, title: e.target.value })
          }
        />
        <div>
          <label className="block text-xs font-semibold text-[#18213D] mb-1">
            Task Description
          </label>
          <textarea
            value={selectedTask.description || ''}
            onChange={(e) =>
              onChangeSelectedTask({ ...selectedTask, description: e.target.value })
            }
            rows={3}
            className="w-full p-2.5 border border-[#DCE1EE] rounded-[5px]"
          />
        </div>

        <TaskScheduleFields idPrefix="edit-task" dueDate={selectedTask.dueDate} dueTime={clockTime(selectedTask.dueTime)}
          onDateChange={(value) => onChangeSelectedTask({ ...selectedTask, dueDate: value })}
          onTimeChange={(value) => onChangeSelectedTask({ ...selectedTask, dueTime: value })} error={error} />
        <div>
          <Select
            label="Reassign Owner"
            value={selectedTask.assigneeId}
            onChange={(e) => {
              const u = users.find((usr) => usr.id === e.target.value);
              if (u) {
                onChangeSelectedTask({
                  ...selectedTask,
                  assigneeId: u.id,
                  assigneeName: u.name,
                });
              }
            }}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </div>

        {selectedTask.relatedRecord && (
          <div className="p-2.5 bg-[#F6F7FC] border border-[#DCE1EE] rounded flex items-center justify-between">
            <span>
              Linked Record: <strong>{selectedTask.relatedRecord.title}</strong>
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const r = selectedTask.relatedRecord!;
                onChangeSelectedTask(null);
                navigate(r.type === 'deal' ? `/deals/${r.id}` : `/leads/${r.id}`);
              }}
            >
              Open Record →
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DCE1EE]">
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              if ((await onDeleteTask(selectedTask.id)) === false) return;
              onChangeSelectedTask(null);
            }}
          >
            Delete Task
          </Button>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if ((await onToggleTaskComplete(selectedTask.id)) === false) return;
                onChangeSelectedTask(null);
              }}
            >
              {selectedTask.status === 'completed' ? 'Mark Pending' : 'Mark Completed'}
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                const invalid = taskScheduleError(selectedTask.dueDate, clockTime(selectedTask.dueTime));
                if (invalid) { setError(invalid); return; }
                const result = await onUpdateTask(selectedTask.id, selectedTask);
                if (!result.success) { setError(result.error || 'Could not update task.'); return; }
                onChangeSelectedTask(null);
              }}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
