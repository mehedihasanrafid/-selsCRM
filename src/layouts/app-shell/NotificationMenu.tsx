import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { Notification } from '../../types';
import { cn } from '../../shared/utils/formatters';

interface NotificationMenuProps {
  notifications: Notification[];
  unreadCount: number;
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
}

export const NotificationMenu: React.FC<NotificationMenuProps> = ({
  notifications,
  unreadCount,
  open,
  onToggleOpen,
  onClose,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) => {
  const navigate = useNavigate();

  return (
    <div className="relative">
      <button
        onClick={onToggleOpen}
        className="w-9 h-9 rounded-[5px] flex items-center justify-center text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors relative cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#DB5867] border-2 border-white rounded-full" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE1EE] rounded-[8px] shadow-xl py-2 z-50 text-xs">
          <div className="flex items-center justify-between px-4 py-2 border-b border-[#DCE1EE]">
            <span className="font-bold text-sm text-[#18213D]">
              Notifications ({unreadCount} unread)
            </span>
            <button
              onClick={onMarkAllNotificationsRead}
              className="text-[11px] text-[#6558DC] font-medium hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#DCE1EE]/60">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  onMarkNotificationRead(n.id);
                  onClose();
                  if (n.link) navigate(n.link);
                }}
                className={cn(
                  'p-3 hover:bg-[#F6F7FC] cursor-pointer transition-colors',
                  !n.read && 'bg-[#6558DC]/5'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#18213D]">{n.title}</span>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-[#6558DC]" />}
                </div>
                <p className="text-[11px] text-[#667085] mt-0.5">{n.message}</p>
                <span className="text-[10px] text-[#667085]/70 mt-1 block">
                  {n.timestamp}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2 px-4 border-t border-[#DCE1EE] text-center">
            <button
              onClick={() => {
                onClose();
                navigate('/notifications');
              }}
              className="text-xs font-semibold text-[#6558DC] hover:underline cursor-pointer"
            >
              Open Notification Center →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
