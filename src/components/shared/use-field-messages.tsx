"use client";

import { useCallback, useRef, useState } from "react";
import { FieldMessage, nudge } from "@/components/shared/field-message";
import { formatBDT, formatShortDate, formatTime } from "@/lib/format";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Problem = "valueMissing" | "tooShort" | "tooLong" | "rangeUnderflow" | "rangeOverflow" | "patternMismatch" | "typeMismatch" | "badInput" | "stepMismatch";

/** Per-field wording, keyed by the field's name (or id). Anything not given gets a sensible default. */
export type FieldCopy = Record<string, Partial<Record<Problem, string>> & { money?: boolean }>;

const problems: Problem[] = [
  "valueMissing",
  "badInput",
  "typeMismatch",
  "patternMismatch",
  "tooShort",
  "tooLong",
  "rangeUnderflow",
  "rangeOverflow",
  "stepMismatch",
];

function keyOf(field: Field): string {
  return field.name || field.id;
}

function labelOf(field: Field): string {
  const text = ("labels" in field && field.labels?.[0]?.textContent) || field.getAttribute("aria-label") || "this";
  return text.replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();
}

/** The default wording for a broken constraint, from the field's type and limits. */
function defaultMessage(field: Field, problem: Problem, money: boolean): string {
  const type = field.type;
  const input = field instanceof HTMLInputElement ? field : null;
  const show = (value: string) =>
    type === "date" ? formatShortDate(value) : type === "time" ? formatTime(value) : money ? formatBDT(Number(value)) : value;
  switch (problem) {
    case "valueMissing":
      return type === "date" ? "Pick a date" : type === "time" ? "Pick a time" : `Add ${labelOf(field)}`;
    case "badInput":
      return type === "number" ? "Numbers only" : "That isn't a valid value";
    case "typeMismatch":
      return type === "email" ? "That doesn't look like an email yet, try name@example.com" : "Check the format";
    case "patternMismatch":
      return money ? "Whole taka only, digits like 1500" : "Check the format";
    case "tooShort": {
      const min = input?.minLength ?? 0;
      return `At least ${min} characters, ${Math.max(1, min - field.value.length)} more to go`;
    }
    case "tooLong":
      return `Keep it to ${input?.maxLength ?? 0} characters`;
    case "rangeUnderflow":
      return type === "date" ? `Pick ${show(input?.min ?? "")} or later` : `At least ${show(input?.min ?? "")}`;
    case "rangeOverflow":
      return type === "date" ? `Pick ${show(input?.max ?? "")} or earlier` : `At most ${show(input?.max ?? "")}`;
    case "stepMismatch":
      return "Whole numbers only";
  }
}

/**
 * Jatra's own messages for a form's built-in constraints (required, min, max, lengths, type),
 * shown under each field instead of the browser's bubbles. Spread `formProps` on the <form>, call
 * `guard(event)` first in onSubmit (false = stop), and put `describe(name)` on each field and
 * `message(name)` under it. After a failed submit, messages follow the fields as people type.
 */
export function useFieldMessages(copy: FieldCopy = {}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [active, setActive] = useState(false);

  const collect = useCallback((): { errors: Record<string, string>; first: Field | null } => {
    const found: Record<string, string> = {};
    let first: Field | null = null;
    for (const element of Array.from(formRef.current?.elements ?? [])) {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement)) continue;
      if (element.type === "hidden" || element.disabled || element.validity.valid) continue;
      const key = keyOf(element);
      if (!key || key in found) continue;
      const problem = problems.find((p) => element.validity[p]);
      const wording = copy[key];
      found[key] = problem
        ? (wording?.[problem] ?? defaultMessage(element, problem, wording?.money ?? false))
        : element.validationMessage;
      first ??= element;
    }
    return { errors: found, first };
  }, [copy]);

  /** Checks the form; shows every problem and focuses the first. Returns whether it may submit. */
  const guard = useCallback((): boolean => {
    const { errors: found, first } = collect();
    setErrors(found);
    // Live updates only while there's something to fix.
    setActive(first !== null);
    if (!first) return true;
    first.focus();
    nudge(first);
    return false;
  }, [collect]);

  /** Forget shown problems (after a successful submit or when the form resets). */
  const reset = useCallback(() => {
    setErrors({});
    setActive(false);
  }, []);

  const recheck = useCallback(() => {
    if (active) setErrors(collect().errors);
  }, [active, collect]);

  const formProps = { ref: formRef, noValidate: true, onInput: recheck, onChange: recheck };

  function describe(name: string) {
    return { "aria-invalid": name in errors || undefined, "aria-describedby": `${name}-message` };
  }

  /** The field's problem (or `fallback`, such as the API's message), or an empty anchor. */
  function message(name: string, fallback?: string | null) {
    const text = errors[name] ?? fallback ?? null;
    if (!text) return <span id={`${name}-message`} hidden />;
    return (
      // A new kind of problem slides in; a countdown ("3 more to go") just updates.
      <FieldMessage key={text.replace(/\d+/g, "#")} id={`${name}-message`} tone="error">
        {text}
      </FieldMessage>
    );
  }

  return { formProps, guard, reset, describe, message, errors };
}
