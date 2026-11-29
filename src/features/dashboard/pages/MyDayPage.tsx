import React, { useState } from 'react';
import {
  AlertCircle,
  Plus,
  Phone,
  Video,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { clockTime, dhakaDateKey, formatTaskDue, shiftDate, sortTasks } from '../../../shared/utils/dates';
import { TaskFormModal } from '../../tasks/components/TaskFormModal';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, Modal, TextInput, Select, DatePicker } from '../../../shared/ui';

export const MyDayPage: React.FC = () => {
  const {
    now,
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

  const today = dhakaDateKey(now);
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const selectedDate = chosenDate || today;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [meetingModalId, setMeetingModalId] = useState<string | null>(null);
  const [meetingOutcomeText, setMeetingOutcomeText] = useState(
    'Product demo completed. Client requested formal SLA quotation by Thursday.'
  );

  const navigate = useNavigate();

  const overdueTasks = visibleTasks.filter((t) => t.status === 'overdue').sort(sortTasks);
  const pendingTasks = visibleTasks.filter((t) => t.dueDate === selectedDate).sort(sortTasks);
  const agendaMeetings = visibleMeetings.filter((meeting) => meeting.date === selectedDate && meeting.status !== 'cancelled').sort((a, b) => clockTime(a.startTime).localeCompare(clockTime(b.startTime)));
  const relatedRecords = [...visibleDeals.map((deal) => ({ type: 'deal' as const, id: deal.id, title: deal.title })), ...visibleLeads.map((lead) => ({ type: 'lead' as const, id: lead.id, title: lead.name }))];

  const handleSaveMeetingOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (meetingModalId && meetingOutcomeText.trim()) {
      if ((await logMeetingOutcome(meetingModalId, meetingOutcomeText)) === false) return;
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
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-[#DCE1EE] rounded-[5px] px-2 py-1 shadow-2xs">
            <button
              onClick={() => setChosenDate(shiftDate(selectedDate, -1))}
              
              className="p-1 text-[#667085] hover:text-[#18213D] disabled:opacity-30 cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <DatePicker ariaLabel="Agenda date" value={selectedDate} onChange={setChosenDate} required compact />
            <button
              onClick={() => setChosenDate(shiftDate(selectedDate, 1))}
              
              className="p-1 text-[#667085] hover:text-[#18213D] disabled:opacity-30 cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Button size="sm" variant="outline" onClick={() => setChosenDate(null)}>Today</Button>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* 3 Tinted Summary Counters */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-[6px] p-3.5 text-center">
          <span className="block text-2xl font-bold text-[#4F46E5]">{pendingTasks.length}</span>
          <span className="text-xs text-[#18213D] font-medium">Tasks</span>
        </div>
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-[6px] p-3.5 text-center">
          <span className="block text-2xl font-bold text-[#2563EB]">{agendaMeetings.length}</span>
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
                    onChange={async () => await toggleTaskComplete(t.id)}
                    className="mt-0.5 w-4 h-4 rounded text-[#6558DC] cursor-pointer"
                  />
                  <div>
                    <h3 className="text-xs font-bold text-[#18213D]">{t.title}</h3>
                    <div className="text-[11px] font-semibold text-[#DB5867] mt-0.5">
                      {formatTaskDue(t, now)}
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
              {selectedDate === today ? "Today's Meetings" : 'Scheduled Meetings'} ({agendaMeetings.length})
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
          {agendaMeetings.length === 0 && <p className="p-6 text-center text-xs text-[#667085]">No meetings scheduled for this date.</p>}
          {agendaMeetings.map((m) => (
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
              Tasks for this date ({pendingTasks.length})
            </h2>
          </div>
          <span className="text-xs text-[#667085]">Bangladesh time</span>
        </div>

        <div className="divide-y divide-[#DCE1EE]">
          {pendingTasks.length === 0 && <p className="p-6 text-center text-xs text-[#667085]">No tasks scheduled for this date.</p>}
          {pendingTasks.map((t) => (
            <div
              key={t.id}
              className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#F6F7FC]"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onChange={async () => await toggleTaskComplete(t.id)}
                  className="mt-0.5 w-4 h-4 rounded text-[#6558DC] cursor-pointer"
                />
                <div>
                  <h3 className="text-xs font-bold text-[#18213D]">{t.title}</h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#667085]">
                    <span>{formatTaskDue(t, now)}</span>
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
      <TaskFormModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} users={users} currentUser={currentUser}
        initialDueDate={selectedDate} relatedRecords={relatedRecords} onAddTask={addTask} />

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
