import type { CRMContextType } from '../../../state/crm/CRMContext';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Badge, Button } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';
import { Lead } from '../../../types';

interface LeadPreviewDrawerProps {
  previewLead: Lead | null;
  onClose: () => void;
  onUpdateLead: CRMContextType['updateLead'];
}

export const LeadPreviewDrawer: React.FC<LeadPreviewDrawerProps> = ({
  previewLead,
  onClose,
  onUpdateLead,
}) => {
  const navigate = useNavigate();
  if (!previewLead) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18213D]/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-[#DCE1EE] p-5 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between pb-3 border-b border-[#DCE1EE]">
            <div>
              <Badge variant="primary" size="sm">
                Quick Slide-Over Preview
              </Badge>
              <h3 className="text-lg font-bold text-[#18213D] mt-1">
                {previewLead.name}
              </h3>
              <p className="text-xs text-[#667085]">
                {previewLead.designation || 'Executive'} · {previewLead.company}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-[#667085] hover:text-[#18213D] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-[#F6F7FC] p-3 rounded-[6px] border border-[#DCE1EE]">
            <div>
              <span className="text-[#667085] block">Lead Score</span>
              <span className="text-base font-bold text-[#28A76A]">
                {previewLead.leadScore || 80} / 100
              </span>
            </div>
            <div>
              <span className="text-[#667085] block">Est. Budget</span>
              <span className="text-base font-bold text-[#18213D]">
                {formatBDT(previewLead.estimatedBudget || 1000000)}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-[#F0F2FA]">
              <span className="text-[#667085]">Phone</span>
              <span className="font-mono font-semibold">{previewLead.phone}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F0F2FA]">
              <span className="text-[#667085]">Email</span>
              <span className="text-[#6558DC]">{previewLead.email}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F0F2FA]">
              <span className="text-[#667085]">Source</span>
              <span className="font-semibold">{previewLead.source}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F0F2FA]">
              <span className="text-[#667085]">Assigned Owner</span>
              <span className="font-semibold">{previewLead.ownerName}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#18213D] mb-1.5">
              Quick Status Switch
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['New', 'Contacted', 'Qualified', 'Unqualified'] as const).map((st) => (
                <button
                  key={st}
                  onClick={async () => await onUpdateLead(previewLead.id, { status: st })}
                  className={`py-1.5 px-2 rounded text-[11px] font-semibold cursor-pointer border ${
                    previewLead.status === st
                      ? 'bg-[#6558DC] text-white border-[#6558DC]'
                      : 'bg-white text-[#18213D] border-[#DCE1EE] hover:bg-[#F6F7FC]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-[#18213D] mb-1">Notes</div>
            <p className="text-xs text-[#667085] bg-[#F6F7FC] p-3 rounded border border-[#DCE1EE]">
              {previewLead.notes || 'No notes recorded yet.'}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#DCE1EE] flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => {
              const id = previewLead.id;
              onClose();
              navigate(`/leads/${id}`);
            }}
          >
            Open Full Timeline →
          </Button>
        </div>
      </div>
    </div>
  );
};
