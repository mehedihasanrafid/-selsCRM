import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Card, Badge, Button, Modal } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';
import { Deal } from '../../../types';

export interface QuoteLineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

interface DealQuotationBuilderProps {
  deal: Deal;
  quoteItems: QuoteLineItem[];
  setQuoteItems: React.Dispatch<React.SetStateAction<QuoteLineItem[]>>;
  discountPct: number;
  setDiscountPct: React.Dispatch<React.SetStateAction<number>>;
  vatPct: number;
  setVatPct: React.Dispatch<React.SetStateAction<number>>;
  quoteSubtotal: number;
  quoteDiscountAmt: number;
  quoteVatAmt: number;
  quoteGrandTotal: number;
  isQuotePreviewOpen: boolean;
  setIsQuotePreviewOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onSyncQuoteToDeal: () => void;
}

export const DealQuotationBuilder: React.FC<DealQuotationBuilderProps> = ({
  deal,
  quoteItems,
  setQuoteItems,
  discountPct,
  setDiscountPct,
  vatPct,
  setVatPct,
  quoteSubtotal,
  quoteDiscountAmt,
  quoteVatAmt,
  quoteGrandTotal,
  isQuotePreviewOpen,
  setIsQuotePreviewOpen,
  onSyncQuoteToDeal,
}) => {
  return (
    <>
      <Card className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DCE1EE]">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[#18213D]">
                Interactive Quotation & Commercial Proposal Builder
              </h2>
              <Badge variant="primary" size="sm">
                CPQ · BDT (৳)
              </Badge>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Configure software licenses, implementation fees, annual SLA, discount, and VAT for{' '}
              <strong>{deal.companyName}</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsQuotePreviewOpen(true)}
            >
              Preview Formal Quote Sheet
            </Button>
            <Button size="sm" variant="primary" onClick={onSyncQuoteToDeal}>
              Sync Total to Deal & Attach PDF
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Line Item Description</th>
                <th className="py-2.5 px-3 font-semibold w-24 text-center">Qty / Seats</th>
                <th className="py-2.5 px-3 font-semibold w-40 text-right">Unit Price (BDT)</th>
                <th className="py-2.5 px-3 font-semibold w-36 text-right">Line Total</th>
                <th className="py-2.5 px-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {quoteItems.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...quoteItems];
                        next[idx] = { ...item, description: e.target.value };
                        setQuoteItems(next);
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#DCE1EE] rounded text-xs font-medium text-[#18213D]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) => {
                        const next = [...quoteItems];
                        next[idx] = { ...item, qty: Math.max(1, Number(e.target.value)) };
                        setQuoteItems(next);
                      }}
                      className="w-full px-2 py-1.5 border border-[#DCE1EE] rounded text-xs text-center font-semibold"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => {
                        const next = [...quoteItems];
                        next[idx] = { ...item, unitPrice: Number(e.target.value) };
                        setQuoteItems(next);
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#DCE1EE] rounded text-xs text-right font-semibold"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-[#18213D]">
                    {formatBDT(item.qty * item.unitPrice)}
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    {quoteItems.length > 1 && (
                      <button
                        onClick={() =>
                          setQuoteItems(quoteItems.filter((q) => q.id !== item.id))
                        }
                        className="p-1 text-[#667085] hover:text-[#DB5867] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pt-3 border-t border-[#DCE1EE]">
          <Button
            size="sm"
            variant="outline"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() =>
              setQuoteItems([
                ...quoteItems,
                {
                  id: `qi-${Date.now()}`,
                  description: 'Custom API Integration / Biometric Attendance Module',
                  qty: 1,
                  unitPrice: 150000,
                },
              ])
            }
          >
            Add Line Item
          </Button>

          <div className="w-full max-w-xs space-y-2 text-xs bg-[#F6F7FC] p-4 rounded-[6px] border border-[#DCE1EE]">
            <div className="flex justify-between">
              <span className="text-[#667085]">Subtotal</span>
              <span className="font-semibold text-[#18213D]">
                {formatBDT(quoteSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Corporate Discount (%)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={discountPct}
                  onChange={(e) => setDiscountPct(Number(e.target.value))}
                  className="w-14 px-2 py-0.5 border border-[#DCE1EE] rounded text-right font-semibold"
                />
                <span className="text-[#DB5867] font-semibold">
                  - {formatBDT(quoteDiscountAmt)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Software VAT / Tax (%)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={vatPct}
                  onChange={(e) => setVatPct(Number(e.target.value))}
                  className="w-14 px-2 py-0.5 border border-[#DCE1EE] rounded text-right font-semibold"
                />
                <span className="text-[#18213D] font-semibold">
                  + {formatBDT(quoteVatAmt)}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-[#DCE1EE] flex justify-between items-baseline">
              <span className="font-bold text-[#18213D]">Net Payable (BDT)</span>
              <span className="text-base font-bold text-[#28A76A]">
                {formatBDT(quoteGrandTotal)}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* FORMAL PRINTABLE QUOTATION SHEET PREVIEW MODAL */}
      <Modal
        isOpen={isQuotePreviewOpen}
        onClose={() => setIsQuotePreviewOpen(false)}
        title={`Formal Commercial Quotation — ${deal.companyName}`}
        maxWidth="2xl"
      >
        <div className="space-y-5 text-xs">
          <div className="flex items-start justify-between pb-4 border-b border-[#DCE1EE]">
            <div>
              <div className="text-base font-bold text-[#6558DC]">SalesDesk CRM Enterprise</div>
              <div className="text-[#667085]">
                Gulshan Avenue, Dhaka 1212, Bangladesh · BIN: 001928374-0101
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-[#18213D]">
                QUOTATION #QT-2026-{deal.id.toUpperCase()}
              </div>
              <div className="text-[#667085]">Date: Nov 18, 2026 · Valid for 30 Days</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-[#F6F7FC] p-3.5 rounded-[5px] border border-[#DCE1EE]">
            <div>
              <div className="text-[10px] font-bold uppercase text-[#667085]">Prepared For</div>
              <div className="font-bold text-[#18213D] mt-0.5">{deal.contactName}</div>
              <div className="text-[#667085]">{deal.companyName}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-[#667085]">Prepared By</div>
              <div className="font-bold text-[#18213D] mt-0.5">{deal.ownerName}</div>
              <div className="text-[#667085]">SalesDesk Enterprise Division</div>
            </div>
          </div>

          <table className="w-full text-left border border-[#DCE1EE]">
            <thead className="bg-[#F6F7FC] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2 px-3">Description</th>
                <th className="py-2 px-3 text-center">Qty</th>
                <th className="py-2 px-3 text-right">Unit Price</th>
                <th className="py-2 px-3 text-right">Total (BDT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {quoteItems.map((q) => (
                <tr key={q.id}>
                  <td className="py-2 px-3 font-medium text-[#18213D]">{q.description}</td>
                  <td className="py-2 px-3 text-center">{q.qty}</td>
                  <td className="py-2 px-3 text-right">{formatBDT(q.unitPrice)}</td>
                  <td className="py-2 px-3 text-right font-bold">
                    {formatBDT(q.qty * q.unitPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#667085]">Subtotal:</span>
                <span className="font-semibold">{formatBDT(quoteSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#DB5867]">
                <span>Discount ({discountPct}%):</span>
                <span>- {formatBDT(quoteDiscountAmt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">VAT ({vatPct}%):</span>
                <span>+ {formatBDT(quoteVatAmt)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#DCE1EE] text-sm font-bold text-[#28A76A]">
                <span>Grand Total:</span>
                <span>{formatBDT(quoteGrandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsQuotePreviewOpen(false)}>
              Close Preview
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onSyncQuoteToDeal();
                setIsQuotePreviewOpen(false);
              }}
            >
              Approve, Sync Deal Value & Attach PDF
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
