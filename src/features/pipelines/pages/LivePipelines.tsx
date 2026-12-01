import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { Modal } from '../../../shared/ui/Modal';
import { Pipeline, User } from '../../../types';

type PipelineStage = Pipeline['stages'][number];

export default function LivePipelines({ user }: { user: User }) {
  const [revision, bump] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [draftStages, setDraftStages] = useState<PipelineStage[] | null>(null);
  const [migrateToStageId, setMigrateToStageId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

  const isAdmin = user.role === 'admin';
  const { result, error } = useResource<Pipeline[]>('/pipelines', revision);
  const pipelines = result?.data || [];
  const active =
    pipelines.find((p) => p.id === selectedId) || pipelines[0] || null;
  const stages = draftStages ?? active?.stages ?? [];

  function startEdit(pipe: Pipeline) {
    setSelectedId(pipe.id);
    setDraftStages(pipe.stages.map((s) => ({ ...s })));
    setMigrateToStageId('');
    setFailure('');
    setNotice('');
  }

  function updateStage(index: number, patch: Partial<PipelineStage>) {
    if (!active) return;
    const base = draftStages ?? active.stages.map((s) => ({ ...s }));
    const next = base.map((s, i) => (i === index ? { ...s, ...patch } : s));
    setDraftStages(next);
  }

  function moveStage(index: number, delta: -1 | 1) {
    if (!active) return;
    const base = [...(draftStages ?? active.stages.map((s) => ({ ...s })))];
    const target = index + delta;
    if (target < 0 || target >= base.length) return;
    [base[index], base[target]] = [base[target], base[index]];
    setDraftStages(base.map((s, i) => ({ ...s, order: i + 1 })));
  }

  function addStage() {
    if (!active) return;
    const base = [...(draftStages ?? active.stages.map((s) => ({ ...s })))];
    base.push({
      id: '',
      name: 'New stage',
      color: '#3B82F6',
      order: base.length + 1,
      probability: 50,
    });
    setDraftStages(base);
  }

  function removeStage(index: number) {
    if (!active) return;
    const base = [...(draftStages ?? active.stages.map((s) => ({ ...s })))];
    if (base.length <= 2) return;
    base.splice(index, 1);
    setDraftStages(base.map((s, i) => ({ ...s, order: i + 1 })));
  }

  async function saveStages() {
    if (!active || !draftStages) return;
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest(
        '/pipelines/' + encodeURIComponent(active.id) + '/stages',
        {
          method: 'PUT',
          body: {
            stages: draftStages.map((s, idx) => ({
              id: s.id || undefined,
              name: s.name.trim(),
              color: s.color || '#6558DC',
              order: idx + 1,
              probability: Number(s.probability ?? 50),
              isWon: Boolean(s.isWon),
              isLost: Boolean(s.isLost),
            })),
            migrateToStageId: migrateToStageId || undefined,
          },
        },
      );
      setDraftStages(null);
      setMigrateToStageId('');
      setNotice(`Saved stages for ${active.name}.`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function createPipeline(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      const created = await apiRequest<Pipeline>('/pipelines', {
        method: 'POST',
        body: {
          name: String(fd.get('name') || '').trim(),
          isDefault: fd.get('isDefault') === 'on',
        },
      });
      setCreateOpen(false);
      setSelectedId(created.data.id);
      setDraftStages(null);
      setNotice(`Created pipeline "${created.data.name}".`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="heading">
        <h1>Sales pipelines</h1>
        {isAdmin && (
          <button
            type="button"
            className="primary"
            onClick={() => setCreateOpen(true)}
            style={{ gap: 6 }}
          >
            <Plus size={15} /> New pipeline
          </button>
        )}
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

      {!result ? (
        <LoadState error={error} />
      ) : (
        <>
          <div className="actions" style={{ marginBottom: 16 }}>
            {pipelines.map((p) => (
              <button
                key={p.id}
                type="button"
                className={active?.id === p.id ? 'primary' : ''}
                onClick={() => {
                  setSelectedId(p.id);
                  setDraftStages(null);
                  setFailure('');
                }}
              >
                {p.name}
                {p.isDefault ? ' (Default)' : ''}
              </button>
            ))}
          </div>

          {active && (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>{active.name} · Stages ({stages.length})</h2>
                  <p className="subtle" style={{ margin: '4px 0 0' }}>
                    {isAdmin
                      ? 'Edit stage names, win probabilities, colors, and ordering.'
                      : 'Read-only pipeline configuration (Admin required to modify).'}
                  </p>
                </div>
                {isAdmin && (
                  <div className="actions">
                    {!draftStages ? (
                      <button type="button" onClick={() => startEdit(active)}>
                        Edit stages
                      </button>
                    ) : (
                      <>
                        <button type="button" onClick={addStage}>
                          <Plus size={14} /> Add stage
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftStages(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="primary"
                          disabled={saving}
                          onClick={saveStages}
                          style={{ gap: 6 }}
                        >
                          <Save size={14} />
                          {saving ? 'Saving…' : 'Save stages'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {draftStages && (
                <div style={{ marginBottom: 12 }}>
                  <label>
                    Fallback stage if removing an in-use stage (optional)
                    <select
                      value={migrateToStageId}
                      onChange={(e) => setMigrateToStageId(e.target.value)}
                    >
                      <option value="">None needed</option>
                      {draftStages
                        .filter((s) => s.id)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
              )}

              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Stage name</th>
                      <th>Color</th>
                      <th>Probability %</th>
                      <th>Type</th>
                      {draftStages && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {stages.map((st, idx) => (
                      <tr key={st.id || `new-${idx}`}>
                        <td>{idx + 1}</td>
                        <td>
                          {draftStages ? (
                            <input
                              value={st.name}
                              onChange={(e) =>
                                updateStage(idx, { name: e.target.value })
                              }
                            />
                          ) : (
                            <strong>{st.name}</strong>
                          )}
                        </td>
                        <td>
                          {draftStages ? (
                            <input
                              type="color"
                              value={st.color || '#6558DC'}
                              onChange={(e) =>
                                updateStage(idx, { color: e.target.value })
                              }
                              style={{ width: 44, padding: 2 }}
                            />
                          ) : (
                            <span
                              className="pill"
                              style={{ borderColor: st.color }}
                            >
                              {st.color}
                            </span>
                          )}
                        </td>
                        <td>
                          {draftStages ? (
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={st.probability ?? 50}
                              onChange={(e) =>
                                updateStage(idx, {
                                  probability: Number(e.target.value),
                                })
                              }
                              style={{ width: 84 }}
                            />
                          ) : (
                            `${st.probability ?? 0}%`
                          )}
                        </td>
                        <td>
                          <span
                            className={
                              'pill ' +
                              (st.isWon
                                ? 'success'
                                : st.isLost
                                  ? 'danger'
                                  : 'info')
                            }
                          >
                            {st.isWon ? 'Won' : st.isLost ? 'Lost' : 'Open'}
                          </span>
                        </td>
                        {draftStages && (
                          <td>
                            <div className="actions" style={{ gap: 4 }}>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveStage(idx, -1)}
                                aria-label="Move stage up"
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === stages.length - 1}
                                onClick={() => moveStage(idx, 1)}
                                aria-label="Move stage down"
                              >
                                <ArrowDown size={14} />
                              </button>
                              {!st.isWon && !st.isLost && stages.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeStage(idx)}
                                  aria-label={`Remove ${st.name}`}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create sales pipeline"
        description="Initializes a new pipeline with standard open, won, and lost stages."
      >
        <form onSubmit={createPipeline} style={{ display: 'grid', gap: 12 }}>
          <label>
            Pipeline name *
            <input
              name="name"
              required
              placeholder="e.g. Cloud Retainer Sales"
            />
          </label>
          <label className="check">
            <input type="checkbox" name="isDefault" />
            Set as default pipeline
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create pipeline'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
