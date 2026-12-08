import React from 'react';
import {
  User,
  Task,
  Meeting,
  Activity,
  Attachment,
  Notification,
} from '../../../types';
import { ToastItem } from '../CRMContext';
import { clockTime, taskScheduleError, taskStatus } from '../../../shared/utils/dates';

export function createTaskMeetingActivityActions(deps: {
  currentUser: User;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  meetings: Meeting[];
  setMeetings: React.Dispatch<React.SetStateAction<Meeting[]>>;
  setActivities: React.Dispatch<React.SetStateAction<Activity[]>>;
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  setNotifications: React.Dispatch<React.SetStateAction<Notification[]>>;
  showToast: (message: string, type?: ToastItem['type']) => void;
}) {
  const {
    currentUser,
    tasks,
    setTasks,
    meetings,
    setMeetings,
    setActivities,
    setAttachments,
    setNotifications,
    showToast,
  } = deps;

  const logActivity = (actData: Omit<Activity, 'id' | 'timestamp'>) => {
    const newAct: Activity = {
      ...actData,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => [newAct, ...prev]);
  };

  const addTask = (taskData: Omit<Task, 'id'>) => {
    const time = clockTime(taskData.dueTime);
    const error = !taskData.title.trim() ? 'Enter a task title.' : taskScheduleError(taskData.dueDate, time);
    if (error) { showToast(error, 'error'); return { success: false, error }; }
    const newTask: Task = {
      ...taskData,
      title: taskData.title.trim(),
      dueTime: time,
      status: taskStatus(taskData),
      id: `task-${crypto.randomUUID()}`,
    };
    setTasks((prev) => [newTask, ...prev]);
    showToast(`Task "${newTask.title}" scheduled`);
    return { success: true };
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    const existing = tasks.find((task) => task.id === id);
    if (!existing) return { success: false, error: 'Task no longer exists.' };
    const next = { ...existing, ...updates };
    next.dueTime = clockTime(next.dueTime);
    next.title = next.title.trim();
    const error = !next.title ? 'Enter a task title.' : taskScheduleError(next.dueDate, next.dueTime);
    if (error) { showToast(error, 'error'); return { success: false, error }; }
    next.status = taskStatus(next);
    setTasks((prev) => prev.map((t) => (t.id === id ? next : t)));
    showToast('Task updated');
    return { success: true };
  };

  const toggleTaskComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' }
          : t
      )
    );
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task removed', 'info');
  };

  const addMeeting = (mtgData: Omit<Meeting, 'id'>) => {
    const newMtg: Meeting = { ...mtgData, id: `mtg-${Date.now()}` };
    setMeetings((prev) => [newMtg, ...prev]);
    showToast(`Meeting "${newMtg.title}" scheduled`);
  };

  const logMeetingOutcome = (id: string, outcome: string) => {
    const mtg = meetings.find((m) => m.id === id);
    setMeetings((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: 'completed', outcome } : m))
    );
    if (mtg) {
      logActivity({
        type: 'meeting',
        title: `Meeting Completed — ${mtg.title}`,
        description: outcome,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: mtg.relatedRecord || {
          type: 'company',
          id: 'comp-1',
          title: mtg.companyName,
        },
      });
    }
    showToast('Meeting outcome logged to timeline');
  };

  const uploadAttachment = (
    attData: Omit<Attachment, 'id' | 'uploadedAt' | 'uploadedBy'>
  ): { success: boolean; error?: string } => {
    const newAtt: Attachment = {
      ...attData,
      id: `att-${Date.now()}`,
      uploadedBy: currentUser.name,
      uploadedAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    };
    setAttachments((prev) => [newAtt, ...prev]);
    showToast(`Uploaded "${attData.fileName}"`);
    return { success: true };
  };

  const deleteAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    showToast('Attachment removed', 'info');
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read', 'info');
  };

  return {
    logActivity,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    addMeeting,
    logMeetingOutcome,
    uploadAttachment,
    deleteAttachment,
    markNotificationRead,
    markAllNotificationsRead,
  };
}
