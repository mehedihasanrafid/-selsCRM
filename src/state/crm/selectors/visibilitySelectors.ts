import { isBDPhone, normalizeBDPhone, normalizeEmail } from '../../../shared/utils/identity';
import {
  User,
  Team,
  Lead,
  Contact,
  Company,
  Deal,
  Task,
  Meeting,
  Activity,
  DuplicateMatch,
} from '../../../types';

export function selectAllowedOwnerIds(params: {
  scopeMode: 'all' | 'role_strict';
  currentUser: User;
  users: User[];
  teams: Team[];
}): string[] {
  const { scopeMode, currentUser, users, teams } = params;
  if (scopeMode === 'all' || currentUser.role === 'admin') return users.map((u) => u.id);
  if (currentUser.role === 'manager') {
    const team = teams.find((t) => t.id === currentUser.teamId);
    return team ? team.memberIds : [currentUser.id];
  }
  return [currentUser.id];
}

export function selectByOwnerScope<T>(
  records: T[],
  getOwnerId: (record: T) => string,
  scopeMode: 'all' | 'role_strict',
  currentUserRole: User['role'],
  allowedOwnerIds: string[]
): T[] {
  if (scopeMode === 'all' || currentUserRole === 'admin') return records;
  return records.filter((item) => allowedOwnerIds.includes(getOwnerId(item)));
}

export function selectVisibleActivities(
  activities: Activity[],
  scopeMode: 'all' | 'role_strict',
  currentUserRole: User['role'],
  allowedOwnerIds: string[],
  visibleRecordIds?: Set<string>
): Activity[] {
  if (scopeMode === 'all' || currentUserRole === 'admin') return activities;
  return activities.filter((a) => {
    if (visibleRecordIds && a.relatedRecord?.id) {
      return visibleRecordIds.has(a.relatedRecord.id);
    }
    return allowedOwnerIds.includes(a.actorId);
  });
}

export function findDuplicateMatch(
  leads: Lead[],
  contacts: Contact[],
  phone: string,
  email: string,
  excludeId?: string,
  allowedOwnerIds?: string[]
): DuplicateMatch | null {
  const cleanPhone = isBDPhone(phone) ? normalizeBDPhone(phone) : "";
  const cleanEmail = normalizeEmail(email);

  const formatMatch = (
    entityType: 'Lead' | 'Contact',
    id: string,
    name: string,
    company: string,
    ownerId: string,
    ownerName: string,
    matchedField: 'phone' | 'email',
    matchedValue: string
  ): DuplicateMatch => {
    const isRedacted = Boolean(allowedOwnerIds && !allowedOwnerIds.includes(ownerId));
    return {
      entityType,
      id: isRedacted ? 'REDACTED' : id,
      name: isRedacted ? 'Restricted Record' : name,
      company: isRedacted ? 'Restricted' : company,
      matchedField,
      matchedValue,
      ownerName,
      redacted: isRedacted,
    };
  };

  if (cleanPhone) {
    const matchedLead = leads.find(
      (l) => l.id !== excludeId && normalizeBDPhone(l.phone) === cleanPhone
    );
    if (matchedLead) {
      return formatMatch(
        'Lead',
        matchedLead.id,
        matchedLead.name,
        matchedLead.company,
        matchedLead.ownerId,
        matchedLead.ownerName,
        'phone',
        matchedLead.phone
      );
    }
    const matchedContact = contacts.find(
      (c) => c.id !== excludeId && normalizeBDPhone(c.phone) === cleanPhone
    );
    if (matchedContact) {
      return formatMatch(
        'Contact',
        matchedContact.id,
        matchedContact.name,
        matchedContact.companyName,
        matchedContact.ownerId,
        matchedContact.ownerName,
        'phone',
        matchedContact.phone
      );
    }
  }

  if (cleanEmail.length >= 5) {
    const matchedLead = leads.find(
      (l) => l.id !== excludeId && l.email && normalizeEmail(l.email) === cleanEmail
    );
    if (matchedLead) {
      return formatMatch(
        'Lead',
        matchedLead.id,
        matchedLead.name,
        matchedLead.company,
        matchedLead.ownerId,
        matchedLead.ownerName,
        'email',
        matchedLead.email
      );
    }
    const matchedContact = contacts.find(
      (c) => c.id !== excludeId && c.email && normalizeEmail(c.email) === cleanEmail
    );
    if (matchedContact) {
      return formatMatch(
        'Contact',
        matchedContact.id,
        matchedContact.name,
        matchedContact.companyName,
        matchedContact.ownerId,
        matchedContact.ownerName,
        'email',
        matchedContact.email
      );
    }
  }

  return null;
}
