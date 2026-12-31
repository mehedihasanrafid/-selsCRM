# Performance benchmarks

These are earlier V2 lab runs on Linux with Node 24.17.0, npm 11.13.0 and MySQL 8.0.46, confirmed by reading local test evidence and recomputing percentiles. The package makes no inference about production throughput. [Harness](../../backend/tests/performance/leads100k.test.ts) · [Sanitized samples](evidence/benchmark-samples.json)

## Table P1 Recorded results

| Workload | Run | Samples | p50 ms | p95 ms | Maximum ms |
|---|---|---:|---:|---:|---:|
| Lead list | before | 20 | 948.2 | 1017.0 | 1971.9 |
| Lead list | after | 20 | 23.2 | 48.0 | 55.2 |
| Global search | before | 20 | 903.6 | 931.7 | 941.6 |
| Global search | after | 20 | 898.0 | 955.4 | 2087.6 |
| Dashboard | before | 10 | 306.1 | 392.2 | 392.2 |
| Dashboard | after | 10 | 179.9 | 214.5 | 214.5 |

## Method and limits

Both runs recorded 100,018 active synthetic leads with request concurrency 1 and zero explicit warmups. Administrator list requests filtered New status at page size 25 and cycled pages 1–10 twice. Search used Software. Dashboard used the harness defaults. The harness asserted successful HTTP responses and its own looser latency budgets. p50 is the upper midpoint of the sorted sample. p95 uses nearest rank. The logs do not record controlled cache resets, detailed CPU allocation or production-like background concurrency. “Before” means the working V2 branch before the selected-page SQL change. It is not a benchmark of master at the audited SHA.

Against review targets, the list p95 passed 300 ms and search p95 failed 500 ms. The list pages IDs before joining and uses deterministic ordering. The scoped EXPLAIN reports idx_leads_owner_del_created. It is a targeted scoped plan observation, distinct from timing all administrator list requests. Profile cross-table substring predicates, filters and query limits with production-like cardinality before changing semantics or indexes.

## Table P2 Frontend and build observations

| Observation | Result | Boundary |
|---|---|---|
| Eager baseline | 653.92 kB raw / 167.37 kB gzip JavaScript | Recorded baseline build, older installed dependency graph |
| API final build entry | 146.11 kB raw / 47.30 kB gzip | Entry chunk only |
| API live workspace | 65.29 kB raw / 22.20 kB gzip | One lazy workspace chunk |
| Authenticated dashboard | 70,727 gzip bytes across three loaded JS chunks | Direct browser reload. Two observed JSON requests. |
| Final API build | 5.80 s Vite phase | Preserved log, no warm/cold comparison |
| Demo build | 6.47 s Vite phase | Separate mode and asset graph |

The baseline gzip result is recorded in V2 baseline notes. No original baseline build console log was available here. The loaded-route comparison is directional because the input builds differ. No LCP, INP, CLS, production network or field data was collected.
