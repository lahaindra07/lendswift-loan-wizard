import { forwardRef, useId } from 'react';
import ErrorMessage from './ErrorMessage';

/**
 * Accessible Checkbox primitive with 44x44px touch target and ARIA error binding.
 */
const Checkbox = forwardRef((
  {
    id: providedId,
    label,
    description,
    error,
    required = false,
    className = '',
    ...rest
  },
  ref,
) => {
  const generatedId = useId();
  const checkboxId = providedId || `checkbox-${generatedId}`;
  const errorId = `${checkboxId}-error`;
  const descId = `${checkboxId}-desc`;
  const hasError = Boolean(error);

  const describedBy = [description ? descId : null, hasError ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-start gap-2.5">
        <span className="flex min-h-touch min-w-touch shrink-0 items-center justify-center">
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            aria-invalid={hasError ? 'true' : 'false'}
            aria-describedby={describedBy}
            className={`h-5 w-5 cursor-pointer rounded border accent-brand-primary focus:ring-2 focus:ring-brand-primary/40 ${
              hasError ? 'border-brand-error' : 'border-slate-300'
            }`}
            {...rest}
          />
        </span>

        <div className="pt-2">
          <label
            htmlFor={checkboxId}
            className="cursor-pointer text-sm font-medium leading-snug text-slate-800"
          >
            {label}
            {required ? (
              <span aria-hidden="true" className="ml-1 text-brand-error">
                *
              </span>
            ) : null}
          </label>
          {description ? (
            <p id={descId} className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
      </div>

      <ErrorMessage id={errorId} message={error} />
    </div>
  );
});

export default Checkbox;
