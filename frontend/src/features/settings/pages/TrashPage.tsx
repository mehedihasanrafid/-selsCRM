import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { formatDateTime } from '../../../shared/utils/formatters';

export const TrashPage: React.FC = () => {
  const { trashItems, restoreTrashItem, permanentDeleteTrashItem } = useCRM();

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
            Trash & 30-Day Restore
          </h1>
          <Badge variant="primary" size="sm">
            D42 · {trashItems.length} Soft-Deleted Records
          </Badge>
        </div>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Soft-deleted leads, contacts, companies, and deals can be restored within 30 days.
        </p>
      </div>

      <Card noPadding className="overflow-hidden">
        {trashItems.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#667085]">
            Trash is currently empty. Soft-deleted records will appear here for 30 days.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 font-semibold">Record Title</th>
                <th className="py-3 px-3 font-semibold">Entity Type</th>
                <th className="py-3 px-3 font-semibold">Deleted By</th>
                <th className="py-3 px-3 font-semibold">Deleted At</th>
                <th className="py-3 px-3 font-semibold">Restore Window</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {trashItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F6F7FC]">
                  <td className="py-3 px-4 font-bold text-[#18213D]">{item.title}</td>
                  <td className="py-3 px-3 capitalize font-semibold text-[#6558DC]">
                    {item.entityType}
                  </td>
                  <td className="py-3 px-3 text-[#667085]">{item.deletedBy}</td>
                  <td className="py-3 px-3 text-[#667085]">{formatDateTime(item.deletedAt)}</td>
                  <td className="py-3 px-3">
                    <Badge variant="warning">{item.daysRemaining} days remaining</Badge>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <Button
                      size="sm"
                      variant="success"
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={() => restoreTrashItem(item.id)}
                    >
                      Restore (I15)
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[#DB5867]"
                      onClick={() => permanentDeleteTrashItem(item.id)}
                    >
                      Purge
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
};
