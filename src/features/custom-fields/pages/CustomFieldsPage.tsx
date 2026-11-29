import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, Modal, TextInput, Select } from '../../../shared/ui';

export const CustomFieldsPage: React.FC = () => {
  const { customFields, addCustomField, deleteCustomField } = useCRM();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [entity, setEntity] = useState<'lead' | 'contact' | 'company' | 'deal'>('lead');
  const [label, setLabel] = useState('');
  const [type, setType] = useState<'text' | 'number' | 'date' | 'dropdown' | 'checkbox'>('text');
  const [required, setRequired] = useState(false);
  const [optionsText, setOptionsText] = useState('Option A, Option B, Option C');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    if ((await addCustomField({
      entityType: entity,
      name: label.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      label,
      type,
      required,
      options:
        type === 'dropdown'
          ? optionsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    })) === false) return;

    setIsAddOpen(false);
    setLabel('');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Custom Fields Builder
            </h1>
            <Badge variant="primary" size="sm">
              D37 · Dynamic Schema
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            No-code fields (text, number, date, dropdown, checkbox) automatically appear in forms
            and detail views.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddOpen(true)}
        >
          New Custom Field (I13)
        </Button>
      </div>

      <Card noPadding className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
            <tr>
              <th className="py-3 px-4 font-semibold">Entity</th>
              <th className="py-3 px-3 font-semibold">Display Label</th>
              <th className="py-3 px-3 font-semibold">Field Key</th>
              <th className="py-3 px-3 font-semibold">Data Type</th>
              <th className="py-3 px-3 font-semibold">Required</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1EE]">
            {customFields.map((cf) => (
              <tr key={cf.id} className="hover:bg-[#F6F7FC]">
                <td className="py-3 px-4 font-bold text-[#6558DC] capitalize">{cf.entityType}</td>
                <td className="py-3 px-3 font-bold text-[#18213D]">{cf.label}</td>
                <td className="py-3 px-3 font-mono text-[11px] text-[#667085]">{cf.name}</td>
                <td className="py-3 px-3 uppercase text-[10px] font-bold text-[#667085]">
                  {cf.type}
                  {cf.options && ` (${cf.options.join(', ')})`}
                </td>
                <td className="py-3 px-3">
                  <Badge variant={cf.required ? 'danger' : 'neutral'}>
                    {cf.required ? 'Required' : 'Optional'}
                  </Badge>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={async () => await deleteCustomField(cf.id)}
                    className="p-1 text-[#667085] hover:text-[#DB5867] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Custom Field Editor & Preview (I13)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Target CRM Entity *"
              value={entity}
              onChange={(e) => setEntity(e.target.value as any)}
            >
              <option value="lead">Lead</option>
              <option value="deal">Deal</option>
              <option value="contact">Contact</option>
              <option value="company">Company</option>
            </Select>
            <Select
              label="Field Type *"
              value={type}
              onChange={(e) => setType(e.target.value as any)}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
              <option value="dropdown">Dropdown</option>
              <option value="checkbox">Checkbox</option>
            </Select>
          </div>

          <TextInput
            label="Field Label *"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Factory Headcount"
            required
          />

          {type === 'dropdown' && (
            <TextInput
              label="Dropdown Options (comma-separated) *"
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              required
            />
          )}

          <label className="flex items-center gap-2 text-xs font-semibold text-[#18213D] cursor-pointer">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="rounded text-[#6558DC]"
            />
            <span>Require this field before saving {entity} forms</span>
          </label>

          {/* Live Preview Box */}
          <div className="p-3 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] space-y-1.5">
            <div className="text-[10px] font-bold uppercase text-[#667085]">Live Form Preview</div>
            <div className="text-xs font-semibold text-[#18213D]">
              {label || 'Field Label'} {required && <span className="text-[#DB5867]">*</span>}
            </div>
            <div className="text-[11px] text-[#667085]">
              Renders as a {type} control inside Add/Edit {entity} and Detail panels.
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Custom Field
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
