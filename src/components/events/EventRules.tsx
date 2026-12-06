export interface EventRulesProps {
  rules: string[];
  title?: string;
}

export function EventRules({
  rules,
  title = "Rules & guidelines",
}: EventRulesProps) {
  if (rules.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="event-rules-heading" className="space-y-4">
      <h3
        id="event-rules-heading"
        className="text-base font-semibold text-fg"
      >
        {title}
      </h3>

      <ol className="space-y-3">
        {rules.map((rule, index) => (
          <li
            key={`${index}-${rule}`}
            className="flex min-w-0 items-start gap-3"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-xs font-semibold text-fg"
            >
              {index + 1}
            </span>

            <p className="min-w-0 break-words pt-0.5 text-sm leading-6 text-fg2">
              {rule}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default EventRules;
