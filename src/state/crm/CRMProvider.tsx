import React, {lazy, Suspense} from 'react';
import {CRM_DATA_MODE} from '../../services/api/apiClient';
const DemoCRMProvider=lazy(()=>import('./DemoCRMProvider').then(module=>({default:module.DemoCRMProvider})));
const ApiCRMProvider=lazy(()=>import('./ApiCRMProvider').then(module=>({default:module.ApiCRMProvider})));
export const CRMProvider: React.FC<{children:React.ReactNode}>=({children})=><Suspense fallback={<p role="status" className="p-8 text-center">Loading SalesDesk…</p>}>{CRM_DATA_MODE==='demo'?<DemoCRMProvider>{children}</DemoCRMProvider>:<ApiCRMProvider>{children}</ApiCRMProvider>}</Suspense>;
