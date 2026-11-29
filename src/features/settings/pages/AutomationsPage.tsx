import React, { useState } from 'react';
import { Plus, Zap } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, Modal, TextInput, Select } from '../../../shared/ui';

export const AutomationsPage: React.FC = () => {
  const { automations, toggleAutomation, addAutomation } = useCRM();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState<'lead' | 'deal' | 'task'>('lead');
  const [whenTrigger, setWhenTrigger] = useState('New Lead Created');
  const [ifCondition, setIfCondition] = useState('Source = Facebook Ads');
  const [thenAction, setThenAction] = useState('Assign to Team Alpha & Create Call Task');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if ((await addAutomation({
      name,
      entityType,
      whenTrigger,
      ifCondition,
      thenAction,
      enabled: true,
    })) === false) return;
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
              onClick={async () => await toggleAutomation(rule.id)}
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
