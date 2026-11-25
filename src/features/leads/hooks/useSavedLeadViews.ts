import React, { useState, useEffect } from 'react';
import { LeadFilters, SavedLeadView } from '../model/leadFilters';
import {
  getSavedLeadViewsStorageKey,
  getBuiltInLeadViews,
  loadSavedLeadViews,
  saveLeadViewsToStorage,
} from '../model/leadViewStorage';

export function useSavedLeadViews(params: {
  currentUserId: string;
  filters: LeadFilters;
  dateError: string;
  onApplyViewFilters: (filters: LeadFilters, viewId: string) => void;
  showToast: (
    message: string,
    type?: 'success' | 'error' | 'warning' | 'info'
  ) => void;
}) {
  const { currentUserId, filters, dateError, onApplyViewFilters, showToast } = params;
  const savedViewsKey = getSavedLeadViewsStorageKey(currentUserId);
  const builtInViews = getBuiltInLeadViews(currentUserId);

  const [savedViews, setSavedViews] = useState<SavedLeadView[]>([]);
  const [activeViewId, setActiveViewId] = useState('all');
  const [saveViewOpen, setSaveViewOpen] = useState(false);
  const [viewName, setViewName] = useState('');
  const [viewNameError, setViewNameError] = useState('');

  useEffect(() => {
    setSavedViews(loadSavedLeadViews(savedViewsKey));
    setActiveViewId('all');
    setSaveViewOpen(false);
  }, [savedViewsKey]);

  const persistViews = (views: SavedLeadView[]) => {
    setSavedViews(views);
    const ok = saveLeadViewsToStorage(savedViewsKey, views);
    if (!ok) {
      showToast('View available for this session. Browser storage is unavailable.', 'warning');
    }
    return ok;
  };

  const applyView = (view: SavedLeadView) => {
    setActiveViewId(view.id);
    onApplyViewFilters({ ...view.filters }, view.id);
  };

  const handleSaveView = (event: React.FormEvent) => {
    event.preventDefault();
    const name = viewName.trim();
    if (!name || name.length > 40) {
      setViewNameError('Enter a name between 1 and 40 characters.');
      return;
    }
    if (
      [...builtInViews, ...savedViews].some(
        (view) => view.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setViewNameError('A view with this name already exists. Choose a different name.');
      return;
    }
    if (dateError) return;
    const view: SavedLeadView = {
      id: `saved-${crypto.randomUUID()}`,
      name,
      filters: { ...filters },
    };
    const stored = persistViews([...savedViews, view]);
    setActiveViewId(view.id);
    setSaveViewOpen(false);
    if (stored) showToast(`Saved view “${name}”`);
  };

  const removeSavedView = (viewId: string) => {
    persistViews(savedViews.filter((saved) => saved.id !== viewId));
    if (activeViewId === viewId) setActiveViewId('');
  };

  const openSaveViewModal = () => {
    setViewName('');
    setViewNameError('');
    setSaveViewOpen(true);
  };

  return {
    builtInViews,
    savedViews,
    activeViewId,
    setActiveViewId,
    saveViewOpen,
    setSaveViewOpen,
    viewName,
    setViewName,
    viewNameError,
    setViewNameError,
    applyView,
    handleSaveView,
    removeSavedView,
    openSaveViewModal,
  };
}
