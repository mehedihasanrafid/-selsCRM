import React from 'react';
import { User, Deal, Pipeline, TrashItem } from '../../../types';
import { formatBDT } from '../../../shared/utils/formatters';
import { ToastItem } from '../CRMContext';

export function createDealActions(deps: {
  currentUser: User;
  deals: Deal[];
  setDeals: React.Dispatch<React.SetStateAction<Deal[]>>;
  pipelines: Pipeline[];
  setTrashItems: React.Dispatch<React.SetStateAction<TrashItem[]>>;
  showToast: (message: string, type?: ToastItem['type']) => void;
}) {
  const { currentUser, deals, setDeals, pipelines, setTrashItems, showToast } = deps;

  const addDeal = (dealData: Omit<Deal, 'id' | 'created'>) => {
    const id = `deal-${Date.now()}`;
    const stageObj = pipelines
      .flatMap((p) => p.stages)
      .find((s) => s.id === dealData.stageId);
    const newDeal: Deal = {
      probability: stageObj?.probability ?? 25,
      priority: 'high',
      healthStatus: 'on_track',
      ...dealData,
      id,
      created: new Date().toISOString(),
      stageHistory: [
        {
          stageId: dealData.stageId,
          stageName: stageObj?.name || 'New',
          changedAt: new Date().toISOString(),
          changedBy: currentUser.name,
        },
      ],
      version: 1,
    };
    setDeals((prev) => [newDeal, ...prev]);
    showToast(`Deal "${newDeal.title}" (${formatBDT(newDeal.value)}) created`);
    return newDeal;
  };

  const updateDeal = (id: string, updates: Partial<Deal>) => {
    setDeals((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, ...updates, version: (d.version || 1) + 1 } : d
      )
    );
  };

  const moveDealStage = (
    id: string,
    newStageId: string
  ): { success: boolean; error?: string } => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return { success: false, error: 'Deal not found' };
    if (deal.stageId === newStageId) return { success: true };

    const allStages = pipelines.flatMap((p) => p.stages);
    const currentStage = allStages.find((s) => s.id === deal.stageId);
    const targetStage = allStages.find((s) => s.id === newStageId);
    if ((currentStage?.isWon || currentStage?.isLost) && currentUser.role !== 'admin') {
      const msg = 'Only an Admin can reopen or move a closed Won or Lost deal.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
    if (targetStage?.isLost && !deal.lossReason) {
      const msg = 'A loss reason is required before moving a deal to Lost.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
    const stageName = targetStage ? targetStage.name : newStageId;

    const historyEntry = {
      stageId: newStageId,
      stageName,
      changedAt: new Date().toISOString(),
      changedBy: currentUser.name,
    };

    updateDeal(id, {
      stageId: newStageId,
      probability: targetStage?.probability ?? deal.probability,
      lossReason: targetStage?.isLost ? deal.lossReason : undefined,
      stageHistory: [...(deal.stageHistory || []), historyEntry],
      ...(targetStage?.isWon ? { closedAt: new Date().toISOString() } : {}),
    });

    showToast(`Moved "${deal.title}" to ${stageName}`);
    return { success: true };
  };

  const markDealWon = (id: string) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    const pipe = pipelines.find((p) => p.id === deal.pipelineId) || pipelines[0];
    const wonStage = pipe.stages.find((s) => s.isWon) || { id: 'stage-won', name: 'Won' };
    moveDealStage(id, wonStage.id);
    showToast(
      `Congratulations! "${deal.title}" marked as WON (${formatBDT(deal.value)})!`,
      'success'
    );
  };

  const markDealLost = (id: string, reason: Deal['lossReason']) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    const pipe = pipelines.find((p) => p.id === deal.pipelineId) || pipelines[0];
    const lostStage = pipe.stages.find((s) => s.isLost) || {
      id: 'stage-lost',
      name: 'Lost',
    };

    updateDeal(id, {
      stageId: lostStage.id,
      probability: 0,
      lossReason: reason,
      closedAt: new Date().toISOString(),
      stageHistory: [
        ...(deal.stageHistory || []),
        {
          stageId: lostStage.id,
          stageName: `Lost (${reason})`,
          changedAt: new Date().toISOString(),
          changedBy: currentUser.name,
        },
      ],
    });

    showToast(`Deal "${deal.title}" marked Lost (Reason: ${reason})`, 'warning');
  };

  const deleteDeal = (id: string) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    setDeals((prev) => prev.filter((d) => d.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'deal',
        recordData: deal,
        title: `${deal.title} (${formatBDT(deal.value)})`,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Deal "${deal.title}" moved to Trash`, 'warning');
  };

  return {
    addDeal,
    updateDeal,
    moveDealStage,
    markDealWon,
    markDealLost,
    deleteDeal,
  };
}
