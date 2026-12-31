# Technology versions

Locked direct package versions at `d6c714aaefa7158b2b3aa17d74d62aed4df82465`. Declared dependencies and active runtime components need separate reading. [Frontend lock](../../../frontend/package-lock.json) · [Backend lock](../../../backend/package-lock.json)

| Technology | Version | Layer | Purpose | Rationale | Limitation |
|---|---|---|---|---|---|
| @types/react | 18.3.31 | Frontend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/react-dom | 18.3.7 | Frontend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @vitejs/plugin-react | 4.7.0 | Frontend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| autoprefixer | 10.6.2 | Frontend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| clsx | 2.1.1 | Frontend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| lucide-react | 0.441.0 | Frontend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| postcss | 8.5.33 | Frontend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| react | 18.3.1 | Frontend | UI rendering | Existing component model | Demo and API mode have separate behavior |
| react-dom | 18.3.1 | Frontend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| react-router-dom | 6.30.6 | Frontend | Route navigation | Nested/lazy workspace routing | Moderate advisories in dated audit |
| tailwind-merge | 2.6.1 | Frontend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| tailwindcss | 3.4.19 | Frontend | Utility styling | Existing design system | Token consistency across modes needs review |
| typescript | 5.9.3 | Frontend | Type checking | Shared DTO and compiler tooling | Runtime validation is separate |
| vite | 6.4.6 | Frontend | Asset build and dev server | V2 split mode builds | Build mode requires explicit config |
| @types/cookie-parser | 1.4.10 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/cors | 2.8.19 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/express | 5.0.6 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/multer | 2.3.0 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/node | 24.19.2 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/supertest | 6.0.3 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| @types/swagger-ui-express | 4.1.8 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| bcryptjs | 3.0.3 | Backend | Password hashing | Existing credentials implementation | Password cost and rate controls need deployment review |
| bullmq | 5.81.6 | Backend | Declared queue dependency | Historic stack entry | Standalone SQL outbox is current queue |
| concurrently | 10.0.6 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| cookie-parser | 1.4.7 | Backend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| cors | 2.8.6 | Backend | Origin policy | Restricts credentialed browser origins | Staging origin must be verified |
| dotenv | 17.4.2 | Backend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| express | 5.3.0 | Backend | HTTP routes | Existing modular API | Route modules retain broad responsibilities |
| helmet | 8.3.0 | Backend | HTTP security headers | Central defaults | Does not replace TLS or XSS review |
| ioredis | 5.11.1 | Backend | Declared Redis dependency | Historic stack entry | Current SQL worker does not use this client |
| multer | 2.5.0 | Backend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| mysql2 | 3.24.6 | Backend | SQL driver | Explicit prepared queries and transactions | Manual schema/DTO mapping |
| nodemailer | 10.2.1 | Backend | SMTP adapter | Optional mail delivery | Crash/reconciliation boundary untested |
| pino | 10.4.0 | Backend | Structured logging | Operational correlation | No production log aggregation verified |
| pino-http | 11.0.0 | Backend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| supertest | 7.3.1 | Backend | HTTP test requests | Direct Express verification | Not environment-level rollout |
| swagger-ui-express | 5.0.1 | Backend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |
| tsx | 4.23.15 | Backend | Development/build support | Existing locked dependency | Use and compatibility belong to its source integration |
| typescript | 5.9.3 | Backend | Type checking | Shared DTO and compiler tooling | Runtime validation is separate |
| vitest | 4.1.12 | Backend | Backend test runner | HTTP integration and performance | Fixture coverage only |
| zod | 4.6.7 | Backend | Application dependency | Existing locked dependency | Use and compatibility belong to its source integration |

| Runtime/tool | Actual review version | Role and boundary |
|---|---|---|
| Node.js | 24.17.0 | Local locked runs. CI config selects Node 22. |
| npm | 11.13.0 | Local install/test. |
| MySQL | 8.0.46 | Disposable review fixture. Compose/CI specify the MySQL 8 line. |
| Chrome | 156.0.8078.79 | Headless browser review. |
| Playwright Core | 1.65.1 | Prior test tool outside app dependency tree. |
| axe-core | 4.14.1 | Selected route accessibility scans outside app dependency tree. |
| Nginx | Config uses image tag `alpine` family, exact runtime image unverified | Static SPA serving. |
