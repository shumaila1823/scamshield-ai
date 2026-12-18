import { useState } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { UserProfile } from '../types.ts';
import { formatDateTime, readJsonSafe } from '../utils/format.ts';

interface ProfileViewProps {
  profile: UserProfile;
  onProfileUpdated: (profile: UserProfile) => void;
  onSignOut: () => void;
}

export function ProfileView({
  profile,
  onProfileUpdated,
  onSignOut,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setMessage({ type: 'err', text: 'Display name must be at least 2 characters.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await authFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: fullName.trim() }),
      });
      const data = await readJsonSafe<{ profile: UserProfile }>(res);
      if (!res.ok) throw new Error(data.error || 'Could not update profile.');
      onProfileUpdated(data.profile);
      setMessage({ type: 'ok', text: 'Profile updated.' });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
          Profile & Account
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your display name and review workspace privacy safeguards.
        </p>
      </div>

      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-slate-400"
            >
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={80}
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#070D19] px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-400">Email Address</p>
              <p className="mt-1 font-mono text-sm text-slate-200">{profile.email}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Workspace Role</p>
              <p className="mt-1 text-sm font-medium text-cyan-400">
                {profile.role === 'admin' ? 'Administrator' : 'Standard User'}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-400">Account Created</p>
            <p className="mt-1 font-mono text-xs tabular-nums text-slate-300">
              {formatDateTime(profile.createdAt)}
            </p>
          </div>

          {message && (
            <p
              className={`text-xs ${
                message.type === 'ok' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {message.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-300 transition-colors"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
          <div className="space-y-2 text-xs leading-relaxed text-slate-400">
            <h2 className="text-sm font-semibold text-slate-100">
              Session & Privacy Safeguards
            </h2>
            <p>
              Authentication uses Google Sign-In with short-lived server-verified session
              tokens held in memory—never persisted in browser localStorage.
            </p>
            <p>
              Every analysis report is isolated to your account ID on the server.
              Password changes and recovery are managed directly by your Google account.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
