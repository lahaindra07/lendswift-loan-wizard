import { forwardRef, useId } from 'react';
import ErrorMessage from './ErrorMessage';

/**
 * Accessible Select dropdown compatible with React Hook Form register and controlled usage.
 */
const Select = forwardRef((
  {
    id: providedId,
    label,
    options = [],
    placeholder = 'Select an option',
    error,
    helpText,
    required = false,
    className = '',
    ...rest
  },
  ref,
) => {
  const generatedId = useId();
  const selectId = providedId || `select-${generatedId}`;
  const errorId = `${selectId}-error`;
  const helpId = `${selectId}-help`;
  const hasError = Boolean(error);

  const describedBy = [helpText ? helpId : null, hasError ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={`w-full ${className}`}>
      {label ? (
        <label
          htmlFor={selectId}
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

      <select
        ref={ref}
        id={selectId}
        aria-invalid={hasError ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`min-h-touch w-full rounded-lg border bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
          hasError
            ? 'border-brand-error focus:border-brand-error focus:ring-brand-error/30'
            : 'border-slate-300 focus:border-brand-primary focus:ring-brand-primary/30'
        }`}
        {...rest}
      >
        {placeholder ? (
          <option value="">{placeholder}</option>
        ) : null}
        {options.map((option) => {
          const optValue = typeof option === 'object' ? option.value : option;
          const optLabel = typeof option === 'object' ? option.label : option;
          const optDisabled = typeof option === 'object' ? Boolean(option.disabled) : false;

          return (
            <option key={String(optValue)} value={optValue} disabled={optDisabled}>
              {optLabel}
            </option>
          );
        })}
      </select>

      {helpText ? (
        <p id={helpId} className="mt-1 text-xs text-slate-500">
          {helpText}
        </p>
      ) : null}

      <ErrorMessage id={errorId} message={error} />
    </div>
  );
});

export default Select;
