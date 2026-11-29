# Frontend and backend integration

The UI consumes one `CRMContextType`. `CRMProvider` loads either DemoCRMProvider or ApiCRMProvider. Pages retain the approved visual design and await save results before closing forms. API failures remain visible; no sample-data fallback is used in live mode.

Demo fixture responses in `src/data/demo/api-responses.json` use `{data, meta}` envelopes, stable record IDs, versions, and decimal amount strings alongside display numbers. Browser state is saved as one localStorage snapshot; uploaded file bytes use IndexedDB. This is a local demonstration, not multi-user authorization or a background email service.

Live reads use `/auth/me`, paginated list/detail routes and server dashboard/report endpoints. Cookie requests include credentials and a CSRF token on writes. Sessions expire back to sign-in. Direct detail URLs fetch the record independently of list pagination. A successful save means the API accepted the mutation; refresh failures after a committed save are reported separately.

Leads, contacts, companies and deals use server list pagination. Global search calls the scoped search route. Exports use `exportType` and the current search/filter query. Export downloads recheck current permissions. Imports preview the real file, then queue the previewed job; the worker produces durable counts and error files. The frontend polls while its submitted job runs.

Keep frontend and API on the same origin in production. `VITE_CRM_DATA_MODE=demo` is selected explicitly by Vercel's demo build. `VITE_CRM_DATA_MODE=api` and `VITE_API_BASE_URL=/api/v1` select a live build; neither value is a secret.

Limitations: browser demo imports CSV; live imports CSV, XLSX and XML/HTML spreadsheet XLS (binary BIFF XLS must first be saved as CSV/XLSX). Relation pickers still use loaded lookup records. Demo automations do not run a persistent server worker. Consult DELIVERY_STATUS.md before claiming production readiness.
