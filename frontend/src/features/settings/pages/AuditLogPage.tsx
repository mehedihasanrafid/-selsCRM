import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Badge } from '../../../shared/ui';
import { formatDateTime } from '../../../shared/utils/formatters';

export const AuditLogPage: React.FC = () => {
  const { auditLogs } = useCRM();
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  const filtered = auditLogs.filter((l) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      l.actorName.toLowerCase().includes(q) ||
      l.entityType.toLowerCase().includes(q) ||
      (l.entityTitle || '').toLowerCase().includes(q);
    const matchesAction = actionFilter === 'All' || l.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              System Audit Log
            </h1>
            <Badge variant="primary" size="sm">
              D41 · {filtered.length} Events
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Immutable history of record creation, edits, reassignments, stage changes, and soft
            deletions with old vs. new values.
          </p>
        </div>
      </div>

      <Card noPadding className="overflow-hidden">
        <div className="p-3.5 border-b border-[#DCE1EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search actor, entity, or record..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px]"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-3 py-1.5 text-xs font-semibold"
          >
            <option value="All">All Actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="reassign">Reassign</option>
            <option value="stage_change">Stage Change</option>
            <option value="delete">Soft Delete</option>
            <option value="restore">Restore</option>
            <option value="merge">Merge</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 font-semibold">Timestamp (Asia/Dhaka)</th>
                <th className="py-3 px-3 font-semibold">Actor</th>
                <th className="py-3 px-3 font-semibold">Entity</th>
                <th className="py-3 px-3 font-semibold">Action</th>
                <th className="py-3 px-4 font-semibold">Old Value → New Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[#F6F7FC]">
                  <td className="py-3 px-4 text-[#667085] font-mono text-[11px]">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#18213D]">{log.actorName}</td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-[#6558DC]">{log.entityType}</span>
                    {log.entityTitle && (
                      <span className="text-[#667085] ml-1">({log.entityTitle})</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <Badge variant="neutral" size="sm">
                      {log.action.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-[#18213D]">
                    {log.oldValue && log.newValue ? (
                      <span>
                        <span className="line-through text-[#DB5867] mr-1.5">{log.oldValue}</span>→{' '}
                        <span className="font-semibold text-[#28A76A] ml-1">{log.newValue}</span>
                      </span>
                    ) : (
                      log.newValue || log.fieldChanged || 'Recorded'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
