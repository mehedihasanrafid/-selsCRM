import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Phone,
  Video,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';
import { useNavigate } from 'react-router-dom';

const AGENDA_DATES = [
  'Mon, Nov 16, 2026',
  'Tue, Nov 17, 2026',
  'Wed, Nov 18, 2026',
  'Thu, Nov 19, 2026',
  'Fri, Nov 20, 2026',
];

export const MyDayView: React.FC = () => {
  const {
    visibleTasks,
    visibleMeetings,
    visibleLeads,
    visibleDeals,
    users,
    toggleTaskComplete,
    addTask,
    logMeetingOutcome,
    currentUser,
  } = useCRM();

  const [dateIdx, setDateIdx] = useState(1); // Tue, Nov 17, 2026
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [meetingModalId, setMeetingModalId] = useState<string | null>(null);
  const [meetingOutcomeText, setMeetingOutcomeText] = useState(
    'Product demo completed. Client requested formal SLA quotation by Thursday.'
  );

  // Add Task Form State (I01)
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState<'call' | 'meeting' | 'email' | 'follow-up'>('follow-up');
  const [newTaskDueTime, setNewTaskDueTime] = useState('Today, 3:30 PM');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState(currentUser.id);
  const [newTaskRecordKey, setNewTaskRecordKey] = useState(`deal:${visibleDeals[0]?.id || 'deal-1'}`);

  const navigate = useNavigate();

  const overdueTasks = visibleTasks.filter((t) => t.status === 'overdue');
  const pendingTasks = visibleTasks.filter((t) => t.status === 'pending');

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const assignee = users.find((u) => u.id === newTaskAssigneeId) || currentUser;
    const [recType, recId] = newTaskRecordKey.split(':');
    const matchedRecord =
      recType === 'lead'
        ? visibleLeads.find((l) => l.id === recId)
        : visibleDeals.find((d) => d.id === recId);

    addTask({
      title: newTaskTitle,
      dueTime: newTaskDueTime,
      dueDate: '2026-11-18',
      status: 'pending',
      priority: newTaskPriority,
      type: newTaskType,
      assigneeId: assignee.id,
      assigneeName: assignee.name,
      relatedRecord: matchedRecord
        ? {
            type: recType as 'lead' | 'deal',
            id: matchedRecord.id,
            title: 'name' in matchedRecord ? matchedRecord.name : matchedRecord.title,
          }
        : undefined,
    });

    setNewTaskTitle('');
    setIsAddModalOpen(false);
  };

  const handleSaveMeetingOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (meetingModalId && meetingOutcomeText.trim()) {
      logMeetingOutcome(meetingModalId, meetingOutcomeText);
      setMeetingModalId(null);
    }
  };

  const openRecord = (rec?: { type: string; id: string }) => {
    if (!rec) return;
    if (rec.type === 'lead') navigate(`/leads/${rec.id}`);
    else if (rec.type === 'deal') navigate(`/deals/${rec.id}`);
    else if (rec.type === 'contact') navigate(`/contacts/${rec.id}`);
    else if (rec.type === 'company') navigate(`/companies/${rec.id}`);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">My Day</h1>
            <Badge variant="primary">D05 · Daily Agenda</Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Prioritize your overdue follow-ups, today's client meetings, and scheduled calls.
          </p>
        </div>

        {/* Date Selector & Add Action */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-[#DCE1EE] rounded-[5px] px-2 py-1 shadow-2xs">
            <button
              onClick={() => setDateIdx((prev) => Math.max(0, prev - 1))}
              disabled={dateIdx === 0}
              className="p-1 text-[#667085] hover:text-[#18213D] disabled:opacity-30 cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold px-2.5 text-[#18213D] flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-[#6558DC]" />
              {AGENDA_DATES[dateIdx]}
            </span>
            <button
              onClick={() => setDateIdx((prev) => Math.min(AGENDA_DATES.length - 1, prev + 1))}
              disabled={dateIdx === AGENDA_DATES.length - 1}
              className="p-1 text-[#667085] hover:text-[#18213D] disabled:opacity-30 cursor-pointer"
              aria-label="Next day"
            >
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

      {/* 3 Tinted Summary Counters (Matching Mobile My Day Screen) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-[6px] p-3.5 text-center">
          <span className="block text-2xl font-bold text-[#4F46E5]">{visibleTasks.length}</span>
          <span className="text-xs text-[#18213D] font-medium">Tasks</span>
        </div>
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-[6px] p-3.5 text-center">
          <span className="block text-2xl font-bold text-[#2563EB]">{visibleMeetings.length}</span>
          <span className="text-xs text-[#18213D] font-medium">Meetings</span>
        </div>
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[6px] p-3.5 text-center">
          <span className="block text-2xl font-bold text-[#DC2626]">{overdueTasks.length}</span>
          <span className="text-xs text-[#DC2626] font-semibold">Overdue</span>
        </div>
      </div>

      {/* 1. OVERDUE TASKS SECTION */}
      <Card noPadding className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DCE1EE] bg-[#FFF5F5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#DB5867]" />
            <h2 className="text-sm font-bold text-[#18213D]">
              Overdue Tasks ({overdueTasks.length})
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-[#DB5867]">Action required</span>
        </div>

        <div className="divide-y divide-[#DCE1EE]">
          {overdueTasks.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#28A76A] font-medium">
              All caught up! Zero overdue tasks.
            </div>
          ) : (
            overdueTasks.map((t) => (
              <div
                key={t.id}
                className="p-3.5 flex items-start justify-between gap-3 hover:bg-[#F6F7FC] transition-colors"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={t.status === 'completed'}
                    onChange={() => toggleTaskComplete(t.id)}
                    className="mt-0.5 w-4 h-4 rounded text-[#6558DC] cursor-pointer"
                  />
                  <div>
                    <h3 className="text-xs font-bold text-[#18213D]">{t.title}</h3>
                    <div className="text-[11px] font-semibold text-[#DB5867] mt-0.5">
                      {t.dueTime}
                    </div>
                    {t.relatedRecord && (
                      <button
                        onClick={() => openRecord(t.relatedRecord)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#6558DC] font-medium hover:underline cursor-pointer"
                      >
                        <span>{t.relatedRecord.title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <Badge variant="danger" size="sm">
                  Overdue
                </Badge>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* 2. TODAY'S MEETINGS SECTION */}
      <Card noPadding className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DCE1EE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#6558DC]" />
            <h2 className="text-sm font-bold text-[#18213D]">
              Today's Meetings ({visibleMeetings.length})
            </h2>
          </div>
          <button
            onClick={() => navigate('/meetings')}
            className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
          >
            Full Schedule →
          </button>
        </div>

        <div className="divide-y divide-[#DCE1EE]">
          {visibleMeetings.map((m) => (
            <div
              key={m.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F6F7FC]"
            >
              <div className="flex items-start gap-3">
                <ChevronRight className="w-4 h-4 text-[#667085] mt-0.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-[#18213D]">{m.title}</h3>
                    {m.status === 'completed' && (
                      <Badge variant="success" size="sm">
                        Outcome Logged
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-[#667085] mt-0.5">
                    {m.startTime} – {m.endTime} · {m.attendeeName} ({m.location})
                  </p>
                  {m.outcome && (
                    <p className="text-[11px] text-[#28A76A] font-medium mt-1">
                      Outcome: {m.outcome}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center">
                {m.relatedRecord && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openRecord(m.relatedRecord)}
                  >
                    Open Deal
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setMeetingModalId(m.id)}
                >
                  {m.status === 'completed' ? 'Update Outcome' : 'Log Outcome'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 3. FOLLOW-UPS SECTION */}
      <Card noPadding className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#DCE1EE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#28A76A]" />
            <h2 className="text-sm font-bold text-[#18213D]">
              Follow-ups ({pendingTasks.length})
            </h2>
          </div>
          <span className="text-xs text-[#667085]">30m reminder enabled</span>
        </div>

        <div className="divide-y divide-[#DCE1EE]">
          {pendingTasks.map((t) => (
            <div
              key={t.id}
              className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#F6F7FC]"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onChange={() => toggleTaskComplete(t.id)}
                  className="mt-0.5 w-4 h-4 rounded text-[#6558DC] cursor-pointer"
                />
                <div>
                  <h3 className="text-xs font-bold text-[#18213D]">{t.title}</h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#667085]">
                    <span>{t.dueTime}</span>
                    {t.relatedRecord && (
                      <button
                        onClick={() => openRecord(t.relatedRecord)}
                        className="text-[#6558DC] font-medium hover:underline cursor-pointer"
                      >
                        · {t.relatedRecord.title}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <Badge variant={t.priority === 'high' ? 'danger' : 'neutral'} size="sm">
                {t.priority}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* I01: CREATE FOLLOW-UP TASK MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Create Follow-up Task (I01)"
        description="Schedule a task with due time, linked CRM record, and 30-minute reminder."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <TextInput
            label="Task Title *"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="e.g. Follow up – GreenTech Solutions"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Task Type"
              value={newTaskType}
              onChange={(e) => setNewTaskType(e.target.value as any)}
            >
              <option value="follow-up">Follow-up Call</option>
              <option value="call">Phone Call</option>
              <option value="meeting">Client Meeting</option>
              <option value="email">Email Quotation</option>
            </Select>

            <TextInput
              label="Due Date & Time *"
              value={newTaskDueTime}
              onChange={(e) => setNewTaskDueTime(e.target.value)}
              placeholder="Today, 3:30 PM"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Linked CRM Record"
              value={newTaskRecordKey}
              onChange={(e) => setNewTaskRecordKey(e.target.value)}
            >
              {visibleDeals.map((d) => (
                <option key={d.id} value={`deal:${d.id}`}>
                  Deal: {d.title}
                </option>
              ))}
              {visibleLeads.map((l) => (
                <option key={l.id} value={`lead:${l.id}`}>
                  Lead: {l.name} ({l.company})
                </option>
              ))}
            </Select>

            <Select
              label="Assignee"
              value={newTaskAssigneeId}
              onChange={(e) => setNewTaskAssigneeId(e.target.value)}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </Select>
          </div>

          <Select
            label="Priority"
            value={newTaskPriority}
            onChange={(e) => setNewTaskPriority(e.target.value as any)}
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
              Save Follow-up Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* LOG MEETING OUTCOME MODAL */}
      <Modal
        isOpen={!!meetingModalId}
        onClose={() => setMeetingModalId(null)}
        title="Log Meeting Outcome"
        description="Record notes and next steps from this meeting to the activity timeline."
      >
        <form onSubmit={handleSaveMeetingOutcome} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
              Meeting Summary & Outcome *
            </label>
            <textarea
              value={meetingOutcomeText}
              onChange={(e) => setMeetingOutcomeText(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 text-sm border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setMeetingModalId(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Outcome</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
