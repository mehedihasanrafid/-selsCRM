import React from 'react';
import { AlertTriangle, ShieldAlert, Inbox } from 'lucide-react';
import { DuplicateMatch } from '../../types';
import { Button } from './Button';
import { Card } from './Card';

export const DuplicateMatchAlert: React.FC<{ match: DuplicateMatch | null }> = ({ match }) => {
  if (!match) return null;
  return (
    <div className="p-3 bg-[#FFF8EB] border border-[#E3A02B]/40 rounded-[6px] flex items-start gap-2.5 text-xs">
      <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <div className="font-bold text-[#92400E]">
          Duplicate {match.entityType} Detected ({match.matchedField}: {match.matchedValue})
        </div>
        <div className="text-[#92400E]/90">
          {match.redacted ? (
            <>
              Matches an existing {match.entityType.toLowerCase()} record in another team — Assigned Owner:{' '}
              <strong>{match.ownerName}</strong>.
            </>
          ) : (
            <>
              Matches existing {match.entityType.toLowerCase()} <strong>{match.name}</strong> at{' '}
              <strong>{match.company}</strong> — Assigned Owner: <strong>{match.ownerName}</strong>.
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const PermissionDenied: React.FC<{
  title?: string;
  message?: string;
  onBack?: () => void;
}> = ({
  title = '403 — Access Restricted',
  message = 'Your current role does not have permission to view or modify this resource. No confidential record details are exposed.',
  onBack,
}) => (
  <Card className="max-w-lg mx-auto my-12 text-center py-10 space-y-4">
    <div className="w-12 h-12 rounded-full bg-[#DB5867]/10 text-[#DB5867] flex items-center justify-center mx-auto">
      <ShieldAlert className="w-6 h-6" />
    </div>
    <div>
      <h2 className="text-base font-bold text-[#18213D]">{title}</h2>
      <p className="text-xs text-[#667085] mt-1 max-w-md mx-auto">{message}</p>
    </div>
    {onBack && (
      <Button variant="outline" size="sm" onClick={onBack}>
        Return to Dashboard
      </Button>
    )}
  </Card>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="py-10 px-4 text-center space-y-2.5">
    <div className="w-10 h-10 rounded-full bg-[#F0F2FA] text-[#667085] flex items-center justify-center mx-auto">
      <Inbox className="w-5 h-5" />
    </div>
    <div className="text-xs font-bold text-[#18213D]">{title}</div>
    {description && <p className="text-xs text-[#667085] max-w-sm mx-auto">{description}</p>}
    {actionLabel && onAction && (
      <div className="pt-1">
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);
