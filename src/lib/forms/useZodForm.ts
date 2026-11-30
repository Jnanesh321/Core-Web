
"use client";

import { useState } from "react";
import type {
  ChangeEvent,
  FocusEvent,
  FormEvent,
} from "react";
import { z } from "zod";

type FormValues<T extends z.ZodTypeAny> =
  z.input<T> extends Record<string, unknown>
    ? z.input<T>
    : never;

type FieldErrors<T extends z.ZodTypeAny> = Partial<
  Record<keyof FormValues<T>, string>
>;

type FormEventTarget = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function useZodForm<T extends z.ZodTypeAny>(
  schema: T,
  onSubmit: (values: z.infer<T>) => Promise<void>,
) {
  type Values = FormValues<T>;
  type Errors = FieldErrors<T>;
  type FieldName = keyof Values;

  const [values, setValues] = useState<Values>(
    {} as Values,
  );

  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);

  /**
   * Extract the validation error for a particular field.
   */
  function getFieldError(
    currentValues: Values,
    field: FieldName,
  ): string | undefined {
    const result = schema.safeParse(currentValues);

    if (result.success) {
      return undefined;
    }

    const issue = result.error.issues.find(
      (item) => item.path[0] === field,
    );

    return issue?.message;
  }

  /**
   * Update a field and validate it after its first blur/error.
   */
  function handleChange(
    event: ChangeEvent<FormEventTarget>,
  ) {
    const target = event.target;
    const field = target.name as FieldName;

    if (!field) return;

    let nextValue: unknown = target.value;

    if (target instanceof HTMLInputElement) {
      if (target.type === "checkbox") {
        const currentValue = values[field];

        if (Array.isArray(currentValue)) {
          const currentItems: unknown[] = currentValue;

nextValue = target.checked
  ? [...currentItems, target.value]
  : currentItems.filter(
      (item: unknown) => item !== target.value,
    );
        } else {
          nextValue = target.checked;
        }
      } else if (target.type === "number") {
        nextValue = target.value === "" ? undefined : Number(target.value);
      }
    }

    const nextValues = {
      ...values,
      [field]: nextValue,
    } as Values;

    setValues(nextValues);

    if (touched[field] || errors[field]) {
      const error = getFieldError(nextValues, field);

      setErrors((previous) => ({
        ...previous,
        [field]: error,
      }));
    }
  }

  /**
   * Validate a field when it loses focus.
   */
  function handleBlur(
    event: FocusEvent<FormEventTarget>,
  ) {
    const field = event.target.name as FieldName;

    if (!field) return;

    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));

    const error = getFieldError(values, field);

    setErrors((previous) => ({
      ...previous,
      [field]: error,
    }));
  }

  /**
   * Validate the entire form and submit valid data.
   */
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting) return;

    const result = schema.safeParse(values);

    if (!result.success) {
      const nextErrors: Record<string, string> = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0];

        if (field !== undefined && nextErrors[String(field)] === undefined) {
          nextErrors[String(field)] = issue.message;
        }
      }

      setErrors(nextErrors as Errors);

      const firstInvalidField = result.error.issues.find(
        (issue) => issue.path.length > 0,
      )?.path[0];

      if (firstInvalidField !== undefined) {
        const fieldElement = document.getElementsByName(
          String(firstInvalidField),
        )[0];

        fieldElement?.focus();
      }

      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      await onSubmit(result.data);
    } finally {
      setSubmitting(false);
    }
  }

  /**
   * Apply errors returned by the server.
   */
  function setServerErrors(serverErrors: Errors) {
    setErrors((previous) => ({
      ...previous,
      ...serverErrors,
    }));
  }

  /**
   * Reset form values and validation state.
   */
  function reset(initialValues?: Values) {
    setValues((initialValues ?? {}) as Values);
    setErrors({});
    setTouched({});
    setSubmitting(false);
  }

  return {
    values,
    errors,
    submitting,
    handleChange,
    handleBlur,
    handleSubmit,
    setServerErrors,
    reset,
  };
}
