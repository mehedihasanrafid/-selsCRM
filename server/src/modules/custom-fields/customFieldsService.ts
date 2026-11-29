import crypto from 'node:crypto';
import { DbExecutor, executeSql, queryRows } from '../../core/database';
import { AppError } from '../../core/errors';
import { isValidDateKey } from '../../utils/datesAndMoney';

export type CustomFieldEntityType = 'lead' | 'contact' | 'company' | 'deal';
export type CustomFieldType = 'text' | 'number' | 'date' | 'dropdown' | 'checkbox';

export interface CustomFieldDefinitionDto {
  id: string;
  entityType: CustomFieldEntityType;
  name: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  options?: string[];
  isArchived?: boolean;
}

export async function listCustomFieldDefinitions(
  executor: DbExecutor,
  entityType?: CustomFieldEntityType,
  includeArchived = false
): Promise<CustomFieldDefinitionDto[]> {
  const conditions: string[] = [];
  const params: any[] = [];
  if (!includeArchived) {
    conditions.push('is_archived = 0');
  }
  if (entityType) {
    conditions.push('entity_type = ?');
    params.push(entityType);
  }
  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await queryRows<any>(
    executor,
    `SELECT id, entity_type, field_key, label, field_type, is_required, options_json, is_archived
     FROM custom_field_definitions
     ${whereSql}
     ORDER BY created_at ASC, id ASC`,
    params
  );

  return rows.map((r) => ({
    id: r.id,
    entityType: r.entity_type,
    name: r.field_key,
    label: r.label,
    type: r.field_type,
    required: Boolean(r.is_required),
    options: r.options_json
      ? typeof r.options_json === 'string'
        ? JSON.parse(r.options_json)
        : r.options_json
      : undefined,
    isArchived: Boolean(r.is_archived),
  }));
}

/**
 * Validates and normalizes custom field values for an entity.
 * Preserves 0 and false as valid values!
 */
export function validateCustomFieldValues(
  definitions: CustomFieldDefinitionDto[],
  entityType: CustomFieldEntityType,
  rawValues?: Record<string, any> | null,
  isPartialUpdate = false
): { normalized: Record<string, any>; fieldErrors: Record<string, string> } {
  const activeDefs = definitions.filter((d) => d.entityType === entityType && !d.isArchived);
  const input = { ...(rawValues || {}) };
  const normalized: Record<string, any> = {};
  const fieldErrors: Record<string, string> = {};

  for (const def of activeDefs) {
    let val = input[def.name];

    if (def.type === 'checkbox') {
      if (val === undefined) {
        if (!isPartialUpdate) {
          normalized[def.name] = false;
        }
        continue;
      }
      if (typeof val === 'boolean') {
        normalized[def.name] = val;
      } else if (val === 'true' || val === '1' || val === 1) {
        normalized[def.name] = true;
      } else if (val === 'false' || val === '0' || val === 0) {
        normalized[def.name] = false;
      } else {
        fieldErrors[`customFields.${def.name}`] = `Choose true or false for ${def.label}.`;
      }
      continue;
    }

    const isEmpty =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim().length === 0);

    if (isEmpty) {
      if (def.required && (!isPartialUpdate || def.name in input)) {
        fieldErrors[`customFields.${def.name}`] = `${def.label} is required.`;
      }
      if (!def.required && def.name in input) normalized[def.name] = null;
      continue;
    }

    if (def.type === 'number') {
      const num = typeof val === 'number' ? val : Number(String(val).trim());
      if (!Number.isFinite(num)) {
        fieldErrors[`customFields.${def.name}`] = `Enter a valid number for ${def.label}.`;
      } else {
        normalized[def.name] = num;
      }
    } else if (def.type === 'date') {
      const str = String(val).trim();
      if (!isValidDateKey(str)) {
        fieldErrors[`customFields.${def.name}`] = `Choose a valid date (YYYY-MM-DD) for ${def.label}.`;
      } else {
        normalized[def.name] = str;
      }
    } else if (def.type === 'dropdown') {
      const str = String(val).trim();
      if (!def.options || !def.options.includes(str)) {
        fieldErrors[`customFields.${def.name}`] = `Choose a valid option for ${def.label}.`;
      } else {
        normalized[def.name] = str;
      }
    } else {
      // text
      normalized[def.name] = String(val).trim();
    }
  }

  return { normalized, fieldErrors };
}

/**
 * Syncs validated custom field values into the typed/indexed custom_field_values table.
 */
export async function syncCustomFieldValueRows(
  executor: DbExecutor,
  entityType: CustomFieldEntityType,
  entityId: string,
  definitions: CustomFieldDefinitionDto[],
  normalizedValues: Record<string, any>
): Promise<void> {
  const activeDefs = definitions.filter((d) => d.entityType === entityType);
  for (const def of activeDefs) {
    if (!(def.name in normalizedValues)) continue;
    const val = normalizedValues[def.name];
    let vText: string | null = null;
    let vNum: number | null = null;
    let vDate: string | null = null;
    let vBool: number | null = null;

    if (def.type === 'number' && typeof val === 'number') {
      vNum = val;
    } else if (def.type === 'date' && typeof val === 'string') {
      vDate = val;
    } else if (def.type === 'checkbox' && typeof val === 'boolean') {
      vBool = val ? 1 : 0;
    } else if (val !== null && val !== undefined) {
      vText = String(val);
    }

    await executeSql(
      executor,
      `INSERT INTO custom_field_values
        (id, definition_id, entity_type, entity_id, value_text, value_number, value_date, value_boolean)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        value_text = VALUES(value_text),
        value_number = VALUES(value_number),
        value_date = VALUES(value_date),
        value_boolean = VALUES(value_boolean)`,
      [
        `cfv-${crypto.randomUUID()}`,
        def.id,
        entityType,
        entityId,
        vText,
        vNum,
        vDate,
        vBool,
      ]
    );
  }
}
