import type { CustomField, DuplicateMatch, Lead } from '../../../types';
import { isBDPhone, isEmail, normalizeBDPhone, normalizeEmail } from '../../../shared/utils/identity';
import { isDateKey } from '../../../shared/utils/dates';

export type LeadFieldErrors = Record<string, string>;
export type LeadSaveResult = { success: true; lead: Lead } | { success: false; errors: LeadFieldErrors; duplicate?: DuplicateMatch | null };

export function validateLead(lead: Omit<Lead, 'id' | 'created'>, fields: CustomField[] = []) {
  const data = { ...lead, name: lead.name.trim(), company: lead.company.trim(), phone: normalizeBDPhone(lead.phone), email: normalizeEmail(lead.email), customFields: { ...(lead.customFields || {}) } };
  const errors: LeadFieldErrors = {};
  if (!data.name) errors.name = 'Enter the lead’s name.';
  if (!data.company) errors.company = 'Enter a company name.';
  if (!isBDPhone(data.phone)) errors.phone = 'Enter a valid Bangladesh phone number, e.g. 01712345678.';
  if (data.email && !isEmail(data.email)) errors.email = 'Enter a valid email address.';
  if (!['Website', 'Facebook Ads', 'Referral', 'Trade Fair', 'Cold Call', 'LinkedIn', 'Partner', 'Other'].includes(data.source)) errors.source = 'Choose a lead source.';
  if (data.estimatedBudget !== undefined && (!Number.isFinite(data.estimatedBudget) || data.estimatedBudget < 0)) errors.estimatedBudget = 'Budget must be zero or a positive number.';
  if (!data.ownerId) errors.ownerId = 'Choose an active owner.';
  for (const field of fields.filter((item) => item.entityType === 'lead')) {
    const value = data.customFields[field.name];
    if (field.type === 'checkbox' && value === undefined) data.customFields[field.name] = false;
    const empty = value === undefined || value === null || typeof value === 'string' && !value.trim();
    if (field.required && empty && field.type !== 'checkbox') errors[`customFields.${field.name}`] = `${field.label} is required.`;
    if (!empty && field.type === 'number' && !Number.isFinite(Number(value))) errors[`customFields.${field.name}`] = `Enter a number for ${field.label}.`;
    if (!empty && field.type === 'date' && !isDateKey(String(value))) errors[`customFields.${field.name}`] = `Choose a valid date for ${field.label}.`;
    if (!empty && field.type === 'dropdown' && !field.options?.includes(String(value))) errors[`customFields.${field.name}`] = `Choose a valid ${field.label.toLowerCase()}.`;
  }
  return { data, errors };
}
