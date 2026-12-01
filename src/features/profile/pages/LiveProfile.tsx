import { FormEvent, useState } from 'react';
import { User } from '../../../types';
import { apiRequest, setCsrfToken } from '../../../services/api/apiClient';
import { errorMessage } from '../../../app/live/resource';

export default function LiveProfile({
  user,
  updated,
}: {
  user: User;
  updated: (user: User) => void;
}) {
  const [pending, busy] = useState(false);
  const [message, report] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>, security: boolean) {
    e.preventDefault();
    busy(true);
    report('');
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    try {
      if (security) {
        const { data } = await apiRequest<{ csrfToken: string }>(
          '/auth/change-password',
          { method: 'POST', body },
        );
        setCsrfToken(data.csrfToken);
        form.reset();
      } else
        updated(
          (await apiRequest<User>('/profile', { method: 'PATCH', body })).data,
        );
      report(
        security
          ? 'Password changed. Other sessions were signed out.'
          : 'Profile saved.',
      );
    } catch (e) {
      report(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <h1>Profile</h1>
      <form className="panel editor" onSubmit={(e) => submit(e, false)}>
        <fieldset disabled={pending}>
          <h2>Account details</h2>
          <p>
            {user.email} · {user.teamName} · {user.role}
          </p>
          {(['name', 'phone', 'designation'] as const).map((key) => (
            <label key={key}>
              {key === 'name'
                ? 'Full name'
                : key === 'phone'
                  ? 'Phone'
                  : 'Job title'}
              <input
                name={key}
                defaultValue={user[key]}
                required={key === 'name'}
              />
            </label>
          ))}
          <button className="primary">Save profile</button>
        </fieldset>
      </form>
      <form className="panel editor" onSubmit={(e) => submit(e, true)}>
        <fieldset disabled={pending}>
          <h2>Change password</h2>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              name="currentPassword"
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              name="newPassword"
              required
            />
          </label>
          <button>Change password</button>
        </fieldset>
      </form>
      {message && <p role="status">{message}</p>}
    </>
  );
}
