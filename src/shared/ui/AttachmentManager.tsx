import {useCRM} from '../../state/crm/useCRM';
import type { CRMContextType } from '../../state/crm/CRMContext';
import React, { useRef } from 'react';
import { UploadCloud, FileText, Trash2 } from 'lucide-react';
import { Attachment } from '../../types';
import { formatFileSize } from '../utils/formatters';
import { Button } from './Button';

export const AttachmentManager: React.FC<{
  entityType: 'deal' | 'company' | 'lead';
  entityId: string;
  attachments: Attachment[];
  onUpload: CRMContextType['uploadAttachment'];
  onDelete: (id: string) => void;
}> = ({ entityType, entityId, attachments, onUpload, onDelete }) => {
  const {mode, downloadAttachment} = useCRM();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const entityAttachments = attachments.filter(
    (a) => a.entityType === entityType && a.entityId === entityId
  );

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > 10 * 1024 * 1024) { window.alert('Choose a file up to 10 MB.'); return; }
    let binary = '';
    for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
    const result = await onUpload({
      contentBase64: btoa(binary),
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || 'application/octet-stream',
      entityType,
      entityId,
    });
    if (result.success && fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleQuickDemoUpload = async () => {
    await onUpload({
      contentBase64: btoa('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF'),
      fileName: `Proposal_${entityType.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.pdf`,
      fileSize: 51,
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
          {mode === 'demo' && <Button size="sm" variant="secondary" onClick={handleQuickDemoUpload}>
            + Attach Sample PDF
          </Button>}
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
                  <button type="button" className="font-semibold text-[#6558DC] truncate underline" onClick={()=>void downloadAttachment?.(att)}>{att.fileName}</button>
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
