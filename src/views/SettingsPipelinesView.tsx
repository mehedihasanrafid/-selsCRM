import React, { useState } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Zap,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
} from '../components/common/UIComponents';

// --- D36: PIPELINES MANAGEMENT VIEW ---
export const PipelinesView: React.FC = () => {
  const { pipelines, addPipeline, updatePipelineStages } = useCRM();
  const [selectedPipeId, setSelectedPipeId] = useState(pipelines[0].id);
  const [isAddPipeOpen, setIsAddPipeOpen] = useState(false);
  const [newPipeName, setNewPipeName] = useState('');
  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('#6558DC');

  const activePipeline = pipelines.find((p) => p.id === selectedPipeId) || pipelines[0];

  const handleMoveStage = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activePipeline.stages.length) return;
    const copy = [...activePipeline.stages];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    const reordered = copy.map((s, i) => ({ ...s, order: i + 1 }));
    updatePipelineStages(activePipeline.id, reordered);
  };

  const handleAddStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageName.trim()) return;
    const nextOrder = activePipeline.stages.length + 1;
    const updated = [
      ...activePipeline.stages,
      {
        id: `stage-${Date.now()}`,
        name: newStageName,
        color: newStageColor,
        order: nextOrder,
      },
    ];
    updatePipelineStages(activePipeline.id, updated);
    setNewStageName('');
  };

  const handleDeleteStage = (stageId: string) => {
    const updated = activePipeline.stages
      .filter((s) => s.id !== stageId)
      .map((s, i) => ({ ...s, order: i + 1 }));
    updatePipelineStages(activePipeline.id, updated);
  };

  const handleCreatePipeline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPipeName.trim()) return;
    addPipeline(newPipeName, [
      { name: 'New', color: '#6558DC', order: 1 },
      { name: 'Contacted', color: '#3B82F6', order: 2 },
      { name: 'Proposal Sent', color: '#0EA5E9', order: 3 },
      { name: 'Negotiation', color: '#14B8A6', order: 4 },
      { name: 'Won', color: '#28A76A', order: 5, isWon: true },
      { name: 'Lost', color: '#DB5867', order: 6, isLost: true },
    ]);
    setIsAddPipeOpen(false);
    setNewPipeName('');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Pipelines Management
            </h1>
            <Badge variant="primary" size="sm">
              D36 · {pipelines.length} Pipelines
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Create multiple pipelines, add custom stages, and reorder stage sequences.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddPipeOpen(true)}
        >
          New Pipeline
        </Button>
      </div>

      {/* Pipeline Selector Tabs */}
      <div className="flex items-center gap-2">
        {pipelines.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelectedPipeId(p.id)}
            className={`px-3.5 py-2 rounded-[5px] text-xs font-bold transition-colors cursor-pointer ${
              activePipeline.id === p.id
                ? 'bg-[#6558DC] text-white shadow-2xs'
                : 'bg-white border border-[#DCE1EE] text-[#18213D] hover:bg-[#F6F7FC]'
            }`}
          >
            {p.name} ({p.stages.length} stages)
          </button>
        ))}
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DCE1EE]">
          <div>
            <h3 className="text-sm font-bold text-[#18213D]">{activePipeline.name}</h3>
            <span className="text-xs text-[#667085]">
              Use the up/down arrows to reorder stages on the Kanban board.
            </span>
          </div>
          {activePipeline.isDefault && <Badge variant="success">Default Pipeline</Badge>}
        </div>

        <div className="space-y-2">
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
                  className="w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: stage.color }}
                />
                <span className="text-xs font-bold text-[#18213D]">{stage.name}</span>
                {stage.isWon && (
                  <Badge variant="success" size="sm">
                    Closed Won
                  </Badge>
                )}
                {stage.isLost && (
                  <Badge variant="danger" size="sm">
                    Closed Lost
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleMoveStage(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 text-[#667085] hover:text-[#18213D] disabled:opacity-30 cursor-pointer"
                  title="Move stage up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleMoveStage(idx, 1)}
                  disabled={idx === activePipeline.stages.length - 1}
                  className="p-1 text-[#667085] hover:text-[#18213D] disabled:opacity-30 cursor-pointer"
                  title="Move stage down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {!stage.isWon && !stage.isLost && (
                  <button
                    onClick={() => handleDeleteStage(stage.id)}
                    className="p-1 text-[#667085] hover:text-[#DB5867] ml-1 cursor-pointer"
                    title="Delete stage"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add Stage Inline Form */}
        <form
          onSubmit={handleAddStage}
          className="pt-3 border-t border-[#DCE1EE] flex flex-col sm:flex-row items-end gap-3"
        >
          <div className="flex-1 w-full">
            <TextInput
              label="Add New Stage to Pipeline"
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              placeholder="e.g. Technical Security Review"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Color</label>
            <input
              type="color"
              value={newStageColor}
              onChange={(e) => setNewStageColor(e.target.value)}
              className="h-9 w-14 border border-[#DCE1EE] rounded cursor-pointer"
            />
          </div>
          <Button type="submit" size="md">
            + Add Stage
          </Button>
        </form>
      </Card>

      <Modal
        isOpen={isAddPipeOpen}
        onClose={() => setIsAddPipeOpen(false)}
        title="Create New Pipeline (D36)"
      >
        <form onSubmit={handleCreatePipeline} className="space-y-4">
          <TextInput
            label="Pipeline Name *"
            value={newPipeName}
            onChange={(e) => setNewPipeName(e.target.value)}
            placeholder="e.g. Government Tender Projects"
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddPipeOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Pipeline</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D40: AUTOMATION RULE BUILDER VIEW ---
export const AutomationsView: React.FC = () => {
  const { automations, toggleAutomation, addAutomation } = useCRM();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState<'lead' | 'deal' | 'task'>('lead');
  const [whenTrigger, setWhenTrigger] = useState('New Lead Created');
  const [ifCondition, setIfCondition] = useState('Source = Facebook Ads');
  const [thenAction, setThenAction] = useState('Assign to Team Alpha & Create Call Task');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addAutomation({
      name,
      entityType,
      whenTrigger,
      ifCondition,
      thenAction,
      enabled: true,
    });
    setIsAddOpen(false);
    setName('');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Automation Rule Builder
            </h1>
            <Badge variant="primary" size="sm">
              D40 · Optional Enhancement
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Configure When / If / Then workflow triggers across leads, deals, and tasks.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddOpen(true)}
        >
          New Automation Rule
        </Button>
      </div>

      <div className="space-y-3">
        {automations.map((rule) => (
          <Card
            key={rule.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <Zap
                  className={`w-4 h-4 ${
                    rule.enabled ? 'text-[#6558DC]' : 'text-[#667085]'
                  }`}
                />
                <span className="font-bold text-sm text-[#18213D]">{rule.name}</span>
                <Badge variant={rule.enabled ? 'success' : 'neutral'}>
                  {rule.enabled ? 'Active' : 'Paused'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4338CA] font-semibold">
                  WHEN: {rule.whenTrigger}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-semibold">
                  IF: {rule.ifCondition}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#15803D] font-semibold">
                  THEN: {rule.thenAction}
                </span>
              </div>
            </div>

            <Button
              size="sm"
              variant={rule.enabled ? 'outline' : 'primary'}
              onClick={() => toggleAutomation(rule.id)}
            >
              {rule.enabled ? 'Disable Rule' : 'Enable Rule'}
            </Button>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Create Automation Rule (D40)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <TextInput
            label="Rule Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Fast-Track Trade Fair Leads"
            required
          />
          <Select
            label="Entity"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value as any)}
          >
            <option value="lead">Lead</option>
            <option value="deal">Deal</option>
            <option value="task">Task</option>
          </Select>
          <TextInput
            label="WHEN (Trigger) *"
            value={whenTrigger}
            onChange={(e) => setWhenTrigger(e.target.value)}
            required
          />
          <TextInput
            label="IF (Condition) *"
            value={ifCondition}
            onChange={(e) => setIfCondition(e.target.value)}
            required
          />
          <TextInput
            label="THEN (Action) *"
            value={thenAction}
            onChange={(e) => setThenAction(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Rule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D43: SYSTEM SETTINGS VIEW ---
export const SettingsView: React.FC = () => {
  const { showToast } = useCRM();
  const [currency, setCurrency] = useState('BDT (৳) - Bangladeshi Taka');
  const [timezone, setTimezone] = useState('Asia/Dhaka (GMT+6)');
  const [phoneFormat, setPhoneFormat] = useState('Bangladesh (+880) Standard');

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
            System Settings
          </h1>
          <Badge variant="primary" size="sm">
            D43
          </Badge>
        </div>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          BDT currency conventions, Asia/Dhaka timezone, +880 phone normalization, and system
          limits.
        </p>
      </div>

      <Card className="space-y-5">
        <h3 className="text-sm font-bold text-[#18213D] border-b border-[#DCE1EE] pb-2">
          Regional, Financial & Operational Policies
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Base Currency (Decimal-Safe)"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option>BDT (৳) - Bangladeshi Taka (Lakhs & Crores)</option>
          </Select>

          <Select
            label="Standard Time Zone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            <option>Asia/Dhaka (GMT+6)</option>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Phone Number Normalization"
            value={phoneFormat}
            onChange={(e) => setPhoneFormat(e.target.value)}
          >
            <option>Bangladesh (+880 / 01XXX-XXXXXX)</option>
          </Select>

          <TextInput
            label="Task Reminder Lead Time"
            defaultValue="30 minutes before due time (Email + In-App)"
            disabled
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextInput
            label="Attachment Size Limit (Company / Deal)"
            defaultValue="10 MB maximum per file"
            disabled
          />
          <TextInput
            label="Soft Delete Retention Window"
            defaultValue="30 days (Admin restore enabled)"
            disabled
          />
        </div>

        <div className="pt-4 border-t border-[#DCE1EE] flex items-center justify-between">
          <span className="text-xs text-[#667085]">
            Out-of-scope features (WhatsApp, SMS, Gmail sync, multi-tenancy) are disabled per
            specification.
          </span>
          <Button
            variant="primary"
            onClick={() => showToast('System configuration saved')}
          >
            Save Configuration
          </Button>
        </div>
      </Card>
    </div>
  );
};
