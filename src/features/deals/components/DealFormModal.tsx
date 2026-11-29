import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useState, useEffect } from 'react';
import {
  Modal,
  TextInput, DatePicker,
  Select,
  Button,
  CustomFieldsFormSection,
} from '../../../shared/ui';
import {
  Company,
  Contact,
  CustomField,
  Deal,
  Pipeline,
  User,
} from '../../../types';

interface DealFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePipeline: Pipeline;
  initialStageId: string;
  companies: Company[];
  contacts: Contact[];
  customFields: CustomField[];
  currentUser: User;
  onAddDeal: CRMContextType['addDeal'];
}

export const DealFormModal: React.FC<DealFormModalProps> = ({
  isOpen,
  onClose,
  activePipeline,
  initialStageId,
  companies,
  contacts,
  customFields,
  currentUser,
  onAddDeal,
}) => {
  const [newDealTitle, setNewDealTitle] = useState('');
  const [newDealCompany, setNewDealCompany] = useState(
    companies[0]?.name || 'Apex Industries Ltd.'
  );
  const [newDealContact, setNewDealContact] = useState(
    contacts[0]?.name || 'Tanvir Hasan'
  );
  const [newDealValue, setNewDealValue] = useState(1200000);
  const [newDealPriority, setNewDealPriority] = useState<'high' | 'medium' | 'low'>('high');
  const [newDealStage, setNewDealStage] = useState(initialStageId);
  const [newDealCloseDate, setNewDealCloseDate] = useState('2026-12-15');
  const [newDealCustomFields, setNewDealCustomFields] = useState<Record<string, any>>(
    {}
  );

  useEffect(() => {
    setNewDealStage(initialStageId);
  }, [initialStageId]);

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealTitle.trim()) return;

    if ((await onAddDeal({
      title: newDealTitle,
      pipelineId: activePipeline.id,
      stageId: newDealStage || activePipeline.stages[0].id,
      companyId: companies.find(company=>company.name===newDealCompany)?.id || '',
      companyName: newDealCompany,
      contactId: contacts.find(contact=>contact.name===newDealContact)?.id || '',
      contactName: newDealContact,
      value: Number(newDealValue),
      priority: newDealPriority,
      expectedClose: newDealCloseDate,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      customFields: newDealCustomFields,
    })) === false) return;

    onClose();
    setNewDealTitle('');
    setNewDealCustomFields({});
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Deal"
      description="Create a new opportunity with BDT contract value and custom fields."
    >
      <form onSubmit={handleCreateDeal} className="space-y-4">
        <TextInput
          label="Deal Title *"
          value={newDealTitle}
          onChange={(e) => setNewDealTitle(e.target.value)}
          placeholder="e.g. Apex ERP Implementation"
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Company Name *"
            value={newDealCompany}
            onChange={(e) => setNewDealCompany(e.target.value)}
            required
          />
          <TextInput
            label="Primary Contact *"
            value={newDealContact}
            onChange={(e) => setNewDealContact(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Deal Amount (BDT ৳) *"
            type="number"
            value={newDealValue}
            onChange={(e) => setNewDealValue(Number(e.target.value))}
            required
          />
          <DatePicker label="Expected Close Date *" value={newDealCloseDate} onChange={setNewDealCloseDate} required />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Initial Stage"
            value={newDealStage}
            onChange={(e) => setNewDealStage(e.target.value)}
          >
            {activePipeline.stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select
            label="Priority"
            value={newDealPriority}
            onChange={(e) => setNewDealPriority(e.target.value as any)}
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </Select>
        </div>

        <CustomFieldsFormSection
          entityType="deal"
          fields={customFields}
          values={newDealCustomFields}
          onChange={(name, val) =>
            setNewDealCustomFields((p) => ({ ...p, [name]: val }))
          }
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create Deal
          </Button>
        </div>
      </form>
    </Modal>
  );
};
