import type { CRMContextType } from '../../../state/crm/CRMContext';
import React, { useState } from 'react';
import {
  Modal,
  TextInput,
  Button,
  DuplicateMatchAlert,
  CustomFieldsFormSection,
} from '../../../shared/ui';
import { normalizeBDPhone } from '../../../shared/utils/formatters';
import {
  Company,
  Contact,
  CustomField,
  DuplicateMatch,
  User,
} from '../../../types';

interface ContactFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  visibleCompanies: Company[];
  users: User[];
  currentUser: User;
  customFields: CustomField[];
  checkDuplicate: (phone: string, email: string) => DuplicateMatch | null;
  onAddContact: CRMContextType['addContact'];
}

export const ContactFormModal: React.FC<ContactFormModalProps> = ({
  isOpen,
  onClose,
  visibleCompanies,
  users,
  currentUser,
  customFields,
  checkDuplicate,
  onAddContact,
}) => {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: visibleCompanies[0]?.name || 'Apex Industries Ltd.',
    designation: 'Director',
    tags: 'Decision Maker',
    ownerId: currentUser.id,
    customFields: {} as Record<string, any>,
  });

  const duplicateMatch = checkDuplicate(form.phone, form.email);

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const owner = users.find((u) => u.id === form.ownerId) || currentUser;
    const comp = visibleCompanies.find(
      (c) => c.name.toLowerCase() === form.companyName.toLowerCase()
    );
    if ((await onAddContact({
      name: form.name,
      phone: normalizeBDPhone(form.phone),
      email: form.email,
      companyId: comp?.id,
      companyName: form.companyName,
      designation: form.designation,
      tags: form.tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ownerId: owner.id,
      ownerName: owner.name,
      customFields: form.customFields,
    })) === false) return;
    onClose();
    setForm({
      name: '',
      phone: '',
      email: '',
      companyName: visibleCompanies[0]?.name || '',
      designation: '',
      tags: 'Decision Maker',
      ownerId: currentUser.id,
      customFields: {},
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Contact (D14)"
      description="Checks cross-contact and cross-lead phone/email uniqueness."
    >
      <form onSubmit={handleCreateContact} className="space-y-4">
        <DuplicateMatchAlert match={duplicateMatch} />
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Full Name *"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <TextInput
            label="Designation"
            value={form.designation}
            onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Phone (+880) *"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            required
          />
          <TextInput
            label="Email *"
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            required
          />
        </div>
        <TextInput
          label="Related Company *"
          value={form.companyName}
          onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
          required
        />
        <TextInput
          label="Tags (comma-separated)"
          value={form.tags}
          onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
        />
        <CustomFieldsFormSection
          entityType="contact"
          fields={customFields}
          values={form.customFields}
          onChange={(name, val) =>
            setForm((p) => ({ ...p, customFields: { ...p.customFields, [name]: val } }))
          }
        />
        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save Contact</Button>
        </div>
      </form>
    </Modal>
  );
};
