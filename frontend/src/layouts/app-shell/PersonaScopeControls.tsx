import React from 'react';
import { Sparkles, ChevronDown, RotateCcw, Database } from 'lucide-react';
import { User, UserRole } from '../../types';
import { cn } from '../../shared/utils/formatters';

interface PersonaScopeControlsProps {
  currentUser: User;
  scopeMode: 'all' | 'role_strict';
  onSetScopeMode: (mode: 'all' | 'role_strict') => void;
  onSwitchRole: (role: UserRole) => void;
  onResetSeedData: () => void;
  onExportDatabaseSeedJSON: () => void;
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
}

export const PersonaScopeControls: React.FC<PersonaScopeControlsProps> = ({
  currentUser,
  scopeMode,
  onSetScopeMode,
  onSwitchRole,
  onResetSeedData,
  onExportDatabaseSeedJSON,
  open,
  onToggleOpen,
  onClose,
}) => {
  const handleRoleSelect = (role: UserRole) => {
    onSwitchRole(role);
    onClose();
  };

  return (
    <div className="relative">
      <button
        onClick={onToggleOpen}
        className="flex items-center gap-2 px-3 py-1.5 rounded-[5px] bg-[#6558DC]/10 hover:bg-[#6558DC]/15 border border-[#6558DC]/30 text-xs font-semibold text-[#6558DC] transition-colors cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>
          View: <span className="capitalize">{currentUser.role}</span> (
          {scopeMode === 'all' ? 'All Seed Data' : 'Strict Scope'})
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#6558DC]" />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-1.5 w-72 bg-white border border-[#DCE1EE] rounded-[6px] shadow-xl py-2 z-50 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-1.5 text-[10px] font-bold text-[#667085] border-b border-[#DCE1EE] uppercase tracking-wider">
            1. Switch Dashboard Persona
          </div>
          <button
            onClick={() => handleRoleSelect('manager')}
            className={cn(
              'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col cursor-pointer',
              currentUser.role === 'manager' && 'bg-[#6558DC]/5 font-semibold'
            )}
          >
            <span className="font-bold text-[#18213D]">
              Farhad Islam — Sales Manager
            </span>
            <span className="text-[11px] text-[#667085]">
              Manager Dashboard (Team KPIs & Funnel)
            </span>
          </button>
          <button
            onClick={() => handleRoleSelect('executive')}
            className={cn(
              'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col cursor-pointer',
              currentUser.role === 'executive' && 'bg-[#6558DC]/5 font-semibold'
            )}
          >
            <span className="font-bold text-[#18213D]">
              Mitu Ahmed — Sales Executive
            </span>
            <span className="text-[11px] text-[#667085]">
              Executive Dashboard (Personal Quota)
            </span>
          </button>
          <button
            onClick={() => handleRoleSelect('admin')}
            className={cn(
              'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col cursor-pointer',
              currentUser.role === 'admin' && 'bg-[#6558DC]/5 font-semibold'
            )}
          >
            <span className="font-bold text-[#18213D]">
              Zahir Ahmed — Administrator
            </span>
            <span className="text-[11px] text-[#667085]">
              Enterprise Admin Dashboard
            </span>
          </button>

          <div className="px-3 py-1.5 mt-1 text-[10px] font-bold text-[#667085] border-y border-[#DCE1EE] uppercase tracking-wider">
            2. Data Visibility Mode
          </div>
          <div className="p-2 grid grid-cols-2 gap-1.5">
            <button
              onClick={() => onSetScopeMode('all')}
              className={cn(
                'p-2 rounded text-center font-semibold border cursor-pointer',
                scopeMode === 'all'
                  ? 'bg-[#6558DC] text-white border-[#6558DC]'
                  : 'bg-[#F6F7FC] text-[#18213D] border-[#DCE1EE]'
              )}
            >
              Full Seed Data (Unlocked)
            </button>
            <button
              onClick={() => onSetScopeMode('role_strict')}
              className={cn(
                'p-2 rounded text-center font-semibold border cursor-pointer',
                scopeMode === 'role_strict'
                  ? 'bg-[#6558DC] text-white border-[#6558DC]'
                  : 'bg-[#F6F7FC] text-[#18213D] border-[#DCE1EE]'
              )}
            >
              Role-Filtered Only
            </button>
          </div>

          <div className="px-3 pt-2 border-t border-[#DCE1EE] flex items-center justify-between">
            <button
              onClick={() => {
                onResetSeedData();
                onClose();
              }}
              className="flex items-center gap-1 text-[11px] font-semibold text-[#DB5867] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Seed Data</span>
            </button>
            <button
              onClick={() => {
                onExportDatabaseSeedJSON();
                onClose();
              }}
              className="flex items-center gap-1 text-[11px] font-semibold text-[#6558DC] hover:underline cursor-pointer"
            >
              <Database className="w-3 h-3" />
              <span>Download JSON</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
