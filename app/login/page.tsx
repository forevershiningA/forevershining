'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type Mode = 'signin' | 'reset';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    setInfo('');
    setPassword('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Login failed');
        } else {
          router.push('/my-account');
        }
      } else {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Unable to send reset email');
        } else {
          setInfo(
            data.message ||
              'If an account with that email exists, a reset link has been sent.',
          );
        }
      }
    } catch {
      setError('Network error — please try again');
    } finally {
      setLoading(false);
    }
  }

  const isReset = mode === 'reset';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050301] px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/">
            <img
              src="/ico/forever-transparent-logo.png"
              alt="Forever Shining"
              className="mx-auto mb-6 h-12 opacity-90"
            />
          </Link>
          <h1 className="font-serif text-2xl text-white">
            {isReset ? 'Reset Password' : 'Sign in'}
          </h1>
          <p className="mt-1 text-sm text-white/40">
            Forever Shining Memorial Designs
          </p>
        </div>

        {isReset && (
          <div className="mb-5 space-y-3 text-sm leading-relaxed text-white/60">
            <p>
              If you have lost your password and cannot login, enter your login
              email address into the form below and click the Reset button.
            </p>
            <p>
              You will be sent an email with instructions on how to reset your
              login password.
            </p>
            <p className="italic">
              If you do not know your login email, unfortunately we will not be
              able to recover your account. You will need to{' '}
              <Link
                href="/register"
                className="text-[#D4A84F]/80 underline hover:text-[#D4A84F]"
              >
                Register again
              </Link>
              . Please{' '}
              <a
                href="mailto:admin@forevershining.com.au"
                className="text-[#D4A84F]/80 underline hover:text-[#D4A84F]"
              >
                Contact Us
              </a>{' '}
              for help.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs tracking-wider text-white/50 uppercase">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/25 transition-colors focus:border-[#D4A84F]/60 focus:ring-1 focus:ring-[#D4A84F]/30 focus:outline-none"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          {!isReset && (
            <div>
              <label className="mb-1.5 block text-xs tracking-wider text-white/50 uppercase">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/25 transition-colors focus:border-[#D4A84F]/60 focus:ring-1 focus:ring-[#D4A84F]/30 focus:outline-none"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm text-red-400/80">
              {error}
            </p>
          )}

          {info && (
            <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300/90">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full cursor-pointer rounded-lg bg-[#D4A84F] py-3 text-sm font-semibold text-[#1a0f05] transition-colors hover:bg-[#e8bc5e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? isReset
                ? 'Sending…'
                : 'Signing in…'
              : isReset
                ? 'Reset'
                : 'Sign in'}
          </button>

          <div className="pt-1 text-center">
            {isReset ? (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="cursor-pointer text-xs text-white/50 transition-colors hover:text-[#D4A84F]"
              >
                ← Login to an account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="cursor-pointer text-xs text-white/50 transition-colors hover:text-[#D4A84F]"
              >
                Forgot your password? Reset it
              </button>
            )}
          </div>
        </form>

        <p className="mt-8 text-center text-xs text-white/30">
          Need access?{' '}
          <a
            href="mailto:admin@forevershining.com.au"
            className="text-[#D4A84F]/70 hover:text-[#D4A84F]"
          >
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}
