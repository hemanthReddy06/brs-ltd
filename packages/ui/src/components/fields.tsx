import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';
import { cx } from '../cx.ts';

function FieldShell({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
      {error ? <span className="text-danger">{error}</span> : null}
      {!error && hint ? <span className="text-ink-soft">{hint}</span> : null}
    </label>
  );
}

const control =
  'min-h-11 w-full rounded-lg border border-line bg-card px-3 text-ink outline-none placeholder:text-ink-soft/70';

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function TextField({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: TextFieldProps) {
  const fieldId = id ?? props.name ?? label;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fieldId}>
      <input
        id={fieldId}
        className={cx(control, error && 'border-danger', className)}
        {...props}
      />
    </FieldShell>
  );
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function SelectField({
  label,
  hint,
  error,
  id,
  children,
  className,
  ...props
}: SelectFieldProps) {
  const fieldId = id ?? props.name ?? label;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fieldId}>
      <select
        id={fieldId}
        className={cx(control, error && 'border-danger', className)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

type SearchFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export function SearchField({
  label,
  id,
  className,
  ...props
}: SearchFieldProps) {
  const fieldId = id ?? 'search';
  return (
    <label htmlFor={fieldId} className="block">
      <span className="sr-only">{label}</span>
      <input
        id={fieldId}
        type="search"
        placeholder={label}
        className={cx(control, className)}
        {...props}
      />
    </label>
  );
}

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  hint?: string;
};

export function Checkbox({ label, hint, id, ...props }: CheckboxProps) {
  const fieldId = id ?? props.name ?? label;
  return (
    <label
      htmlFor={fieldId}
      className="flex min-h-11 items-start gap-3 py-1 text-sm"
    >
      <input
        id={fieldId}
        type="checkbox"
        className="mt-1 size-5 accent-brand"
        {...props}
      />
      <span>
        <span className="font-medium text-ink">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-ink-soft">{hint}</span>
        ) : null}
      </span>
    </label>
  );
}

export type RadioOption = {
  value: string;
  label: string;
  description?: string;
};

export function RadioGroup({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  options: RadioOption[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-ink">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={cx(
            'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-3',
            value === option.value
              ? 'border-brand bg-brand-soft'
              : 'border-line bg-card',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="mt-1 size-4 accent-brand"
          />
          <span>
            <span className="block text-sm font-medium">{option.label}</span>
            {option.description ? (
              <span className="mt-0.5 block text-sm text-ink-soft">
                {option.description}
              </span>
            ) : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
