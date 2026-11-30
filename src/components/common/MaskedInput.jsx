import { forwardRef, useId, useState } from 'react';
import ErrorMessage from './ErrorMessage';

/**
 * Masks PII values (PAN, Aadhaar, Income) after blur, revealing only the last 4 characters.
 */
function maskTrailingFour(rawValue) {
  const str = String(rawValue ?? '');
  if (str.length <= 4) {
    return str;
  }
  const hiddenCount = str.length - 4;
  return `${'•'.repeat(hiddenCount)}${str.slice(-4)}`;
}

const MaskedInput = forwardRef((
  {
    id: providedId,
    name,
    label,
    value = '',
    onChange,
    onBlur,
    onFocus,
    placeholder,
    error,
    helpText,
    required = false,
    disabled = false,
    uppercase = false,
    numericOnly = false,
    maxLength,
    inputMode = 'text',
    autoComplete = 'off',
    className = '',
  },
  ref,
) => {
  const generatedId = useId();
  const inputId = providedId || `masked-${generatedId}`;
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const [isFocused, setIsFocused] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const hasError = Boolean(error);
  const stringValue = value === null || value === undefined ? '' : String(value);
  const shouldMask = !isFocused && !isRevealed && stringValue.length > 4;
  const displayValue = shouldMask ? maskTrailingFour(stringValue) : stringValue;

  const handleFocus = (event) => {
    setIsFocused(true);
    onFocus?.(event);
  };

  const handleBlur = (event) => {
    setIsFocused(false);
    onBlur?.(event);
  };

  const handleChange = (event) => {
    let nextValue = event.target.value;
    if (numericOnly) {
      nextValue = nextValue.replace(/[^0-9]/g, '');
    }
    if (uppercase) {
      nextValue = nextValue.toUpperCase();
    }
    if (maxLength && nextValue.length > maxLength) {
      nextValue = nextValue.slice(0, maxLength);
    }
    onChange?.(nextValue);
  };

  const describedBy = [helpText ? helpId : null, hasError ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={`w-full ${className}`}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-semibold text-slate-800"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-brand-error">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          name={name}
          type="text"
          inputMode={numericOnly ? 'numeric' : inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength}
          value={displayValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`min-h-touch w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-16 text-base tracking-wide text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
            hasError
              ? 'border-brand-error focus:border-brand-error focus:ring-brand-error/30'
              : 'border-slate-300 focus:border-brand-primary focus:ring-brand-primary/30'
          }`}
        />

        <button
          type="button"
          onClick={() => setIsRevealed((prev) => !prev)}
          disabled={disabled}
          aria-pressed={isRevealed}
          aria-label={`${isRevealed ? 'Hide' : 'Show'} ${label || 'sensitive value'}`}
          className="min-h-touch min-w-touch absolute right-1 flex items-center justify-center rounded-md px-2 text-xs font-semibold text-brand-primary hover:bg-brand-primaryLight focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          {isRevealed ? 'Hide' : 'Show'}
        </button>
      </div>

      {helpText ? (
        <p id={helpId} className="mt-1 text-xs text-slate-500">
          {helpText}
        </p>
      ) : null}

      <ErrorMessage id={errorId} message={error} />
    </div>
  );
});

export default MaskedInput;
