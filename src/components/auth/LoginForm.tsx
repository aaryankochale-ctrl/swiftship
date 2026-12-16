import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AuthField } from './AuthField';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SwiftShipLogo } from './SwiftShipLogo';

interface LoginFormProps {
  onSwitchToSignup: () => void;
  onSuccessRedirect: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginForm: React.FC<LoginFormProps> = ({
  onSwitchToSignup,
  onSuccessRedirect,
}) => {
  const { login, addToast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Inline simulated Forgot Password view
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    const trimmed = email.trim();
    if (!trimmed) {
      next.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmed)) {
      next.email = 'Please enter a valid email address.';
    }

    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    window.setTimeout(async () => {
      const result = await login({ email, password, rememberMe });
      if (!result.ok) {
        setSubmitting(false);
        setErrors({ form: result.error || 'Unable to sign in.' });
        return;
      }
      setSuccessMsg('Package verified. Opening your SwiftShip dashboard...');
      window.setTimeout(() => {
        onSuccessRedirect();
      }, 450);
    }, 220);
  };

  const handleSendRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = recoveryEmail.trim();
    if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
      setRecoveryError('Please enter a valid email address.');
      return;
    }
    setRecoveryError('');
    setRecoverySent(true);
    addToast(
      'Recovery Simulated',
      `Password reset preview triggered for ${trimmed}.`,
      'info'
    );
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-7">
        <div className="mb-6">
          <SwiftShipLogo />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-neutral-500">
          Sign in to your SwiftShip operations workspace.
        </p>
      </div>

      {forgotOpen ? (
        <form onSubmit={handleSendRecovery} noValidate className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111827]">Reset Password</h2>
            <button
              type="button"
              onClick={() => {
                setForgotOpen(false);
                setRecoverySent(false);
                setRecoveryError('');
              }}
              className="text-xs font-medium text-[#C96B2B] hover:underline"
            >
              Back to Login
            </button>
          </div>

          {recoverySent ? (
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs leading-relaxed text-[#374151]">
              Simulated reset complete for <strong>{recoveryEmail}</strong>. No external email is sent in this frontend demo.
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-neutral-500">
                Enter your account email to simulate sending a password reset link.
              </p>
              <AuthField
                label="Email Address"
                type="email"
                placeholder="name@company.com"
                value={recoveryEmail}
                onChange={(e) => {
                  setRecoveryEmail(e.target.value);
                  if (recoveryError) setRecoveryError('');
                }}
                error={recoveryError}
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] transition-colors"
              >
                Send Reset Link
              </button>
            </>
          )}
        </form>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {successMsg && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
            >
              {successMsg}
            </div>
          )}

          {errors.form && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {errors.form}
            </div>
          )}

          <AuthField
            label="Email Address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email || errors.form) {
                setErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
              }
            }}
            error={errors.email}
          />

          <AuthField
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            isPassword
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password || errors.form) {
                setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
              }
            }}
            error={errors.password}
          />

          <div className="flex items-center justify-between pt-0.5">
            <label className="inline-flex cursor-pointer items-center gap-2 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                  rememberMe
                    ? 'border-[#18181B] bg-[#18181B] text-white'
                    : 'border-neutral-300 bg-white'
                }`}
              >
                {rememberMe && <Check className="h-3 w-3 stroke-[2.8]" />}
              </span>
              <span className="text-xs font-medium text-[#374151]">Remember Me</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setRecoveryEmail(email);
                setForgotOpen(true);
              }}
              className="text-xs font-medium text-[#C96B2B] hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] disabled:opacity-60 transition-colors"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Signing in...' : 'LOGIN'}</span>
          </button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-neutral-200" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-white px-2.5 font-mono text-neutral-400">or</span>
            </div>
          </div>

          <GoogleSignInButton
            mode="signin"
            rememberMe={rememberMe}
            onSuccess={() => {
              setErrors({});
              setSuccessMsg('Google account verified. Opening your SwiftShip dashboard...');
              window.setTimeout(() => {
                onSuccessRedirect();
              }, 350);
            }}
            onError={(msg) => {
              setSuccessMsg('');
              setErrors({ form: msg });
              addToast('Google Sign-In Issue', msg, 'error');
            }}
          />
        </form>
      )}

      <p className="mt-5 border-t border-neutral-100 pt-4 text-center text-xs text-neutral-500">
        Don&apos;t have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="font-semibold text-[#C96B2B] hover:underline"
        >
          Sign Up
        </button>
      </p>
    </div>
  );
};
