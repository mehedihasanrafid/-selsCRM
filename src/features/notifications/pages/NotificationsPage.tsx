import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, AtSign, Clock } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useCRM();
  const [filter, setFilter] = useState<'all' | 'unread' | 'assignment' | 'reminder' | 'mention'>('all');
  const navigate = useNavigate();

  const filtered = notifications.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.read;
    return n.type === filter;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
            Notification Center
          </h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            In-app task reminders (30 min before due), lead assignments, and @mentions.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          icon={<CheckCheck className="w-3.5 h-3.5" />}
          onClick={markAllNotificationsRead}
        >
          Mark All Read ({unreadCount})
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: `All (${notifications.length})` },
          { id: 'unread', label: `Unread (${unreadCount})` },
          { id: 'assignment', label: 'Assignments' },
          { id: 'reminder', label: '30m Reminders' },
          { id: 'mention', label: '@Mentions' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as any)}
            className={`px-3 py-1.5 rounded-[5px] text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              filter === tab.id
                ? 'bg-[#6558DC] text-white'
                : 'bg-white border border-[#DCE1EE] text-[#667085] hover:text-[#18213D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card noPadding className="divide-y divide-[#DCE1EE] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#667085]">
            No notifications in this category.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={async () => {
                if ((await markNotificationRead(n.id)) === false) return;
                if (n.link) navigate(n.link);
              }}
              className={`p-4 flex items-start justify-between gap-4 hover:bg-[#F6F7FC] transition-colors cursor-pointer ${
                !n.read ? 'bg-[#6558DC]/5' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    n.type === 'assignment'
                      ? 'bg-[#E3A02B]/15 text-[#D97706]'
                      : n.type === 'reminder'
                      ? 'bg-[#3B82F6]/15 text-[#2563EB]'
                      : n.type === 'mention'
                      ? 'bg-[#6558DC]/15 text-[#6558DC]'
                      : 'bg-[#28A76A]/15 text-[#28A76A]'
                  }`}
                >
                  {n.type === 'mention' ? (
                    <AtSign className="w-4 h-4" />
                  ) : n.type === 'reminder' ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-[#18213D]">{n.title}</h3>
                    {!n.read && <Badge variant="primary" size="sm">New</Badge>}
                  </div>
                  <p className="text-xs text-[#667085] mt-1">{n.message}</p>
                  <span className="text-[11px] text-[#667085]/80 mt-1.5 block">{n.timestamp}</span>
                </div>
              </div>
              {!n.read && (
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    if ((await markNotificationRead(n.id)) === false) return;
                  }}
                  className="text-[11px] text-[#6558DC] font-semibold hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </Card>
    </div>
  );
};
