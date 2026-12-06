import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface AuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  isPassword?: boolean;
}

export const AuthField: React.FC<AuthFieldProps> = ({
  label,
  error,
  isPassword = false,
  id: providedId,
  type = 'text',
  className = '',
  ...rest
}) => {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`w-full ${className}`}>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-xs font-medium text-[#1F2937]"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-neutral-400 transition-colors focus:outline-none ${
            isPassword ? 'pr-10' : ''
          } ${
            error
              ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
              : 'border-neutral-200 hover:border-neutral-300 focus:border-[#C96B2B] focus:ring-2 focus:ring-[#C96B2B]/15'
          }`}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? `Hide ${label}` : `Show ${label}`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 hover:text-[#111827] transition-colors"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};
