import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  TextInput,
  Select,
  Button,
  DuplicateMatchAlert,
  CustomFieldsFormSection,
} from '../../../shared/ui';
import { normalizeBDPhone } from '../../../shared/utils/formatters';
import type { LeadFieldErrors, LeadSaveResult } from '../model/leadValidation';
import {
  Lead,
  LeadSource,
  User,
  CustomField,
  DuplicateMatch,
} from '../../../types';

interface LeadFormProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  currentUser: User;
  customFields: CustomField[];
  checkDuplicate: (phone: string, email: string) => DuplicateMatch | null;
  onAddLead: CRMContextType['addLead'];
}

export const LeadForm: React.FC<LeadFormProps> = ({
  isOpen,
  onClose,
  users,
  currentUser,
  customFields,
  checkDuplicate,
  onAddLead,
}) => {
  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    designation: 'Director',
    phone: '',
    email: '',
    source: 'Website' as LeadSource,
    leadScore: 85,
    estimatedBudget: 1200000,
    ownerId: currentUser.id,
    notes: '',
    customFields: {} as Record<string, any>,
  });

  const [errors, setErrors] = useState<LeadFieldErrors>({});
  const [saveDuplicate, setSaveDuplicate] = useState<DuplicateMatch | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  useEffect(() => { if (isOpen) { setErrors({}); setSaveDuplicate(null); submitting.current = false; } }, [isOpen]);
  useEffect(() => { if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [errors]);
  const changeForm: typeof setLeadForm = (value) => { setLeadForm(value); setErrors({}); setSaveDuplicate(null); };
  const duplicateMatch = saveDuplicate || checkDuplicate(leadForm.phone, leadForm.email);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    const owner = users.find((u) => u.id === leadForm.ownerId);
    const result = await onAddLead({
      name: leadForm.name,
      company: leadForm.company,
      designation: leadForm.designation,
      phone: normalizeBDPhone(leadForm.phone),
      email: leadForm.email,
      source: leadForm.source,
      status: 'New',
      leadScore: Number(leadForm.leadScore),
      estimatedBudget: Number(leadForm.estimatedBudget),
      ownerId: leadForm.ownerId,
      ownerName: owner?.name || '',
      notes: leadForm.notes,
      customFields: leadForm.customFields,
      tags: ['New Inquiry'],
    });

    submitting.current = false;
    if (!result.success) { setErrors(result.errors); setSaveDuplicate(result.duplicate || null); return; }
    onClose();
    setLeadForm({
      name: '',
      company: '',
      designation: 'Director',
      phone: '',
      email: '',
      source: 'Website',
      leadScore: 85,
      estimatedBudget: 1200000,
      ownerId: currentUser.id,
      notes: '',
      customFields: {},
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Lead"
      description="Standardizes +880 phone format and checks cross-lead/contact uniqueness."
      maxWidth="lg"
    >
      <form ref={formRef} noValidate onSubmit={handleCreateLead} className="space-y-4">
        <DuplicateMatchAlert match={duplicateMatch} />
        {Object.keys(errors).length > 0 && <p role="alert" className="text-xs text-[#DB5867]">{errors.form || 'Please correct the highlighted fields. Your entries have been kept.'}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="Full Name *"
              error={errors.name}
            value={leadForm.name}
            onChange={(e) => changeForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Tanvir Hasan"
            required
          />
          <TextInput
            label="Company Name *"
              error={errors.company}
            value={leadForm.company}
            onChange={(e) =>
              changeForm((prev) => ({ ...prev, company: e.target.value }))
            }
            placeholder="e.g. Apex Industries Ltd."
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="Phone Number (+880) *"
              error={errors.phone}
            value={leadForm.phone}
            onChange={(e) => changeForm((prev) => ({ ...prev, phone: e.target.value }))}
            placeholder="01712-345678"
            required
          />
          <TextInput
            label="Email Address"
              error={errors.email}
            type="email"
            value={leadForm.email}
            onChange={(e) => changeForm((prev) => ({ ...prev, email: e.target.value }))}
            placeholder="tanvir@apex.com"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Lead Source *"
              error={errors.source}
            value={leadForm.source}
            onChange={(e) =>
              changeForm((prev) => ({
                ...prev,
                source: e.target.value as LeadSource,
              }))
            }
          >
            <option value="Website">Website</option>
            <option value="Facebook Ads">Facebook Ads</option>
            <option value="Referral">Referral</option>
            <option value="Trade Fair">Trade Fair</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Partner">Partner</option>
            <option value="Cold Call">Cold Call</option>
            <option value="Other">Other</option>
          </Select>

          <TextInput
            label="Est. Budget (BDT ৳)"
              error={errors.estimatedBudget}
            type="number"
            value={leadForm.estimatedBudget}
            onChange={(e) =>
              changeForm((prev) => ({
                ...prev,
                estimatedBudget: Number(e.target.value),
              }))
            }
          />

          <Select
            label="Assigned Owner"
              error={errors.ownerId}
            value={leadForm.ownerId}
            onChange={(e) =>
              changeForm((prev) => ({ ...prev, ownerId: e.target.value }))
            }
          >
            {users.filter((u) => u.status === 'active').map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </div>

        <CustomFieldsFormSection
          entityType="lead"
          fields={customFields}
          values={leadForm.customFields}
          errors={errors}
          onChange={(name, val) =>
            changeForm((prev) => ({
              ...prev,
              customFields: { ...prev.customFields, [name]: val },
            }))
          }
        />

        <div>
          <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Notes</label>
          <textarea
            value={leadForm.notes}
            onChange={(e) => changeForm((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Initial inquiry notes, budget, timeline..."
            rows={2}
            className="w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save Lead
          </Button>
        </div>
      </form>
    </Modal>
  );
};
