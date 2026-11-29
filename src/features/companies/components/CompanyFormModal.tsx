import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useState } from 'react';
import {
  Modal,
  TextInput,
  Button,
  CustomFieldsFormSection,
} from '../../../shared/ui';
import { Company, CustomField, User } from '../../../types';

interface CompanyFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  customFields: CustomField[];
  currentUser: User;
  onAddCompany: CRMContextType['addCompany'];
}

export const CompanyFormModal: React.FC<CompanyFormModalProps> = ({
  isOpen,
  onClose,
  customFields,
  currentUser,
  onAddCompany,
}) => {
  const [compForm, setCompForm] = useState({
    name: '',
    industry: 'Manufacturing',
    phone: '',
    email: '',
    website: '',
    address: 'Dhaka, Bangladesh',
    customFields: {} as Record<string, any>,
  });

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((await onAddCompany({
      ...compForm,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
    })) === false) return;
    onClose();
    setCompForm({
      name: '',
      industry: 'Manufacturing',
      phone: '',
      email: '',
      website: '',
      address: 'Dhaka, Bangladesh',
      customFields: {},
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Company (D17)">
      <form onSubmit={handleCreateCompany} className="space-y-4">
        <TextInput
          label="Company Name *"
          value={compForm.name}
          onChange={(e) => setCompForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="e.g. Beximco Synthetics Ltd."
          required
        />
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Industry *"
            value={compForm.industry}
            onChange={(e) => setCompForm((p) => ({ ...p, industry: e.target.value }))}
            required
          />
          <TextInput
            label="Phone (+880) *"
            value={compForm.phone}
            onChange={(e) => setCompForm((p) => ({ ...p, phone: e.target.value }))}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Corporate Email"
            type="email"
            value={compForm.email}
            onChange={(e) => setCompForm((p) => ({ ...p, email: e.target.value }))}
          />
          <TextInput
            label="Website"
            value={compForm.website}
            onChange={(e) => setCompForm((p) => ({ ...p, website: e.target.value }))}
            placeholder="https://company.com.bd"
          />
        </div>
        <TextInput
          label="Corporate Address"
          value={compForm.address}
          onChange={(e) => setCompForm((p) => ({ ...p, address: e.target.value }))}
        />
        <CustomFieldsFormSection
          entityType="company"
          fields={customFields}
          values={compForm.customFields}
          onChange={(name, val) =>
            setCompForm((p) => ({
              ...p,
              customFields: { ...p.customFields, [name]: val },
            }))
          }
        />
        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Create Company</Button>
        </div>
      </form>
    </Modal>
  );
};
