import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Phone,
  Video,
  FileText,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';

export const MyDayView: React.FC = () => {
  const { visibleTasks, toggleTaskComplete, addTask, currentUser } = useCRM();
  const [selectedDate, setSelectedDate] = useState('Wednesday, Nov 18, 2026');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState<'call' | 'meeting' | 'email' | 'follow-up'>('call');
  const [newTaskDueTime, setNewTaskDueTime] = useState('03:00 PM');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const overdueTasks = visibleTasks.filter(t => t.status === 'overdue');
  const pendingTasks = visibleTasks.filter(t => t.status === 'pending');
  const completedTasks = visibleTasks.filter(t => t.status === 'completed');

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    addTask({
      title: newTaskTitle,
      dueTime: newTaskDueTime,
      dueDate: '2026-11-18',
      status: 'pending',
      priority: newTaskPriority,
      type: newTaskType,
      assigneeId: currentUser.id,
      assigneeName: currentUser.name,
    });

    setNewTaskTitle('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">My Day</h1>
            <Badge variant="primary">Focus Mode</Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Prioritize your agenda, calls, follow-ups, and customer commitments.
          </p>
        </div>

        {/* Date Selector & Add Action */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-[#DCE1EE] rounded-[5px] px-2 py-1 shadow-2xs">
            <button className="p-1 text-[#667085] hover:text-[#18213D]">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold px-2 text-[#18213D] flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-[#6558DC]" />
              {selectedDate}
            </span>
            <button className="p-1 text-[#667085] hover:text-[#18213D]">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* Quick Summary Badges (Matching Mobile Screen Design) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-[#DCE1EE] rounded-[6px] p-3 text-center shadow-xs">
          <span className="block text-xl md:text-2xl font-bold text-[#6558DC]">{visibleTasks.length}</span>
          <span className="text-xs text-[#667085] font-medium">Tasks Total</span>
        </div>
        <div className="bg-white border border-[#DCE1EE] rounded-[6px] p-3 text-center shadow-xs">
          <span className="block text-xl md:text-2xl font-bold text-[#28A76A]">2</span>
          <span className="text-xs text-[#667085] font-medium">Meetings</span>
        </div>
        <div className="bg-white border border-[#DCE1EE] rounded-[6px] p-3 text-center shadow-xs">
          <span className="block text-xl md:text-2xl font-bold text-[#DB5867]">{overdueTasks.length}</span>
          <span className="text-xs text-[#667085] font-medium">Overdue</span>
        </div>
      </div>

      {/* 1. OVERDUE SECTION (P0 High Priority) */}
      {overdueTasks.length > 0 && (
        <Card className="border-[#DB5867]/30 bg-[#FFF5F5]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#DB5867]" />
              <h2 className="text-sm font-bold text-[#DB5867]">Overdue Actions ({overdueTasks.length})</h2>
            </div>
            <span className="text-[11px] text-[#DB5867] font-medium">Requires immediate follow-up</span>
          </div>

          <div className="space-y-2">
            {overdueTasks.map(t => (
              <div
                key={t.id}
                className="bg-white p-3 rounded-[5px] border border-[#DB5867]/20 flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={t.status === 'completed'}
                    onChange={() => toggleTaskComplete(t.id)}
                    className="w-4 h-4 rounded text-[#6558DC] cursor-pointer"
                  />
                  <div>
                    <h3 className="text-xs font-semibold text-[#18213D]">{t.title}</h3>
                    {t.relatedRecord && (
                      <span className="text-[11px] text-[#6558DC] font-medium">
                        Linked: {t.relatedRecord.title}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block text-[11px] font-semibold text-[#DB5867] bg-[#DB5867]/10 px-2 py-0.5 rounded">
                    Due {t.dueTime}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 2. TODAY'S MEETINGS & SCHEDULE */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-sm font-bold text-[#18213D]">Today's Meetings & Calls (2)</h2>
          </div>
          <Badge variant="info">Sync Agenda</Badge>
        </div>

        <div className="space-y-2.5">
          <div className="p-3 rounded-[5px] border border-[#DCE1EE] flex items-center justify-between hover:bg-[#F6F7FC] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#3B82F6]/10 flex items-center justify-center text-[#3B82F6]">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#18213D]">Team Alpha — Daily Sync</h3>
                <p className="text-[11px] text-[#667085]">11:00 AM – 11:30 AM · Google Meet / Room 4B</p>
              </div>
            </div>
            <Button size="sm" variant="outline">Join Call</Button>
          </div>

          <div className="p-3 rounded-[5px] border border-[#DCE1EE] flex items-center justify-between hover:bg-[#F6F7FC] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#6558DC]/10 flex items-center justify-center text-[#6558DC]">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#18213D]">Client Meeting — Skyline Group</h3>
                <p className="text-[11px] text-[#667085]">04:00 PM – 05:00 PM · With Nusrat Jahan (Head of IT)</p>
              </div>
            </div>
            <Button size="sm" variant="outline">Prepare Notes</Button>
          </div>
        </div>
      </Card>

      {/* 3. TASKS & FOLLOW-UPS */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
            <h2 className="text-sm font-bold text-[#18213D]">Upcoming Follow-ups & Tasks</h2>
          </div>
          <span className="text-xs text-[#667085]">Remaining: {pendingTasks.length}</span>
        </div>

        <div className="space-y-2">
          {pendingTasks.map(t => (
            <div
              key={t.id}
              className="p-3 rounded-[5px] border border-[#DCE1EE] flex items-center justify-between hover:bg-[#F6F7FC] transition-colors"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onChange={() => toggleTaskComplete(t.id)}
                  className="w-4 h-4 rounded text-[#6558DC] cursor-pointer"
                />
                <div>
                  <h3 className="text-xs font-semibold text-[#18213D]">{t.title}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-[#667085] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {t.dueTime}
                    </span>
                    {t.relatedRecord && (
                      <span className="text-[10px] text-[#6558DC] font-medium">
                        · {t.relatedRecord.title}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <Badge variant={t.priority === 'high' ? 'danger' : 'neutral'}>
                {t.priority}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* ADD TASK MODAL (I01) */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Schedule New Task / Follow-up"
        description="Assign a task to yourself or team member with exact due time."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <TextInput
            label="Task Title *"
            value={newTaskTitle}
            onChange={e => setNewTaskTitle(e.target.value)}
            placeholder="e.g. Call Apex Industries for contract signing"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Task Type"
              value={newTaskType}
              onChange={e => setNewTaskType(e.target.value as any)}
            >
              <option value="call">Phone Call</option>
              <option value="meeting">Meeting</option>
              <option value="email">Email Follow-up</option>
              <option value="follow-up">General Follow-up</option>
            </Select>

            <TextInput
              label="Due Time"
              value={newTaskDueTime}
              onChange={e => setNewTaskDueTime(e.target.value)}
              placeholder="e.g. 03:00 PM"
            />
          </div>

          <Select
            label="Priority"
            value={newTaskPriority}
            onChange={e => setNewTaskPriority(e.target.value as any)}
          >
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority (Urgent)</option>
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Schedule Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
