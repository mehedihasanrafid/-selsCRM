import React from 'react';
import { CustomField } from '../../types';
import { Select, TextInput } from './Input';
import { DatePicker } from './DatePicker';

export const CustomFieldsFormSection: React.FC<{
  entityType: 'lead' | 'contact' | 'company' | 'deal';
  fields: CustomField[];
  values: Record<string, any>;
  onChange: (name: string, val: any) => void;
  errors?: Record<string, string>;
}> = ({ entityType, fields, values, onChange, errors = {} }) => {
  const entityFields = fields.filter((f) => f.entityType === entityType);
  if (entityFields.length === 0) return null;

  return (
    <div className="pt-3 border-t border-[#DCE1EE] space-y-3">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
        Custom Fields ({entityType})
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entityFields.map((f) => {
          const val = values[f.name] ?? '';
          if (f.type === 'dropdown') {
            return (
              <Select
                key={f.id}
                label={`${f.label}${f.required ? ' *' : ''}`}
                error={errors[`customFields.${f.name}`]}
                value={val}
                onChange={(e) => onChange(f.name, e.target.value)}
                required={f.required}
              >
                <option value="">Select {f.label}...</option>
                {(f.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            );
          }
          if (f.type === 'date') return <DatePicker key={f.id} label={`${f.label}${f.required ? ' *' : ''}`} value={val} onChange={(value) => onChange(f.name, value)} required={f.required} error={errors[`customFields.${f.name}`]} />;
          if (f.type === 'checkbox') {
            return (
              <label key={f.id} className="flex items-center gap-2 text-xs font-medium text-[#18213D] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!val}
                  onChange={(e) => onChange(f.name, e.target.checked)}
                  className="rounded text-[#6558DC]"
                />
                <span>
                  {f.label}
                  {f.required ? ' *' : ''}
                </span>
              </label>
            );
          }
          return (
            <TextInput
              key={f.id}
              label={`${f.label}${f.required ? ' *' : ''}`}
                error={errors[`customFields.${f.name}`]}
              type={f.type === 'number' ? 'number' : 'text'}
              value={val}
              onChange={(e) => onChange(f.name, e.target.value)}
              required={f.required}
              placeholder={`Enter ${f.label.toLowerCase()}...`}
            />
          );
        })}
      </div>
    </div>
  );
};
