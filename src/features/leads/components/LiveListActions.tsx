import { FormEvent, useState } from 'react';
import { apiEndpoint, apiRequest } from '../../../services/api/apiClient';
import { errorMessage } from '../../../app/live/resource';
import { Lead, User } from '../../../types';
import { emitNotificationsChanged } from '../../notifications/components/LiveNotificationBell';

export function ListActions({
  filters,
  apply,
  user,
  owners,
  selection,
  refresh,
}: {
  filters: URLSearchParams;
  apply: (q: URLSearchParams) => void;
  user: User;
  owners: User[];
  selection: Lead[];
  refresh: () => void;
}) {
  const key = 'salesdesk.live.view.' + user.id;
  const [saved, setSaved] = useState(() => {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  });
  const [message, feedback] = useState('');
  const [pending, busy] = useState(false);
  async function download() {
    busy(true);
    feedback('');
    try {
      const { data } = await apiRequest<{ id: string }>('/exports', {
        method: 'POST',
        body: { exportType: 'leads', filters: Object.fromEntries(filters) },
      });
      const a = document.createElement('a');
      a.href = apiEndpoint(
        '/exports/' + encodeURIComponent(data.id) + '/download',
      ).href;
      a.download = 'leads.csv';
      a.click();
    } catch (e) {
      feedback(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  async function assign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    busy(true);
    feedback('');
    try {
      const ownerId = new FormData(e.currentTarget).get('ownerId');
      await apiRequest('/leads/bulk-reassign', {
        method: 'POST',
        body: {
          ownerId,
          records: selection.map(({ id, version }) => ({ id, version })),
        },
      });
      feedback('Assigned ' + selection.length + ' leads.');
      emitNotificationsChanged();
      refresh();
    } catch (e) {
      feedback(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <div className="actions">
        <button
          onClick={() => {
            try {
              sessionStorage.setItem(key, filters.toString());
              setSaved(filters.toString());
              feedback('View saved for this tab.');
            } catch {
              feedback('Browser storage unavailable.');
            }
          }}
        >
          Save current view
        </button>
        {saved !== null && (
          <button onClick={() => apply(new URLSearchParams(saved))}>
            Open saved view
          </button>
        )}
        <button disabled={pending} onClick={download}>
          Export filtered leads
        </button>
      </div>
      {selection.length > 0 && (
        <form className="actions" onSubmit={assign}>
          <label>
            {selection.length} selected on this page
            <select name="ownerId" required defaultValue="">
              <option value="">Choose new owner</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <button disabled={pending}>Assign selected</button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
