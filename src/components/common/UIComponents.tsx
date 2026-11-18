import React, { useRef } from 'react';
import { cn, formatFileSize } from '../../utils/formatters';
import {
  X,
  AlertTriangle,
  UploadCloud,
  FileText,
  Trash2,
  ShieldAlert,
  Inbox,
} from 'lucide-react';
import { CustomField, DuplicateMatch, Attachment } from '../../types';

// --- BUTTON ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'success';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#6558DC]/40 disabled:opacity-50 disabled:cursor-not-allowed rounded-[5px] gap-1.5 cursor-pointer';

  const sizeStyles = {
    sm: 'text-xs px-2.5 py-1.5 h-8',
    md: 'text-sm px-3.5 py-2 h-9',
    lg: 'text-base px-5 py-2.5 h-11',
  };

  const variantStyles = {
    primary: 'bg-[#6558DC] text-white hover:bg-[#5649CB] active:bg-[#4b3eb8]',
    secondary: 'bg-[#F0F2FA] text-[#18213D] hover:bg-[#E4E8F4]',
    outline: 'border border-[#DCE1EE] bg-white text-[#18213D] hover:bg-[#F6F7FC]',
    danger: 'bg-[#DB5867] text-white hover:bg-[#c94655]',
    ghost: 'text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA]',
    success: 'bg-[#28A76A] text-white hover:bg-[#228e5a]',
  };

  return (
    <button
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </button>
  );
};

// --- ICON BUTTON ---
export const IconButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { size?: 'sm' | 'md' | 'lg' }
> = ({ children, className, size = 'md', ...props }) => {
  const sizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-10 h-10 text-base',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-[5px] text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors focus:outline-none focus:ring-2 focus:ring-[#6558DC]/40 cursor-pointer',
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

// --- BADGE ---
export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  className?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  className,
  size = 'md',
}) => {
  const styles = {
    primary: 'bg-[#6558DC]/10 text-[#6558DC] border-[#6558DC]/20',
    success: 'bg-[#28A76A]/10 text-[#28A76A] border-[#28A76A]/20',
    warning: 'bg-[#E3A02B]/10 text-[#D97706] border-[#E3A02B]/20',
    danger: 'bg-[#DB5867]/10 text-[#DB5867] border-[#DB5867]/20',
    info: 'bg-[#3B82F6]/10 text-[#2563EB] border-[#3B82F6]/20',
    neutral: 'bg-[#F0F2FA] text-[#667085] border-[#DCE1EE]',
  };
  const sizeStyles = {
    sm: 'px-1.5 py-0.5 text-[11px] font-medium leading-none',
    md: 'px-2.5 py-1 text-xs font-medium leading-none',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border',
        styles[variant],
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
};

// --- CARD / PANEL ---
export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { noPadding?: boolean }
> = ({ children, className, noPadding, ...props }) => {
  return (
    <div
      className={cn(
        'bg-white border border-[#DCE1EE] rounded-[6px] shadow-xs',
        !noPadding && 'p-5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

// --- INPUT ---
export const TextInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }
> = ({ label, error, className, id, ...props }) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#18213D] mb-1.5">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] placeholder-[#667085] focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC] transition-colors disabled:bg-[#F6F7FC] disabled:cursor-not-allowed',
          error && 'border-[#DB5867] focus:border-[#DB5867] focus:ring-[#DB5867]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#DB5867] mt-1">{error}</p>}
    </div>
  );
};

// --- SELECT ---
export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }
> = ({ label, error, children, className, id, ...props }) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-[#18213D] mb-1.5">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC] transition-colors cursor-pointer',
          error && 'border-[#DB5867]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-[#DB5867] mt-1">{error}</p>}
    </div>
  );
};

// --- MODAL / DIALOG ---
export const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}> = ({ isOpen, onClose, title, description, children, maxWidth = 'md' }) => {
  if (!isOpen) return null;

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18213D]/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className={cn(
          'bg-white rounded-[8px] shadow-xl w-full border border-[#DCE1EE] overflow-hidden flex flex-col max-h-[90vh]',
          maxWidths[maxWidth]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE1EE]">
          <div>
            <h3 className="text-base font-semibold text-[#18213D]">{title}</h3>
            {description && <p className="text-xs text-[#667085] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#18213D] p-1 rounded hover:bg-[#F0F2FA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

// --- LEAD STATUS BADGE COMPONENT ---
export const LeadStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status) {
    case 'Qualified':
      return <Badge variant="success">Qualified</Badge>;
    case 'Contacted':
      return <Badge variant="info">Contacted</Badge>;
    case 'New':
      return <Badge variant="primary">New</Badge>;
    case 'Unqualified':
      return <Badge variant="danger">Unqualified</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

// --- DUPLICATE MATCH ALERT (I04) ---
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
          Matches existing {match.entityType.toLowerCase()} <strong>{match.name}</strong> at{' '}
          <strong>{match.company}</strong> — Assigned Owner: <strong>{match.ownerName}</strong>.
        </div>
      </div>
    </div>
  );
};

// --- CUSTOM FIELDS FORM SECTION (D37 / I13) ---
export const CustomFieldsFormSection: React.FC<{
  entityType: 'lead' | 'contact' | 'company' | 'deal';
  fields: CustomField[];
  values: Record<string, any>;
  onChange: (name: string, val: any) => void;
}> = ({ entityType, fields, values, onChange }) => {
  const entityFields = fields.filter((f) => f.entityType === entityType);
  if (entityFields.length === 0) return null;

  return (
    <div className="pt-3 border-t border-[#DCE1EE] space-y-3">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
        Custom Fields ({entityType})
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entityFields.map((f) => {
          const val = values[f.name] ?? '';
          if (f.type === 'dropdown') {
            return (
              <Select
                key={f.id}
                label={`${f.label}${f.required ? ' *' : ''}`}
                value={val}
                onChange={(e) => onChange(f.name, e.target.value)}
                required={f.required}
              >
                <option value="">Select {f.label}...</option>
                {(f.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            );
          }
          if (f.type === 'checkbox') {
            return (
              <label key={f.id} className="flex items-center gap-2 text-xs font-medium text-[#18213D] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!val}
                  onChange={(e) => onChange(f.name, e.target.checked)}
                  className="rounded text-[#6558DC]"
                />
                <span>
                  {f.label}
                  {f.required ? ' *' : ''}
                </span>
              </label>
            );
          }
          return (
            <TextInput
              key={f.id}
              label={`${f.label}${f.required ? ' *' : ''}`}
              type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
              value={val}
              onChange={(e) => onChange(f.name, e.target.value)}
              required={f.required}
              placeholder={`Enter ${f.label.toLowerCase()}...`}
            />
          );
        })}
      </div>
    </div>
  );
};

// --- FILE ATTACHMENT UPLOADER (I10 - 10 MB Limit) ---
export const AttachmentManager: React.FC<{
  entityType: 'deal' | 'company' | 'lead';
  entityId: string;
  attachments: Attachment[];
  onUpload: (att: Omit<Attachment, 'id' | 'uploadedAt' | 'uploadedBy'>) => { success: boolean; error?: string };
  onDelete: (id: string) => void;
}> = ({ entityType, entityId, attachments, onUpload, onDelete }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const entityAttachments = attachments.filter(
    (a) => a.entityType === entityType && a.entityId === entityId
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUpload({
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || 'application/octet-stream',
      entityType,
      entityId,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleQuickDemoUpload = () => {
    onUpload({
      fileName: `Proposal_${entityType.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.pdf`,
      fileSize: 1840000, // 1.84 MB
      fileType: 'application/pdf',
      entityType,
      entityId,
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-bold text-[#18213D]">Files & Attachments ({entityAttachments.length})</h4>
          <p className="text-[11px] text-[#667085]">Max 10 MB per file (PDF, XLSX, DOCX, PNG)</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            size="sm"
            variant="outline"
            icon={<UploadCloud className="w-3.5 h-3.5" />}
            onClick={() => fileInputRef.current?.click()}
          >
            Choose File
          </Button>
          <Button size="sm" variant="secondary" onClick={handleQuickDemoUpload}>
            + Attach Sample PDF
          </Button>
        </div>
      </div>

      {entityAttachments.length === 0 ? (
        <div className="p-6 border border-dashed border-[#DCE1EE] rounded-[6px] text-center text-xs text-[#667085]">
          No files attached yet. Upload proposals, SLAs, or trade licenses (max 10 MB).
        </div>
      ) : (
        <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[6px] bg-white">
          {entityAttachments.map((att) => (
            <div key={att.id} className="p-3 flex items-center justify-between text-xs hover:bg-[#F6F7FC]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded bg-[#6558DC]/10 text-[#6558DC] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[#18213D] truncate">{att.fileName}</div>
                  <div className="text-[11px] text-[#667085]">
                    {formatFileSize(att.fileSize)} · Uploaded by {att.uploadedBy} on {att.uploadedAt}
                  </div>
                </div>
              </div>
              <button
                onClick={() => onDelete(att.id)}
                className="p-1.5 text-[#667085] hover:text-[#DB5867] rounded hover:bg-[#FFF5F5] cursor-pointer"
                title="Remove attachment"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// --- PERMISSION DENIED STATE (I16) ---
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

// --- EMPTY STATE ---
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
