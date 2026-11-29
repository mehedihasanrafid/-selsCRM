import fixtures from './api-responses.json';
import type * as Types from '../../types';
import type { ApiResponse } from '../../services/api/contracts';

/** Sanitized browser fixtures use the same data/meta envelope and DTO fields as Express. */
export const DEMO_API_RESPONSES = fixtures;
export const SEED_USERS = (fixtures['users'] as unknown as ApiResponse<Types.User[]>).data;
export const SEED_TEAMS = (fixtures['teams'] as unknown as ApiResponse<Types.Team[]>).data;
export const SEED_PIPELINES = (fixtures['pipelines'] as unknown as ApiResponse<Types.Pipeline[]>).data;
export const SEED_LEADS = (fixtures['leads'] as unknown as ApiResponse<Types.Lead[]>).data;
export const SEED_CONTACTS = (fixtures['contacts'] as unknown as ApiResponse<Types.Contact[]>).data;
export const SEED_COMPANIES = (fixtures['companies'] as unknown as ApiResponse<Types.Company[]>).data;
export const SEED_DEALS = (fixtures['deals'] as unknown as ApiResponse<Types.Deal[]>).data;
export const SEED_TASKS = (fixtures['tasks'] as unknown as ApiResponse<Types.Task[]>).data;
export const SEED_MEETINGS = (fixtures['meetings'] as unknown as ApiResponse<Types.Meeting[]>).data;
export const SEED_ACTIVITIES = (fixtures['activities'] as unknown as ApiResponse<Types.Activity[]>).data;
export const SEED_ATTACHMENTS = (fixtures['attachments'] as unknown as ApiResponse<Types.Attachment[]>).data;
export const SEED_CUSTOM_FIELDS = (fixtures['custom-fields'] as unknown as ApiResponse<Types.CustomField[]>).data;
export const SEED_AUTOMATIONS = (fixtures['automations'] as unknown as ApiResponse<Types.AutomationRule[]>).data;
export const SEED_AUDIT_LOGS = (fixtures['audit'] as unknown as ApiResponse<Types.AuditLogItem[]>).data;
