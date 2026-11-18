import React, { useState } from 'react';
import {
  GitBranch,
  Settings,
  Plus,
  Save,
  Check,
  Globe,
  Clock,
  DollarSign,
  ShieldAlert,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, TextInput, Select } from '../components/common/UIComponents';

export const PipelinesView: React.FC = () => {
  const { pipelines } = useCRM();
  const [activePipeline, setActivePipeline] = useState(pipelines[0]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Pipelines & Stage Manager</h1>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Configure multi-pipeline deal workflows, stages, probabilities and colors.
        </p>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DCE1EE]">
          <div>
            <h3 className="text-sm font-bold text-[#18213D]">{activePipeline.name}</h3>
            <span className="text-xs text-[#28A76A] font-semibold">Default Company Pipeline</span>
          </div>
          <Badge variant="primary">{activePipeline.stages.length} Stages</Badge>
        </div>

        <div className="space-y-2.5">
          {activePipeline.stages.map((stage, idx) => (
            <div
              key={stage.id}
              className="p-3 bg-[#F6F7FC] rounded-[5px] border border-[#DCE1EE] flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-[#172348] text-white flex items-center justify-center text-[10px] font-bold">
                  {idx + 1}
                </span>
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: stage.color }}
                />
                <span className="text-xs font-bold text-[#18213D]">{stage.name}</span>
                {stage.isWon && <Badge variant="success" size="sm">Won Stage</Badge>}
                {stage.isLost && <Badge variant="danger" size="sm">Lost Stage</Badge>}
              </div>
              <span className="text-xs text-[#667085]">Order #{stage.order}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const [currency, setCurrency] = useState('BDT (৳) - Bangladeshi Taka');
  const [timezone, setTimezone] = useState('Asia/Dhaka (GMT+6)');
  const [phoneFormat, setPhoneFormat] = useState('Bangladesh (+880) Standard');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">System Settings (D43)</h1>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Global CRM standards, currency formats, and time-zone localization.
        </p>
      </div>

      <Card className="space-y-5">
        <h3 className="text-sm font-bold text-[#18213D] border-b border-[#DCE1EE] pb-2">
          Locale & Financial Conventions
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select label="Base Currency" value={currency} onChange={e => setCurrency(e.target.value)}>
            <option>BDT (৳) - Bangladeshi Taka (Lakhs & Crores)</option>
          </Select>

          <Select label="Standard Time Zone" value={timezone} onChange={e => setTimezone(e.target.value)}>
            <option>Asia/Dhaka (GMT+6)</option>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select label="Phone Number Formatting" value={phoneFormat} onChange={e => setPhoneFormat(e.target.value)}>
            <option>Bangladesh (+880) Standard</option>
          </Select>

          <TextInput
            label="In-App Reminder Alert"
            defaultValue="30 minutes before due time"
            disabled
          />
        </div>

        <div className="pt-4 border-t border-[#DCE1EE] flex items-center justify-between">
          <span className="text-xs text-[#667085]">All audit events and timestamps adhere to Asia/Dhaka.</span>
          <Button variant="primary" onClick={handleSave}>
            {saved ? 'Settings Saved!' : 'Save Settings'}
          </Button>
        </div>
      </Card>
    </div>
  );
};
