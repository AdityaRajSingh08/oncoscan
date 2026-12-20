import { useState } from "react";
import { GROUPS, PROPERTIES, featureName, groupOf, type GroupKey } from "../features";
import { rangeWarning, typicalRange } from "../measurements";

interface Props {
  values: Record<string, string>;
  errors: Record<string, string>;
  onChange: (feature: string, value: string) => void;
}

export function MeasurementsForm({ values, errors, onChange }: Props) {
  const [group, setGroup] = useState<GroupKey>("mean");
  const active = GROUPS.find((g) => g.key === group)!;

  const errorCount = (g: GroupKey) => Object.keys(errors).filter((f) => groupOf(f) === g).length;
  const warnCount = (g: GroupKey) =>
    PROPERTIES.filter((p) => rangeWarning(featureName(g, p.key), values[featureName(g, p.key)])).length;
  const filledCount = (g: GroupKey) => PROPERTIES.filter((p) => values[featureName(g, p.key)]?.trim()).length;

  return (
    <div>
      <div role="tablist" aria-label="Measurement summary" className="flex gap-1 border-b border-rule">
        {GROUPS.map((g) => {
          const selected = g.key === group;
          const errs = errorCount(g.key);
          const warns = warnCount(g.key);
          const filled = filledCount(g.key);
          return (
            <button
              key={g.key}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setGroup(g.key)}
              className={`-mb-px flex flex-1 flex-col items-center gap-0.5 rounded-t-md border px-2 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-hema sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 ${
                selected ? "border-rule border-b-white bg-white text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {g.label}
              <span className={`text-xs ${errs ? "font-semibold text-eosin" : warns ? "font-semibold text-caution" : filled === 10 ? "text-benign" : "text-muted"}`}>
                {errs ? `${errs} to fix` : warns ? `${warns} unusual` : filled === 10 ? "✓ 10/10" : `${filled}/10`}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={active.label} className="rounded-b-lg border border-t-0 border-rule bg-white p-5">
        <p className="mb-5 text-sm text-muted">{active.description}. Placeholders show the typical range (middle 90% of patients).</p>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {PROPERTIES.map((p) => {
            const name = featureName(group, p.key);
            const error = errors[name];
            const warning = !error ? rangeWarning(name, values[name]) : null;
            const msgId = `${name}-msg`;
            return (
              <label key={name} className="block">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">{p.label}</span>
                  <span className="truncate text-xs text-muted">{p.hint}</span>
                </span>
                <input
                  inputMode="decimal"
                  autoComplete="off"
                  name={name}
                  value={values[name] ?? ""}
                  placeholder={typicalRange(name) ?? undefined}
                  onChange={(e) => onChange(name, e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error || warning ? msgId : undefined}
                  className={`mt-1.5 w-full rounded-md border bg-slide px-3 py-2 text-[15px] outline-none placeholder:text-muted/50 focus-visible:border-hema focus-visible:ring-2 focus-visible:ring-hema/25 ${
                    error ? "border-eosin" : warning ? "border-caution/60" : "border-rule"
                  }`}
                />
                {error && <span id={msgId} className="mt-1 block text-xs text-eosin">{error}</span>}
                {warning && <span id={msgId} className="mt-1 block text-xs text-caution">⚠ {warning}</span>}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
