import { forwardRef, useId } from 'react';
import { formatIndianCurrency, parseIndianCurrency } from '../../utils/emiCalculator';
import ErrorMessage from './ErrorMessage';

/**
 * Indian Rupee currency input formatting numbers dynamically in xx,xx,xxx notation.
 */
const CurrencyInput = forwardRef((
  {
    id: providedId,
    name,
    label,
    value,
    onChange,
    onBlur,
    placeholder = '0',
    error,
    helpText,
    required = false,
    disabled = false,
    className = '',
  },
  ref,
) => {
  const generatedId = useId();
  const inputId = providedId || `currency-${generatedId}`;
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const hasError = Boolean(error);

  const numericValue = value === '' || value === null || value === undefined
    ? null
    : Number(value);

  const displayValue = numericValue !== null && Number.isFinite(numericValue) && numericValue > 0
    ? formatIndianCurrency(numericValue, { showSymbol: false })
    : '';

  const handleInputChange = (event) => {
    const rawDigits = event.target.value.replace(/[^0-9]/g, '');
    if (!rawDigits) {
      onChange?.('');
      return;
    }

    const parsed = parseIndianCurrency(rawDigits);
    onChange?.(parsed);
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
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 text-base font-semibold text-slate-600"
        >
          ₹
        </span>
        <input
          ref={ref}
          id={inputId}
          name={name}
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleInputChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`min-h-touch w-full rounded-lg border bg-white py-2.5 pl-8 pr-3.5 text-base font-medium text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
            hasError
              ? 'border-brand-error focus:border-brand-error focus:ring-brand-error/30'
              : 'border-slate-300 focus:border-brand-primary focus:ring-brand-primary/30'
          }`}
        />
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

export default CurrencyInput;
