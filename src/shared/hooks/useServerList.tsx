import React, {useEffect, useState} from 'react';
import {useCRM} from '../../state/crm/useCRM';
import {apiRequest, downloadApiFile} from '../../services/api/apiClient';
import type {ApiResponse} from '../../services/api/contracts';

export function useServerList<T extends {id:string}>(entity:'contacts'|'companies'|'deals',query:Record<string,string>,demo:T[]) {
  const {mode,dataRevision,cacheRecords,showToast}=useCRM();
  const [page,setPage]=useState(1),[response,setResponse]=useState<ApiResponse<T[]>>({data:[],meta:{}});
  const [error,setError]=useState(''),[loading,setLoading]=useState(false);
  const key=JSON.stringify(query);
  useEffect(()=>setPage(1),[key]);
  useEffect(()=>{
    if(mode!=='api')return;
    const controller=new AbortController();setLoading(true);setError('');
    const timer=window.setTimeout(()=>{
      apiRequest<T[]>(`/${entity}?${new URLSearchParams({...query,page:String(page),pageSize:'50'})}`,{signal:controller.signal})
        .then(result=>{if(!controller.signal.aborted){setResponse(result);cacheRecords?.(entity,result.data);}})
        .catch(error=>{if(!controller.signal.aborted){setError(error.message);setResponse({data:[],meta:{}});}})
        .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    },200);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[mode,entity,key,page,dataRevision,cacheRecords]);
  const exportRows=async()=>{
    try {const {data}=await apiRequest<{downloadUrl:string}>('/exports',{method:'POST',body:{exportType:entity,filters:query}});await downloadApiFile(data.downloadUrl,`salesdesk_${entity}.csv`);}catch(error){showToast((error as Error).message,'error');}
  };
  const total=mode==='api'?Number(response.meta.total||0):demo.length;
  const pages=Math.max(1,Number(response.meta.totalPages||1));
  const controls=mode==='api'?<div className="flex items-center justify-between text-xs text-[#667085] py-3"><p role={error?'alert':'status'}>{error|| (loading?'Loading…':`${total.toLocaleString()} records · Page ${page} of ${pages}`)}</p><div className="flex gap-2"><button className="border rounded px-3 py-2 disabled:opacity-40" disabled={loading||page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="border rounded px-3 py-2 disabled:opacity-40" disabled={loading||page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>:null;
  return {rows:mode==='api'?response.data:demo,total,meta:response.meta,controls,exportRows};
}
