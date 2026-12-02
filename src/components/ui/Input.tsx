import {
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from "react";

const baseClass = "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 disabled:bg-gray-50";

interface FieldProps {
  label?: string;
  error?: string;
  containerClassName?: string;
}

function Field({
  id, label, error, containerClassName, children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={containerClassName}>
      {label && <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">{label}</label>}
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

function controlProps(id: string, error: string | undefined, className: string, describedBy?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [describedBy, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
    className: `${baseClass} ${error ? "border-red-500 focus:ring-red-400" : "border-gray-300 focus:ring-indigo-500"} ${className}`,
  };
}

export function Input({
  label, error, containerClassName, id, className = "", ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <Field id={fieldId} label={label} error={error} containerClassName={containerClassName}>
      <input {...props} {...controlProps(fieldId, error, className, props["aria-describedby"])} />
    </Field>
  );
}

export function Textarea({
  label, error, containerClassName, id, className = "", ...props
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <Field id={fieldId} label={label} error={error} containerClassName={containerClassName}>
      <textarea rows={4} {...props} {...controlProps(fieldId, error, `resize-none ${className}`, props["aria-describedby"])} />
    </Field>
  );
}

export function Select({
  label, error, containerClassName, id, className = "", children, ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <Field id={fieldId} label={label} error={error} containerClassName={containerClassName}>
      <select {...props} {...controlProps(fieldId, error, `bg-white ${className}`, props["aria-describedby"])}>
        {children}
      </select>
    </Field>
  );
}
