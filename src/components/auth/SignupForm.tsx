import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AuthField } from './AuthField';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SwiftShipLogo } from './SwiftShipLogo';

interface SignupFormProps {
  onSwitchToLogin: () => void;
  onSuccessRedirect: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SignupErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  agreeTerms?: string;
  form?: string;
}

export const SignupForm: React.FC<SignupFormProps> = ({
  onSwitchToLogin,
  onSuccessRedirect,
}) => {
  const { signup, addToast } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: SignupErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    const digits = phone.replace(/\D/g, '');
    if (!phone.trim()) {
      next.phone = 'Phone number is required.';
    } else if (digits.length < 7 || digits.length > 15) {
      next.phone = 'Enter a valid phone number.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!agreeTerms) {
      next.agreeTerms = 'Please accept the Terms and Conditions.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    window.setTimeout(async () => {
      const result = await signup({ fullName, email, phone, password });
      if (!result.ok) {
        setSubmitting(false);
        setErrors({ form: result.error });
        return;
      }
      setSuccessMsg('Account packed & dispatched! Entering SwiftShip...');
      window.setTimeout(() => {
        onSuccessRedirect();
      }, 450);
    }, 220);
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        <div className="mb-5">
          <SwiftShipLogo />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
          Create Account
        </h1>
        <p className="mt-1.5 text-sm text-neutral-500">
          Set up your SwiftShip courier management profile.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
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
          label="Full Name"
          name="fullName"
          autoComplete="name"
          placeholder="Arjun Mehta"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
          }}
          error={errors.fullName}
        />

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
          label="Phone Number"
          type="tel"
          name="phone"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
          }}
          error={errors.phone}
        />

        <AuthField
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          isPassword
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password}
        />

        <AuthField
          label="Confirm Password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          isPassword
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) {
              setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }
          }}
          error={errors.confirmPassword}
        />

        <div>
          <label className="inline-flex cursor-pointer items-start gap-2.5 pt-0.5 select-none">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => {
                setAgreeTerms(e.target.checked);
                if (errors.agreeTerms) {
                  setErrors((prev) => ({ ...prev, agreeTerms: undefined }));
                }
              }}
              className="sr-only"
            />
            <span
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                agreeTerms
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : errors.agreeTerms
                    ? 'border-red-500 bg-white'
                    : 'border-neutral-300 bg-white'
              }`}
            >
              {agreeTerms && <Check className="h-3 w-3 stroke-[2.8]" />}
            </span>
            <span className="text-xs leading-relaxed text-[#374151]">
              I agree to the{' '}
              <span className="font-medium text-[#111827] underline decoration-neutral-300 underline-offset-2">
                Terms and Conditions
              </span>
              .
            </span>
          </label>
          {errors.agreeTerms && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.agreeTerms}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] disabled:opacity-60 transition-colors"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? 'Creating account...' : 'CREATE ACCOUNT'}</span>
        </button>

        <div className="relative py-1.5">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-neutral-200" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-white px-2.5 font-mono text-neutral-400">or</span>
          </div>
        </div>

        <GoogleSignInButton
          mode="signup"
          rememberMe={true}
          onSuccess={() => {
            setErrors({});
            setSuccessMsg('Google account connected! Entering SwiftShip...');
            window.setTimeout(() => {
              onSuccessRedirect();
            }, 350);
          }}
          onError={(msg) => {
            setSuccessMsg('');
            setErrors({ form: msg });
            addToast('Google Sign-Up Issue', msg, 'error');
          }}
        />
      </form>

      <p className="mt-5 border-t border-neutral-100 pt-4 text-center text-xs text-neutral-500">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-semibold text-[#C96B2B] hover:underline"
        >
          Login
        </button>
      </p>
    </div>
  );
};
