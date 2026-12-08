import { PoolConnection } from 'mysql2/promise';
import crypto from 'node:crypto';
import { AppError } from '../core/errors';
import { DbExecutor, executeSql, queryRows } from '../core/database';
import { ActorContext, canAccessOwner } from '../policies/scopePolicy';

export function normalizeEmail(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : null;
}

export function isValidEmail(value?: string | null): boolean {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/**
 * Normalizes Bangladesh phone numbers to +8801XXXXXXXXX or +880[2-9]XXXXXXX.
 * Rejects any string containing letters or illegal punctuation rather than stripping them.
 */
export function normalizeBDPhone(value?: string | null): string {
  if (!value) return '';
  const input = value.trim();
  if (!input || !/^[+\d\s().-]+$/.test(input)) return input;
  let phone = input.replace(/[\s().-]/g, '');
  if (phone.startsWith('00880')) phone = `+${phone.slice(2)}`;
  else if (phone.startsWith('880')) phone = `+${phone}`;
  else if (phone.startsWith('0')) phone = `+880${phone.slice(1)}`;
  else if (/^1\d{9}$/.test(phone)) phone = `+880${phone}`;
  return phone;
}

export function isValidBDPhone(value?: string | null): boolean {
  if (!value) return false;
  const normalized = normalizeBDPhone(value);
  return /^\+880(?:1\d{9}|[2-9]\d{7,9})$/.test(normalized);
}

/**
 * Maps client requirement lead sources (e.g. "Facebook") and existing UI sources cleanly.
 */
export const ALLOWED_LEAD_SOURCES = [
  'Website',
  'Facebook Ads',
  'Referral',
  'Trade Fair',
  'Cold Call',
  'LinkedIn',
  'Partner',
  'Other',
] as const;

export type AllowedLeadSource = (typeof ALLOWED_LEAD_SOURCES)[number];

export function normalizeLeadSource(raw?: string | null): AllowedLeadSource | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === 'facebook' || trimmed.toLowerCase() === 'facebook ads') {
    return 'Facebook Ads';
  }
  const found = ALLOWED_LEAD_SOURCES.find((s) => s.toLowerCase() === trimmed.toLowerCase());
  return found || null;
}

/**
 * Prevents CSV formula injection when opening exports in Excel / LibreOffice / Google Sheets.
 */
export function sanitizeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export interface DuplicateConflictResult {
  entityType: 'Lead' | 'Contact';
  id: string;
  name: string;
  company: string;
  matchedField: 'phone' | 'email';
  matchedValue: string;
  ownerId: string;
  ownerName: string;
  redacted: boolean;
}

/**
 * Checks identity_registry for any existing phone or email match across leads and contacts.
 * - Excludes `excludeEntityId` / `excludeCanonicalPersonId`.
 * - If phone matches Person A and email matches Person B, throws 409 AMBIGUOUS_IDENTITY.
 * - Redacts customer details when the existing owner is outside the caller's permission scope.
 */
export async function checkIdentityCollision(
  executor: DbExecutor,
  params: {
    phone?: string | null;
    email?: string | null;
    excludeLeadId?: string;
    excludeContactId?: string;
    excludeCanonicalPersonId?: string;
    actor?: ActorContext;
    forUpdate?: boolean;
  }
): Promise<DuplicateConflictResult | null> {
  const normPhone = params.phone && isValidBDPhone(params.phone) ? normalizeBDPhone(params.phone) : null;
  const normEmail = params.email && isValidEmail(params.email) ? normalizeEmail(params.email) : null;

  if (!normPhone && !normEmail) return null;

  const conditions: string[] = [];
  const queryParams: any[] = [];
  if (normPhone) {
    conditions.push('(ir.identity_type = "PHONE" AND ir.normalized_value = ?)');
    queryParams.push(normPhone);
  }
  if (normEmail) {
    conditions.push('(ir.identity_type = "EMAIL" AND ir.normalized_value = ?)');
    queryParams.push(normEmail);
  }

  const lockClause = params.forUpdate ? ' FOR UPDATE' : '';
  const sql = `
    SELECT
      ir.id AS registry_id,
      ir.canonical_person_id,
      ir.identity_type,
      ir.normalized_value,
      ir.display_value,
      ir.active_lead_id,
      ir.active_contact_id,
      ir.trashed_until,
      l.name AS lead_name,
      l.company AS lead_company,
      l.owner_id AS lead_owner_id,
      lu.name AS lead_owner_name,
      c.name AS contact_name,
      c.company_name AS contact_company,
      c.owner_id AS contact_owner_id,
      cu.name AS contact_owner_name
    FROM identity_registry ir
    LEFT JOIN leads l ON l.id = ir.active_lead_id
    LEFT JOIN users lu ON lu.id = l.owner_id
    LEFT JOIN contacts c ON c.id = ir.active_contact_id
    LEFT JOIN users cu ON cu.id = c.owner_id
    WHERE (${conditions.join(' OR ')})
    ${lockClause}
  `;

  const matches = await queryRows<any>(executor, sql, queryParams);

  const validMatches = matches.filter((m) => {
    if (params.excludeCanonicalPersonId && m.canonical_person_id === params.excludeCanonicalPersonId) {
      return false;
    }
    if (params.excludeLeadId && m.active_lead_id === params.excludeLeadId && !m.active_contact_id) {
      return false;
    }
    if (params.excludeContactId && m.active_contact_id === params.excludeContactId) {
      return false;
    }
    // Check if expired trash reservation
    if (!m.active_lead_id && !m.active_contact_id && m.trashed_until) {
      if (new Date(m.trashed_until).getTime() < Date.now()) {
        return false;
      }
    }
    return true;
  });

  if (validMatches.length === 0) return null;

  const distinctPersons = new Set(validMatches.map((m) => m.canonical_person_id));
  if (distinctPersons.size > 1) {
    throw new AppError({
      statusCode: 409,
      code: 'AMBIGUOUS_IDENTITY',
      message:
        'The supplied phone number and email address already belong to two different existing people.',
      fieldErrors: {
        phone: 'Matches a different existing person than the email address.',
        email: 'Matches a different existing person than the phone number.',
      },
    });
  }

  // Prefer phone match first for deterministic reporting
  const phoneMatch = validMatches.find((m) => m.identity_type === 'PHONE');
  const chosen = phoneMatch || validMatches[0];
  const isContact = Boolean(chosen.active_contact_id);
  const entityType: 'Lead' | 'Contact' = isContact ? 'Contact' : 'Lead';
  const entityId = isContact ? chosen.active_contact_id : chosen.active_lead_id || 'trashed';
  const ownerId = (isContact ? chosen.contact_owner_id : chosen.lead_owner_id) || '';
  const ownerName = (isContact ? chosen.contact_owner_name : chosen.lead_owner_name) || 'Assigned Rep';
  const rawName = (isContact ? chosen.contact_name : chosen.lead_name) || 'Reserved Record';
  const rawCompany = (isContact ? chosen.contact_company : chosen.lead_company) || 'Company';
  const matchedField: 'phone' | 'email' = chosen.identity_type === 'PHONE' ? 'phone' : 'email';

  const canSeeDetails = params.actor ? canAccessOwner(params.actor, ownerId) : false;

  if (!canSeeDetails) {
    return {
      entityType,
      id: 'REDACTED',
      name: 'Restricted Record',
      company: 'Restricted Account',
      matchedField,
      matchedValue: chosen.normalized_value,
      ownerId: 'REDACTED',
      ownerName,
      redacted: true,
    };
  }

  return {
    entityType,
    id: entityId,
    name: rawName,
    company: rawCompany,
    matchedField,
    matchedValue: chosen.normalized_value,
    ownerId,
    ownerName,
    redacted: false,
  };
}

/**
 * Registers or updates a person's phone and email in identity_registry inside an active transaction.
 * Translates any database ER_DUP_ENTRY race condition into a clean 409 DUPLICATE_IDENTITY AppError.
 */
export async function allocateOrUpdateIdentities(
  conn: PoolConnection,
  params: {
    canonicalPersonId?: string;
    primaryName: string;
    phone?: string | null;
    email?: string | null;
    activeLeadId?: string | null;
    activeContactId?: string | null;
    actor?: ActorContext;
  }
): Promise<string> {
  const normPhone = params.phone ? normalizeBDPhone(params.phone) : null;
  const normEmail = normalizeEmail(params.email);

  const collision = await checkIdentityCollision(conn, {
    phone: normPhone,
    email: normEmail,
    excludeLeadId: params.activeLeadId || undefined,
    excludeContactId: params.activeContactId || undefined,
    excludeCanonicalPersonId: params.canonicalPersonId,
    actor: params.actor,
    forUpdate: true,
  });

  if (collision) {
    throw new AppError({
      statusCode: 409,
      code: 'DUPLICATE_IDENTITY',
      message: `This ${collision.matchedField} already belongs to an existing ${collision.entityType.toLowerCase()} (owner: ${collision.ownerName}).`,
      fieldErrors: {
        [collision.matchedField]: `This ${collision.matchedField} already belongs to ${collision.redacted ? 'another record' : collision.name} (owner: ${collision.ownerName}).`,
      },
      details: { duplicate: collision },
    });
  }

  // Purge any expired trash reservations occupying these normalized values
  if (normPhone) {
    await executeSql(
      conn,
      `DELETE FROM identity_registry
       WHERE identity_type = 'PHONE' AND normalized_value = ?
         AND active_lead_id IS NULL AND active_contact_id IS NULL
         AND trashed_until IS NOT NULL AND trashed_until < NOW(3)`,
      [normPhone]
    );
  }
  if (normEmail) {
    await executeSql(
      conn,
      `DELETE FROM identity_registry
       WHERE identity_type = 'EMAIL' AND normalized_value = ?
         AND active_lead_id IS NULL AND active_contact_id IS NULL
         AND trashed_until IS NOT NULL AND trashed_until < NOW(3)`,
      [normEmail]
    );
  }

  let personId = params.canonicalPersonId;
  if (!personId) {
    personId = `person-${crypto.randomUUID()}`;
    await executeSql(
      conn,
      `INSERT INTO canonical_persons (id, primary_name) VALUES (?, ?)`,
      [personId, params.primaryName]
    );
  } else {
    await executeSql(
      conn,
      `UPDATE canonical_persons SET primary_name = ? WHERE id = ?`,
      [params.primaryName, personId]
    );
  }

  try {
    if (normPhone) {
      await executeSql(
        conn,
        `DELETE FROM identity_registry
         WHERE canonical_person_id = ? AND identity_type = 'PHONE' AND normalized_value != ?`,
        [personId, normPhone]
      );
      await executeSql(
        conn,
        `INSERT INTO identity_registry
           (id, canonical_person_id, identity_type, normalized_value, display_value, active_lead_id, active_contact_id, trashed_until)
         VALUES (?, ?, 'PHONE', ?, ?, ?, ?, NULL)
         ON DUPLICATE KEY UPDATE
           display_value = VALUES(display_value),
           active_lead_id = VALUES(active_lead_id),
           active_contact_id = VALUES(active_contact_id),
           trashed_until = NULL`,
        [
          `idreg-${crypto.randomUUID()}`,
          personId,
          normPhone,
          normPhone,
          params.activeLeadId ?? null,
          params.activeContactId ?? null,
        ]
      );
    }

    if (!normPhone && params.canonicalPersonId) {
      await executeSql(conn, "DELETE FROM identity_registry WHERE canonical_person_id = ? AND identity_type = 'PHONE'", [personId]);
    }
    if (normEmail) {
      await executeSql(
        conn,
        `DELETE FROM identity_registry
         WHERE canonical_person_id = ? AND identity_type = 'EMAIL' AND normalized_value != ?`,
        [personId, normEmail]
      );
      await executeSql(
        conn,
        `INSERT INTO identity_registry
           (id, canonical_person_id, identity_type, normalized_value, display_value, active_lead_id, active_contact_id, trashed_until)
         VALUES (?, ?, 'EMAIL', ?, ?, ?, ?, NULL)
         ON DUPLICATE KEY UPDATE
           display_value = VALUES(display_value),
           active_lead_id = VALUES(active_lead_id),
           active_contact_id = VALUES(active_contact_id),
           trashed_until = NULL`,
        [
          `idreg-${crypto.randomUUID()}`,
          personId,
          normEmail,
          params.email!.trim(),
          params.activeLeadId ?? null,
          params.activeContactId ?? null,
        ]
      );
    } else if (params.canonicalPersonId) {
      await executeSql(
        conn,
        `DELETE FROM identity_registry WHERE canonical_person_id = ? AND identity_type = 'EMAIL'`,
        [personId]
      );
    }
  } catch (err: any) {
    if (err?.errno === 1062 || err?.code === 'ER_DUP_ENTRY') {
      const raceCollision = await checkIdentityCollision(conn, {
        phone: normPhone,
        email: normEmail,
        actor: params.actor,
      });
      throw new AppError({
        statusCode: 409,
        code: 'DUPLICATE_IDENTITY',
        message: 'Simultaneous duplicate phone or email detected.',
        fieldErrors: {
          [raceCollision?.matchedField || 'phone']: `Already registered to ${raceCollision?.ownerName || 'another representative'}.`,
        },
        details: raceCollision ? { duplicate: raceCollision } : {},
      });
    }
    throw err;
  }

  return personId;
}
