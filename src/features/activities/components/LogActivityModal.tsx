import {useCRM} from '../../../state/crm/useCRM';
import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useState } from 'react';
import {
  Modal,
  Select,
  TextInput,
  Button,
  SalesTemplatePicker,
} from '../../../shared/ui';
import { Activity, Deal, Lead, User } from '../../../types';

interface LogActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  visibleLeads: Lead[];
  visibleDeals: Deal[];
  onLogActivity: CRMContextType['logActivity'];
}

export const LogActivityModal: React.FC<LogActivityModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  visibleLeads,
  visibleDeals,
  onLogActivity,
}) => {
  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [actTitle, setActTitle] = useState('');
  const [actDescription, setActDescription] = useState('');
  const [callOutcome, setCallOutcome] = useState('Interested and asked for proposal');
  const {visibleContacts, visibleCompanies, showToast} = useCRM();
  const [recordKey, setRecordKey] = useState(visibleLeads[0] ? `lead:${visibleLeads[0].id}` : '');

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const [rType, rId] = recordKey.split(':');
    const matched = (rType==='lead'?visibleLeads:rType==='deal'?visibleDeals:rType==='contact'?visibleContacts:visibleCompanies).find(record=>record.id===rId);
    if (!matched) {showToast('Choose a customer record for this activity.','error');return;}


    if ((await onLogActivity({
      type: actType,
      title:
        actType === 'call'
          ? `Call — ${callOutcome}`
          : actTitle || `${actType.toUpperCase()} logged`,
      description: actDescription,
      actorId: currentUser.id,
      actorName: currentUser.name,
      callOutcome: actType === 'call' ? callOutcome : undefined,
      relatedRecord: {
        type: rType as 'lead' | 'deal' | 'contact' | 'company',
        id: matched.id,
        title: matched
          ? 'name' in matched
            ? matched.name
            : matched.title
          : 'Tanvir Hasan',
      },
    })) === false) return;

    onClose();
    setActTitle('');
    setActDescription('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Log Customer Activity & Smart Templates"
      description="Choose Call/Meeting/Email/Note or auto-fill from corporate sales templates."
      maxWidth="lg"
    >
      <form onSubmit={handleSaveActivity} className="space-y-4">
        <SalesTemplatePicker
          contactName="Tanvir Hasan"
          companyName="Apex Industries Ltd."
          dealValueFormatted="৳ 12,00,000"
          senderName={currentUser.name}
          onApply={(type, subj, body) => {
            setActType(type);
            setActTitle(subj);
            setActDescription(body);
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Activity Type"
            value={actType}
            onChange={(e) => setActType(e.target.value as any)}
          >
            <option value="call">Phone Call</option>
            <option value="meeting">Client Meeting</option>
            <option value="email">Email</option>
            <option value="note">Internal Note</option>
          </Select>

          <Select
            label="Linked Record"
            value={recordKey}
            onChange={(e) => setRecordKey(e.target.value)}
          >
            <option value="">Choose a record</option>
            {visibleContacts.map(record=><option key={record.id} value={`contact:${record.id}`}>Contact: {record.name}</option>)}
            {visibleCompanies.map(record=><option key={record.id} value={`company:${record.id}`}>Company: {record.name}</option>)}
            {visibleLeads.map((l) => (
              <option key={l.id} value={`lead:${l.id}`}>
                Lead: {l.name}
              </option>
            ))}
            {visibleDeals.map((d) => (
              <option key={d.id} value={`deal:${d.id}`}>
                Deal: {d.title}
              </option>
            ))}
          </Select>
        </div>

        {actType === 'call' ? (
          <Select
            label="Call Outcome *"
            value={callOutcome}
            onChange={(e) => setCallOutcome(e.target.value)}
          >
            <option value="Interested and asked for proposal">
              Interested & Asked for Proposal
            </option>
            <option value="Left Voicemail / SMS">Left Voicemail / SMS</option>
            <option value="Callback Requested">Callback Requested</option>
            <option value="No Answer / Busy">No Answer / Busy</option>
            <option value="Not Interested (Disqualified)">
              Not Interested (Disqualified)
            </option>
          </Select>
        ) : (
          <TextInput
            label="Subject / Summary *"
            value={actTitle}
            onChange={(e) => setActTitle(e.target.value)}
            placeholder="e.g. Scoping session on manufacturing modules"
            required
          />
        )}

        <div>
          <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
            Detailed Notes *
          </label>
          <textarea
            value={actDescription}
            onChange={(e) => setActDescription(e.target.value)}
            placeholder="Client reaction, technical requirements, agreed deadlines..."
            rows={3}
            className="w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px]"
            required
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save Activity
          </Button>
        </div>
      </form>
    </Modal>
  );
};
