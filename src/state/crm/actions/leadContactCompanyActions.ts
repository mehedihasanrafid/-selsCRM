import React from 'react';
import {
  User,
  CustomField,
  Lead,
  Contact,
  Company,
  Deal,
  Pipeline,
  Activity,
  AuditLogItem,
  TrashItem,
  DuplicateMatch,
} from '../../../types';
import { ToastItem } from '../CRMContext';
import { validateLead, type LeadSaveResult } from '../../../features/leads/model/leadValidation';
import { normalizeBDPhone, normalizeEmail } from '../../../shared/utils/identity';

export function createLeadContactCompanyActions(deps: {
  currentUser: User;
  users: User[];
  customFields: CustomField[];
  leads: Lead[];
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  contacts: Contact[];
  setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
  companies: Company[];
  setCompanies: React.Dispatch<React.SetStateAction<Company[]>>;
  setDeals: React.Dispatch<React.SetStateAction<Deal[]>>;
  pipelines: Pipeline[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLogItem[]>>;
  setTrashItems: React.Dispatch<React.SetStateAction<TrashItem[]>>;
  checkDuplicate: (phone: string, email: string, excludeId?: string) => DuplicateMatch | null;
  logActivity: (act: Omit<Activity, 'id' | 'timestamp'>) => void;
  showToast: (message: string, type?: ToastItem['type']) => void;
}) {
  const {
    currentUser,
    users,
    customFields,
    leads,
    setLeads,
    contacts,
    setContacts,
    companies,
    setCompanies,
    setDeals,
    pipelines,
    setAuditLogs,
    setTrashItems,
    checkDuplicate,
    logActivity,
    showToast,
  } = deps;

  const addLead = (newLeadData: Omit<Lead, 'id' | 'created'>): LeadSaveResult => {
    const { data, errors } = validateLead(newLeadData, customFields);
    const owner = users.find((user) => user.id === data.ownerId && user.status === 'active');
    if (!owner) errors.ownerId = 'Choose an active owner.';
    if (Object.keys(errors).length) return { success: false, errors };
    const duplicate = checkDuplicate(data.phone, data.email);
    if (duplicate) return { success: false, duplicate, errors: { [duplicate.matchedField]: `This ${duplicate.matchedField} already belongs to ${duplicate.name} (owner: ${duplicate.ownerName}).` } };
    const id = `lead-${crypto.randomUUID()}`;
    const newLead: Lead = {
      leadScore: 75,
      ...data,
      ownerName: owner!.name,
      id,
      created: new Date().toISOString(),
      lastContacted: 'Just now',
      version: 1,
    };

    setLeads((prev) => [newLead, ...prev]);

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        entityTitle: `${newLead.name} (${newLead.company})`,
        action: 'create',
        newValue: newLead.name,
      },
      ...prev,
    ]);

    logActivity({
      type: 'lead_created',
      title: `Lead created from ${newLead.source}`,
      description: `Created by ${currentUser.name} and assigned to ${newLead.ownerName}.`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id, title: newLead.name },
    });

    showToast(`Lead "${newLead.name}" created`);
    return { success: true, lead: newLead };
  };

  const updateLead = (id: string, updates: Partial<Lead>): LeadSaveResult => {
    const existing = leads.find((lead) => lead.id === id);
    if (!existing) return { success: false, errors: { form: 'This lead no longer exists.' } };
    const candidate = { ...existing, ...updates };
    const validatesForm = ['name', 'company', 'phone', 'email', 'source', 'ownerId', 'customFields', 'estimatedBudget'].some((key) => key in updates);
    const { data, errors } = validatesForm ? validateLead(candidate, updates.customFields ? customFields : []) : { data: candidate, errors: {} as Record<string, string> };
    if (updates.ownerId && !users.some((user) => user.id === updates.ownerId && user.status === 'active')) errors.ownerId = 'Choose an active owner.';
    if (Object.keys(errors).length) return { success: false, errors };
    // Unchanged identities on legacy/converted records remain editable.
    const phone = normalizeBDPhone(data.phone) !== normalizeBDPhone(existing.phone) ? data.phone : '';
    const email = normalizeEmail(data.email) !== normalizeEmail(existing.email) ? data.email : '';
    const duplicate = phone || email ? checkDuplicate(phone, email, id) : null;
    if (duplicate) return { success: false, duplicate, errors: { [duplicate.matchedField]: `This ${duplicate.matchedField} already belongs to ${duplicate.name} (owner: ${duplicate.ownerName}).` } };
    const updated: Lead = { ...existing, ...data, id: existing.id, created: existing.created, version: (existing.version || 1) + 1 };
    setLeads((previous) => previous.map((lead) => lead.id === id ? updated : lead));
    showToast(`Updated lead "${existing.name}"`);
    return { success: true, lead: updated };
  };

  const deleteLead = (id: string) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    setLeads((prev) => prev.filter((l) => l.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'lead',
        recordData: target,
        title: `${target.name} (${target.company})`,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Lead "${target.name}" moved to Trash`, 'warning');
  };

  const qualifyLead = (id: string) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    updateLead(id, { status: 'Qualified', unqualifiedReason: undefined, leadScore: 92 });
    logActivity({
      type: 'stage_change',
      title: 'Stage changed to Qualified',
      description: `Lead qualified by ${currentUser.name}`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id: target.id, title: target.name },
    });
  };

  const unqualifyLead = (id: string, reason: Lead['unqualifiedReason']) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    updateLead(id, { status: 'Unqualified', unqualifiedReason: reason, leadScore: 20 });
    logActivity({
      type: 'stage_change',
      title: `Lead marked Unqualified (${reason})`,
      description: `Marked unqualified by ${currentUser.name} (${reason})`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id: target.id, title: target.name },
    });
  };

  const reassignLead = (id: string, newOwnerId: string) => {
    const newOwner = users.find((u) => u.id === newOwnerId);
    if (!newOwner) return;
    const oldLead = leads.find((l) => l.id === id);
    if (!oldLead) return;
    setLeads((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              ownerId: newOwner.id,
              ownerName: newOwner.name,
              version: (l.version || 1) + 1,
            }
          : l
      )
    );
    showToast(`Reassigned "${oldLead.name}" to ${newOwner.name}`);
  };

  const convertLead = (
    id: string,
    options: {
      createContact: boolean;
      createCompany: boolean;
      createDeal: boolean;
      dealTitle?: string;
      dealValue?: number;
      pipelineId?: string;
      companyCustomFields?: Record<string,unknown>; contactCustomFields?: Record<string,unknown>; dealCustomFields?: Record<string,unknown>;
    }
  ) => {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return false as const;
    if (lead.convertedAt) {showToast('This lead is already converted.','info');return false as const;}
    if (lead.status !== 'Qualified') {showToast('Qualify the lead before converting.','error');return false as const;}

    let companyId =
      companies.find((c) => c.name.toLowerCase() === lead.company.toLowerCase())?.id ||
      (options.createCompany ? `comp-${crypto.randomUUID()}` : '');
    if (options.createCompany && !companies.some((c) => c.id === companyId)) {
      const newCompany: Company = {
        id: companyId,
        name: lead.company,
        phone: lead.phone,
        email: lead.email,
        website: '',
        address: 'Dhaka, Bangladesh',
        industry: lead.customFields?.industry_vertical || 'Enterprise',
        accountTier: 'Enterprise',
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        contactsCount: options.createContact ? 1 : 0,
        dealsCount: options.createDeal ? 1 : 0,
        openDealsValue: options.dealValue || 1000000,
        created: new Date().toISOString(), customFields:options.companyCustomFields,
      };
      setCompanies((prev) => [newCompany, ...prev]);
    }

    let contactId = options.createContact ? `cnt-${crypto.randomUUID()}` : '';
    if (options.createContact) {
      const newContact: Contact = {
        id: contactId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        companyId,
        companyName: lead.company,
        designation: lead.designation || 'Decision Maker',
        relationshipRole: 'Decision Maker',
        tags: [...(lead.tags || []), 'Converted Lead'],
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        created: new Date().toISOString(),
        notes: lead.notes, customFields:options.contactCustomFields,
      };
      setContacts((prev) => [newContact, ...prev]);
    }

    let dealId: string | undefined;
    if (options.createDeal) {
      dealId = `deal-${Date.now()}`;
      const pipeId = options.pipelineId || pipelines[0].id;
      const pipe = pipelines.find((p) => p.id === pipeId) || pipelines[0];
      const firstStage = pipe.stages[0];
      const newDeal: Deal = {
        id: dealId,
        title: options.dealTitle || `${lead.company} Opportunity`,
        pipelineId: pipe.id,
        stageId: firstStage.id,
        companyId,
        companyName: lead.company,
        contactId,
        contactName: lead.name,
        value: options.dealValue || lead.estimatedBudget || 1200000,
        probability: firstStage.probability || 25,
        priority: 'high',
        healthStatus: 'on_track',
        expectedClose: new Date(Date.now() + 30 * 24 * 3600 * 1000)
          .toISOString()
          .split('T')[0],
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        created: new Date().toISOString(),
        tags: lead.tags, customFields:options.dealCustomFields,
        stageHistory: [
          {
            stageId: firstStage.id,
            stageName: firstStage.name,
            changedAt: new Date().toISOString(),
            changedBy: currentUser.name,
          },
        ],
      };
      setDeals((prev) => [newDeal, ...prev]);
    }

    updateLead(id, {
      status: 'Qualified',
      convertedAt: new Date().toISOString(),
      tags: Array.from(new Set([...(lead.tags || []), 'Converted'])),
    });

    showToast(
      `Converted "${lead.name}" into Contact, Company${options.createDeal ? ' & Deal' : ''}!`
    );
    return { contactId, companyId, dealId };
  };

  const addContact = (contactData: Omit<Contact, 'id' | 'created'>) => {
    const id = `cnt-${Date.now()}`;
    const newContact: Contact = {
      relationshipRole: 'Decision Maker',
      ...contactData,
      id,
      created: new Date().toISOString(),
    };
    setContacts((prev) => [newContact, ...prev]);
    showToast(`Contact "${newContact.name}" created`);
    return newContact;
  };

  const updateContact = (id: string, updates: Partial<Contact>) => {
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    showToast('Contact updated');
  };

  const deleteContact = (id: string) => {
    const target = contacts.find((c) => c.id === id);
    if (!target) return;
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'contact',
        recordData: target,
        title: `${target.name} (${target.companyName})`,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Contact "${target.name}" moved to Trash`, 'warning');
  };

  const mergeContacts = (
    primaryId: string,
    secondaryId: string,
    survivingData: Partial<Contact>
  ) => {
    const primary = contacts.find((c) => c.id === primaryId);
    const secondary = contacts.find((c) => c.id === secondaryId);
    if (!primary || !secondary) return;

    const mergedTags = Array.from(new Set([...primary.tags, ...secondary.tags]));
    setContacts((prev) =>
      prev
        .filter((c) => c.id !== secondaryId)
        .map((c) =>
          c.id === primaryId ? { ...c, ...survivingData, tags: mergedTags } : c
        )
    );

    setDeals((prev) =>
      prev.map((d) =>
        d.contactId === secondaryId
          ? { ...d, contactId: primaryId, contactName: survivingData.name || primary.name }
          : d
      )
    );

    showToast(`Merged "${secondary.name}" into "${survivingData.name || primary.name}"`);
  };

  const addCompany = (
    companyData: Omit<Company, 'id' | 'created' | 'contactsCount' | 'dealsCount'>
  ) => {
    const id = `comp-${Date.now()}`;
    const newComp: Company = {
      accountTier: 'Enterprise',
      employeeCount: '250+',
      ...companyData,
      id,
      contactsCount: 0,
      dealsCount: 0,
      created: new Date().toISOString(),
    };
    setCompanies((prev) => [newComp, ...prev]);
    showToast(`Company "${newComp.name}" added`);
    return newComp;
  };

  const updateCompany = (id: string, updates: Partial<Company>) => {
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    showToast('Company profile updated');
  };

  const deleteCompany = (id: string) => {
    const target = companies.find((c) => c.id === id);
    if (!target) return;
    setCompanies((prev) => prev.filter((c) => c.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'company',
        recordData: target,
        title: target.name,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Company "${target.name}" moved to Trash`, 'warning');
  };

  return {
    addLead,
    updateLead,
    deleteLead,
    qualifyLead,
    unqualifyLead,
    reassignLead,
    convertLead,
    addContact,
    updateContact,
    deleteContact,
    mergeContacts,
    addCompany,
    updateCompany,
    deleteCompany,
  };
}
