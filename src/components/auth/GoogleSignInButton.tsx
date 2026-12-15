import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
}

interface GoogleIdPayload {
  iss?: string;
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  exp?: number;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      type?: 'standard' | 'icon';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      width?: number;
      logo_alignment?: 'left' | 'center';
    }
  ) => void;
  cancel?: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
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
  if (window.google?.accounts?.id) {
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
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        gisLoadPromise = null;
        reject(new Error('Failed to load Google Sign-In script.'));
      }, { once: true });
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

function decodeGoogleJwtPayload(token: string): GoogleIdPayload {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Google credential token.');
  }
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as GoogleIdPayload;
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
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [scriptError, setScriptError] = useState('');

  const rawClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
  const isConfigured =
    Boolean(rawClientId) &&
    rawClientId !== 'CHANGE_ME' &&
    !rawClientId.startsWith('YOUR_GOOGLE_CLIENT_ID');

  // Keep latest callbacks in refs so GIS initialize doesn't re-run unnecessarily
  const callbacksRef = useRef({ loginWithGoogle, onSuccess, onError, rememberMe });
  callbacksRef.current = { loginWithGoogle, onSuccess, onError, rememberMe };

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setScriptError('');

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return;
        const gsi = window.google?.accounts?.id;
        const container = buttonContainerRef.current;
        if (!gsi || !container) {
          setScriptError('Google Sign-In could not initialize.');
          setLoading(false);
          return;
        }

        gsi.initialize({
          client_id: rawClientId,
          cancel_on_tap_outside: true,
          callback: (response) => {
            if (!response.credential) {
              callbacksRef.current.onError('Google sign-in was cancelled or returned no token.');
              return;
            }
            try {
              // Note: Full cryptographic signature verification requires a backend server.
              // Client-side mode validates issuer, audience, expiry, and email verification claims.
              const payload = decodeGoogleJwtPayload(response.credential);
              const validIssuer =
                payload.iss === 'https://accounts.google.com' ||
                payload.iss === 'accounts.google.com';

              if (!validIssuer) {
                callbacksRef.current.onError('Invalid Google token issuer.');
                return;
              }
              if (payload.aud !== rawClientId) {
                callbacksRef.current.onError('Google token audience does not match Client ID.');
                return;
              }
              if (!payload.exp || payload.exp * 1000 <= Date.now()) {
                callbacksRef.current.onError('Google sign-in token expired. Please try again.');
                return;
              }
              if (!payload.sub || !payload.email) {
                callbacksRef.current.onError('Google account details were incomplete.');
                return;
              }

              const res = callbacksRef.current.loginWithGoogle({
                sub: payload.sub,
                email: payload.email,
                name: payload.name || `${payload.given_name || ''} ${payload.family_name || ''}`.trim() || 'SwiftShip User',
                picture: payload.picture,
                emailVerified: Boolean(payload.email_verified),
                rememberMe: callbacksRef.current.rememberMe,
              });

              if (!res.ok) {
                callbacksRef.current.onError(res.error || 'Google sign-in failed.');
                return;
              }
              callbacksRef.current.onSuccess();
            } catch {
              callbacksRef.current.onError('Unable to verify Google sign-in response.');
            }
          },
        });

        container.innerHTML = '';
        const targetWidth = Math.min(366, Math.max(220, container.clientWidth || 320));
        gsi.renderButton(container, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text: mode === 'signup' ? 'signup_with' : 'signin_with',
          width: targetWidth,
          logo_alignment: 'left',
        });
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to load Google Sign-In.';
        setScriptError(msg);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isConfigured, mode, rawClientId]);

  if (!isConfigured) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2.5 text-center text-[11px] text-neutral-500">
        Add your <code className="font-mono text-[#C96B2B]">VITE_GOOGLE_CLIENT_ID</code> in{' '}
        <code className="font-mono">.env</code> to enable Google Sign-In.
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[44px]">
      {loading && (
        <div className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Loading Google Sign-In...</span>
        </div>
      )}

      {scriptError && !loading && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
          {scriptError}
        </p>
      )}

      <div
        ref={buttonContainerRef}
        className={`flex w-full justify-center overflow-hidden ${
          scriptError ? 'hidden' : loading ? 'opacity-0 h-0 pointer-events-none' : 'opacity-100'
        }`}
      />
    </div>
  );
};
