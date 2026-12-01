import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../../config/env';
import { executeSql, queryOne, queryRows, withTransaction } from '../../core/database';
import { AppError, sendSuccess } from '../../core/errors';
import {
  checkIdempotency,
  enqueueOutboxEvent,
  saveIdempotency,
  writeAuditLog,
} from '../../core/auditOutbox';
import { rateLimit } from '../../middleware/authMiddleware';
import {
  allocateOrUpdateIdentities,
  checkIdentityCollision,
  isValidBDPhone,
  isValidEmail,
  normalizeBDPhone,
  normalizeEmail,
} from '../../utils/identity';
import { normalizeDecimalString } from '../../utils/datesAndMoney';

export const websiteLeadsRouter = Router();

/**
 * Automatic Website Lead Capture Endpoint (POST /api/v1/website-leads)
 * - Supports server-to-server authenticated webhook (X-Webhook-Secret) or narrow public submission with bot & rate protections.
 * - Rejects/ignores any client-supplied role, ownerId, status, actorId, or admin flags.
 * - Assigns to the next active salesperson in the configured team via a concurrency-safe round-robin cursor.
 * - Enforces idempotency and non-enumerating public duplicate responses.
 */
websiteLeadsRouter.post(
  '/website-leads',
  rateLimit({ bucket: 'website_lead_capture', maxRequests: 30, windowMs: 60_000 }),
  async (req, res, next) => {
    try {
      const body = req.body || {};

      // Honeypot check for public form bot mitigation
      if (body._gotcha || body.website_url_honeypot) {
        return sendSuccess(res, { accepted: true, status: 'received' }, {}, 201);
      }

      // If X-Webhook-Secret header is provided, verify it matches env.WEBSITE_LEAD_WEBHOOK_SECRET
      const suppliedSecret = req.header('x-webhook-secret');
      if (suppliedSecret !== undefined && (!env.WEBSITE_LEAD_WEBHOOK_SECRET || suppliedSecret !== env.WEBSITE_LEAD_WEBHOOK_SECRET)) {
        throw AppError.unauthenticated('Invalid website webhook secret.');
      }

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const company = typeof body.company === 'string' ? body.company.trim() : '';
      const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
      const designation = typeof body.designation === 'string' ? body.designation.trim() : null;
      const notes = typeof body.notes === 'string' ? body.notes.trim() : typeof body.message === 'string' ? body.message.trim() : null;

      const fieldErrors: Record<string, string> = {};
      if (!name) fieldErrors.name = 'Full name is required.';
      if (!company) fieldErrors.company = 'Company name is required.';
      if (!isValidBDPhone(rawPhone)) {
        fieldErrors.phone = 'Enter a valid Bangladesh phone number (+880).';
      }
      if (rawEmail && !isValidEmail(rawEmail)) {
        fieldErrors.email = 'Enter a valid email address.';
      }
      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Please check your contact form details.', fieldErrors);
      }

      let budgetDec: string | null = null;
      if (body.estimatedBudget !== undefined && body.estimatedBudget !== null && body.estimatedBudget !== '') {
        try {
          budgetDec = normalizeDecimalString(body.estimatedBudget);
          if (budgetDec.startsWith('-')) budgetDec = '0.00';
        } catch {
          budgetDec = '0.00';
        }
      }

      const idempotencyKey =
        req.header('idempotency-key') ||
        (typeof body.idempotencyKey === 'string' ? body.idempotencyKey : null);

      const normPhone = normalizeBDPhone(rawPhone);
      const normEmail = normalizeEmail(rawEmail);

      const result = await withTransaction(async (conn) => {
        const idem = await checkIdempotency(conn, {
          actorId: 'website_capture',
          operation: 'website_lead_submit',
          idempotencyKey,
          requestPayload: { name, company, normPhone, normEmail },
        });
        if (idem.hit) {
          return { ...idem.body, idempotentReplay: true };
        }

        // Check duplicate identity without disclosing any customer or owner details
        const collision = await checkIdentityCollision(conn, {
          phone: normPhone,
          email: normEmail,
          forUpdate: true,
        });

        if (collision) {
          // Public response strictly omits customer name, company, owner name, and record ID!
          return { accepted: true, status: 'received', duplicate: true };
        }

        // Concurrency-safe round-robin salesperson selection within configured team
        const teamRow = await queryOne<any>(
          conn,
          `SELECT id, name, round_robin_cursor
           FROM teams
           WHERE id = ?
           FOR UPDATE`,
          [env.WEBSITE_LEAD_DEFAULT_TEAM_ID]
        );

        const activeReps = await queryRows<any>(
          conn,
          `SELECT id, name
           FROM users
           WHERE status = 'active' AND role IN ('executive', 'manager')
             AND (? IS NULL OR team_id = ?)
           ORDER BY FIELD(role, 'executive', 'manager'), id ASC`,
          [teamRow?.id || null, teamRow?.id || null]
        );

        let assignedOwner = activeReps[0];
        if (!assignedOwner) {
          assignedOwner = await queryOne<any>(
            conn,
            `SELECT id, name FROM users WHERE status = 'active' ORDER BY id ASC LIMIT 1`
          );
        }
        if (!assignedOwner) {
          throw new AppError({
            statusCode: 500,
            code: 'INTERNAL_ERROR',
            message: 'No active salesperson available for website lead assignment.',
          });
        }

        if (teamRow && activeReps.length > 0) {
          const cursor = Number(teamRow.round_robin_cursor || 0);
          assignedOwner = activeReps[cursor % activeReps.length];
          await executeSql(
            conn,
            `UPDATE teams SET round_robin_cursor = ? WHERE id = ?`,
            [(cursor + 1) % activeReps.length, teamRow.id]
          );
        }

        const leadId = `lead-${crypto.randomUUID()}`;
        const personId = await allocateOrUpdateIdentities(conn, {
          primaryName: name,
          phone: normPhone,
          email: normEmail,
          activeLeadId: leadId,
        });

        await executeSql(
          conn,
          `INSERT INTO leads
            (id, canonical_person_id, name, company, designation, phone, email,
             source, status, lead_score, estimated_budget, owner_id, tags_json, notes,
             custom_fields_json, last_contacted_at, last_activity_at, version)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Website', 'New', 82, ?, ?, ?, ?, '{}', NULL, NOW(3), 1)`,
          [
            leadId,
            personId,
            name,
            company,
            designation,
            normPhone,
            normEmail,
            budgetDec,
            assignedOwner.id,
            JSON.stringify(['Website Form']),
            notes,
          ]
        );

        await executeSql(
          conn,
          `INSERT INTO activities
            (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, lead_id, timestamp)
           VALUES (?, 'lead_created', 'Lead created from Website', ?, NULL, 'Website Contact Form', 'lead', ?, ?, ?, NOW(3))`,
          [
            `act-${crypto.randomUUID()}`,
            `Automatic website inquiry captured and assigned to ${assignedOwner.name}.`,
            leadId,
            name,
            leadId,
          ]
        );

        await writeAuditLog(conn, {
          actorId: null,
          actorName: 'Website Contact Form',
          entityType: 'Lead',
          entityId: leadId,
          entityTitle: `${name} (${company})`,
          action: 'create',
          newValue: `Assigned to ${assignedOwner.name} via round-robin`,
          requestId: req.requestId,
        });

        await enqueueOutboxEvent(conn, 'LEAD_ASSIGNED', {
          recipientId: assignedOwner.id,
          actorId: 'system',
          actorName: 'Website Contact Form',
          leadId,
          leadName: name,
          company,
        });

        const payload = {
          accepted: true,
          leadId,
          source: 'Website',
          status: 'New',
        };

        await saveIdempotency(conn, {
          actorId: 'website_capture',
          operation: 'website_lead_submit',
          idempotencyKey,
          requestHash: idem.requestHash,
          responseStatus: 201,
          responseBody: payload,
        });

        return payload;
      });

      if (!suppliedSecret) return sendSuccess(res, { accepted: true, status: 'received' }, {}, 201);
      if (result?.duplicate || result?.status === 'received') {
        return sendSuccess(res, result, {}, 200);
      }
      return sendSuccess(res, result, {}, 201);
    } catch (err) {
      if (!req.header('x-webhook-secret') && err instanceof AppError &&
          ['DUPLICATE_IDENTITY','AMBIGUOUS_IDENTITY'].includes(err.code)) {
        return sendSuccess(res, { accepted: true, status: 'received' }, {}, 201);
      }
      next(err);
    }
  }
);
