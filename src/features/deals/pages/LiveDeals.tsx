import { FormEvent, useMemo, useState } from 'react';
import {
  Link,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  KanbanSquare,
  List,
  Plus,
  Pencil,
  FileSpreadsheet,
  Paperclip,
  History,
} from 'lucide-react';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import {
  Deal,
  LossOrUnqualifyReason,
  Pipeline,
  User,
} from '../../../types';
import { DealKanbanBoard } from '../components/DealKanbanBoard';
import { DealPipelineSummary } from '../components/DealPipelineSummary';
import { emitNotificationsChanged } from '../../notifications/components/LiveNotificationBell';
import { DealCloseModals } from '../components/DealCloseModals';
import {
  DealQuotationBuilder,
  QuoteLineItem,
} from '../components/DealQuotationBuilder';
import LiveTimeline from '../../activities/components/LiveTimeline';
import LiveAttachments from '../../activities/components/LiveAttachments';
import { Modal } from '../../../shared/ui/Modal';
import { formatBDT } from '../../../shared/utils/formatters';

function buildQuoteCsv(
  deal: Deal,
  items: QuoteLineItem[],
  subtotal: number,
  discountPct: number,
  discountAmt: number,
  vatPct: number,
  vatAmt: number,
  grandTotal: number,
) {
  const esc = (v: string | number) =>
    '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [
    ['SalesDesk CRM Commercial Quotation'],
    ['Deal', deal.title],
    ['Company', deal.companyName || ''],
    ['Generated', new Date().toISOString().slice(0, 10)],
    [],
    ['Description', 'Qty', 'Unit Price (BDT)', 'Line Total (BDT)'],
    ...items.map((i) => [i.description, i.qty, i.unitPrice, i.qty * i.unitPrice]),
    [],
    ['Subtotal', '', '', subtotal],
    [`Discount (${discountPct}%)`, '', '', -discountAmt],
    [`VAT (${vatPct}%)`, '', '', vatAmt],
    ['Grand Total (BDT)', '', '', grandTotal],
  ];
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

function DealsWorkspace({ user }: { user: User }) {
  const [params, setParams] = useSearchParams();
  const [revision, bump] = useState(0);
  const [view, setView] = useState<'board' | 'list'>(
    params.get('view') === 'list' ? 'list' : 'board',
  );
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  const page = Math.max(1, Number(params.get('page')) || 1);
  const search = params.get('search') || '';
  const companyId = params.get('companyId') || '';
  const requestedPipelineId = params.get('pipelineId') || '';

  const pipelinesRes = useResource<Pipeline[]>('/pipelines', revision);
  const pipelines = pipelinesRes.result?.data || [];
  const activePipeline =
    pipelines.find((p) => p.id === requestedPipelineId) || pipelines[0];

  const query = new URLSearchParams({
    ...(companyId ? { companyId } : {}),
    ...(activePipeline && view === 'board' ? { pipelineId: activePipeline.id } : {}),
    search,
    pageSize: view === 'board' ? '100' : '25',
    page: view === 'board' ? '1' : String(page),
  });
  const dealsRes = useResource<Deal[]>(
    '/deals?' + query.toString(),
    revision,
  );
  const deals = dealsRes.result?.data || [];

  // Modal states for Create, Won, Lost, Reopen
  const [createStageId, setCreateStageId] = useState<string | null>(null);
  const [dealToClose, setDealToClose] = useState<Deal | null>(null);
  const [wonValue, setWonValue] = useState('');
  const [wonModalOpen, setWonModalOpen] = useState(false);
  const [lostModalOpen, setLostModalOpen] = useState(false);
  const [lossReason, setLossReason] = useState<LossOrUnqualifyReason>('Price');
  const [reopenTarget, setReopenTarget] = useState<{
    deal: Deal;
    stageId: string;
    stageName: string;
  } | null>(null);

  const summary = useMemo(() => {
    const stages = activePipeline?.stages || [];
    const stageById = new Map(stages.map((s) => [s.id, s]));
    let totalPipelineValue = 0;
    let weightedForecastValue = 0;
    let wonValueTotal = 0;
    let totalVal = 0;
    for (const d of deals) {
      const val = Number(d.valueDecimal ?? d.value ?? 0) || 0;
      totalVal += val;
      const st = stageById.get(d.stageId);
      if (st?.isWon) {
        wonValueTotal += val;
      } else if (!st?.isLost) {
        totalPipelineValue += val;
        const prob = st?.probability ?? 50;
        weightedForecastValue += (val * prob) / 100;
      }
    }
    return {
      totalPipelineValue,
      weightedForecastValue,
      wonValue: wonValueTotal,
      avgDealSize: deals.length ? totalVal / deals.length : 0,
    };
  }, [deals, activePipeline]);

  function onDragStart(e: React.DragEvent, dealId: string) {
    e.dataTransfer.setData('text/plain', dealId);
  }
  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  async function onDrop(e: React.DragEvent, targetStageId: string) {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain');
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stageId === targetStageId || !activePipeline) return;

    const currentStage = activePipeline.stages.find((s) => s.id === deal.stageId);
    const targetStage = activePipeline.stages.find((s) => s.id === targetStageId);
    if (!targetStage) return;

    setActionError('');
    setNotice('');

    if (currentStage?.isWon || currentStage?.isLost) {
      if (user.role !== 'admin') {
        setActionError('Only administrators can reopen a closed deal.');
        return;
      }
      if (!targetStage.isWon && !targetStage.isLost) {
        setReopenTarget({
          deal,
          stageId: targetStage.id,
          stageName: targetStage.name,
        });
        return;
      }
    }

    if (targetStage.isWon) {
      setDealToClose(deal);
      setWonValue(String(deal.valueDecimal ?? deal.value ?? ''));
      setWonModalOpen(true);
      return;
    }

    if (targetStage.isLost) {
      setDealToClose(deal);
      setLossReason('Price');
      setLostModalOpen(true);
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/deals/' + encodeURIComponent(deal.id) + '/stage', {
        method: 'POST',
        body: { stageId: targetStage.id, version: deal.version },
      });
      setNotice(`Moved "${deal.title}" to ${targetStage.name}.`);
      bump((n) => n + 1);
      emitNotificationsChanged();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function confirmWon(e: FormEvent) {
    e.preventDefault();
    if (!dealToClose) return;
    setSaving(true);
    setActionError('');
    try {
      await apiRequest('/deals/' + encodeURIComponent(dealToClose.id) + '/won', {
        method: 'POST',
        body: { value: wonValue, version: dealToClose.version },
      });
      setWonModalOpen(false);
      setNotice(`Closed "${dealToClose.title}" as Won.`);
      setDealToClose(null);
      bump((n) => n + 1);
      emitNotificationsChanged();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function confirmLost() {
    if (!dealToClose) return;
    setSaving(true);
    setActionError('');
    try {
      await apiRequest('/deals/' + encodeURIComponent(dealToClose.id) + '/lost', {
        method: 'POST',
        body: { lossReason, version: dealToClose.version },
      });
      setLostModalOpen(false);
      setNotice(`Marked "${dealToClose.title}" as Lost (${lossReason}).`);
      setDealToClose(null);
      bump((n) => n + 1);
      emitNotificationsChanged();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function confirmReopen(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reopenTarget) return;
    const reopenReason = String(
      new FormData(e.currentTarget).get('reopenReason') || '',
    ).trim();
    if (!reopenReason) return;
    setSaving(true);
    setActionError('');
    try {
      await apiRequest(
        '/deals/' + encodeURIComponent(reopenTarget.deal.id) + '/stage',
        {
          method: 'POST',
          body: {
            stageId: reopenTarget.stageId,
            reopenReason,
            version: reopenTarget.deal.version,
          },
        },
      );
      setNotice(
        `Reopened "${reopenTarget.deal.title}" to ${reopenTarget.stageName}.`,
      );
      setReopenTarget(null);
      bump((n) => n + 1);
      emitNotificationsChanged();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function createDeal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activePipeline) return;
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setActionError('');
    try {
      await apiRequest('/deals', {
        method: 'POST',
        body: {
          title: String(fd.get('title') || '').trim(),
          pipelineId: String(fd.get('pipelineId') || activePipeline.id),
          stageId: String(
            fd.get('stageId') || createStageId || activePipeline.stages[0]?.id,
          ),
          value: String(fd.get('value') || '').trim() || undefined,
          companyName: String(fd.get('companyName') || '').trim() || undefined,
          expectedClose:
            String(fd.get('expectedClose') || '').trim() || undefined,
          notes: String(fd.get('notes') || '').trim() || undefined,
        },
      });
      setCreateStageId(null);
      setNotice('Created new opportunity.');
      bump((n) => n + 1);
      emitNotificationsChanged();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function switchView(nextView: 'board' | 'list') {
    setView(nextView);
    const next = new URLSearchParams(params);
    next.set('view', nextView);
    next.delete('page');
    setParams(next);
  }

  const normalizedDeals = useMemo(
    () =>
      deals.map((d) => ({
        ...d,
        value: Number(d.valueDecimal ?? d.value ?? 0) || 0,
      })),
    [deals],
  );

  return (
    <>
      <div className="heading">
        <div>
          <h1>Deals pipeline</h1>
          {companyId && (
            <p style={{ margin: '-8px 0 0' }}>
              <Link to={'/companies/' + encodeURIComponent(companyId)}>
                ← Company details
              </Link>
            </p>
          )}
        </div>
        <div className="actions">
          {pipelines.length > 1 && (
            <select
              aria-label="Select pipeline"
              value={activePipeline?.id || ''}
              onChange={(e) => {
                const next = new URLSearchParams(params);
                next.set('pipelineId', e.target.value);
                setParams(next);
              }}
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <div className="tabs" role="tablist" aria-label="Deals view">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'board'}
              className={view === 'board' ? 'active' : ''}
              onClick={() => switchView('board')}
            >
              <KanbanSquare size={15} /> Board
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'list'}
              className={view === 'list' ? 'active' : ''}
              onClick={() => switchView('list')}
            >
              <List size={15} /> List
            </button>
          </div>
          {activePipeline && (
            <button
              type="button"
              className="primary"
              onClick={() =>
                setCreateStageId(activePipeline.stages[0]?.id || '')
              }
              style={{ gap: 6 }}
            >
              <Plus size={15} /> New deal
            </button>
          )}
        </div>
      </div>

      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {actionError && (
        <p role="alert" className="problem">
          {actionError}
        </p>
      )}

      {activePipeline && dealsRes.result && (
        <DealPipelineSummary
          totalPipelineValue={summary.totalPipelineValue}
          weightedForecastValue={summary.weightedForecastValue}
          wonValue={summary.wonValue}
          avgDealSize={summary.avgDealSize}
          filteredDealsCount={deals.length}
        />
      )}

      <section className="panel">
        <form
          className="actions"
          style={{ marginBottom: 14 }}
          onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get('q') || '');
            const next = new URLSearchParams(params);
            if (q) next.set('search', q);
            else next.delete('search');
            next.delete('page');
            setParams(next);
          }}
        >
          <label>
            Search deals
            <input
              name="q"
              type="search"
              defaultValue={search}
              key={search}
              placeholder="Deal title or company…"
            />
          </label>
          <button type="submit">Search</button>
          {dealsRes.result && (
            <span className="subtle">
              {dealsRes.result.meta.total} opportunities
            </span>
          )}
        </form>

        {!pipelinesRes.result || !dealsRes.result ? (
          <LoadState error={pipelinesRes.error || dealsRes.error} />
        ) : view === 'board' && activePipeline ? (
          <DealKanbanBoard
            activePipeline={activePipeline}
            filteredDeals={normalizedDeals}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onQuickAddDealToStage={(stageId) => setCreateStageId(stageId)}
          />
        ) : (
          <>
            {!deals.length && <p>No matching opportunities.</p>}
            <ul className="rows">
              {deals.map((d) => {
                const st = activePipeline?.stages.find(
                  (s) => s.id === d.stageId,
                );
                return (
                  <li key={d.id}>
                    <div>
                      <Link to={d.id + '?' + params}>{d.title}</Link>
                      <p>
                        {d.companyName || 'No company'}
                        {st ? ` · ${st.name}` : ''}
                      </p>
                    </div>
                    <div className="actions">
                      {st && (
                        <span
                          className={
                            'pill ' +
                            (st.isWon ? 'success' : st.isLost ? 'danger' : 'info')
                          }
                        >
                          {st.name}
                        </span>
                      )}
                      <span>
                        {d.valueDecimal && '৳ ' + d.valueDecimal + ' · '}
                        {d.ownerName}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="pager">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set('page', String(page - 1));
                  setParams(next);
                }}
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                type="button"
                disabled={page >= (dealsRes.result.meta.totalPages || 1)}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set('page', String(page + 1));
                  setParams(next);
                }}
              >
                Next
              </button>
            </div>
          </>
        )}
      </section>

      {/* Create Deal Modal */}
      <Modal
        isOpen={createStageId !== null && Boolean(activePipeline)}
        onClose={() => setCreateStageId(null)}
        title="New opportunity"
        description="Creates a persisted deal in the selected pipeline stage."
      >
        {activePipeline && (
          <form onSubmit={createDeal} className="live-modal">
            <label>
              Deal title *
              <input name="title" required placeholder="e.g. ERP Rollout Phase 2" />
            </label>
            <div className="form-grid">
              <label>
                Stage
                <select name="stageId" defaultValue={createStageId || ''}>
                  {activePipeline.stages
                    .filter((s) => !s.isWon && !s.isLost)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Value (BDT)
                <input name="value" type="number" step="0.01" min="0" />
              </label>
            </div>
            <div className="form-grid">
              <label>
                Company name
                <input name="companyName" placeholder="Customer company" />
              </label>
              <label>
                Expected close date
                <input name="expectedClose" type="date" />
              </label>
            </div>
            <label>
              Notes
              <textarea name="notes" rows={3} />
            </label>
            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setCreateStageId(null)}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? 'Creating…' : 'Create deal'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Won Modal (captures actual close BDT value required by V2 API) */}
      <Modal
        isOpen={wonModalOpen}
        onClose={() => setWonModalOpen(false)}
        title="Confirm deal won"
        description="Enter the final booked amount in BDT to close this deal."
      >
        <form onSubmit={confirmWon} className="live-modal">
          <p>
            Closing <strong>{dealToClose?.title}</strong> as Won.
          </p>
          <label>
            Final booked value (BDT) *
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={wonValue}
              onChange={(e) => setWonValue(e.target.value)}
            />
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setWonModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Closing…' : 'Confirm won'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lost Modal (reuses DealCloseModals) */}
      <DealCloseModals
        dealToClose={dealToClose}
        isWonModalOpen={false}
        onCloseWonModal={() => {}}
        onConfirmWon={() => {}}
        isLostModalOpen={lostModalOpen}
        onCloseLostModal={() => setLostModalOpen(false)}
        lossReason={lossReason}
        onChangeLossReason={setLossReason}
        onConfirmLost={confirmLost}
      />

      {/* Admin Reopen Modal */}
      <Modal
        isOpen={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        title="Reopen closed deal"
        description="Reopening preserves prior close history in the audit log."
      >
        <form onSubmit={confirmReopen} className="live-modal">
          <p>
            Move <strong>{reopenTarget?.deal.title}</strong> to{' '}
            <strong>{reopenTarget?.stageName}</strong>?
          </p>
          <label>
            Reason for reopening *
            <input
              name="reopenReason"
              required
              maxLength={191}
              placeholder="e.g. Customer requested revised scope"
            />
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setReopenTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Reopening…' : 'Confirm reopen'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function DealTransition({
  deal,
  user,
  refresh,
}: {
  deal: Deal;
  user: User;
  refresh: () => void;
}) {
  const { result, error } = useResource<Pipeline[]>('/pipelines');
  const [stage, setStage] = useState(deal.stageId);
  const [saving, busy] = useState(false);
  const [failure, fail] = useState('');
  if (!result) return <LoadState error={error} />;
  const pipeline = result.data.find((p) => p.id === deal.pipelineId);
  const current = pipeline?.stages.find((s) => s.id === deal.stageId);
  const target = pipeline?.stages.find((s) => s.id === stage);
  const reopening = Boolean(
    (current?.isWon || current?.isLost) &&
      target &&
      !target.isWon &&
      !target.isLost,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    busy(true);
    fail('');
    try {
      await apiRequest('/deals/' + encodeURIComponent(deal.id), {
        method: 'PATCH',
        body: {
          ...Object.fromEntries(new FormData(e.currentTarget)),
          version: deal.version,
        },
      });
      refresh();
      emitNotificationsChanged();
    } catch (err) {
      fail(errorMessage(err));
    } finally {
      busy(false);
    }
  }
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>{pipeline?.name || 'Deal stage'}</h2>
        <span
          className={
            'pill ' +
            (current?.isWon ? 'success' : current?.isLost ? 'danger' : 'info')
          }
        >
          {current?.name || 'Unavailable'}
        </span>
      </div>
      {pipeline &&
        (!(current?.isLost || current?.isWon) || user.role === 'admin') && (
          <form onSubmit={submit}>
            <div className="filters">
              <label>
                Move to stage
                <select
                  name="stageId"
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                >
                  {pipeline.stages.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              {reopening && (
                <label>
                  Reason for reopening
                  <input name="reopenReason" required maxLength={191} />
                </label>
              )}
              {target?.isLost && (
                <label>
                  Loss reason
                  <select name="lossReason" required defaultValue="">
                    <option value="">Choose reason</option>
                    {[
                      'Price',
                      'Competitor',
                      'No Budget',
                      'No Response',
                      'Other',
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
              {target?.isWon && (
                <label>
                  Final value (BDT)
                  <input
                    type="number"
                    name="value"
                    step=".01"
                    min="0"
                    required
                    defaultValue={deal.valueDecimal}
                  />
                </label>
              )}
              <button
                className="primary"
                disabled={saving || stage === deal.stageId}
              >
                {saving
                  ? 'Saving…'
                  : reopening
                    ? 'Reopen deal'
                    : target?.isLost || target?.isWon
                      ? 'Confirm close'
                      : 'Move deal'}
              </button>
            </div>
            {failure && <p role="alert" className="problem">{failure}</p>}
          </form>
        )}
    </section>
  );
}

function DealDetail({ user }: { user: User }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [revision, bump] = useState(0);
  const [tab, setTab] = useState<'overview' | 'quote' | 'files'>('overview');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

  const { result, error } = useResource<Deal>(
    '/deals/' + encodeURIComponent(id!),
    revision,
  );

  // Quotation state
  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>([
    {
      id: 'qi-1',
      description: 'Core Software Subscription & Licensing (Annual)',
      qty: 1,
      unitPrice: 250000,
    },
    {
      id: 'qi-2',
      description: 'Implementation, Data Migration & Training',
      qty: 1,
      unitPrice: 120000,
    },
  ]);
  const [discountPct, setDiscountPct] = useState(5);
  const [vatPct, setVatPct] = useState(5);
  const [isQuotePreviewOpen, setIsQuotePreviewOpen] = useState(false);

  if (!result) return <LoadState error={error} />;
  const deal = result.data;
  const dealWithNumericValue: Deal = {
    ...deal,
    value: Number(deal.valueDecimal ?? deal.value ?? 0) || 0,
  };

  const quoteSubtotal = quoteItems.reduce(
    (s, i) => s + i.qty * i.unitPrice,
    0,
  );
  const quoteDiscountAmt = (quoteSubtotal * discountPct) / 100;
  const afterDiscount = quoteSubtotal - quoteDiscountAmt;
  const quoteVatAmt = (afterDiscount * vatPct) / 100;
  const quoteGrandTotal = Math.round((afterDiscount + quoteVatAmt) * 100) / 100;

  async function saveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/deals/' + encodeURIComponent(deal.id), {
        method: 'PATCH',
        body: {
          title: String(fd.get('title') || '').trim(),
          value: String(fd.get('value') || '').trim(),
          expectedClose:
            String(fd.get('expectedClose') || '').trim() || undefined,
          notes: String(fd.get('notes') || '').trim(),
          version: deal.version,
        },
      });
      setEditing(false);
      setNotice('Updated deal details.');
      bump((n) => n + 1);
      emitNotificationsChanged();
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function syncQuoteToDeal() {
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/deals/' + encodeURIComponent(deal.id), {
        method: 'PATCH',
        body: {
          value: quoteGrandTotal.toFixed(2),
          version: deal.version,
        },
      });
      const csv = buildQuoteCsv(
        dealWithNumericValue,
        quoteItems,
        quoteSubtotal,
        discountPct,
        quoteDiscountAmt,
        vatPct,
        quoteVatAmt,
        quoteGrandTotal,
      );
      const blob = new Blob([csv], { type: 'text/csv' });
      const form = new FormData();
      form.append(
        'file',
        blob,
        `Quotation_${deal.id}_${new Date().toISOString().slice(0, 10)}.csv`,
      );
      form.append('entityType', 'deal');
      form.append('entityId', deal.id);
      await apiRequest('/attachments', { method: 'POST', body: form });
      setNotice(
        `Synced deal value to ${formatBDT(quoteGrandTotal)} and attached CSV quotation sheet.`,
      );
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Link to={'/deals?' + params}>← Deals pipeline</Link>
      <div className="heading">
        <div>
          <h1>{deal.title}</h1>
          <p className="subtle" style={{ margin: '-10px 0 0' }}>
            {deal.companyName || 'Unlinked company'} · Owner: {deal.ownerName}
          </p>
        </div>
        <div className="actions">
          <div className="tabs" role="tablist" aria-label="Deal sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'overview'}
              className={tab === 'overview' ? 'active' : ''}
              onClick={() => setTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'quote'}
              className={tab === 'quote' ? 'active' : ''}
              onClick={() => setTab('quote')}
            >
              <FileSpreadsheet size={14} /> Quotation
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'files'}
              className={tab === 'files' ? 'active' : ''}
              onClick={() => setTab('files')}
            >
              <Paperclip size={14} /> Files & history
            </button>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Pencil size={14} /> Edit deal
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {failure && (
        <p role="alert" className="problem">
          {failure}
        </p>
      )}

      {tab === 'overview' && (
        <>
          <section className="panel">
            <h2>Record details</h2>
            <dl>
              {Object.entries({
                Owner: deal.ownerName,
                Company: deal.companyName,
                Contact: deal.contactName,
                'Value (BDT)': deal.valueDecimal
                  ? '৳ ' + deal.valueDecimal
                  : 'Unvalued',
                'Expected close': deal.expectedClose,
                'Closed at': deal.closedAt,
                'Loss reason': deal.lossReason,
                Notes: deal.notes,
              })
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <DealTransition
            deal={deal}
            key={deal.version}
            user={user}
            refresh={() => bump((n) => n + 1)}
          />

          <LiveTimeline type="deal" id={deal.id} />
        </>
      )}

      {tab === 'quote' && (
        <DealQuotationBuilder
          deal={dealWithNumericValue}
          quoteItems={quoteItems}
          setQuoteItems={setQuoteItems}
          discountPct={discountPct}
          setDiscountPct={setDiscountPct}
          vatPct={vatPct}
          setVatPct={setVatPct}
          quoteSubtotal={quoteSubtotal}
          quoteDiscountAmt={quoteDiscountAmt}
          quoteVatAmt={quoteVatAmt}
          quoteGrandTotal={quoteGrandTotal}
          isQuotePreviewOpen={isQuotePreviewOpen}
          setIsQuotePreviewOpen={setIsQuotePreviewOpen}
          onSyncQuoteToDeal={syncQuoteToDeal}
        />
      )}

      {tab === 'files' && (
        <>
          <LiveAttachments
            entityType="deal"
            entityId={deal.id}
            revision={revision}
          />
          <section className="panel">
            <div className="panel-header">
              <h2>Stage history</h2>
              <History size={16} aria-hidden="true" />
            </div>
            <ul className="rows">
              {deal.stageHistory?.map((s, i) => (
                <li key={i}>
                  <div>
                    <strong>{s.stageName}</strong>
                    {s.reason && <p>{s.reason}</p>}
                  </div>
                  <span>
                    {new Date(s.changedAt).toLocaleString('en-GB', {
                      timeZone: 'Asia/Dhaka',
                    })}{' '}
                    · {s.changedBy}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Modal
        isOpen={editing}
        onClose={() => setEditing(false)}
        title="Edit opportunity"
        description="Protected by optimistic concurrency version checks."
      >
        <form onSubmit={saveEdit} className="live-modal">
          <label>
            Title *
            <input name="title" required defaultValue={deal.title} />
          </label>
          <div className="form-grid">
            <label>
              Value (BDT)
              <input
                name="value"
                type="number"
                step="0.01"
                min="0"
                defaultValue={deal.valueDecimal || ''}
              />
            </label>
            <label>
              Expected close
              <input
                name="expectedClose"
                type="date"
                defaultValue={deal.expectedClose || ''}
              />
            </label>
          </div>
          <label>
            Notes
            <textarea name="notes" rows={3} defaultValue={deal.notes || ''} />
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default function LiveDeals({ user }: { user: User }) {
  return (
    <Routes>
      <Route index element={<DealsWorkspace user={user} />} />
      <Route path=":id" element={<DealDetail user={user} />} />
    </Routes>
  );
}
