import { forwardRef, useId } from 'react';
import ErrorMessage from './ErrorMessage';

/**
 * Accessible RadioGroup with 44px minimum touch targets and keyboard support.
 */
const RadioGroup = forwardRef((
  {
    name,
    label,
    options = [],
    value,
    onChange,
    onBlur,
    error,
    helpText,
    required = false,
    columns = 3,
    disabled = false,
    className = '',
  },
  ref,
) => {
  const generatedId = useId();
  const groupId = `radiogroup-${generatedId}`;
  const errorId = `${groupId}-error`;
  const helpId = `${groupId}-help`;
  const hasError = Boolean(error);

  const gridClass = columns === 2
    ? 'grid-cols-1 sm:grid-cols-2'
    : 'grid-cols-1 sm:grid-cols-3';

  return (
    <fieldset
      className={`w-full ${className}`}
      aria-invalid={hasError ? 'true' : 'false'}
      aria-describedby={
        [helpText ? helpId : null, hasError ? errorId : null]
          .filter(Boolean)
          .join(' ') || undefined
      }
    >
      {label ? (
        <legend className="mb-2 block text-sm font-semibold text-slate-800">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-brand-error">
              *
            </span>
          ) : null}
        </legend>
      ) : null}

      <div role="radiogroup" className={`grid gap-3 ${gridClass}`}>
        {options.map((option, index) => {
          const optValue = typeof option === 'object' ? option.value : option;
          const optLabel = typeof option === 'object' ? option.label : option;
          const optDesc = typeof option === 'object' ? option.description : undefined;
          const optDisabled = disabled
            || (typeof option === 'object' ? Boolean(option.disabled) : false);
          const inputId = `${groupId}-${String(optValue).replace(/\s+/g, '-').toLowerCase()}`;
          const isChecked = value === optValue;

          return (
            <label
              key={String(optValue)}
              htmlFor={inputId}
              className={`min-h-touch flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                optDisabled ? 'cursor-not-allowed bg-slate-100 opacity-60' : ''
              } ${
                isChecked
                  ? 'border-brand-primary bg-brand-primaryLight/60 ring-1 ring-brand-primary'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              <input
                ref={index === 0 ? ref : undefined}
                id={inputId}
                type="radio"
                name={name}
                value={optValue}
                checked={value !== undefined ? isChecked : undefined}
                onChange={onChange}
                onBlur={onBlur}
                disabled={optDisabled}
                className="mt-0.5 h-5 w-5 shrink-0 accent-brand-primary focus:ring-2 focus:ring-brand-primary"
              />
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-slate-900">{optLabel}</span>
                {optDesc ? (
                  <span className="mt-0.5 text-xs text-slate-600">{optDesc}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>

      {helpText ? (
        <p id={helpId} className="mt-1.5 text-xs text-slate-500">
          {helpText}
        </p>
      ) : null}

      <ErrorMessage id={errorId} message={error} />
    </fieldset>
  );
});

export default RadioGroup;
