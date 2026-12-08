import { formatDateTime } from '../../../shared/utils/formatters';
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
} from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { LogActivityModal } from '../components/LogActivityModal';

export const ActivitiesPage: React.FC = () => {
  const { visibleActivities, logActivity, currentUser, visibleLeads, visibleDeals } =
    useCRM();
  const navigate = useNavigate();
  const [filterType, setFilterType] = useState('All');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  const filtered = visibleActivities.filter((a) =>
    filterType === 'All' ? true : a.type === filterType
  );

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
              {act.type === 'lead_created' && (
                <CheckCircle2 className="w-4 h-4 text-[#3B82F6]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#18213D]">{act.title}</h3>
                <span className="text-[11px] text-[#667085] shrink-0">{formatDateTime(act.timestamp)}</span>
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
                    <span>
                      Linked {act.relatedRecord.type}: {act.relatedRecord.title}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </Card>

      {/* I02: LOG ACTIVITY MODAL */}
      <LogActivityModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        currentUser={currentUser}
        visibleLeads={visibleLeads}
        visibleDeals={visibleDeals}
        onLogActivity={logActivity}
      />
    </div>
  );
};
