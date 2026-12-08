import React from 'react';

export const SALES_TEMPLATES = [
  {
    id: 'tpl-erp-intro',
    type: 'email',
    label: 'Initial ERP / Software Introduction',
    subject: 'Enterprise ERP & Automation Proposal for {company.name}',
    body: `Dear {contact.name},\n\nThank you for connecting with SalesDesk regarding {company.name}'s digital transformation initiatives. Based on our initial scoping, we have prepared an architecture overview covering inventory, accounting, and multi-branch reporting tailored for your team.\n\nCould we schedule a 20-minute walkthrough this Thursday at 3:00 PM?\n\nBest regards,\n{sender.name}\nSalesDesk Enterprise Team`,
  },
  {
    id: 'tpl-post-demo',
    type: 'email',
    label: 'Follow-Up After Technical Demo',
    subject: 'Follow-up & Commercial Quotation — {company.name}',
    body: `Hi {contact.name},\n\nGreat speaking with you and the {company.name} technical evaluation team today. As discussed, I have attached our commercial proposal ({deal.value}) including the 24/7 local SLA and data migration timeline.\n\nPlease let me know if any adjustments are needed before board review.\n\nWarm regards,\n{sender.name}`,
  },
  {
    id: 'tpl-sla-renewal',
    type: 'email',
    label: 'Annual AMC / SLA Renewal Notice',
    subject: 'Annual Support & SLA Renewal for {company.name}',
    body: `Dear {contact.name},\n\nYour annual support and infrastructure SLA for {company.name} is due for renewal next month. We have prepared the renewal schedule with zero-downtime priority coverage.\n\nBest regards,\n{sender.name}`,
  },
  {
    id: 'tpl-call-discovery',
    type: 'call',
    label: 'Discovery Call Script (BANT Qualification)',
    subject: 'Call — BANT Qualification & Requirement Scoping',
    body: `Spoke with {contact.name} at {company.name}.\n1. Budget: Confirmed allocation around {deal.value} for Q4.\n2. Authority: {contact.name} is key evaluator; MD sign-off required.\n3. Need: Multi-site inventory & automated VAT/BIN reporting.\n4. Timeline: Target go-live within 60 days.`,
  },
  {
    id: 'tpl-call-objection',
    type: 'call',
    label: 'Pricing & SLA Negotiation Script',
    subject: 'Call — Commercial Terms & SLA Discussion',
    body: `Discussed commercial quote ({deal.value}) with {contact.name} ({company.name}). Addressed questions on local hosting in Dhaka and 99.9% uptime SLA penalty clauses. Client requested 5% volume discount for 3-year commitment.`,
  },
];

export const SalesTemplatePicker: React.FC<{
  contactName?: string;
  companyName?: string;
  dealValueFormatted?: string;
  senderName?: string;
  onApply: (type: 'call' | 'email' | 'meeting' | 'note', subject: string, body: string) => void;
}> = ({
  contactName = 'Tanvir Hasan',
  companyName = 'Apex Industries Ltd.',
  dealValueFormatted = '৳ 12,00,000',
  senderName = 'Farhad Islam',
  onApply,
}) => {
  const applyTemplate = (tplId: string) => {
    const tpl = SALES_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const replaceVars = (str: string) =>
      str
        .replace(/\{contact\.name\}/g, contactName)
        .replace(/\{company\.name\}/g, companyName)
        .replace(/\{deal\.value\}/g, dealValueFormatted)
        .replace(/\{sender\.name\}/g, senderName);

    onApply(tpl.type as any, replaceVars(tpl.subject), replaceVars(tpl.body));
  };

  return (
    <div className="p-3 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-[#6558DC] uppercase tracking-wider">
          ⚡ Smart Sales Script & Email Templates
        </span>
        <span className="text-[10px] text-[#667085]">
          Auto-fills {'{contact.name}'} & {'{company.name}'}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SALES_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => applyTemplate(tpl.id)}
            className="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#DCE1EE] hover:border-[#6558DC] text-[#18213D] rounded-[4px] transition-colors cursor-pointer"
          >
            {tpl.type === 'email' ? '✉️ ' : '📞 '}
            {tpl.label}
          </button>
        ))}
      </div>
    </div>
  );
};
