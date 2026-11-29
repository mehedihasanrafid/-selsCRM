import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadTs} from './loadTs.mjs';
const fixtures=JSON.parse(await readFile(new URL('../src/data/demo/api-responses.json',import.meta.url),'utf8'));
const {parseCSV}=await loadTs(new URL('../src/shared/utils/csv.ts',import.meta.url));
const {buildDemoReport}=await loadTs(new URL('../src/features/reports/model/demoReports.ts',import.meta.url));
test('Demo fixtures use API envelopes, stable identities, versions and exact amount strings',()=>{
  for(const response of Object.values(fixtures)){assert.ok(Array.isArray(response.data));assert.equal(response.meta.total,response.data.length);assert.equal(new Set(response.data.map(row=>row.id)).size,response.data.length);}
  const identities=new Set();for(const row of [...fixtures.leads.data,...fixtures.contacts.data]){for(const value of [row.phone,row.email].filter(Boolean)){assert.ok(!identities.has(value));identities.add(value);}assert.ok(row.version>=1);}
  for(const deal of fixtures.deals.data)assert.match(deal.valueDecimal,/^\d+\.\d{2}$/);
});
test('Browser CSV parser preserves quoted data and rejects ambiguous or oversized files',()=>{
  assert.deepEqual(parseCSV('Name,Company\n"Alice, B","Example ""Ltd"""'),[{Name:'Alice, B',Company:'Example "Ltd"'}]);
  assert.throws(()=>parseCSV('Name,,Email\nAlice,value,email'),/header/);
  assert.throws(()=>parseCSV('Name,Name\nAlice,Bob'),/header/);
  assert.throws(()=>parseCSV('Name\n'+Array(10001).fill('Alice').join('\n')),/10,000/);
});
test('Demo report totals reconcile with known open, won and lost fixtures',()=>{
  const crm={now:new Date('2026-11-29T06:00:00Z'),scopeMode:'all',currentUser:{id:'a',role:'admin'},users:[{id:'e',name:'Executive',role:'executive',teamName:'Team',targetThisMonth:1000}],pipelines:[{id:'p',stages:[{id:'open',name:'Open'},{id:'won',name:'Won',isWon:true},{id:'lost',name:'Lost',isLost:true}]}],visibleLeads:[{id:'l',ownerId:'e',source:'Website',created:'2026-11-29T00:00:00Z'}],visibleActivities:[],visibleDeals:[{id:'d1',pipelineId:'p',stageId:'open',ownerId:'e',value:50.25,expectedClose:'2026-11-30'},{id:'d2',pipelineId:'p',stageId:'won',ownerId:'e',value:100.10,closedAt:'2026-11-28T00:00:00Z',expectedClose:'2026-11-30'},{id:'d3',pipelineId:'p',stageId:'lost',ownerId:'e',value:200.20,lossReason:'Price',closedAt:'2026-11-28T00:00:00Z',expectedClose:'2026-11-30'}]};
  const result=buildDemoReport(crm,'month');assert.equal(result.totalLeads,1);assert.equal(result.dealsWon,1);assert.equal(result.totalWonValue,100.10);assert.equal(result.openPipelineValue,50.25);assert.equal(result.salespeople[0].wonRevenue,100.10);assert.equal(result.winRatePct,50);assert.equal(result.reasons[0].lostValue,200.20);assert.equal(result.thisMonth.totalValue,50.25);
});
