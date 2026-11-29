import { useEffect as useRecordEffect } from 'react';
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trash2, Edit } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import {
  Card,
  Button,
  Modal,
  TextInput,
  PermissionDenied,
} from '../../../shared/ui';
import { formatDate, formatBDT } from '../../../shared/utils/formatters';

export const ContactDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { ensureRecord } = useCRM();
  useRecordEffect(() => { if (id) void ensureRecord?.('contacts', id); }, [id, ensureRecord]);
  const navigate = useNavigate();
  const {
    visibleContacts,
    rawContacts,
    visibleDeals,
    updateContact,
    deleteContact,
  } = useCRM();

  const contact = visibleContacts.find((c) => c.id === id);
  const existsInRaw = rawContacts.some((c) => c.id === id);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(contact?.name || '');
  const [editPhone, setEditPhone] = useState(contact?.phone || '');
  const [editEmail, setEditEmail] = useState(contact?.email || '');

  if (!contact && existsInRaw) {
    return <PermissionDenied onBack={() => navigate('/contacts')} />;
  }

  if (!contact) {
    return (
      <Card className="max-w-md mx-auto my-12 text-center py-8 space-y-3">
        <div className="text-sm font-bold">Contact Not Found</div>
        <Button size="sm" onClick={() => navigate('/contacts')}>
          Back to Contacts
        </Button>
      </Card>
    );
  }

  const relatedDeals = visibleDeals.filter(
    (d) => d.contactId === contact.id || d.companyName === contact.companyName
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button onClick={() => navigate('/contacts')} className="hover:text-[#6558DC] cursor-pointer">
          ← Contacts
        </button>
        <span>›</span>
        <span className="font-semibold text-[#18213D]">{contact.name} (D13)</span>
      </div>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#6558DC]/15 text-[#6558DC] font-bold flex items-center justify-center">
            {contact.name
              .split(' ')
              .map((n) => n[0])
              .join('')}
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#18213D]">{contact.name}</h1>
            <p className="text-xs text-[#667085]">
              {contact.designation || 'Stakeholder'} at{' '}
              <button
                onClick={() =>
                  contact.companyId && navigate(`/companies/${contact.companyId}`)
                }
                className="text-[#6558DC] font-semibold hover:underline cursor-pointer"
              >
                {contact.companyName}
              </button>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Edit className="w-3.5 h-3.5" />}
            onClick={() => {
              setEditName(contact.name);
              setEditPhone(contact.phone);
              setEditEmail(contact.email);
              setIsEditOpen(true);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={async () => {
              if ((await deleteContact(contact.id)) === false) return;
              navigate('/contacts');
            }}
          >
            Delete
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="space-y-3 text-xs h-fit">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Contact Details
          </h2>
          <div className="flex justify-between">
            <span className="text-[#667085]">Phone</span>
            <span className="font-mono font-semibold">{contact.phone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Email</span>
            <span className="text-[#6558DC]">{contact.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Owner</span>
            <span className="font-semibold">{contact.ownerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Created</span>
            <span>{formatDate(contact.created)}</span>
          </div>
        </Card>

        <Card className="md:col-span-2 space-y-4">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Related Deals ({relatedDeals.length})
          </h2>
          <div className="space-y-2">
            {relatedDeals.map((d) => (
              <div
                key={d.id}
                onClick={() => navigate(`/deals/${d.id}`)}
                className="p-3 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] flex items-center justify-between text-xs cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">{d.title}</div>
                  <div className="text-[11px] text-[#667085]">
                    Expected Close: {formatDate(d.expectedClose)}
                  </div>
                </div>
                <span className="font-bold text-[#28A76A]">{formatBDT(d.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Contact (D14)"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if ((await updateContact(contact.id, {
              name: editName,
              phone: editPhone,
              email: editEmail,
            })) === false) return;
            setIsEditOpen(false);
          }}
          className="space-y-4"
        >
          <TextInput
            label="Full Name *"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <TextInput
            label="Phone *"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            required
          />
          <TextInput
            label="Email *"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
