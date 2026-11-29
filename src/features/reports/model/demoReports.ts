import type { CRMContextType } from '../../../state/crm/CRMContext';
import { dashboardRange, inDateRange, type DashboardPeriod } from '../../dashboard/model/dashboardMetrics';
export function buildDemoReport(crm: CRMContextType, period: DashboardPeriod) {
  const range = dashboardRange(period, crm.now);
  const stageOf = (deal: typeof crm.visibleDeals[number]) => crm.pipelines.find(p=>p.id===deal.pipelineId)?.stages.find(s=>s.id===deal.stageId);
  const value = (rows: typeof crm.visibleDeals) => rows.reduce((sum, row)=>sum+Math.round(row.value*100),0)/100;
  const periodDeals = crm.visibleDeals.filter(d=>inDateRange(d.closedAt || d.stageHistory?.find(h=>h.stageName==='Won' || h.stageName==='Lost')?.changedAt,range));
  const wins = periodDeals.filter(d=>stageOf(d)?.isWon), losses = periodDeals.filter(d=>stageOf(d)?.isLost);
  const leads = crm.visibleLeads.filter(l=>inDateRange(l.created,range));
  const stages = crm.pipelines[0]?.stages || [];
  const stageBars = stages.map(stage=>{const rows=crm.visibleDeals.filter(d=>d.stageId===stage.id);return {...stage,label:stage.name,count:rows.length,value:value(rows),valueDecimal:value(rows).toFixed(2)};});
  const sources = [...new Set([...leads.map(l=>l.source),...wins.map(d=>crm.visibleLeads.find(l=>(l as any).convertedDealId===d.id)?.source || 'Other')])].map(source=>{
    const count=leads.filter(l=>l.source===source).length;
    const won=wins.filter(d=>(d as any).originSource===source || crm.visibleLeads.find(l=>(l as any).convertedDealId===d.id)?.source===source);
    return {source,leadsCount:count,sharePercent:leads.length?Math.round(count/leads.length*1000)/10:0,wonDeals:won.length,wonRevenue:value(won),wonRevenueDecimal:value(won).toFixed(2)};
  });
  const allowed = crm.scopeMode==='all' || crm.currentUser.role==='admin' ? crm.users : crm.users.filter(u=>crm.currentUser.role==='executive'?u.id===crm.currentUser.id:u.teamId===crm.currentUser.teamId);
  const salespeople = allowed.filter(u=>u.role!=='admin').map(user=>{
    const won=wins.filter(d=>d.ownerId===user.id),lost=losses.filter(d=>d.ownerId===user.id);
    return {userId:user.id,name:user.name,teamName:user.teamName,leadsHandled:leads.filter(l=>l.ownerId===user.id).length,activitiesLogged:crm.visibleActivities.filter(a=>a.actorId===user.id&&inDateRange(a.timestamp,range)).length,wonDeals:won.length,lostDeals:lost.length,winRatePercent:won.length+lost.length?Math.round(won.length/(won.length+lost.length)*100):0,wonRevenue:value(won),wonRevenueDecimal:value(won).toFixed(2)};
  });
  const targets=salespeople.map(rep=>{const user=crm.users.find(u=>u.id===rep.userId)!;const target=period==='month'?user.targetThisMonth:0;return {...rep,target,achieved:rep.wonRevenue,percent:target?Math.round(rep.wonRevenue/target*100):0};});
  const reasons=[...new Set(losses.map(d=>d.lossReason || 'Other'))].map(reason=>{const rows=losses.filter(d=>(d.lossReason||'Other')===reason);return {reason,lostDeals:rows.length,sharePercent:losses.length?Math.round(rows.length/losses.length*100):0,lostValue:value(rows),lostValueDecimal:value(rows).toFixed(2)};});
  const month=crm.now.toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'}).slice(0,7);
  const nextDate=new Date(`${month}-01T00:00:00Z`);nextDate.setUTCMonth(nextDate.getUTCMonth()+1);
  const bucket=(key:string,label:string)=>{const rows=crm.visibleDeals.filter(d=>!stageOf(d)?.isWon&&!stageOf(d)?.isLost&&d.expectedClose.startsWith(key));return {label,dealsCount:rows.length,totalValue:value(rows),stages:stages.filter(s=>!s.isWon&&!s.isLost).map(s=>{const deals=rows.filter(d=>d.stageId===s.id);return {stageName:s.name,count:deals.length,value:value(deals)};})};};
  return {totalLeads:leads.length,dealsWon:wins.length,winRatePct:wins.length+losses.length?Math.round(wins.length/(wins.length+losses.length)*100):0,totalWonValue:value(wins),openPipelineCount:stageBars.filter(s=>!s.isWon&&!s.isLost).reduce((n,s)=>n+s.count,0),openPipelineValue:stageBars.filter(s=>!s.isWon&&!s.isLost).reduce((n,s)=>n+s.value,0),stageBars,sourceSegments:sources.map((s,i)=>({label:s.source,count:s.leadsCount,percent:s.sharePercent,color:['#6558DC','#3B82F6','#14B8A6','#28A76A'][i%4]})),sources,salespeople,targets,reasons,thisMonth:bucket(month,`This month (${month})`),nextMonth:bucket(nextDate.toISOString().slice(0,7),`Next month (${nextDate.toISOString().slice(0,7)})`)};
}
