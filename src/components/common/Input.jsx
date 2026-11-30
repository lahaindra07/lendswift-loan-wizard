import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useMemo,
} from 'react';
import ErrorMessage from './ErrorMessage';

const InputContext = createContext(null);

function useInputContext() {
  return useContext(InputContext);
}

/**
 * Compound Input component exposing Input.Label, Input.Field, Input.Error, and Input.HelpText.
 */
function Input({
  id: providedId,
  error,
  required = false,
  children,
  className = '',
}) {
  const generatedId = useId();
  const fieldId = providedId || `input-${generatedId}`;
  const errorId = `${fieldId}-error`;
  const helpId = `${fieldId}-help`;

  const contextValue = useMemo(
    () => ({
      fieldId,
      errorId,
      helpId,
      hasError: Boolean(error),
      errorMessage: error || '',
      required,
    }),
    [fieldId, errorId, helpId, error, required],
  );

  return (
    <InputContext.Provider value={contextValue}>
      <div className={`w-full ${className}`}>{children}</div>
    </InputContext.Provider>
  );
}

function InputLabel({
  children,
  htmlFor,
  required: requiredProp,
  className = '',
}) {
  const ctx = useInputContext();
  const resolvedHtmlFor = htmlFor || ctx?.fieldId;
  const isRequired = requiredProp !== undefined ? requiredProp : ctx?.required;

  return (
    <label
      htmlFor={resolvedHtmlFor}
      className={`mb-1.5 block text-sm font-semibold text-slate-800 ${className}`}
    >
      {children}
      {isRequired ? (
        <span aria-hidden="true" className="ml-1 text-brand-error">
          *
        </span>
      ) : null}
    </label>
  );
}

const InputField = forwardRef((
  {
    id: idProp,
    type = 'text',
    className = '',
    hasError: hasErrorProp,
    'aria-describedby': describedByProp,
    ...rest
  },
  ref,
) => {
  const ctx = useInputContext();
  const resolvedId = idProp || ctx?.fieldId;
  const hasError = hasErrorProp !== undefined ? hasErrorProp : Boolean(ctx?.hasError);
  const describedBy = [
    describedByProp,
    ctx?.helpId,
    hasError ? ctx?.errorId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <input
      ref={ref}
      id={resolvedId}
      type={type}
      aria-invalid={hasError ? 'true' : 'false'}
      aria-describedby={describedBy}
      className={`min-h-touch w-full rounded-lg border bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
        hasError
          ? 'border-brand-error focus:border-brand-error focus:ring-brand-error/30'
          : 'border-slate-300 focus:border-brand-primary focus:ring-brand-primary/30'
      } ${className}`}
      {...rest}
    />
  );
});

function InputError({ message, id: idProp, className = '' }) {
  const ctx = useInputContext();
  const resolvedMessage = message !== undefined ? message : ctx?.errorMessage;
  const resolvedId = idProp || ctx?.errorId;

  return <ErrorMessage id={resolvedId} message={resolvedMessage} className={className} />;
}

function InputHelpText({ children, id: idProp, className = '' }) {
  const ctx = useInputContext();
  const resolvedId = idProp || ctx?.helpId;

  if (!children) {
    return null;
  }

  return (
    <p id={resolvedId} className={`mt-1 text-xs text-slate-500 ${className}`}>
      {children}
    </p>
  );
}

Input.Label = InputLabel;
Input.Field = InputField;
Input.Error = InputError;
Input.HelpText = InputHelpText;

export default Input;
