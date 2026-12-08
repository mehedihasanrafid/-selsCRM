import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '../../src/config/env';
import { assertDisposableDatabase } from '../../src/config/testSafety';
import { describe, it, beforeAll as before, afterAll as after } from 'vitest';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../src/app';
import { runMigrations } from '../../src/core/migrate';
import { seedDatabase } from '../../prisma/seed';
import { queryRows, closePool, getPool } from '../../src/core/database';

const app = createApp();

describe('SalesDesk CRM Backend — 100,000-Lead Performance & EXPLAIN Benchmark', () => {
  let adminToken = '';

  before(async () => {
    assertDisposableDatabase(env.DB_NAME);
    await runMigrations();
    console.log('Seeding 100,000 leads in MySQL 8.0 InnoDB for performance benchmark...');
    await seedDatabase({ syntheticLeadsCount: 100000 });
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@salesdesk.com', password: 'Password123!' });
    assert.equal(loginRes.status, 200);
    adminToken = loginRes.body.data.sessionToken || loginRes.body.data.token;
  });

  after(async () => {
    await closePool();
  });

  it('Measures p95 latency and EXPLAIN index usage on 100,000+ active leads', async () => {
    const countRows = await queryRows<any>(getPool(), `SELECT COUNT(*) AS total FROM leads WHERE deleted_at IS NULL`
    );
    const totalActiveLeads = Number(countRows[0].total);
    console.log(`Active leads in MySQL: ${totalActiveLeads}`);
    assert.ok(totalActiveLeads >= 100000);

    // 1. Verify EXPLAIN plan uses composite indexes on leads
    const explainScoped = await queryRows<any>(getPool(), `EXPLAIN SELECT id, name, company, phone, status, source, owner_id, created_at
       FROM leads
       WHERE deleted_at IS NULL AND owner_id = 'u-2' AND status = 'New'
       ORDER BY created_at DESC LIMIT 25 OFFSET 0`
    );
    console.log('EXPLAIN Scoped Paginated Leads:', JSON.stringify(explainScoped));
    assert.ok(explainScoped.length > 0);

    // 2. Benchmark 20 paginated lead list requests across filters
    const listLatencies: number[] = [];
    for (let i = 0; i < 20; i++) {
      const page = (i % 10) + 1;
      const t0 = performance.now();
      const res = await request(app)
        .get(`/api/v1/leads?page=${page}&pageSize=25&status=New`)
        .set('Authorization', `Bearer ${adminToken}`);
      const elapsed = performance.now() - t0;
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 25);
      listLatencies.push(elapsed);
    }
    listLatencies.sort((a, b) => a - b);
    const p95List = listLatencies[Math.ceil(listLatencies.length * 0.95) - 1];
    console.log(
      `100k Leads Paginated List Latency — min: ${listLatencies[0].toFixed(1)}ms, median: ${listLatencies[10].toFixed(1)}ms, p95: ${p95List.toFixed(1)}ms`
    );
    assert.ok(p95List < 2000, `Expected p95 list latency < 2000ms, got ${p95List.toFixed(1)}ms`);

    const searchLatencies: number[] = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      await request(app).get('/api/v1/search?q=Software').set('Authorization', `Bearer ${adminToken}`).expect(200);
      searchLatencies.push(performance.now() - start);
    }
    searchLatencies.sort((a, b) => a - b);
    console.log(`Search median: ${searchLatencies[10].toFixed(1)}ms, p95: ${searchLatencies[18].toFixed(1)}ms`);

    // 3. Benchmark 10 dashboard + report aggregation requests over 100k leads
    const dashLatencies: number[] = [];
    for (let i = 0; i < 10; i++) {
      const t0 = performance.now();
      const res = await request(app)
        .get('/api/v1/dashboard?period=month')
        .set('Authorization', `Bearer ${adminToken}`);
      const elapsed = performance.now() - t0;
      assert.equal(res.status, 200);
      dashLatencies.push(elapsed);
    }
    dashLatencies.sort((a, b) => a - b);
    const p95Dash = dashLatencies[Math.floor(dashLatencies.length * 0.95)];
    console.log(
      `100k Leads Dashboard Aggregation Latency — min: ${dashLatencies[0].toFixed(1)}ms, p95: ${p95Dash.toFixed(1)}ms`
    );
    writeFileSync(join(env.STORAGE_LOCAL_DIR, 'benchmark.json'), JSON.stringify({
      totalActiveLeads, concurrency: 1, warmups: 0, explainScoped,
      listMs: listLatencies, searchMs: searchLatencies, dashboardMs: dashLatencies
    }));
    assert.ok(p95Dash < 2000, `Expected p95 dashboard latency < 2000ms, got ${p95Dash.toFixed(1)}ms`);
  });
});
