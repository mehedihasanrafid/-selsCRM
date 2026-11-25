import React from 'react';
import { Select, DatePicker } from '../../../shared/ui';
import type { User } from '../../../types';
import {
  dhakaDateKey,
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadFilters,
} from '../model/leadFilters';

interface ControlsProps {
  filters: LeadFilters;
  onChange: (updates: Partial<LeadFilters>) => void;
  users: User[];
  idPrefix: string;
  error: string;
}

export function LeadFilterControls({
  filters,
  onChange,
  users,
  idPrefix,
  error,
}: ControlsProps) {
  const errorId = `${idPrefix}-date-error`;
  const missingOwner =
    filters.owner !== 'All' && !users.some((user) => user.id === filters.owner);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <Select
          id={`${idPrefix}-status`}
          label="Status"
          value={filters.status}
          onChange={(event) => onChange({ status: event.target.value })}
        >
          <option value="All">All statuses</option>
          {LEAD_STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </Select>
        <Select
          id={`${idPrefix}-source`}
          label="Source"
          value={filters.source}
          onChange={(event) => onChange({ source: event.target.value })}
        >
          <option value="All">All sources</option>
          {LEAD_SOURCES.map((source) => (
            <option key={source}>{source}</option>
          ))}
        </Select>
        <Select
          id={`${idPrefix}-owner`}
          label="Owner"
          value={filters.owner}
          onChange={(event) => onChange({ owner: event.target.value })}
        >
          <option value="All">All owners</option>
          {missingOwner && <option value={filters.owner}>Unavailable owner</option>}
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </Select>
        <Select
          id={`${idPrefix}-created`}
          label="Created date"
          value={filters.datePreset}
          onChange={(event) => {
            const datePreset = event.target.value as LeadFilters['datePreset'];
            onChange({
              datePreset,
              ...(datePreset === 'custom'
                ? {
                    dateFrom: filters.dateFrom || dhakaDateKey(new Date()),
                    dateTo: filters.dateTo || dhakaDateKey(new Date()),
                  }
                : { dateFrom: '', dateTo: '' }),
            });
          }}
        >
          <option value="any">Any time</option>
          <option value="today">Today</option>
          <option value="week">This week (Sun–Sat)</option>
          <option value="month">This month</option>
          <option value="custom">Custom range</option>
        </Select>
        <Select
          id={`${idPrefix}-sort`}
          label="Sort leads"
          value={filters.sort}
          onChange={(event) =>
            onChange({ sort: event.target.value as LeadFilters['sort'] })
          }
        >
          <option value="newest">Newest first</option>
          <option value="score">Highest lead score</option>
          <option value="budget">Highest budget</option>
          <option value="name">Name A–Z</option>
        </Select>
      </div>
      {filters.datePreset === 'custom' && (
        <div className="grid grid-cols-2 gap-3 max-w-lg">
          <DatePicker
            id={`${idPrefix}-from`}
            label="From date"
            value={filters.dateFrom}
            max="9999-12-31"
            invalid={!!error}
            describedBy={error ? errorId : undefined}
            onChange={(value) => onChange({ dateFrom: value })}
          />
          <DatePicker
            id={`${idPrefix}-to`}
            label="To date"
            value={filters.dateTo}
            max="9999-12-31"
            min={filters.dateFrom || undefined}
            invalid={!!error}
            describedBy={error ? errorId : undefined}
            onChange={(value) => onChange({ dateTo: value })}
          />
        </div>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[#DB5867]">
          {error}
        </p>
      )}
      {filters.datePreset !== 'any' && (
        <p className="text-[11px] text-[#667085]">
          Dates use Bangladesh time (UTC+6).
        </p>
      )}
    </div>
  );
}
