import {describe,it,beforeAll,afterAll} from 'vitest';
import assert from 'node:assert/strict';
import request from 'supertest';
import {assertIsolatedTestDatabase} from '../isolation';
import {createApp} from '../../src/app';
import {seedDatabase} from '../../prisma/seed';
import {closePool,getPool,queryRows,executeSql} from '../../src/core/database';
import {parseSpreadsheetBuffer,buildXlsxBuffer} from '../../src/integrations/spreadsheetParser';
import {normalizeDecimalString,sumDecimalStrings} from '../../src/utils/datesAndMoney';
import {processPendingOutboxEvents} from '../../src/jobs/outboxAndWorkerProcessor';
assertIsolatedTestDatabase();
const app=createApp();let admin='',executive='',manager='';
async function login(email:string) {const result=await request(app).post('/api/v1/auth/login').send({email,password:'Password123!'});assert.equal(result.status,200);return result.body.data.sessionToken;}
async function createLead(name:string,phone:string,ownerId='u-2') {const result=await request(app).post('/api/v1/leads').set('Authorization',`Bearer ${admin}`).send({name,company:'Repair Fixture Ltd',phone,source:'Website',ownerId});assert.equal(result.status,201,JSON.stringify(result.body));return result.body.data;}
describe('Release regression checks',()=>{
  beforeAll(async()=>{await seedDatabase({syntheticLeadsCount:40});admin=await login('admin@salesdesk.com');executive=await login('mitu@salesdesk.com');manager=await login('farhad@salesdesk.com');});
  afterAll(async()=>{await closePool();});
  it('rejects ambiguous CSV headers and excess money precision',()=>{
    assert.throws(()=>parseSpreadsheetBuffer('file.csv',Buffer.from('Name,,Email\nAlice,ignored,alice@example.invalid')),/header/i);
    assert.throws(()=>parseSpreadsheetBuffer('file.csv',Buffer.from('Name,Name\nAlice,Bob')),/header/i);
    assert.throws(()=>normalizeDecimalString('1.9999'),/monetary/i);
    assert.equal(sumDecimalStrings(['0.10','0.20']),'0.30');
  });
  it('requires a version for reassignment and revokes access through an old export',async()=>{
    const lead=await createLead('Revoked Export Fixture','01917000001');
    const exported=await request(app).post('/api/v1/exports').set('Authorization',`Bearer ${executive}`).send({entityType:'leads',filters:{search:'Revoked Export Fixture'}});
    assert.equal(exported.status,201);
    const missing=await request(app).post(`/api/v1/leads/${lead.id}/reassign`).set('Authorization',`Bearer ${admin}`).send({ownerId:'u-7'});
    assert.equal(missing.status,409);
    const reassigned=await request(app).post(`/api/v1/leads/${lead.id}/reassign`).set('Authorization',`Bearer ${admin}`).send({ownerId:'u-7',version:lead.version});assert.equal(reassigned.status,200);
    const hidden=await request(app).get(`/api/v1/leads/${lead.id}`).set('Authorization',`Bearer ${executive}`);assert.equal(hidden.status,404);
    const download=await request(app).get(exported.body.data.downloadUrl).set('Authorization',`Bearer ${executive}`);assert.equal(download.status,200);assert.ok(!download.text.includes('Revoked Export Fixture'));assert.equal(download.headers['cache-control'],'private, no-store');
  });
  it('enforces task parent access on reassignment and subsequent reads',async()=>{
    const lead=await createLead('Private Task Fixture','01917000002');
    const task=await request(app).post('/api/v1/tasks').set('Authorization',`Bearer ${admin}`).send({title:'Private parent task',dueDate:'2026-12-25',dueTime:'15:00',assigneeId:'u-2',relatedRecord:{type:'lead',id:lead.id}});assert.equal(task.status,201);
    const forbidden=await request(app).patch(`/api/v1/tasks/${task.body.data.id}`).set('Authorization',`Bearer ${manager}`).send({assigneeId:'u-3',version:task.body.data.version});assert.equal(forbidden.status,403);
    const moved=await request(app).post(`/api/v1/leads/${lead.id}/reassign`).set('Authorization',`Bearer ${admin}`).send({ownerId:'u-7',version:lead.version});assert.equal(moved.status,200);
    const tasks=await request(app).get('/api/v1/tasks').set('Authorization',`Bearer ${executive}`);assert.equal(tasks.status,200);assert.ok(!tasks.body.data.some((row:any)=>row.id===task.body.data.id));
    const agenda=await request(app).get('/api/v1/my-day?date=2026-12-25').set('Authorization',`Bearer ${executive}`);assert.equal(agenda.status,200);assert.ok(!JSON.stringify(agenda.body).includes('Private parent task'));
  });
  it('persists contact notes and releases a cleared optional phone',async()=>{
    const created=await request(app).post('/api/v1/contacts').set('Authorization',`Bearer ${admin}`).send({name:'Editable Contact',phone:'01917000003',email:'editable@example.invalid',notes:'Before',ownerId:'u-2'});assert.equal(created.status,201);
    const updated=await request(app).patch(`/api/v1/contacts/${created.body.data.id}`).set('Authorization',`Bearer ${admin}`).send({notes:'After',phone:'',version:created.body.data.version});assert.equal(updated.status,200,JSON.stringify(updated.body));assert.equal(updated.body.data.notes,'After');assert.equal(updated.body.data.phone,'');
    const registry=await queryRows(getPool(),"SELECT id FROM identity_registry WHERE identity_type = 'PHONE' AND normalized_value = '+8801917000003'");assert.equal(registry.length,0);
  });
  it('reports actual conversions and only won deals',async()=>{
    await executeSql(getPool(),"UPDATE leads SET converted_at = NOW(3) WHERE id = 'lead-1'");
    const result=await request(app).get('/api/v1/reports').set('Authorization',`Bearer ${admin}`);assert.equal(result.status,200,JSON.stringify(result.body));
    assert.equal(result.body.data.leadConversionReport.convertedLeads,1);
    const actual=await queryRows<any>(getPool(),'SELECT COUNT(*) AS cnt FROM deals d INNER JOIN pipeline_stages s ON s.id = d.stage_id WHERE s.is_won = 1 AND d.deleted_at IS NULL');
    assert.equal(result.body.data.salesByRepReport.reps.reduce((sum:number,row:any)=>sum+row.wonDeals,0),Number(actual[0].cnt));
  });
  it('serializes competing outbox workers without duplicate delivery records',async()=>{
    await Promise.all([processPendingOutboxEvents(100),processPendingOutboxEvents(100)]);
    const duplicates=await queryRows<any>(getPool(),'SELECT delivery_key,COUNT(*) AS cnt FROM task_reminder_deliveries GROUP BY delivery_key HAVING cnt > 1');assert.equal(duplicates.length,0);
  });
  it('stores generated timestamps in UTC and aggregates every matching deal page',async()=>{
    const before=Date.now();const lead=await createLead('UTC Timestamp Fixture','01917000004');
    assert.ok(Math.abs(new Date(lead.created).getTime()-before)<10000,lead.created);
    const db=await queryRows<any>(getPool(),"SELECT @@session.time_zone AS zone");assert.equal(db[0].zone,'+00:00');
    const result=await request(app).get('/api/v1/deals?pageSize=1&pipelineId=pipe-1').set('Authorization',`Bearer ${admin}`);assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.data.length,1);
    const actual=await queryRows<any>(getPool(),"SELECT CAST(SUM(value) AS CHAR) AS total FROM deals WHERE pipeline_id = 'pipe-1' AND deleted_at IS NULL");
    assert.equal(result.body.meta.pipelineSummary.totalValue,actual[0].total);
    assert.equal(Object.values(result.body.meta.stageSummaries).reduce((sum:number,item:any)=>sum+item.count,0),result.body.meta.total);
  });
  it('exports the requested entity and the same search as its list',async()=>{
    for(const entity of ['contacts','companies','deals']) {
      const created=await request(app).post('/api/v1/exports').set('Authorization',`Bearer ${admin}`).send({exportType:entity,filters:{search:'does-not-exist-release-fixture'}});assert.equal(created.status,201,JSON.stringify(created.body));
      const downloaded=await request(app).get(created.body.data.downloadUrl).set('Authorization',`Bearer ${admin}`);assert.equal(downloaded.status,200);assert.equal(downloaded.text.trim().split(/\r?\n/).length,1);assert.ok(downloaded.text.split(/\r?\n/)[0].replace(/"/g,'').startsWith(entity==='contacts'?'ID,Name':entity==='companies'?'ID,Company':'ID,Title'));
    }
  });
  it('processes a previewed import once and supports normal XLSX plus malformed-archive rejection',async()=>{
    const workbook=buildXlsxBuffer([['Name','Company','Phone'],['Workbook Person','Workbook Ltd','01917000005']]);assert.equal(parseSpreadsheetBuffer('fixture.xlsx',workbook).rows[0].Name,'Workbook Person');
    assert.throws(()=>parseSpreadsheetBuffer('fixture.xlsx',workbook.subarray(0,workbook.length-12)),/XLSX/);
    assert.throws(()=>parseSpreadsheetBuffer('bad.csv',Buffer.from('Name,Company\n"unfinished,value')),/quoted/);
    const preview=await request(app).post('/api/v1/imports/preview').set('Authorization',`Bearer ${admin}`).send({fileName:'fixture.xlsx',contentBase64:workbook.toString('base64')});assert.equal(preview.status,200,JSON.stringify(preview.body));
    const submitted=await request(app).post('/api/v1/imports').set('Authorization',`Bearer ${admin}`).send({jobId:preview.body.data.jobId,policy:'skip'});assert.equal(submitted.status,202,JSON.stringify(submitted.body));
    const repeated=await request(app).post('/api/v1/imports').set('Authorization',`Bearer ${admin}`).send({jobId:preview.body.data.jobId,policy:'skip'});assert.equal(repeated.status,400);
    await processPendingOutboxEvents(100);
    const actual=await queryRows<any>(getPool(),"SELECT id FROM leads WHERE name = 'Workbook Person'");assert.equal(actual.length,1);
  });
  it('rolls back conversion with missing required fields and persists valid converted custom fields',async()=>{
    const definition=await request(app).post('/api/v1/custom-fields').set('Authorization',`Bearer ${admin}`).send({entityType:'company',name:'release_code',label:'Release Code',type:'text',required:true});assert.equal(definition.status,201,JSON.stringify(definition.body));
    try {
      const lead=await createLead('Conversion Field Fixture','01917000006');
      const qualified=await request(app).post(`/api/v1/leads/${lead.id}/qualify`).set('Authorization',`Bearer ${admin}`).send({version:lead.version});assert.equal(qualified.status,200);
      const version=qualified.body.data.version;
      const failed=await request(app).post(`/api/v1/leads/${lead.id}/convert`).set('Authorization',`Bearer ${admin}`).send({version,createCompany:true,createContact:true,createDeal:true});assert.equal(failed.status,422,JSON.stringify(failed.body));
      const unchanged=await queryRows<any>(getPool(),'SELECT converted_at FROM leads WHERE id = ?',[lead.id]);assert.equal(unchanged[0].converted_at,null);
      const converted=await request(app).post(`/api/v1/leads/${lead.id}/convert`).set('Authorization',`Bearer ${admin}`).send({version,createCompany:true,createContact:true,createDeal:true,companyCustomFields:{release_code:'VERIFIED'}});assert.equal(converted.status,200,JSON.stringify(converted.body));
      const company=await request(app).get(`/api/v1/companies/${converted.body.data.companyId}`).set('Authorization',`Bearer ${admin}`);assert.equal(company.status,200);assert.equal(company.body.data.customFields.release_code,'VERIFIED');
      const typed=await queryRows<any>(getPool(),'SELECT * FROM custom_field_values WHERE entity_id = ? AND definition_id = ?',[converted.body.data.companyId,definition.body.data.id]);assert.equal(typed.length,1);
    } finally {await request(app).delete(`/api/v1/custom-fields/${definition.body.data.id}`).set('Authorization',`Bearer ${admin}`);}
  });

});
