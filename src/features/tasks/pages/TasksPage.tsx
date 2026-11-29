import React, { useState } from 'react';
import { Plus, Clock } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { Task } from '../../../types';
import { formatTaskDue } from '../../../shared/utils/dates';
import { TaskDetailModal } from '../components/TaskDetailModal';
import { TaskFormModal } from '../components/TaskFormModal';

export const TasksPage: React.FC = () => {
  const {
    now,
    visibleTasks,
    users,
    toggleTaskComplete,
    addTask,
    updateTask,
    deleteTask,
    currentUser,
  } = useCRM();

  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState('All');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const filtered = visibleTasks.filter((t) => {
    const matchesStatus = filter === 'all' || t.status === filter;
    const matchesAssignee = assigneeFilter === 'All' || t.assigneeId === assigneeFilter;
    return matchesStatus && matchesAssignee;
  });

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Tasks & Follow-ups
            </h1>
            <Badge variant="primary" size="sm">
              D23 · {filtered.length} Tasks
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Click any task to open the Task Detail sheet (D24) to edit or reassign.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddOpen(true)}
        >
          New Task (I01)
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'pending', 'overdue', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-[5px] text-xs font-semibold capitalize transition-colors cursor-pointer ${
                filter === f
                  ? 'bg-[#6558DC] text-white'
                  : 'bg-white border border-[#DCE1EE] text-[#667085] hover:text-[#18213D]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#667085]">Assignee:</span>
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="bg-white border border-[#DCE1EE] rounded-[5px] px-2.5 py-1.5 font-semibold text-[#18213D]"
          >
            <option value="All">All Assignees</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card noPadding>
        <div className="divide-y divide-[#DCE1EE]">
          {filtered.length === 0 && <p className="p-8 text-sm text-center text-[#667085]">No tasks match this view.</p>}
          {filtered.map((t) => (
            <div
              key={t.id}
              onClick={() => setSelectedTask(t)}
              className="p-3.5 flex items-center justify-between hover:bg-[#F6F7FC] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onClick={(e) => e.stopPropagation()}
                  onChange={async () => await toggleTaskComplete(t.id)}
                  className="rounded text-[#6558DC] cursor-pointer"
                />
                <div>
                  <h3
                    className={`text-xs font-bold ${
                      t.status === 'completed'
                        ? 'line-through text-[#667085]'
                        : 'text-[#18213D]'
                    }`}
                  >
                    {t.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#667085]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTaskDue(t, now)}
                    </span>
                    <span>· {t.assigneeName}</span>
                    {t.relatedRecord && (
                      <span className="text-[#6558DC] font-semibold">
                        · {t.relatedRecord.title}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {t.status === 'overdue' && <Badge variant="danger">Overdue</Badge>}
                {t.status === 'completed' && <Badge variant="success">Completed</Badge>}
                {t.status === 'pending' && <Badge variant="neutral">Pending</Badge>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* D24: TASK DETAIL MODAL / SHEET */}
      <TaskDetailModal
        selectedTask={selectedTask}
        onChangeSelectedTask={setSelectedTask}
        users={users}
        onDeleteTask={deleteTask}
        onToggleTaskComplete={toggleTaskComplete}
        onUpdateTask={updateTask}
      />

      {/* I01: NEW TASK MODAL */}
      <TaskFormModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        users={users}
        currentUser={currentUser}
        onAddTask={addTask}
      />
    </div>
  );
};
