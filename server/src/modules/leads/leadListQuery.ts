import { ActorContext, buildOwnerScopeSql } from '../../policies/scopePolicy';
import { AppError } from '../../core/errors';
import { normalizeLeadSource, normalizeBDPhone, isValidBDPhone } from '../../utils/identity';
import { getDhakaPeriodRange, PeriodPreset } from '../../utils/datesAndMoney';

export function leadListQuery(actor: ActorContext, filters: Record<string, unknown>) {
  const search = typeof filters.search === 'string' ? filters.search.trim() : '';
  const status = typeof filters.status === 'string' ? filters.status.trim() : 'All';
  const rawSource = typeof filters.source === 'string' ? filters.source.trim() : 'All';
  const owner = typeof filters.owner === 'string' ? filters.owner.trim() : 'All';
  const tag = typeof filters.tag === 'string' ? filters.tag.trim() : '';
  const includeConverted = filters.includeConverted !== 'false';
  const datePreset = (typeof filters.datePreset === 'string' ? filters.datePreset : 'any') as
    | PeriodPreset
    | 'any';
  const dateFrom = typeof filters.dateFrom === 'string' ? filters.dateFrom.trim() : '';
  const dateTo = typeof filters.dateTo === 'string' ? filters.dateTo.trim() : '';
  const sort = typeof filters.sort === 'string' ? filters.sort : 'newest';

  const whereClauses: string[] = ['l.deleted_at IS NULL'];
  const queryParams: any[] = [];

  if (!includeConverted) {
    whereClauses.push('l.converted_at IS NULL');
  }

  const scope = buildOwnerScopeSql(actor, 'l.owner_id');
  whereClauses.push(scope.sql);
  queryParams.push(...scope.params);

  if (status && status !== 'All') {
    whereClauses.push('l.status = ?');
    queryParams.push(status);
  }

  if (rawSource && rawSource !== 'All') {
    const mappedSource = normalizeLeadSource(rawSource);
    whereClauses.push('l.source = ?');
    queryParams.push(mappedSource || rawSource);
  }

  if (owner && owner !== 'All') {
    whereClauses.push('l.owner_id = ?');
    queryParams.push(owner);
  }

  if (tag) {
    whereClauses.push('JSON_CONTAINS(l.tags_json, JSON_QUOTE(?))');
    queryParams.push(tag);
  }

  if (datePreset && datePreset !== 'any') {
    try {
      const range = getDhakaPeriodRange(datePreset, new Date(), dateFrom, dateTo);
      whereClauses.push('l.created_at >= ? AND l.created_at < ?');
      queryParams.push(range.startUtc, range.endExclusiveUtc);
    } catch (err: any) {
      throw AppError.validation(err.message || 'Invalid date range filter.', {
        dateRange: err.message || 'Invalid date range.',
      });
    }
  }

  if (search) {
    const isPhoneLike = /^[+\d\s().-]+$/.test(search);
    const normPhone = isPhoneLike && isValidBDPhone(search) ? normalizeBDPhone(search) : null;
    const digitsOnly = isPhoneLike ? search.replace(/\D/g, '') : '';

    if (normPhone) {
      whereClauses.push('l.phone = ?');
      queryParams.push(normPhone);
    } else if (digitsOnly.length >= 4) {
      const likePhone = `%${digitsOnly}%`;
      whereClauses.push('l.phone LIKE ?');
      queryParams.push(likePhone);
    } else {
      const likeTerm = `%${search}%`;
      whereClauses.push('(l.name LIKE ? OR l.company LIKE ? OR l.email LIKE ? OR l.phone LIKE ?)');
      queryParams.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }
  }

  // Custom field filters: query params prefixed with cf.<fieldKey> or cf_<fieldKey>
  for (const [qKey, qVal] of Object.entries(filters)) {
    if ((qKey.startsWith('cf.') || qKey.startsWith('cf_')) && typeof qVal === 'string' && qVal.trim() !== '') {
      const fieldKey = qKey.slice(3);
      const trimmedVal = qVal.trim();
      whereClauses.push(`EXISTS (
        SELECT 1 FROM custom_field_values cfv
        INNER JOIN custom_field_definitions cfd ON cfd.id = cfv.definition_id
        WHERE cfv.entity_type = 'lead'
          AND cfv.entity_id = l.id
          AND cfd.field_key = ?
          AND (
            cfv.value_text = ?
            OR cfv.value_number = ?
            OR cfv.value_date = ?
            OR (cfv.value_boolean = 1 AND ? IN ('true', '1'))
            OR (cfv.value_boolean = 0 AND ? IN ('false', '0'))
          )
      )`);
      const numVal = Number.isFinite(Number(trimmedVal)) ? Number(trimmedVal) : null;
      queryParams.push(fieldKey, trimmedVal, numVal, trimmedVal, trimmedVal.toLowerCase(), trimmedVal.toLowerCase());
    }
  }

  let orderBySql = 'l.created_at DESC, l.id ASC';
  if (sort === 'name') orderBySql = 'l.name ASC, l.id ASC';
  else if (sort === 'score') orderBySql = 'l.lead_score DESC, l.id ASC';
  else if (sort === 'budget') orderBySql = 'l.estimated_budget DESC, l.id ASC';

  const whereSql = whereClauses.join(' AND ');
  return { whereSql, orderBySql, queryParams };
}
