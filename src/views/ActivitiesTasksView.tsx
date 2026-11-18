import React, { useState } from 'react';
import {
  Activity,
  CheckSquare,
  Plus,
  Phone,
  Video,
  Mail,
  FileText,
  Clock,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';
import { formatDate } from '../utils/formatters';

export const ActivitiesView: React.FC = () => {
  const { visibleActivities, logActivity, currentUser, visibleLeads, visibleDeals } = useCRM();
  const [filterType, setFilterType] = useState('All');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  // Form State
  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [actTitle, setActTitle] = useState('');
  const [actDescription, setActDescription] = useState('');
  const [callOutcome, setCallOutcome] = useState('Interested and asked for proposal');

  const filtered = visibleActivities.filter(a =>
    filterType === 'All' ? true : a.type === filterType
  );

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;

    logActivity({
      type: actType,
      title: actType === 'call' ? `Call — ${callOutcome}` : actTitle,
      description: actDescription,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: {
        type: 'lead',
        id: visibleLeads[0]?.id || 'lead-1',
        title: visibleLeads[0]?.name || 'Tanvir Hasan',
      },
    });

    setIsLogModalOpen(false);
    setActTitle('');
    setActDescription('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Activities & Audit Stream</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Chronological audit log of calls, meetings, notes and stage movements.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsLogModalOpen(true)}
        >
          Log Activity
        </Button>
      </div>

      <div className="flex items-center gap-2">
        {['All', 'call', 'meeting', 'note', 'stage_change'].map(t => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-3 py-1 rounded-[5px] text-xs font-semibold capitalize transition-colors ${
              filterType === t
                ? 'bg-[#6558DC] text-white shadow-2xs'
                : 'bg-white border border-[#DCE1EE] text-[#667085] hover:text-[#18213D]'
            }`}
          >
            {t.replace('_', ' ')}
          </button>
        ))}
      </div>

      <Card className="space-y-4">
        {filtered.map(act => (
          <div
            key={act.id}
            className="p-3.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] transition-colors flex items-start gap-3.5"
          >
            <div className="w-8 h-8 rounded-full bg-[#6558DC]/10 flex items-center justify-center text-[#6558DC] shrink-0 mt-0.5">
              {act.type === 'call' && <Phone className="w-4 h-4" />}
              {act.type === 'meeting' && <Video className="w-4 h-4" />}
              {act.type === 'email' && <Mail className="w-4 h-4" />}
              {act.type === 'note' && <FileText className="w-4 h-4" />}
              {act.type === 'stage_change' && <Clock className="w-4 h-4 text-[#28A76A]" />}
              {act.type === 'lead_created' && <CheckCircle2 className="w-4 h-4 text-[#3B82F6]" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#18213D]">{act.title}</h3>
                <span className="text-[11px] text-[#667085]">{act.timestamp}</span>
              </div>
              <p className="text-xs text-[#667085] mt-1">{act.description}</p>
              <div className="flex items-center gap-3 mt-2 text-[11px]">
                <span className="font-medium text-[#18213D]">Logged by {act.actorName}</span>
                {act.relatedRecord && (
                  <span className="text-[#6558DC] font-medium">
                    · {act.relatedRecord.title}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </Card>

      {/* LOG ACTIVITY MODAL (I02) */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title="Log Customer Activity"
        description="Record phone call outcomes, meetings, emails, or internal notes."
      >
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <Select
            label="Activity Type"
            value={actType}
            onChange={e => setActType(e.target.value as any)}
          >
            <option value="call">Phone Call</option>
            <option value="meeting">Client Meeting</option>
            <option value="email">Email</option>
            <option value="note">Internal Note</option>
          </Select>

          {actType === 'call' && (
            <Select
              label="Call Outcome *"
              value={callOutcome}
              onChange={e => setCallOutcome(e.target.value)}
            >
              <option value="Interested and asked for proposal">Interested & Asked for Proposal</option>
              <option value="Left Voicemail / SMS">Left Voicemail / SMS</option>
              <option value="Callback Requested">Callback Requested</option>
              <option value="No Answer / Busy">No Answer / Busy</option>
              <option value="Not Interested (Disqualified)">Not Interested (Disqualified)</option>
            </Select>
          )}

          {actType !== 'call' && (
            <TextInput
              label="Subject / Summary *"
              value={actTitle}
              onChange={e => setActTitle(e.target.value)}
              placeholder="e.g. Scoping session on manufacturing modules"
              required
            />
          )}

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Detailed Notes</label>
            <textarea
              value={actDescription}
              onChange={e => setActDescription(e.target.value)}
              placeholder="Client reaction, technical requirements, agreed deadlines..."
              rows={3}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsLogModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Activity
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const TasksView: React.FC = () => {
  const { visibleTasks, toggleTaskComplete, addTask, currentUser } = useCRM();
  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskTime, setTaskTime] = useState('02:00 PM');

  const filtered = visibleTasks.filter(t => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    addTask({
      title: taskTitle,
      dueTime: taskTime,
      dueDate: '2026-11-18',
      status: 'pending',
      priority: 'medium',
      type: 'follow-up',
      assigneeId: currentUser.id,
      assigneeName: currentUser.name,
    });

    setIsAddOpen(false);
    setTaskTitle('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Tasks & Follow-ups</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Maintain high sales momentum with prompt action reminders.
          </p>
        </div>

        <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setIsAddOpen(true)}>
          New Task
        </Button>
      </div>

      <div className="flex items-center gap-2">
        {(['all', 'pending', 'overdue', 'completed'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-[5px] text-xs font-semibold capitalize transition-colors ${
              filter === f
                ? 'bg-[#6558DC] text-white'
                : 'bg-white border border-[#DCE1EE] text-[#667085] hover:text-[#18213D]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <Card noPadding>
        <div className="divide-y divide-[#DCE1EE]">
          {filtered.map(t => (
            <div key={t.id} className="p-3.5 flex items-center justify-between hover:bg-[#F6F7FC] transition-colors">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onChange={() => toggleTaskComplete(t.id)}
                  className="rounded text-[#6558DC] cursor-pointer"
                />
                <div>
                  <h3
                    className={`text-xs font-semibold ${
                      t.status === 'completed' ? 'line-through text-[#667085]' : 'text-[#18213D]'
                    }`}
                  >
                    {t.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#667085]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {t.dueTime}
                    </span>
                    <span>· Assigned to {t.assigneeName}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {t.status === 'overdue' && (
                  <Badge variant="danger">Overdue</Badge>
                )}
                {t.status === 'completed' && (
                  <Badge variant="success">Completed</Badge>
                )}
                {t.status === 'pending' && (
                  <Badge variant="neutral">Pending</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Schedule Task"
        description="Set task details and target completion deadline."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <TextInput
            label="Task Description *"
            value={taskTitle}
            onChange={e => setTaskTitle(e.target.value)}
            placeholder="e.g. Send technical specs to Skyline Group"
            required
          />
          <TextInput
            label="Due Time"
            value={taskTime}
            onChange={e => setTaskTime(e.target.value)}
            placeholder="02:00 PM"
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
