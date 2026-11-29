import React, { useState } from 'react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, TextInput } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';

export const ProfilePage: React.FC = () => {
  const { currentUser, updateUser, showToast, changePassword, mode } = useCRM();
  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone || '01711-001122');
  const [designation, setDesignation] = useState(currentUser.designation || 'Sales Manager');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((await updateUser(currentUser.id, { name, phone, designation })) === false) return;
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Password confirmation does not match.', 'error');
      return;
    }
    if (mode === 'demo') { showToast('Password changes are unavailable in this browser demo.', 'info'); return; }
    if (!await changePassword?.(currentPassword, newPassword)) return;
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
