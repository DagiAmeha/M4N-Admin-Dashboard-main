import { useState } from "react";

export function useFieldErrors<Field extends string>() {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  function clear(field: Field) {
    setErrors((current) => current[field]
      ? { ...current, [field]: undefined }
      : current);
  }

  function check(form: HTMLFormElement, next: Partial<Record<Field, string>>) {
    setErrors(next);
    if (!Object.values(next).some(Boolean)) return true;
    requestAnimationFrame(() => {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
    return false;
  }

  return { errors, clear, check, reset: () => setErrors({}) };
}
