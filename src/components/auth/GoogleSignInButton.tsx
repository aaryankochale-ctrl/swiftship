import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isBackendEnabled } from '../../services/api';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClientError {
  type?: string;
  message?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            prompt?: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: GoogleTokenClientError) => void;
          }) => GoogleTokenClient;
        };
      };
    };
  }
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let gisLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      if (window.google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisLoadPromise = null;
          reject(new Error('Failed to load Google Sign-In script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Unable to reach Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

interface GoogleSignInButtonProps {
  mode: 'signin' | 'signup';
  rememberMe?: boolean;
  onSuccess: () => void;
  onError: (message: string) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  mode,
  rememberMe = true,
  onSuccess,
  onError,
}) => {
  const { loginWithGoogle } = useApp();
  const tokenClientRef = useRef<GoogleTokenClient | null>(null);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [scriptError, setScriptError] = useState('');

  const rawClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
  const isConfigured =
    Boolean(rawClientId) &&
    rawClientId !== 'CHANGE_ME' &&
    !rawClientId.startsWith('YOUR_GOOGLE_CLIENT_ID');

  const callbacksRef = useRef({ loginWithGoogle, onSuccess, onError, rememberMe });
  callbacksRef.current = { loginWithGoogle, onSuccess, onError, rememberMe };

  useEffect(() => {
    if (!isConfigured) {
      setReady(false);
      return;
    }

    let cancelled = false;
    setScriptError('');

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return;
        const oauth2 = window.google?.accounts?.oauth2;
        if (!oauth2) {
          setScriptError('Google Sign-In could not initialize.');
          return;
        }

        tokenClientRef.current = oauth2.initTokenClient({
          client_id: rawClientId,
          scope: 'openid email profile',
          prompt: 'select_account',
          error_callback: (err) => {
            setSubmitting(false);
            if (err?.type === 'popup_closed') {
              return;
            }
            callbacksRef.current.onError(
              err?.message || 'Google sign-in popup could not be opened.'
            );
          },
          callback: async (tokenResponse) => {
            if (tokenResponse.error || !tokenResponse.access_token) {
              setSubmitting(false);
              if (tokenResponse.error !== 'access_denied') {
                callbacksRef.current.onError(
                  tokenResponse.error_description || 'Google sign-in was cancelled.'
                );
              }
              return;
            }

            try {
              let authResult;
              if (isBackendEnabled()) {
                authResult = await callbacksRef.current.loginWithGoogle({
                  accessToken: tokenResponse.access_token,
                  rememberMe: callbacksRef.current.rememberMe,
                });
              } else {
                const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: {
                    Authorization: `Bearer ${tokenResponse.access_token}`,
                  },
                });
                if (!res.ok) {
                  throw new Error('Failed to fetch Google user profile.');
                }
                const profile = (await res.json()) as GoogleUserInfo;
                if (!profile.sub || !profile.email) {
                  throw new Error('Incomplete Google account profile.');
                }

                authResult = await callbacksRef.current.loginWithGoogle({
                  sub: profile.sub,
                  email: profile.email,
                  name:
                    profile.name ||
                    `${profile.given_name || ''} ${profile.family_name || ''}`.trim() ||
                    'SwiftShip User',
                  picture: profile.picture,
                  emailVerified: Boolean(profile.email_verified),
                  rememberMe: callbacksRef.current.rememberMe,
                });
              }

              setSubmitting(false);
              if (!authResult.ok) {
                callbacksRef.current.onError(authResult.error || 'Google sign-in failed.');
                return;
              }
              callbacksRef.current.onSuccess();
            } catch (err: unknown) {
              setSubmitting(false);
              const msg =
                err instanceof Error ? err.message : 'Unable to verify Google account.';
              callbacksRef.current.onError(msg);
            }
          },
        });

        setReady(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to load Google Sign-In.';
        setScriptError(msg);
      });

    return () => {
      cancelled = true;
    };
  }, [isConfigured, rawClientId]);

  if (!isConfigured) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2.5 text-center text-[11px] text-neutral-500">
        Add your <code className="font-mono text-[#C96B2B]">VITE_GOOGLE_CLIENT_ID</code> in{' '}
        <code className="font-mono">.env</code> to enable Google Sign-In.
      </div>
    );
  }

  if (scriptError) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
        {scriptError}
      </p>
    );
  }

  const handleClick = () => {
    if (!tokenClientRef.current || submitting) return;
    setSubmitting(true);
    tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!ready || submitting}
      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#1F2937] shadow-2xs hover:bg-neutral-50 hover:border-neutral-400 disabled:opacity-60 transition-colors cursor-pointer"
    >
      {submitting ? (
        <Loader2 className="h-4 w-4 animate-spin text-neutral-500" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
      )}
      <span>
        {submitting
          ? 'Connecting to Google...'
          : mode === 'signup'
            ? 'Sign up with Google'
            : 'Sign in with Google'}
      </span>
    </button>
  );
};
