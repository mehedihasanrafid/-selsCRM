import type { Activity, Deal, Lead, Pipeline, Task, Team, User } from '../../../types';
import { dhakaDateKey, formatDateKey, sortTasks, taskStatus, timestamp } from '../../../shared/utils/dates';

export type DashboardPeriod = 'month' | 'lastMonth' | 'quarter';
export interface DateRange { start: string; end: string; label: string }

function monthsRange(today: string, offset: number, count = 1): [string, string] {
  const [year, month] = today.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1 + offset, 1));
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + count, 0));
  return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)];
}

export function dashboardRange(period: DashboardPeriod, now: Date): DateRange & { previous: DateRange } {
  const today = dhakaDateKey(now);
  const quarterOffset = -(Number(today.slice(5, 7)) - 1) % 3;
  const offset = period === 'lastMonth' ? -1 : period === 'quarter' ? quarterOffset : 0;
  const months = period === 'quarter' ? 3 : 1;
  const [start, end] = monthsRange(today, offset, months);
  const [previousStart, previousEnd] = monthsRange(today, offset - months, months);
  return { start, end, label: period === 'month' ? 'This month' : period === 'lastMonth' ? 'Last month' : 'This quarter', previous: { start: previousStart, end: previousEnd, label: 'Previous period' } };
}

export function inDateRange(value: string | undefined, range: DateRange): boolean {
  const key = value ? dhakaDateKey(value) : '';
  return !!key && key >= range.start && key <= range.end;
}

function stageOf(deal: Deal, pipelines: Pipeline[]) {
  return pipelines.find((pipeline) => pipeline.id === deal.pipelineId)?.stages.find((stage) => stage.id === deal.stageId);
}

export function wonDate(deal: Deal, pipelines: Pipeline[]): string | undefined {
  if (deal.closedAt && Number.isFinite(timestamp(deal.closedAt))) return deal.closedAt;
  const pipeline = pipelines.find((item) => item.id === deal.pipelineId);
  return [...(deal.stageHistory || [])].reverse().find((entry) =>
    (pipeline?.stages.find((stage) => stage.id === entry.stageId)?.isWon || entry.stageName.trim().toLowerCase() === 'won') && Number.isFinite(timestamp(entry.changedAt))
  )?.changedAt;
}

export function growth(current: number, previous: number) {
  if (!previous) return { label: current ? 'New' : '0%', direction: current ? 1 : 0 };
  const difference = (current - previous) / previous * 100;
  return { label: `${difference > 0 ? '+' : ''}${Math.round(difference)}%`, direction: Math.sign(difference) };
}

const colors = ['#6558DC', '#3B82F6', '#14B8A6', '#28A76A', '#E3A02B', '#DB5867', '#818CF8', '#94A3B8'];

export function buildDashboard(params: {
  leads: Lead[]; deals: Deal[]; tasks: Task[]; activities: Activity[];
  pipelines: Pipeline[]; users: User[]; teams: Team[]; ownerIds: string[];
  period: DashboardPeriod; now: Date;
}) {
  const { leads, deals, tasks, activities, pipelines, users, teams, ownerIds, period, now } = params;
  const range = dashboardRange(period, now);
  const newLeads = leads.filter((lead) => inDateRange(lead.created, range));
  const previousLeads = leads.filter((lead) => inDateRange(lead.created, range.previous));
  const won = deals.filter((deal) => stageOf(deal, pipelines)?.isWon);
  const periodWins = won.filter((deal) => inDateRange(wonDate(deal, pipelines), range));
  const previousWins = won.filter((deal) => inDateRange(wonDate(deal, pipelines), range.previous));
  const openDeals = deals.filter((deal) => { const stage = stageOf(deal, pipelines); return stage && !stage.isWon && !stage.isLost; });
  const openValue = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const wonValue = periodWins.reduce((sum, deal) => sum + deal.value, 0);
  const salesUsers = users.filter((user) => ownerIds.includes(user.id) && user.status === 'active' && user.role !== 'admin');
  const targetTotal = salesUsers.reduce((sum, user) => sum + user.targetThisMonth, 0);
  const currentMonth = dashboardRange('month', now);
  const currentMonthRevenue = won.filter((deal) => inDateRange(wonDate(deal, pipelines), currentMonth)).reduce((sum, deal) => sum + deal.value, 0);
  const stages = new Map<string, { name: string; count: number; value: number; color: string }>();
  for (const pipeline of pipelines) for (const stage of [...pipeline.stages].sort((a, b) => a.order - b.order)) {
    if (!stage.isWon && !stage.isLost && !stages.has(stage.name)) stages.set(stage.name, { name: stage.name, count: 0, value: 0, color: stage.color || colors[stages.size % colors.length] });
  }
  for (const deal of openDeals) {
    const stage = stages.get(stageOf(deal, pipelines)!.name)!;
    stage.count++; stage.value += deal.value;
  }
  const sources = new Map<string, number>();
  newLeads.forEach((lead) => sources.set(lead.source, (sources.get(lead.source) || 0) + 1));
  const sourceSegments = [...sources].sort((a, b) => b[1] - a[1]).map(([label, count], index) => ({ label, count, percent: count / newLeads.length * 100, color: colors[index % colors.length] }));
  const today = dhakaDateKey(now);
  const todayTasks = tasks.filter((task) => task.dueDate === today).sort(sortTasks);
  const overdueTasks = tasks.filter((task) => taskStatus(task, now) === 'overdue');
  const teamRows = teams.map((team, index) => {
    const members = salesUsers.filter((user) => user.teamId === team.id);
    const ids = members.map((user) => user.id);
    const wins = periodWins.filter((deal) => ids.includes(deal.ownerId));
    return { id: team.id, name: team.name, members: members.length,
      newLeads: newLeads.filter((lead) => ids.includes(lead.ownerId)).length,
      wins: wins.length, value: wins.reduce((sum, deal) => sum + deal.value, 0),
      target: members.reduce((sum, user) => sum + user.targetThisMonth, 0), color: colors[index % colors.length] };
  }).filter((team) => team.members > 0);
  return {
    range, rangeLabel: `${range.label} (${formatDateKey(range.start)} – ${formatDateKey(range.end)})`,
    newLeads: newLeads.length, leadGrowth: growth(newLeads.length, previousLeads.length), previousLeads: previousLeads.length,
    openDeals: openDeals.length, openValue, wonCount: periodWins.length, wonValue, wonGrowth: growth(periodWins.length, previousWins.length),
    overdueTasks: overdueTasks.length, todayTasks, targetTotal, currentMonthRevenue,
    targetPercent: targetTotal > 0 ? Math.round(currentMonthRevenue / targetTotal * 100) : null,
    targetAvailable: period === 'month', funnelStages: [...stages.values()], sourceSegments, teamRows,
    recentLeads: [...newLeads].sort((a, b) => timestamp(b.created) - timestamp(a.created)).slice(0, 5),
    recentActivities: activities.filter((activity) => inDateRange(activity.timestamp, range)).sort((a, b) => timestamp(b.timestamp) - timestamp(a.timestamp)).slice(0, 5),
    missingWonDates: won.filter((deal) => !wonDate(deal, pipelines)).length,
    unknownStages: deals.filter((deal) => !stageOf(deal, pipelines)).length,
  };
}


export function pipelineFunnel(deals: Deal[], pipeline?: Pipeline) {
  const stages = [...(pipeline?.stages || [])].filter((stage) => !stage.isWon && !stage.isLost).sort((a, b) => a.order - b.order);
  const open = deals.filter((deal) => deal.pipelineId === pipeline?.id && stages.some((stage) => stage.id === deal.stageId));
  return {
    stages: stages.map((stage) => {
      const records = open.filter((deal) => deal.stageId === stage.id);
      return { name: stage.name, count: records.length, value: records.reduce((sum, deal) => sum + deal.value, 0), color: stage.color || '#6558DC' };
    }),
    count: open.length,
    value: open.reduce((sum, deal) => sum + deal.value, 0),
  };
}
