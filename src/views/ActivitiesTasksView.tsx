import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Phone,
  Video,
  Mail,
  FileText,
  Clock,
  CheckCircle2,
  ExternalLink,
  Calendar,
  MapPin,
  Users,
  Trash2,
  Edit,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';
import { Task } from '../types';

// --- D22: ACTIVITIES FEED VIEW ---
export const ActivitiesView: React.FC = () => {
  const { visibleActivities, logActivity, currentUser, visibleLeads, visibleDeals } = useCRM();
  const navigate = useNavigate();
  const [filterType, setFilterType] = useState('All');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [actTitle, setActTitle] = useState('');
  const [actDescription, setActDescription] = useState('');
  const [callOutcome, setCallOutcome] = useState('Interested and asked for proposal');
  const [recordKey, setRecordKey] = useState(`lead:${visibleLeads[0]?.id || 'lead-1'}`);

  const filtered = visibleActivities.filter((a) =>
    filterType === 'All' ? true : a.type === filterType
  );

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const [rType, rId] = recordKey.split(':');
    const matched =
      rType === 'lead'
        ? visibleLeads.find((l) => l.id === rId)
        : visibleDeals.find((d) => d.id === rId);

    logActivity({
      type: actType,
      title:
        actType === 'call'
          ? `Call — ${callOutcome}`
          : actTitle || `${actType.toUpperCase()} logged`,
      description: actDescription,
      actorId: currentUser.id,
      actorName: currentUser.name,
      callOutcome: actType === 'call' ? callOutcome : undefined,
      relatedRecord: {
        type: (rType as 'lead' | 'deal') || 'lead',
        id: matched?.id || 'lead-1',
        title: matched ? ('name' in matched ? matched.name : matched.title) : 'Tanvir Hasan',
      },
    });

    setIsLogModalOpen(false);
    setActTitle('');
    setActDescription('');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Activities Feed
            </h1>
            <Badge variant="primary" size="sm">
              D22 · {filtered.length} Entries
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Chronological calls, meetings, emails, and notes with clickable record backlinks.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsLogModalOpen(true)}
        >
          Log Activity (I02)
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {['All', 'call', 'meeting', 'email', 'note', 'stage_change'].map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 rounded-[5px] text-xs font-semibold capitalize transition-colors cursor-pointer ${
              filterType === t
                ? 'bg-[#6558DC] text-white shadow-2xs'
                : 'bg-white border border-[#DCE1EE] text-[#667085] hover:text-[#18213D]'
            }`}
          >
            {t.replace('_', ' ')}
          </button>
        ))}
      </div>

      <Card className="space-y-3">
        {filtered.map((act) => (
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
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#18213D]">{act.title}</h3>
                <span className="text-[11px] text-[#667085] shrink-0">{act.timestamp}</span>
              </div>
              <p className="text-xs text-[#667085] mt-1">{act.description}</p>
              <div className="flex items-center gap-3 mt-2 text-[11px]">
                <span className="font-medium text-[#18213D]">By {act.actorName}</span>
                {act.relatedRecord && (
                  <button
                    onClick={() =>
                      navigate(
                        act.relatedRecord.type === 'deal'
                          ? `/deals/${act.relatedRecord.id}`
                          : `/leads/${act.relatedRecord.id}`
                      )
                    }
                    className="inline-flex items-center gap-1 text-[#6558DC] font-semibold hover:underline cursor-pointer"
                  >
                    <span>Linked {act.relatedRecord.type}: {act.relatedRecord.title}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </Card>

      {/* I02: LOG ACTIVITY MODAL */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title="Log Customer Activity (I02)"
        description="Choose Call/Meeting/Email/Note and record outcomes."
      >
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Activity Type"
              value={actType}
              onChange={(e) => setActType(e.target.value as any)}
            >
              <option value="call">Phone Call</option>
              <option value="meeting">Client Meeting</option>
              <option value="email">Email</option>
              <option value="note">Internal Note</option>
            </Select>

            <Select
              label="Linked Record"
              value={recordKey}
              onChange={(e) => setRecordKey(e.target.value)}
            >
              {visibleLeads.map((l) => (
                <option key={l.id} value={`lead:${l.id}`}>
                  Lead: {l.name}
                </option>
              ))}
              {visibleDeals.map((d) => (
                <option key={d.id} value={`deal:${d.id}`}>
                  Deal: {d.title}
                </option>
              ))}
            </Select>
          </div>

          {actType === 'call' ? (
            <Select
              label="Call Outcome *"
              value={callOutcome}
              onChange={(e) => setCallOutcome(e.target.value)}
            >
              <option value="Interested and asked for proposal">
                Interested & Asked for Proposal
              </option>
              <option value="Left Voicemail / SMS">Left Voicemail / SMS</option>
              <option value="Callback Requested">Callback Requested</option>
              <option value="No Answer / Busy">No Answer / Busy</option>
              <option value="Not Interested (Disqualified)">Not Interested (Disqualified)</option>
            </Select>
          ) : (
            <TextInput
              label="Subject / Summary *"
              value={actTitle}
              onChange={(e) => setActTitle(e.target.value)}
              placeholder="e.g. Scoping session on manufacturing modules"
              required
            />
          )}

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
              Detailed Notes *
            </label>
            <textarea
              value={actDescription}
              onChange={(e) => setActDescription(e.target.value)}
              placeholder="Client reaction, technical requirements, agreed deadlines..."
              rows={3}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px]"
              required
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

// --- D23 & D24: TASKS LIST & TASK DETAIL VIEW ---
export const TasksView: React.FC = () => {
  const {
    visibleTasks,
    users,
    toggleTaskComplete,
    addTask,
    updateTask,
    deleteTask,
    currentUser,
  } = useCRM();

  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState('All');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskTime, setTaskTime] = useState('Tomorrow, 2:00 PM');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskAssigneeId, setTaskAssigneeId] = useState(currentUser.id);

  const filtered = visibleTasks.filter((t) => {
    const matchesStatus = filter === 'all' || t.status === filter;
    const matchesAssignee = assigneeFilter === 'All' || t.assigneeId === assigneeFilter;
    return matchesStatus && matchesAssignee;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const assignee = users.find((u) => u.id === taskAssigneeId) || currentUser;
    addTask({
      title: taskTitle,
      description: taskDesc,
      dueTime: taskTime,
      dueDate: '2026-11-19',
      status: 'pending',
      priority: taskPriority,
      type: 'follow-up',
      assigneeId: assignee.id,
      assigneeName: assignee.name,
    });
    setIsAddOpen(false);
    setTaskTitle('');
    setTaskDesc('');
  };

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
                  onChange={() => toggleTaskComplete(t.id)}
                  className="rounded text-[#6558DC] cursor-pointer"
                />
                <div>
                  <h3
                    className={`text-xs font-bold ${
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
      {selectedTask && (
        <Modal
          isOpen={!!selectedTask}
          onClose={() => setSelectedTask(null)}
          title="Task Detail (D24)"
          description={`Task ID: ${selectedTask.id}`}
        >
          <div className="space-y-4 text-xs">
            <TextInput
              label="Task Title"
              value={selectedTask.title}
              onChange={(e) =>
                setSelectedTask({ ...selectedTask, title: e.target.value })
              }
            />
            <div>
              <label className="block text-xs font-semibold text-[#18213D] mb-1">
                Task Description
              </label>
              <textarea
                value={selectedTask.description || ''}
                onChange={(e) =>
                  setSelectedTask({ ...selectedTask, description: e.target.value })
                }
                rows={3}
                className="w-full p-2.5 border border-[#DCE1EE] rounded-[5px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="Due Time"
                value={selectedTask.dueTime}
                onChange={(e) =>
                  setSelectedTask({ ...selectedTask, dueTime: e.target.value })
                }
              />
              <Select
                label="Reassign Owner"
                value={selectedTask.assigneeId}
                onChange={(e) => {
                  const u = users.find((usr) => usr.id === e.target.value);
                  if (u) {
                    setSelectedTask({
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
                <span>Linked Record: <strong>{selectedTask.relatedRecord.title}</strong></span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const r = selectedTask.relatedRecord!;
                    setSelectedTask(null);
                    navigate(r.type === 'deal' ? `/deals/${r.id}` : `/leads/${r.id}`);
                  }}
                >
                  Open Record →
                </Button>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-[#DCE1EE]">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  deleteTask(selectedTask.id);
                  setSelectedTask(null);
                }}
              >
                Delete Task
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    toggleTaskComplete(selectedTask.id);
                    setSelectedTask(null);
                  }}
                >
                  {selectedTask.status === 'completed' ? 'Mark Pending' : 'Mark Completed'}
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    updateTask(selectedTask.id, selectedTask);
                    setSelectedTask(null);
                  }}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* I01: NEW TASK MODAL */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Schedule New Task (I01)"
      >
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
            <TextInput
              label="Due Time *"
              value={taskTime}
              onChange={(e) => setTaskTime(e.target.value)}
              required
            />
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
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D25: MEETINGS SCHEDULE VIEW ---
export const MeetingsView: React.FC = () => {
  const { visibleMeetings, addMeeting, logMeetingOutcome, currentUser } = useCRM();
  const navigate = useNavigate();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [outcomeModalId, setOutcomeModalId] = useState<string | null>(null);
  const [outcomeText, setOutcomeText] = useState('');

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-11-19');
  const [startTime, setStartTime] = useState('03:00 PM');
  const [endTime, setEndTime] = useState('04:00 PM');
  const [location, setLocation] = useState('Client Office, Gulshan 2');
  const [attendeeName, setAttendeeName] = useState('');
  const [companyName, setCompanyName] = useState('');

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    addMeeting({
      title,
      date,
      startTime,
      endTime,
      location,
      attendeeName,
      companyName,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      status: 'scheduled',
    });
    setIsAddOpen(false);
    setTitle('');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Meetings Schedule
            </h1>
            <Badge variant="primary" size="sm">
              D25 · {visibleMeetings.length} Meetings
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Upcoming and today's client meetings, agendas, and outcome logs.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddOpen(true)}
        >
          Schedule Meeting
        </Button>
      </div>

      <div className="space-y-3">
        {visibleMeetings.map((m) => (
          <Card key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#18213D]">{m.title}</span>
                <Badge variant={m.status === 'completed' ? 'success' : 'info'}>
                  {m.status}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[#667085]">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#6558DC]" />
                  {m.date} ({m.startTime} – {m.endTime})
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {m.location}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {m.attendeeName} ({m.companyName})
                </span>
              </div>
              {m.outcome && (
                <div className="p-2 bg-[#ECFDF3] border border-[#BBF7D0] rounded text-[#16A34A] font-medium mt-1">
                  Outcome: {m.outcome}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {m.relatedRecord && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => navigate(`/deals/${m.relatedRecord?.id}`)}
                >
                  Open Deal
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setOutcomeModalId(m.id);
                  setOutcomeText(m.outcome || '');
                }}
              >
                Log Outcome
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Schedule Client Meeting (D25)"
      >
        <form onSubmit={handleCreateMeeting} className="space-y-4">
          <TextInput
            label="Meeting Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. ERP Demo with Apex Industries"
            required
          />
          <div className="grid grid-cols-3 gap-2">
            <TextInput
              label="Date *"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <TextInput
              label="Start *"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <TextInput
              label="End *"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Client Attendee *"
              value={attendeeName}
              onChange={(e) => setAttendeeName(e.target.value)}
              placeholder="e.g. Tanvir Hasan"
              required
            />
            <TextInput
              label="Company *"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Apex Industries"
              required
            />
          </div>
          <TextInput
            label="Location / Meet Link *"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Schedule Meeting</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!outcomeModalId}
        onClose={() => setOutcomeModalId(null)}
        title="Log Meeting Outcome"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (outcomeModalId) {
              logMeetingOutcome(outcomeModalId, outcomeText);
              setOutcomeModalId(null);
            }
          }}
          className="space-y-4"
        >
          <textarea
            value={outcomeText}
            onChange={(e) => setOutcomeText(e.target.value)}
            rows={4}
            className="w-full p-2.5 text-xs border border-[#DCE1EE] rounded"
            placeholder="Record key decisions and next action items..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOutcomeModalId(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Outcome</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
