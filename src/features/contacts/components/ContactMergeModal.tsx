import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useState, useEffect } from 'react';
import { Modal, Select, Button } from '../../../shared/ui';
import { Contact } from '../../../types';

interface ContactMergeModalProps {
  isOpen: boolean;
  onClose: () => void;
  visibleContacts: Contact[];
  onMergeContacts: CRMContextType['mergeContacts'];
}

export const ContactMergeModal: React.FC<ContactMergeModalProps> = ({
  isOpen,
  onClose,
  visibleContacts,
  onMergeContacts,
}) => {
  const [primaryId, setPrimaryId] = useState(visibleContacts[0]?.id || '');
  const [secondaryId, setSecondaryId] = useState(visibleContacts[1]?.id || '');
  const [survivingFieldChoice, setSurvivingFieldChoice] = useState<'primary' | 'secondary'>(
    'primary'
  );

  useEffect(() => {
    if (isOpen) {
      setPrimaryId(visibleContacts[0]?.id || '');
      setSecondaryId(visibleContacts[1]?.id || '');
    }
  }, [isOpen, visibleContacts]);

  const handleExecuteMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryId || !secondaryId || primaryId === secondaryId) return;
    const p = visibleContacts.find((c) => c.id === primaryId);
    const s = visibleContacts.find((c) => c.id === secondaryId);
    if (!p || !s) return;

    const chosen = survivingFieldChoice === 'primary' ? p : s;
    if ((await onMergeContacts(primaryId, secondaryId, {
      name: chosen.name,
      phone: chosen.phone,
      email: chosen.email,
      companyName: chosen.companyName,
    })) === false) return;
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Merge Duplicate Contacts (I09)"
      description="Compare duplicate records, choose surviving values, and retain combined histories."
    >
      <form onSubmit={handleExecuteMerge} className="space-y-4 text-xs">
        <Select
          label="Primary Record (Surviving ID)"
          value={primaryId}
          onChange={(e) => setPrimaryId(e.target.value)}
        >
          {visibleContacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.companyName} ({c.phone})
            </option>
          ))}
        </Select>

        <Select
          label="Duplicate Record (Will Be Merged Into Primary)"
          value={secondaryId}
          onChange={(e) => setSecondaryId(e.target.value)}
        >
          {visibleContacts
            .filter((c) => c.id !== primaryId)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.companyName} ({c.phone})
              </option>
            ))}
        </Select>

        <div className="p-3 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] space-y-2">
          <div className="font-bold text-[#18213D]">Choose Surviving Field Values:</div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={survivingFieldChoice === 'primary'}
              onChange={() => setSurvivingFieldChoice('primary')}
            />
            <span>Keep Primary Record's Name, Phone & Email (combine all tags & deals)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={survivingFieldChoice === 'secondary'}
              onChange={() => setSurvivingFieldChoice('secondary')}
            />
            <span>Overwrite with Duplicate Record's Name, Phone & Email</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Confirm Contact Merge
          </Button>
        </div>
      </form>
    </Modal>
  );
};
