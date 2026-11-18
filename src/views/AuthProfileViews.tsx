import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Bell,
  CheckCheck,
  User as UserIcon,
  AtSign,
  Clock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, TextInput } from '../components/common/UIComponents';
import { UserRole } from '../types';
import { formatBDT } from '../utils/formatters';

// --- D01: LOGIN VIEW ---
export const LoginView: React.FC = () => {
  const { login } = useCRM();
  const navigate = useNavigate();

  const [email, setEmail] = useState('farhad@salesdesk.com');
  const [password, setPassword] = useState('••••••••••••');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Please enter a valid corporate email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    const ok = login(email);
    if (!ok) {
      setError('No active user account matches that email. Use one of the demo accounts below.');
      return;
    }
    navigate('/dashboard');
  };

  const handleQuickDemo = (demoEmail: string, role: UserRole) => {
    login(demoEmail, role);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#172348] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[8px] shadow-2xl border border-[#DCE1EE] overflow-hidden">
        <div className="p-6 pb-5 border-b border-[#DCE1EE] text-center bg-[#F6F7FC]">
          <div className="inline-flex items-end gap-1 h-8 mb-2">
            <span className="w-2 h-4 bg-[#6558DC] rounded-xs" />
            <span className="w-2 h-6 bg-[#818CF8] rounded-xs" />
            <span className="w-2 h-8 bg-[#38BDF8] rounded-xs" />
          </div>
          <h1 className="text-xl font-bold text-[#18213D]">SalesDesk CRM</h1>
          <p className="text-xs text-[#667085] mt-1">
            Sign in to access your role-scoped leads, deals, and activities
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FFF5F5] border border-[#DB5867]/40 text-xs text-[#DB5867] font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
                placeholder="name@salesdesk.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                className="w-full pl-9 pr-9 py-2 text-sm border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#18213D] cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full">
            Sign In to SalesDesk
          </Button>

          <div className="pt-4 border-t border-[#DCE1EE]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#667085] mb-2 text-center">
              Quick Demo Role Sign-In
            </div>
            <div className="space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemo('farhad@salesdesk.com', 'manager')}
                className="w-full p-2.5 rounded-[5px] border border-[#DCE1EE] hover:border-[#6558DC] hover:bg-[#F6F7FC] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">Farhad Islam — Sales Manager</div>
                  <div className="text-[11px] text-[#667085]">farhad@salesdesk.com · Team Alpha</div>
                </div>
                <Badge variant="primary">Manager</Badge>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('mitu@salesdesk.com', 'executive')}
                className="w-full p-2.5 rounded-[5px] border border-[#DCE1EE] hover:border-[#6558DC] hover:bg-[#F6F7FC] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">Mitu Ahmed — Sales Executive</div>
                  <div className="text-[11px] text-[#667085]">
                    mitu@salesdesk.com · Own Records Only
                  </div>
                </div>
                <Badge variant="info">Executive</Badge>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('admin@salesdesk.com', 'admin')}
                className="w-full p-2.5 rounded-[5px] border border-[#DCE1EE] hover:border-[#6558DC] hover:bg-[#F6F7FC] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">Zahir Ahmed — Administrator</div>
                  <div className="text-[11px] text-[#667085]">
                    admin@salesdesk.com · Full Company Scope
                  </div>
                </div>
                <Badge variant="success">Admin</Badge>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- D06: NOTIFICATION CENTER VIEW ---
export const NotificationsView: React.FC = () => {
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
              onClick={() => {
                markNotificationRead(n.id);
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
                  onClick={(e) => {
                    e.stopPropagation();
                    markNotificationRead(n.id);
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

// --- D08: MY PROFILE VIEW ---
export const ProfileView: React.FC = () => {
  const { currentUser, updateUser, showToast } = useCRM();
  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone || '01711-001122');
  const [designation, setDesignation] = useState(currentUser.designation || 'Sales Manager');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser(currentUser.id, { name, phone, designation });
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Password confirmation does not match.', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Password updated successfully');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
          My Profile & Account Security
        </h1>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Manage your personal identity, contact number, and authentication credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Column 1: Identity & Role Info */}
        <Card className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-[#DCE1EE]">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-[#6558DC]"
            />
            <div>
              <h2 className="text-base font-bold text-[#18213D]">{currentUser.name}</h2>
              <p className="text-xs text-[#667085]">{currentUser.email}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <Badge variant="primary">{currentUser.role.toUpperCase()}</Badge>
                <Badge variant="neutral">{currentUser.teamName}</Badge>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <TextInput
              label="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <TextInput
              label="Work Email (Read-only)"
              value={currentUser.email}
              disabled
            />
            <TextInput
              label="Mobile Phone (+880)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <TextInput
              label="Designation / Title"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
            />

            <div className="p-3 bg-[#F6F7FC] rounded-[5px] border border-[#DCE1EE] flex items-center justify-between text-xs">
              <span className="text-[#667085]">Monthly Sales Quota</span>
              <span className="font-bold text-[#18213D]">
                {formatBDT(currentUser.targetThisMonth)}
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit">Save Profile Changes</Button>
            </div>
          </form>
        </Card>

        {/* Column 2: Password & Preferences */}
        <Card className="space-y-4">
          <h3 className="text-sm font-bold text-[#18213D] pb-3 border-b border-[#DCE1EE]">
            Change Password
          </h3>
          <form onSubmit={handleUpdatePassword} className="space-y-3.5">
            <TextInput
              label="Current Password *"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
            />
            <TextInput
              label="New Password *"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
            <TextInput
              label="Confirm New Password *"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              required
            />
            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="outline">
                Update Password
              </Button>
            </div>
          </form>

          <div className="pt-4 border-t border-[#DCE1EE] space-y-2.5 text-xs">
            <h4 className="font-bold text-[#18213D]">Regional & Reminder Preferences</h4>
            <div className="flex justify-between py-1 text-[#667085]">
              <span>Time Zone:</span>
              <span className="font-semibold text-[#18213D]">Asia/Dhaka (GMT+6)</span>
            </div>
            <div className="flex justify-between py-1 text-[#667085]">
              <span>Currency Display:</span>
              <span className="font-semibold text-[#18213D]">BDT (৳) Lakhs/Crores</span>
            </div>
            <div className="flex justify-between py-1 text-[#667085]">
              <span>Task Due Reminder:</span>
              <span className="font-semibold text-[#28A76A]">30 minutes before due time</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
