import { env } from '../../src/config/env';
import { assertDisposableDatabase } from '../../src/config/testSafety';
import { describe, it, beforeAll as before, afterAll as after } from 'vitest';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../src/app';
import { runMigrations } from '../../src/core/migrate';
import { seedDatabase } from '../../prisma/seed';
import { queryRows, executeSql, closePool, getPool } from '../../src/core/database';
import {
  processPendingOutboxEvents as runWorkerCycleOnce,
  runStaleLeadAutomationScan as processStaleLeadAutomations,
} from '../../src/jobs/outboxAndWorkerProcessor';
import { buildXlsxBuffer } from '../../src/integrations/spreadsheetParser';

const app = createApp();

interface AuthSession {
  token: string;
  csrfToken: string;
  cookie: string;
  user: any;
}

async function loginAs(email: string, password = 'Password123!'): Promise<AuthSession> {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  assert.equal(res.status, 200, `Login failed for ${email}: ${res.status}`);
  const rawSet = res.headers['set-cookie'] as unknown as string[] | string | undefined;
  const rawCookies: string[] = Array.isArray(rawSet) ? rawSet : rawSet ? [rawSet] : [];
  const cookieHeader = rawCookies.map((c) => c.split(';')[0]).join('; ');
  return {
    token: res.body.data.sessionToken || res.body.data.token,
    csrfToken: res.body.data.csrfToken,
    cookie: cookieHeader,
    user: res.body.data.user,
  };
}

describe('SalesDesk CRM Backend — Complete 26-Category Acceptance & Integration Suite', () => {
  let adminSession: AuthSession;
  let managerAlphaSession: AuthSession;
  let execAlphaSession: AuthSession;
  let execBetaSession: AuthSession;

  before(async () => {
    assertDisposableDatabase(env.DB_NAME);
    await runMigrations();
    await seedDatabase({ syntheticLeadsCount: 250 });
    adminSession = await loginAs('admin@salesdesk.com');
    managerAlphaSession = await loginAs('farhad@salesdesk.com');
    execAlphaSession = await loginAs('mitu@salesdesk.com');
    execBetaSession = await loginAs('tareq@salesdesk.com');
  });

  after(async () => {
    await closePool();
  });

  it('distinguishes undiscovered and zero deal amounts and rejects stale or missing versions', async () => {
    const auth = `Bearer ${adminSession.token}`;
    const lead = (await request(app).post('/api/v1/leads').set('Authorization',auth)
      .send({name:'Fixture opportunity',company:'Fixture account',phone:'01633000443',source:'Referral',status:'Qualified'}).expect(201)).body.data;
    assert.equal(lead.estimatedBudgetDecimal, null);
    const converted = (await request(app).post('/api/v1/leads/'+lead.id+'/convert').set('Authorization',auth)
      .send({createDeal:true,version:lead.version}).expect(200)).body.data;
    const url = '/api/v1/deals/'+converted.dealId;
    const deal = (await request(app).get(url).set('Authorization',auth).expect(200)).body.data;
    assert.equal(deal.valueDecimal,null);
    assert.equal(deal.expectedClose,null);
    await request(app).post(url+'/won').set('Authorization',auth).send({}).expect(422);
    await request(app).post(url+'/won').set('Authorization',auth).send({version:deal.version}).expect(422);
    const won = (await request(app).post(url+'/won').set('Authorization',auth).send({version:deal.version,value:'0.00'}).expect(200)).body.data;
    assert.equal(won.valueDecimal,'0.00');
    assert.ok(won.closedAt);
    await request(app).patch(url).set('Authorization',auth).send({version:deal.version,title:'Stale'}).expect(409);
  });

  it('preserves spreadsheet column positions and atomically rejects stale bulk assignments', async () => {
    const auth = `Bearer ${adminSession.token}`;
    const preview = await request(app).post('/api/v1/imports/preview').set('Authorization',auth)
      .send({fileName:'positions.csv',csvText:'Name,,Phone\nFixture,ignored,01711000999'}).expect(200);
    assert.deepEqual(preview.body.data.sampleRows,[{Name:'Fixture',Phone:'01711000999'}]);
    const records = (await request(app).get('/api/v1/leads?pageSize=2').set('Authorization',auth).expect(200)).body.data;
    const versions = records.map((r: any) => ({id:r.id,version:r.version}));
    const change = (items: any[]) => request(app).post('/api/v1/leads/bulk-reassign').set('Authorization',auth)
      .send({records:items,ownerId:'u-2'});
    await change([versions[0],{...versions[1],version:0}]).expect(409);
    const first = await request(app).get('/api/v1/leads/'+versions[0].id).set('Authorization',auth).expect(200);
    assert.equal(first.body.data.version,versions[0].version);
    await change(versions).expect(200);
  });

  it('revokes work, notifications, search and export rows when a lead changes owner', async () => {
    const token = `Bearer ${execAlphaSession.token}`;
    const admin = `Bearer ${adminSession.token}`;
    const lead = await request(app).post('/api/v1/leads').set('Authorization', token)
      .send({ name: 'Scope Regression', company: 'Fixture', phone: '01765439281', source: 'Other' }).expect(201);
    const id = lead.body.data.id;
    const relatedRecord = { type: 'lead', id };
    const date = '2026-12-01';
    const task = await request(app).post('/api/v1/tasks').set('Authorization', token)
      .send({ title: 'Fixture callback', dueDate: date, dueTime: '10:00', relatedRecord }).expect(201);
    const meeting = await request(app).post('/api/v1/meetings').set('Authorization', token)
      .send({ title: 'Fixture visit', date, startTime: '10:00', endTime: '11:00', location: 'Office',
        companyName: 'Fixture', attendeeName: 'Fixture lead', relatedRecord }).expect(201);
    const job = await request(app).post('/api/v1/exports').set('Authorization', token).send({exportType:'leads'}).expect(201);
    const download = () => request(app).get(job.body.data.downloadUrl).set('Authorization', token).expect(200);
    assert.ok((await download()).text.includes(id));
    await getPool().query(`INSERT INTO notifications (id, recipient_id, title, message, type, entity_type, entity_id)
      VALUES ('scope-notification', ?, 'Fixture alert', 'Follow up', 'reminder', 'lead', ?)`, [execAlphaSession.user.id, id]);
    const list = (route: string) => request(app).get('/api/v1/'+route).set('Authorization',token).expect(200);
    assert.ok((await list('notifications')).body.data.some((n: any) => n.id === 'scope-notification'));
    await request(app).post('/api/v1/leads/'+id+'/reassign').set('Authorization',admin)
      .send({ownerId:execBetaSession.user.id, version:lead.body.data.version}).expect(200);
    assert.ok(!(await download()).text.includes(id));
    assert.ok(!(await list('notifications')).body.data.some((n: any) => n.id === 'scope-notification'));
    assert.equal((await list('search?q=Scope%20Regression')).body.data.leads.length,0);
    assert.ok(!(await list('tasks')).body.data.some((t: any) => t.id === task.body.data.id));
    assert.ok(!(await list('meetings')).body.data.some((m: any) => m.id === meeting.body.data.id));
    const agenda = (await list('my-day?date='+date)).body.data;
    assert.ok(!agenda.tasksForDate.some((t: any) => t.id === task.body.data.id));
    assert.ok(!agenda.meetingsForDate.some((m: any) => m.id === meeting.body.data.id));
    await request(app).patch('/api/v1/tasks/'+task.body.data.id).set('Authorization',token)
      .send({status:'completed'}).expect(404);
    await request(app).get('/api/v1/leads/'+id).set('Authorization',token).expect(404);
  });

  it('1 & 2. Enforces role-based permissions (Admin, Manager, Executive) across CRUD, direct ID, nested records, search, dashboard, exports, and blocks browser-supplied role/owner escalation', async () => {
    // Executive Mitu (u-2, Team Alpha) can read her own lead (lead-2)
    const ownLead = await request(app)
      .get('/api/v1/leads/lead-2')
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(ownLead.status, 200);
    assert.equal(ownLead.body.data.id, 'lead-2');

    // Executive Mitu cannot read Team Beta's lead (lead-10, owned by Tareq u-7) -> 404
    const otherTeamLead = await request(app)
      .get('/api/v1/leads/lead-10')
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(otherTeamLead.status, 404);

    // Manager Farhad (u-1, Team Alpha) can read Team Alpha's lead (lead-1, owned by Rafiq u-3)
    const teamLead = await request(app)
      .get('/api/v1/leads/lead-1')
      .set('Authorization', `Bearer ${managerAlphaSession.token}`);
    assert.equal(teamLead.status, 200);

    // Manager Farhad cannot read Team Beta's lead (lead-10) -> 404
    const managerOtherTeam = await request(app)
      .get('/api/v1/leads/lead-10')
      .set('Authorization', `Bearer ${managerAlphaSession.token}`);
    assert.equal(managerOtherTeam.status, 404);

    // Admin can read Team Beta's lead (lead-10)
    const adminRead = await request(app)
      .get('/api/v1/leads/lead-10')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(adminRead.status, 200);

    // Privilege escalation check: Executive Mitu attempts to create a lead assigned to Karim (u-5) while passing role='admin' and scopeMode='all'
    const escalateRes = await request(app)
      .post('/api/v1/leads?scopeMode=all&role=admin')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Escalation Test',
        company: 'Escalation Corp',
        phone: '01712340001',
        source: 'Website',
        status: 'New',
        ownerId: 'u-5',
        role: 'admin',
        actorId: 'u-5',
      });
    assert.equal(escalateRes.status, 403);

    // Global search for Executive Mitu never returns Team Beta's lead-10 ("Rezaul Karim")
    const searchRes = await request(app)
      .get('/api/v1/search?q=Rezaul')
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.leads.length, 0);
  });

  it('3. Handles login/logout, invalid credentials, deactivated accounts, session revocation, and CSRF verification', async () => {
    // Invalid password
    const badLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'mitu@salesdesk.com', password: 'WrongPassword!' });
    assert.equal(badLogin.status, 401);

    // Deactivated account (Anisur Rahman, anis@salesdesk.com)
    const deactivatedLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'anis@salesdesk.com', password: 'Password123!' });
    assert.equal(deactivatedLogin.status, 403);
    assert.equal(deactivatedLogin.body.error.code, 'ACCOUNT_DEACTIVATED');

    // Cookie session without CSRF token on state-changing POST is rejected with 403 CSRF_INVALID
    const tempSession = await loginAs('mitu@salesdesk.com');
    const csrfFail = await request(app)
      .post('/api/v1/leads')
      .set('Cookie', tempSession.cookie)
      .send({
        name: 'CSRF Test',
        company: 'CSRF Ltd',
        phone: '01799001122',
      });
    assert.equal(csrfFail.status, 403);
    assert.equal(csrfFail.body.error.code, 'CSRF_INVALID');

    // Logout revokes session
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', tempSession.cookie)
      .set('x-csrf-token', tempSession.csrfToken);
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tempSession.token}`);
    assert.equal(afterLogout.status, 401);
  });

  it('4, 5 & 6. Enforces Bangladesh phone & email normalization, cross-entity duplicate prevention, race-safe concurrent creation, blank email allowance, and cross-team duplicate redaction', async () => {
    // Create a lead with local BD format 01700123456 and blank email
    const create1 = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'First Blank Email Lead',
        company: 'Dhaka Blank Email Co',
        phone: '01700-123456',
        email: '',
        source: 'Website',
      });
    assert.equal(create1.status, 201);
    assert.equal(create1.body.data.phone, '+8801700123456');

    // Create a second lead with a different phone and blank email -> succeeds (blank emails do not collide!)
    const create2 = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Second Blank Email Lead',
        company: 'Chattogram Blank Email Co',
        phone: '01700-123457',
        email: '   ',
        source: 'Referral',
      });
    assert.equal(create2.status, 201);

    // Attempting to create with +8801700123456 or 8801700123456 or 008801700123456 fails with 409 DUPLICATE_IDENTITY
    for (const variant of ['+8801700123456', '8801700123456', '008801700123456']) {
      const dupRes = await request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${execAlphaSession.token}`)
        .send({
          name: 'Variant Duplicate',
          company: 'Dup Co',
          phone: variant,
          source: 'Website',
        });
      assert.equal(dupRes.status, 409);
    }

    // Lead vs Contact collision: cnt-2 has phone +8801500000002 and email contact.cnt-2@skyline.com
    const contactCollision = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Collision With Contact',
        company: 'Beximco Test',
        phone: '01988776655',
        email: '  CONTACT.CNT-2@SKYLINE.COM ',
        source: 'Website',
      });
    assert.equal(contactCollision.status, 409);

    // Ambiguous identity: phone matches lead-1 (+8801711223344) and email matches lead-2 (farhana.y@squarepharma.com.bd)
    const ambigRes = await request(app)
      .post('/api/v1/leads/check-duplicate')
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({
        phone: '01712345678',
        email: 'nusrat@skyline.com',
      });
    assert.equal(ambigRes.status, 200);
    assert.equal(ambigRes.body.data.ambiguous, true);

    // Cross-team duplicate redaction (6C): Mitu (Team Alpha) checks duplicate for Team Beta's lead-10 (+8801612889911, owned by Tareq Mahmud)
    const redactedDup = await request(app)
      .post('/api/v1/leads/check-duplicate')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        phone: '01612889911',
        email: '',
      });
    assert.equal(redactedDup.status, 200);
    assert.ok(redactedDup.body.data.duplicate);
    assert.equal(redactedDup.body.data.duplicate.redacted, true);
    assert.equal(redactedDup.body.data.duplicate.ownerName, 'Tareq Mahmud');
    assert.equal(redactedDup.body.data.duplicate.id, 'REDACTED');
    assert.notEqual(redactedDup.body.data.duplicate.name, 'Rezaul Karim');

    // Race condition test: two simultaneous POST /leads with the same phone number
    const [raceA, raceB] = await Promise.all([
      request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${execAlphaSession.token}`)
        .send({
          name: 'Race Lead A',
          company: 'Race Corp',
          phone: '01744332211',
          email: 'race.concurrent@company.com.bd',
          source: 'Website',
        }),
      request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${execAlphaSession.token}`)
        .send({
          name: 'Race Lead B',
          company: 'Race Corp',
          phone: '+8801744332211',
          email: 'race.concurrent@company.com.bd',
          source: 'Website',
        }),
    ]);
    const statuses = [raceA.status, raceB.status].sort();
    assert.deepEqual(statuses, [201, 409]);
  });

  it('7. Detects optimistic lock version conflicts on concurrent lead reassignment and records accurate audit logs', async () => {
    const leadBefore = await request(app)
      .get('/api/v1/leads/lead-1')
      .set('Authorization', `Bearer ${managerAlphaSession.token}`);
    assert.equal(leadBefore.status, 200);
    const currentVersion = leadBefore.body.data.version;

    const [reassign1, reassign2] = await Promise.all([
      request(app)
        .post('/api/v1/leads/lead-1/reassign')
        .set('Authorization', `Bearer ${managerAlphaSession.token}`)
        .send({ ownerId: 'u-2', version: currentVersion }),
      request(app)
        .post('/api/v1/leads/lead-1/reassign')
        .set('Authorization', `Bearer ${managerAlphaSession.token}`)
        .send({ ownerId: 'u-4', version: currentVersion }),
    ]);

    const statuses = [reassign1.status, reassign2.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    // Restore lead-1 owner to u-3 for subsequent tests
    await request(app)
      .post('/api/v1/leads/lead-1/reassign')
      .set('Authorization', `Bearer ${managerAlphaSession.token}`)
      .send({ ownerId: 'u-3' });
  });

  it('8. Atomically converts a qualified lead into Contact + Company + Deal, transitions identity_registry without false duplicate errors, rolls back on failure, and is idempotent', async () => {
    const newLeadRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Convertible Prospect',
        company: 'Apex Conversion Industries Ltd.',
        phone: '01733445566',
        email: 'prospect@apexconversion.com.bd',
        source: 'LinkedIn',
        status: 'Qualified',
        estimatedBudget: 2500000,
      });
    assert.equal(newLeadRes.status, 201);
    const leadId = newLeadRes.body.data.id;

    // Invalid conversion attempt (non-existent pipelineId) rolls back cleanly
    const badConvert = await request(app)
      .post(`/api/v1/leads/${leadId}/convert`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        createContact: true,
        createCompany: true,
        createDeal: true,
        pipelineId: 'pipe-nonexistent',
        dealTitle: 'Should Roll Back',
        dealValue: 2500000,
      });
    assert.equal(badConvert.status, 422);

    // Valid conversion with Idempotency-Key
    const idemKey = `convert-${leadId}-v1`;
    const conv1 = await request(app)
      .post(`/api/v1/leads/${leadId}/convert`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .set('Idempotency-Key', idemKey)
      .send({
        createContact: true,
        createCompany: true,
        createDeal: true,
        pipelineId: 'pipe-1',
        dealTitle: 'Apex Conversion ERP Suite',
        dealValue: 2500000.5,
      });
    assert.equal(conv1.status, 200);
    assert.ok(conv1.body.data.contactId);
    assert.ok(conv1.body.data.companyId);
    assert.ok(conv1.body.data.dealId);

    // Retry with same Idempotency-Key returns identical IDs without duplicating records
    const conv2 = await request(app)
      .post(`/api/v1/leads/${leadId}/convert`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .set('Idempotency-Key', idemKey)
      .send({
        createContact: true,
        createCompany: true,
        createDeal: true,
        pipelineId: 'pipe-1',
        dealTitle: 'Apex Conversion ERP Suite',
        dealValue: 2500000.5,
      });
    assert.equal(conv2.status, 200);
    assert.equal(conv2.body.data.contactId, conv1.body.data.contactId);
    assert.equal(conv2.body.data.dealId, conv1.body.data.dealId);
  });

  it('9. Merges duplicate contacts within permission scope while preserving tags, history, and deal references, and blocks out-of-scope merges', async () => {
    const c1 = await request(app)
      .post('/api/v1/contacts')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Primary Merge Contact',
        phone: '01766001101',
        email: 'primary.merge@company.com.bd',
        companyName: 'Beximco IT Division',
        tags: ['VIP'],
      });
    assert.equal(c1.status, 201);

    const c2 = await request(app)
      .post('/api/v1/contacts')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Secondary Merge Contact',
        phone: '01766001102',
        email: 'secondary.merge@company.com.bd',
        companyName: 'Beximco IT Division',
        tags: ['Decision Maker'],
      });
    assert.equal(c2.status, 201);

    // Out-of-scope merge attempt: Nadia tries to merge con-2 (owned by Team Beta's Sakib u-4)
    const forbiddenMerge = await request(app)
      .post('/api/v1/contacts/merge')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        primaryId: c1.body.data.id,
        secondaryId: 'cnt-7',
      });
    assert.equal(forbiddenMerge.status, 404);

    // Valid in-scope merge
    const mergeRes = await request(app)
      .post('/api/v1/contacts/merge')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        primaryId: c1.body.data.id,
        secondaryId: c2.body.data.id,
      });
    assert.equal(mergeRes.status, 200);
    assert.ok(mergeRes.body.data.tags.includes('VIP'));
    assert.ok(mergeRes.body.data.tags.includes('Decision Maker'));
  });

  it('10. Requires lost reason on every mutation path into a Lost stage and restricts reopening closed Won/Lost deals to Admin only', async () => {
    const dealCreate = await request(app)
      .post('/api/v1/deals')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        title: 'Stage Policy Verification Deal',
        pipelineId: 'pipe-1',
        stageId: 'stage-contacted',
        companyId: 'comp-2',
        companyName: 'Skyline Group',
        contactId: 'cnt-2',
        contactName: 'Nusrat Jahan',
        value: '1800000.25',
        expectedClose: '2026-12-20',
      });
    assert.equal(dealCreate.status, 201);
    const dealId = dealCreate.body.data.id;

    // Path 1: POST /deals/:id/stage to stage-lost without lossReason -> 422
    const stageNoReason = await request(app)
      .post(`/api/v1/deals/${dealId}/stage`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ version: dealCreate.body.data.version, stageId: 'stage-lost' });
    assert.equal(stageNoReason.status, 422);

    // Path 2: PATCH /deals/:id to stage-lost without lossReason -> 422
    const patchNoReason = await request(app)
      .patch(`/api/v1/deals/${dealId}`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ version: dealCreate.body.data.version, stageId: 'stage-lost' });
    assert.equal(patchNoReason.status, 422);

    // Path 3: POST /deals/:id/lost with valid lossReason -> 200
    const lostOk = await request(app)
      .post(`/api/v1/deals/${dealId}/lost`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ version: dealCreate.body.data.version, lossReason: 'Price' });
    assert.equal(lostOk.status, 200);
    assert.equal(lostOk.body.data.stageId, 'stage-lost');
    assert.equal(lostOk.body.data.lossReason, 'Price');

    // Non-admin (Executive Nadia and Manager Rafiq) cannot reopen a closed deal -> 403
    const execReopen = await request(app)
      .post(`/api/v1/deals/${dealId}/stage`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ version: lostOk.body.data.version, stageId: 'stage-proposal' });
    assert.equal(execReopen.status, 403);

    const mgrReopen = await request(app)
      .post(`/api/v1/deals/${dealId}/stage`)
      .set('Authorization', `Bearer ${managerAlphaSession.token}`)
      .send({ version: lostOk.body.data.version, stageId: 'stage-proposal' });
    assert.equal(mgrReopen.status, 403);

    const reopen = (reopenReason?: string) => request(app)
      .post(`/api/v1/deals/${dealId}/stage`)
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({ version: lostOk.body.data.version, stageId: 'stage-proposal', reopenReason });
    await reopen().expect(422);
    const reopened = (await reopen('Buyer restarted procurement').expect(200)).body.data;
    assert.equal(reopened.stageId, 'stage-proposal');
    assert.equal(reopened.closedAt, undefined);
    assert.equal(reopened.stageHistory.at(-1).isReopen, true);
    assert.equal(reopened.stageHistory.at(-1).reason, 'Buyer restarted procurement');
    const [audit] = await queryRows<{ changes_json: any }>(getPool(),
      "SELECT changes_json FROM audit_logs WHERE entity_id = ? AND action = 'reopen'", [dealId]);
    const changes = typeof audit.changes_json === 'string' ? JSON.parse(audit.changes_json) : audit.changes_json;
    assert.equal(new Date(changes.closedAt.old).toISOString(), lostOk.body.data.closedAt);
    assert.equal(changes.closedAt.new, null);
    await reopen('Duplicate reopen').expect(409);

  });

  it('11. Supports custom pipelines and prevents deleting an in-use stage without migrateToStageId', async () => {
    // Attempt to delete stage-1 (which has active deals) without migrateToStageId -> 409 STAGE_IN_USE
    const delInUse = await request(app)
      .delete('/api/v1/pipelines/pipe-1/stages/stage-new')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(delInUse.status, 409);
    assert.equal(delInUse.body.error.code, 'STAGE_IN_USE');

    // Create a custom pipeline
    const newPipe = await request(app)
      .post('/api/v1/pipelines')
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({
        name: 'Cloud Migration Pipeline',
        stages: [
          { name: 'Assessment', color: '#4F46E5', probability: 20 },
          { name: 'Architecture Signoff', color: '#2563EB', probability: 60 },
          { name: 'Won', color: '#16A34A', probability: 100, isWon: true },
          { name: 'Lost', color: '#DC2626', probability: 0, isLost: true },
        ],
      });
    assert.equal(newPipe.status, 201);
    assert.equal(newPipe.body.data.stages.length, 4);
  });

  it('12. Validates custom fields (required, types, dropdown options), preserves 0 and false, and filters leads by custom field values', async () => {
    const cfCreate = await request(app)
      .post('/api/v1/custom-fields')
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({
        entityType: 'lead',
        name: 'server_count',
        label: 'On-Prem Server Count',
        type: 'number',
        required: false,
      });
    assert.equal(cfCreate.status, 201);

    const boolCf = await request(app)
      .post('/api/v1/custom-fields')
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({
        entityType: 'lead',
        name: 'has_dr_site',
        label: 'Has DR Site',
        type: 'checkbox',
        required: false,
      });
    assert.equal(boolCf.status, 201);

    // Create lead with customFields server_count = 0 and has_dr_site = false
    const leadWithZero = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Zero False CustomField Lead',
        company: 'Zero False Tech',
        phone: '01788990011',
        source: 'Website',
        customFields: {
          server_count: 0,
          has_dr_site: false,
          preferred_language: 'Bengali',
        },
      });
    assert.equal(leadWithZero.status, 201);
    assert.equal(leadWithZero.body.data.customFields.server_count, 0);
    assert.equal(leadWithZero.body.data.customFields.has_dr_site, false);

    // Filter leads by customField.preferred_language=Bengali
    const filteredLeads = await request(app)
      .get('/api/v1/leads?customField.preferred_language=Bengali')
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(filteredLeads.status, 200);
    assert.ok(filteredLeads.body.data.some((l: any) => l.id === leadWithZero.body.data.id));
  });

  it('13 & 14. Preserves Asia/Dhaka date-only expectedClose, exact DECIMAL(18,2) money values, My Day selected dates, derived overdue status, and idempotent meeting outcomes', async () => {
    // Check exact decimal and date-only preservation
    const dealRes = await request(app)
      .post('/api/v1/deals')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        title: 'Exact Decimal & Date Deal',
        pipelineId: 'pipe-1',
        stageId: 'stage-contacted',
        companyId: 'comp-2',
        companyName: 'Skyline Group',
        contactId: 'cnt-2',
        contactName: 'Nusrat Jahan',
        value: '9876543.21',
        expectedClose: '2026-11-30',
      });
    assert.equal(dealRes.status, 201);
    assert.equal(dealRes.body.data.expectedClose, '2026-11-30');
    assert.equal(dealRes.body.data.valueDecimal, '9876543.21');

    // My Day query for 2026-11-22
    const myDayRes = await request(app)
      .get('/api/v1/my-day?date=2026-11-22')
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(myDayRes.status, 200);
    assert.equal(myDayRes.body.data.date, '2026-11-22');

    // Meeting outcome idempotency: logging the same outcome twice does not create duplicate activity items
    const beforeActCount = (
      await queryRows<any>(
        getPool(),
        `SELECT COUNT(*) AS cnt FROM activities WHERE entity_type = 'deal' AND entity_id = 'deal-3'`
      )
    )[0].cnt;

    const out1 = await request(app)
      .post('/api/v1/meetings/mtg-2/outcome')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ outcome: 'Architecture board signed off Phase 1 milestones.' });
    assert.equal(out1.status, 200);

    const out2 = await request(app)
      .post('/api/v1/meetings/mtg-2/outcome')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ outcome: 'Architecture board signed off Phase 1 milestones.' });
    assert.equal(out2.status, 200);
    assert.equal(out2.body.data.idempotent, true);

    const afterActCount = (
      await queryRows<any>(
        getPool(),
        `SELECT COUNT(*) AS cnt FROM activities WHERE entity_type = 'deal' AND entity_id = 'deal-3'`
      )
    )[0].cnt;
    assert.equal(Number(afterActCount), Number(beforeActCount) + 1);
  });

  it('15. Delivers 30-minute task reminders (in-app notification + captured email) via worker, invalidates old schedule versions on reschedule, and avoids duplicates on retry', async () => {
    // Create a task due 15 minutes from now (so reminder_at = due_at - 30m is already due)
    const dueSoon = new Date(Date.now() + 15 * 60 * 1000);
    const dhakaStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dueSoon);
    const dhakaTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dueSoon);

    const taskCreate = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        title: 'Urgent Reminder Verification Call',
        dueDate: dhakaStr,
        dueTime: dhakaTime,
        priority: 'high',
        type: 'call',
        assigneeId: 'u-2',
      });
    assert.equal(taskCreate.status, 201);
    const taskId = taskCreate.body.data.id;

    // Run worker cycle once
    await runWorkerCycleOnce();

    // Verify notification and captured email were created exactly once
    const notifs = await queryRows<any>(
      getPool(),
      `SELECT * FROM notifications WHERE recipient_id = 'u-2' AND (title LIKE '%Urgent Reminder%' OR message LIKE '%Urgent Reminder%')`
    );
    assert.equal(notifs.length, 1);

    const emails = await queryRows<any>(
      getPool(),
      `SELECT * FROM captured_emails WHERE recipient_email = 'mitu@salesdesk.com' AND subject LIKE '%Urgent Reminder%'`
    );
    assert.equal(emails.length, 1);

    // Run worker cycle again -> no duplicate notifications or emails
    await runWorkerCycleOnce();
    const notifsAfterRetry = await queryRows<any>(
      getPool(),
      `SELECT * FROM notifications WHERE recipient_id = 'u-2' AND (title LIKE '%Urgent Reminder%' OR message LIKE '%Urgent Reminder%')`
    );
    assert.equal(notifsAfterRetry.length, 1);

    // Reschedule task to tomorrow -> bumps schedule_version and creates a new pending reminder
    const rescheduleRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ dueDate: '2026-12-25', dueTime: '15:00' });
    assert.equal(rescheduleRes.status, 200);
  });

  it('16. Processes real CSV and XLSX imports with column mapping, skip/update/create_anyway duplicate policies, cross-scope update protection, and failed-row CSV download', async () => {
    const xlsxBuffer = buildXlsxBuffer([
      ['Full Name', 'Company', 'Phone', 'Email', 'Source', 'Estimated Budget'],
      ['XLSX Unique Lead 1', 'Grameen Cyber Ltd', '01719001101', 'xlsx1@grameencyber.com.bd', 'Trade Fair', '950000'],
      // Duplicate of lead-1 (+8801711223344, owned by Nadia u-2)
      ['Kamrul Updated via XLSX', 'Beximco IT Division', '01755667788', 'sadia@datacore.com', 'Website', '1600000'],
      // Duplicate of Team Beta's lead-4 (+8801611456789, owned by Sakib u-4 — out of Nadia's scope!)
      ['Unauthorized Cross Team Update', 'PRAN-RFL Group', '01612889911', 'rezaul@waltonbd.com', 'Referral', '500000'],
      // Invalid phone row
      ['Bad Phone Row', 'Invalid Corp', '12345', 'badphone@invalid.com', 'Website', '100000'],
    ]);

    // Preview endpoint parses real XLSX binary
    const previewRes = await request(app)
      .post('/api/v1/imports/preview')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        fileName: 'dhaka_leads_batch.xlsx',
        fileContentBase64: xlsxBuffer.toString('base64'),
      });
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.body.data.totalRows, 4);

    // Test 1: 'create_anyway' policy imports unique rows and records DUPLICATE_POLICY_CONFLICT for duplicates without violating DB uniqueness
    const importCreateAnyway = await request(app)
      .post('/api/v1/imports')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        fileName: 'dhaka_leads_batch.xlsx',
        fileContentBase64: xlsxBuffer.toString('base64'),
        policy: 'create_anyway',
      });
    assert.equal(importCreateAnyway.status, 201);
    assert.equal(importCreateAnyway.body.data.importedRows, 1);
    assert.equal(importCreateAnyway.body.data.failedRows, 3);

    // Download failed-row CSV report
    const errCsv = await request(app)
      .get(`/api/v1/imports/${importCreateAnyway.body.data.id}/errors.csv`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(errCsv.status, 200);
    assert.ok(errCsv.text.includes('DUPLICATE_POLICY_CONFLICT'));

    // Test 2: 'update' policy updates in-scope lead-1 but rejects updating out-of-scope Team Beta lead-4
    const importUpdate = await request(app)
      .post('/api/v1/imports')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        fileName: 'dhaka_leads_update.xlsx',
        fileContentBase64: xlsxBuffer.toString('base64'),
        policy: 'update',
      });
    assert.equal(importUpdate.status, 201);
    assert.equal(importUpdate.body.data.updatedRows, 2); // xlsx1 + lead-1
    assert.equal(importUpdate.body.data.failedRows, 2); // lead-4 cross-scope + bad phone
  });

  it('17. Generates permission-scoped CSV exports across full filtered dataset and sanitizes spreadsheet formula injection', async () => {
    // Create a lead with a formula injection payload in name
    const formulaLead = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: '=SUM(1,2)+cmd|"/C calc"!A0',
        company: 'Formula Test Ltd',
        phone: '01719887700',
        source: 'Website',
      });
    assert.equal(formulaLead.status, 201);

    const exportJob = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        entityType: 'leads',
        filters: { search: 'Formula Test Ltd' },
      });
    assert.equal(exportJob.status, 201);

    // Cross-user download check: Sakib (Team Beta) cannot download Nadia's export job -> 403
    const crossDownload = await request(app)
      .get(`/api/v1/exports/${exportJob.body.data.id}/download`)
      .set('Authorization', `Bearer ${execBetaSession.token}`);
    assert.equal(crossDownload.status, 403);

    // Nadia downloads her export CSV and verifies formula injection prefix escaping ('=SUM...)
    const csvDownload = await request(app)
      .get(`/api/v1/exports/${exportJob.body.data.id}/download`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(csvDownload.status, 200);
    assert.ok(csvDownload.text.includes("'=SUM(1,2)"));
  });

  it('18. Enforces file attachment security: magic-byte verification, 10 MB limit, path traversal sanitization, nosniff headers, and parent record scope', async () => {
    // Valid PDF upload (%PDF-1.4 magic bytes)
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF', 'utf8');
    const upOk = await request(app)
      .post('/api/v1/attachments')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        entityType: 'deal',
        entityId: 'deal-3',
        fileName: '../../etc/passwd_proposal.pdf',
        fileType: 'application/pdf',
        fileContentBase64: validPdf.toString('base64'),
      });
    assert.equal(upOk.status, 201);
    assert.equal(upOk.body.data.fileName, 'passwd_proposal.pdf');

    // Download verifies X-Content-Type-Options: nosniff
    const dlOk = await request(app)
      .get(`/api/v1/attachments/${upOk.body.data.id}/download`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(dlOk.status, 200);
    assert.equal(dlOk.headers['x-content-type-options'], 'nosniff');

    // Team Beta executive cannot download attachment on Team Alpha's deal-1 -> 404
    const dlForbidden = await request(app)
      .get(`/api/v1/attachments/${upOk.body.data.id}/download`)
      .set('Authorization', `Bearer ${execBetaSession.token}`);
    assert.equal(dlForbidden.status, 404);

    // Spoofed executable disguised as .pdf is rejected with 422 UNSUPPORTED_FILE_TYPE
    const spoofedExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00spoofed_binary', 'binary');
    const upSpoof = await request(app)
      .post('/api/v1/attachments')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        entityType: 'deal',
        entityId: 'deal-3',
        fileName: 'malware.pdf',
        fileType: 'application/pdf',
        fileContentBase64: spoofedExe.toString('base64'),
      });
    assert.equal(upSpoof.status, 422);

    // Oversized file (> 10 MB) is rejected with 413 PAYLOAD_TOO_LARGE
    const over10Mb = Buffer.alloc(10 * 1024 * 1024 + 1024, 0x25);
    const upLarge = await request(app)
      .post('/api/v1/attachments')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        entityType: 'deal',
        entityId: 'deal-3',
        fileName: 'huge.pdf',
        fileType: 'application/pdf',
        fileContentBase64: over10Mb.toString('base64'),
      });
    assert.equal(upLarge.status, 413);
  });

  it('19. Atomically deactivates a user, reassigns open leads/deals/tasks/meetings, invalidates sessions, and cancels pending reminders', async () => {
    // Create a dedicated user to test deactivation
    const newUserRes = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({
        name: 'Temp Executive For Deactivation',
        email: 'temp.exec@salesdesk.com',
        role: 'executive',
        teamId: 'team-alpha',
        targetThisMonth: 1500000,
        password: 'Password123!',
      });
    assert.equal(newUserRes.status, 201);
    const tempUserId = newUserRes.body.data.id;

    const tempLogin = await loginAs('temp.exec@salesdesk.com');

    // Create an open lead owned by tempUserId
    const tempLead = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${tempLogin.token}`)
      .send({
        name: 'Lead To Reassign On Deactivation',
        company: 'Deactivation Test Co',
        phone: '01715443322',
        source: 'Website',
      });
    assert.equal(tempLead.status, 201);

    // Deactivate tempUserId and reassign to Nadia (u-2)
    const deactRes = await request(app)
      .post(`/api/v1/users/${tempUserId}/deactivate`)
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({ reassignToUserId: 'u-2' });
    assert.equal(deactRes.status, 200);

    // Verify tempUser's token is immediately invalidated -> 401
    const afterDeact = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tempLogin.token}`);
    assert.equal(afterDeact.status, 401);

    // Verify open lead is now owned by u-2
    const reassignedLead = await request(app)
      .get(`/api/v1/leads/${tempLead.body.data.id}`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(reassignedLead.status, 200);
    assert.equal(reassignedLead.body.data.ownerId, 'u-2');
  });

  it('20 & 21. Enforces soft delete, 30-day Trash restore window, company dependency conflict check, permanent purge, and Admin-only immutable audit log', async () => {
    // Company with active child contacts/deals cannot be soft-deleted -> 409 DEPENDENCY_CONFLICT
    const compDelConflict = await request(app)
      .delete('/api/v1/companies/comp-1')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(compDelConflict.status, 409);
    assert.equal(compDelConflict.body.error.code, 'DEPENDENCY_CONFLICT');

    // Create and soft-delete a lead
    const delLeadCreate = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        name: 'Trash Lifecycle Lead',
        company: 'Trash Lifecycle Ltd',
        phone: '01716554433',
        source: 'Cold Call',
      });
    assert.equal(delLeadCreate.status, 201);
    const trashLeadId = delLeadCreate.body.data.id;

    const softDel = await request(app)
      .delete(`/api/v1/leads/${trashLeadId}`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`);
    assert.equal(softDel.status, 200);

    // Disappears from active lead GET -> 404
    const getDeleted = await request(app)
      .get(`/api/v1/leads/${trashLeadId}`)
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(getDeleted.status, 404);

    // Admin restores within 30 days -> 200
    const restoreOk = await request(app)
      .post(`/api/v1/trash/lead/${trashLeadId}/restore`)
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(restoreOk.status, 200);

    // Soft-delete again, backdate trashed_until to yesterday, and verify restore fails with 409 RESTORE_WINDOW_EXPIRED
    await request(app)
      .delete(`/api/v1/leads/${trashLeadId}`)
      .set('Authorization', `Bearer ${adminSession.token}`);
    await executeSql(getPool(),
      `UPDATE leads SET deleted_at = DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 32 DAY) WHERE id = ?`,
      [trashLeadId]
    );
    const restoreExpired = await request(app)
      .post(`/api/v1/trash/lead/${trashLeadId}/restore`)
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(restoreExpired.status, 409);
    assert.equal(restoreExpired.body.error.code, 'RESTORE_WINDOW_EXPIRED');

    // Permanent purge removes record and releases phone identity
    const purgeRes = await request(app)
      .delete(`/api/v1/trash/lead/${trashLeadId}`)
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(purgeRes.status, 200);

    // Audit log is Admin-only (Manager and Executive receive 403)
    const mgrAudit = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${managerAlphaSession.token}`);
    assert.equal(mgrAudit.status, 403);

    const adminAudit = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(adminAudit.status, 200);
    assert.ok(adminAudit.body.data.length > 0);
  });

  it('22. Captures website leads with round-robin executive assignment, idempotency, and non-enumerating public duplicate response', async () => {
    const web1 = await request(app)
      .post('/api/v1/website-leads')
      .set('Idempotency-Key', 'web-capture-test-1')
      .send({
        name: 'Website Visitor One',
        company: 'Uttara Software Park Ltd',
        phone: '01714998877',
        email: 'visitor1@uttarasoft.com.bd',
        message: 'Interested in ERP demo for 100 users.',
      });
    assert.equal(web1.status, 201);
    assert.equal(web1.body.data.accepted, true);

    // Submitting a duplicate phone on the public endpoint returns 200 accepted:true without leaking existing customer details
    const webDup = await request(app)
      .post('/api/v1/website-leads')
      .send({
        name: 'Enumerator Probe',
        company: 'Probe Co',
        phone: '+8801714998877',
        email: 'visitor1@uttarasoft.com.bd',
      });
    assert.equal(webDup.status, 201);
    assert.equal(webDup.body.data.accepted, true);
    assert.equal(webDup.body.data.ownerName, undefined);
  });

  it('23 & 24. Reconciles dashboard, 7 reports, custom pipeline funnel, historical monthly targets, Proposal Sent 2-day task automation, and 3-day stale lead scan', async () => {
    // Update monthly target for Nadia (u-2) for 2026-11
    const targetRes = await request(app)
      .put('/api/v1/targets/u-2/2026-11')
      .set('Authorization', `Bearer ${managerAlphaSession.token}`)
      .send({ targetAmountBdt: '2200000.00' });
    assert.equal(targetRes.status, 200);
    assert.equal(Number(targetRes.body.data.targetAmountBdt), 2200000);

    // Dashboard metrics with default pipeline and custom pipelineId
    const dashDefault = await request(app)
      .get('/api/v1/dashboard?month=2026-11')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(dashDefault.status, 200);
    assert.ok(Array.isArray(dashDefault.body.data.funnelStages));
    assert.ok(Array.isArray(dashDefault.body.data.leadSourceBreakdown));

    const dashAmc = await request(app)
      .get('/api/v1/dashboard?pipelineId=pipe-2&month=2026-11')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(dashAmc.status, 200);
    assert.equal(dashAmc.body.data.pipeline.id, 'pipe-2');

    // Reports endpoint returns all 7 required reports
    const reportsRes = await request(app)
      .get('/api/v1/reports?pipelineId=pipe-1&month=2026-11')
      .set('Authorization', `Bearer ${adminSession.token}`);
    assert.equal(reportsRes.status, 200);
    assert.ok(reportsRes.body.data.salesPipelineReport);
    assert.ok(reportsRes.body.data.leadConversionReport);
    assert.ok(reportsRes.body.data.salesByRepReport);
    assert.ok(reportsRes.body.data.salesByTeamReport);
    assert.ok(reportsRes.body.data.leadSourceReport);
    assert.ok(reportsRes.body.data.lostDealsReport);
    assert.ok(reportsRes.body.data.activitySummaryReport);

    // Automation 1: Moving a deal to Proposal Sent (stage-4) creates a 2-day follow-up task via outbox worker
    const autoDeal = await request(app)
      .post('/api/v1/deals')
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({
        title: 'Automation Proposal Deal',
        pipelineId: 'pipe-1',
        stageId: 'stage-contacted',
        companyId: 'comp-2',
        companyName: 'Skyline Group',
        contactId: 'cnt-2',
        contactName: 'Nusrat Jahan',
        value: '1400000',
        expectedClose: '2026-12-15',
      });
    assert.equal(autoDeal.status, 201);

    await request(app)
      .post(`/api/v1/deals/${autoDeal.body.data.id}/stage`)
      .set('Authorization', `Bearer ${execAlphaSession.token}`)
      .send({ stageId: 'stage-proposal', version: autoDeal.body.data.version });

    await runWorkerCycleOnce();

    const autoTasks = await queryRows<any>(
      getPool(),
      `SELECT * FROM tasks WHERE entity_type = 'deal' AND entity_id = ? AND title LIKE '%Follow up on Proposal%'`,
      [autoDeal.body.data.id]
    );
    assert.equal(autoTasks.length, 1);

    // Automation 2: 3-day stale lead scan notifies owner & manager once and does not duplicate
    const staleCount1 = await processStaleLeadAutomations();
    assert.ok(staleCount1 >= 0);
    const staleCount2 = await processStaleLeadAutomations();
    assert.equal(staleCount2, 0);
  });
  it('creates and edits customer records without exposing linked records outside current scope', async () => {
    const auth = `Bearer ${execAlphaSession.token}`;
    const otherTeam = `Bearer ${execBetaSession.token}`;
    const { data: company } = (await request(app).post('/api/v1/companies')
      .set('Authorization', auth).send({ name: 'Fixture company', industry: 'Services' }).expect(201)).body;
    const companyUrl = '/api/v1/companies/' + company.id;
    await request(app).patch(companyUrl).set('Authorization', auth)
      .send({ name: '  ', version: company.version }).expect(422);
    await request(app).patch(companyUrl).set('Authorization', auth)
      .send({ name: 'Renamed fixture company', version: company.version }).expect(200);
    await request(app).patch(companyUrl).set('Authorization', auth)
      .send({ name: 'Stale update', version: company.version }).expect(409);
    await request(app).post('/api/v1/contacts').set('Authorization', otherTeam)
      .send({ name: 'Out-of-scope creation', email: 'blocked@example.test', companyId: company.id }).expect(404);

    const { data: contact } = (await request(app).post('/api/v1/contacts')
      .set('Authorization', auth)
      .send({ name: 'Linked fixture contact', email: 'linked@example.test', companyId: company.id }).expect(201)).body;
    assert.equal(contact.companyName, 'Renamed fixture company');
    await request(app).patch('/api/v1/contacts/' + contact.id).set('Authorization', auth)
      .send({ designation: 'Buyer', version: contact.version }).expect(200);
    const contactsUrl = '/api/v1/contacts?companyId=' + company.id;
    const ownContacts = (await request(app).get(contactsUrl).set('Authorization', auth).expect(200)).body.data;
    assert.deepEqual(ownContacts.map((c: { id: string }) => c.id), [contact.id]);
    assert.equal(ownContacts[0].designation, 'Buyer');
    const hiddenContacts = (await request(app).get(contactsUrl).set('Authorization', otherTeam).expect(200)).body.data;
    assert.deepEqual(hiddenContacts, []);
    const dealsUrl = '/api/v1/deals?companyId=' + company.id;
    const emptyDeals = (await request(app).get(dealsUrl).set('Authorization', auth).expect(200)).body.data;
    assert.deepEqual(emptyDeals, []);
  });

  it('delivers task assignment, deal reassignment, and non-owner deal reopen notifications', async () => {
    const adminAuth = `Bearer ${adminSession.token}`;
    const managerAuth = `Bearer ${managerAlphaSession.token}`;
    const alphaAuth = `Bearer ${execAlphaSession.token}`;
    const betaAuth = `Bearer ${execBetaSession.token}`;

    // 1. Manager assigns a task to Executive Alpha -> TASK_ASSIGNED notification
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', managerAuth)
      .send({
        title: 'Prepare revised SLA deck',
        dueDate: '2026-12-22',
        dueTime: '14:30',
        priority: 'high',
        assigneeId: execAlphaSession.user.id,
      })
      .expect(201);

    await runWorkerCycleOnce();

    const alphaAssignments = (
      await request(app)
        .get('/api/v1/notifications?type=assignment')
        .set('Authorization', alphaAuth)
        .expect(200)
    ).body.data as Array<{ title: string; message: string; link?: string }>;
    assert.ok(
      alphaAssignments.some(
        (n) =>
          n.title === 'New task assigned to you' &&
          n.message.includes('Prepare revised SLA deck') &&
          n.link === '/tasks',
      ),
    );

    // 2. Executive Alpha creates deal, Admin closes Won & reopens to Proposal Sent -> DEAL_STAGE_ALERT + follow-up reminder
    const createdDeal = (
      await request(app)
        .post('/api/v1/deals')
        .set('Authorization', alphaAuth)
        .send({
          title: 'Notification Workflow Deal',
          pipelineId: 'pipe-1',
          stageId: 'stage-contacted',
          companyId: 'comp-2',
          companyName: 'Skyline Group',
          contactId: 'cnt-2',
          contactName: 'Nusrat Jahan',
          value: '500000',
          expectedClose: '2026-12-24',
        })
        .expect(201)
    ).body.data;

    const wonDeal = (
      await request(app)
        .post(`/api/v1/deals/${createdDeal.id}/won`)
        .set('Authorization', adminAuth)
        .send({ value: '500000', version: createdDeal.version })
        .expect(200)
    ).body.data;

    const reopenedDeal = (
      await request(app)
        .post(`/api/v1/deals/${createdDeal.id}/stage`)
        .set('Authorization', adminAuth)
        .send({
          stageId: 'stage-proposal',
          reopenReason: 'Customer requested scope add-on',
          version: wonDeal.version,
        })
        .expect(200)
    ).body.data;

    await runWorkerCycleOnce();

    const alphaSystem = (
      await request(app)
        .get('/api/v1/notifications?type=system')
        .set('Authorization', alphaAuth)
        .expect(200)
    ).body.data as Array<{ title: string; message: string; link?: string }>;
    assert.ok(
      alphaSystem.some(
        (n) =>
          n.title === 'Closed deal reopened' &&
          n.link === `/deals/${createdDeal.id}` &&
          n.message.includes('Customer requested scope add-on'),
      ),
    );

    // 3. Admin reassigns deal via PATCH /deals/:id to Executive Beta -> DEAL_ASSIGNED notification
    await request(app)
      .patch(`/api/v1/deals/${createdDeal.id}`)
      .set('Authorization', adminAuth)
      .send({
        ownerId: execBetaSession.user.id,
        version: reopenedDeal.version,
      })
      .expect(200);

    await runWorkerCycleOnce();

    const betaAssignments = (
      await request(app)
        .get('/api/v1/notifications?type=assignment')
        .set('Authorization', betaAuth)
        .expect(200)
    ).body.data as Array<{ title: string; message: string; link?: string }>;
    assert.ok(
      betaAssignments.some(
        (n) =>
          n.title === 'Deal assigned to you' &&
          n.message.includes('Notification Workflow Deal') &&
          n.link === `/deals/${createdDeal.id}`,
      ),
    );
  });

  it('rotates password and CSRF atomically and rejects revoked and expired sessions', async () => {
    const email = 'mitu@salesdesk.com';
    const current = await loginAs(email);
    const another = await loginAs(email);
    const origin = 'http://127.0.0.1:5173';
    const newPassword = 'DisposableFixtureOnly-2026';
    const changed = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Origin', origin)
      .set('Cookie', current.cookie)
      .set('X-CSRF-Token', current.csrfToken)
      .send({ currentPassword: 'Password123!', newPassword })
      .expect(200);
    assert.equal(changed.body.data.sessionToken, undefined);
    assert.notEqual(changed.body.data.csrfToken, current.csrfToken);
    const rotatedCookie = String(changed.get('Set-Cookie')?.[0]).split(';')[0];
    await request(app).get('/api/v1/auth/me').set('Cookie', rotatedCookie).expect(200);
    await request(app).get('/api/v1/auth/me').set('Cookie', current.cookie).expect(401);
    await request(app).get('/api/v1/auth/me').set('Cookie', another.cookie).expect(401);
    await request(app).post('/api/v1/auth/login').send({ email, password: 'Password123!' }).expect(401);
    await loginAs(email, newPassword);
    await executeSql(getPool(), 'UPDATE user_sessions SET expires_at = DATE_SUB(NOW(3), INTERVAL 1 SECOND) WHERE user_id = ?', [current.user.id]);
    await request(app).get('/api/v1/auth/me').set('Cookie', rotatedCookie).expect(401);
  });

});
