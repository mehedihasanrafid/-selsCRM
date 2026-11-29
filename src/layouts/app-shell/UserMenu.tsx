import {CRM_DATA_MODE} from '../../services/api/apiClient';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  User as UserIcon,
  Database,
  RotateCcw,
  LogOut,
} from 'lucide-react';
import { User } from '../../types';

interface UserMenuProps {
  currentUser: User;
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onResetSeedData: () => void;
  onLogout: () => void | boolean | Promise<void | boolean>;
}

export const UserMenu: React.FC<UserMenuProps> = ({
  currentUser,
  open,
  onToggleOpen,
  onClose,
  onResetSeedData,
  onLogout,
}) => {
  const navigate = useNavigate();

  return (
    <div className="relative pl-2 border-l border-[#DCE1EE]">
      <button
        onClick={onToggleOpen}
        className="flex items-center gap-2.5 py-1 px-1.5 rounded-[5px] hover:bg-[#F6F7FC] transition-colors cursor-pointer"
      >
        <img
          src={currentUser.avatar}
          alt={currentUser.name}
          className="w-8 h-8 rounded-full object-cover border border-[#DCE1EE]"
        />
        <div className="hidden lg:block text-left">
          <div className="text-xs font-bold text-[#18213D] leading-tight">
            {currentUser.name}
          </div>
          <div className="text-[11px] text-[#667085]">
            {currentUser.role === 'manager'
              ? 'Sales Manager'
              : currentUser.role === 'admin'
              ? 'System Admin'
              : 'Sales Executive'}
          </div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-white border border-[#DCE1EE] rounded-[8px] shadow-xl py-1.5 z-50 text-xs">
          <div className="px-3 py-2 border-b border-[#DCE1EE]">
            <div className="font-bold text-[#18213D]">{currentUser.name}</div>
            <div className="text-[11px] text-[#667085] truncate">{currentUser.email}</div>
          </div>
          <button
            onClick={() => {
              onClose();
              navigate('/profile');
            }}
            className="w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex items-center gap-2 text-[#18213D] cursor-pointer"
          >
            <UserIcon className="w-4 h-4 text-[#667085]" />
            <span>My Profile & Password</span>
          </button>
          <button
            onClick={() => {
              onClose();
              navigate('/settings');
            }}
            className="w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex items-center gap-2 text-[#18213D] cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#6558DC]" />
            <span>Settings & DB Schema</span>
          </button>
          {CRM_DATA_MODE === 'demo' && <button
            onClick={() => {
              onClose();
              onResetSeedData();
            }}
            className="w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex items-center gap-2 text-[#18213D] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#E3A02B]" />
            <span>Reset Demo Seed Data</span>
          </button>}
          <div className="border-t border-[#DCE1EE] my-1" />
          <button
            onClick={async () => {
              onClose();
              if ((await onLogout()) === false) return;
              navigate('/login');
            }}
            className="w-full text-left px-3 py-2 hover:bg-[#FFF5F5] flex items-center gap-2 text-[#DB5867] font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out / Login Page</span>
          </button>
        </div>
      )}
    </div>
  );
};
