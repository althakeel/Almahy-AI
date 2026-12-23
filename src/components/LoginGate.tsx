import React, { useState } from 'react';
import { Loader2, Lock, LogOut } from 'lucide-react';
import { endSession, isSignedIn, startSession } from '../auth';

/**
 * Shared-password gate for the dashboard. The password (DASHBOARD_PASSWORD on the server)
 * is checked by the server, so it is never part of the page code.
 */
export function LoginGate({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = useState<boolean>(isSignedIn);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/auth/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: value }),
      });
      if (r.ok) {
        startSession(value);
        setAuthed(true);
      } else if (r.status === 429) {
        setError('Too many attempts. Wait a minute and try again. · محاولات كثيرة، يرجى الانتظار دقيقة.');
      } else if (r.status === 404) {
        setError('The dashboard server is not connected. · خادم لوحة التحكم غير متصل.');
      } else {
        setError('That password is not correct. Try again. · كلمة المرور غير صحيحة.');
      }
    } catch {
      setError('The server did not answer. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    endSession();
    setValue('');
    setAuthed(false);
  };

  if (authed) {
    return (
      <>
        {children}
        <button
          onClick={signOut}
          className="fixed bottom-4 right-4 z-50 inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 shadow-xs hover:text-slate-900"
        >
          <LogOut size={14} />
          Sign out
        </button>
      </>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="soft-card w-full max-w-md p-8">
        <div className="flex flex-col items-center text-center">
          <span className="brand-mark">A</span>
          <h1 className="mt-5 text-2xl font-black text-slate-900">Almahy AI Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Staff sign-in · لوحة تحكم المكتب
          </p>
        </div>

        <form onSubmit={signIn} className="mt-8 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-600">Password · كلمة المرور</span>
            <div className="relative">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="password"
                autoFocus
                autoComplete="current-password"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter the dashboard password"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </label>

          {error && (
            <p className="text-xs font-semibold text-rose-600" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full justify-center py-3">
            {busy && <Loader2 size={15} className="animate-spin" />}
            Sign in · تسجيل الدخول
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400">
          Confidential. For authorised Almahy staff only. Access is limited to this browser session.
        </p>
      </div>
    </div>
  );
}
