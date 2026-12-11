import { useState } from "react";
import { GROUPS, PROPERTIES, featureName, groupOf, type GroupKey } from "../features";

interface Props {
  values: Record<string, string>;
  errors: Record<string, string>;
  onChange: (feature: string, value: string) => void;
}

export function MeasurementsForm({ values, errors, onChange }: Props) {
  const [group, setGroup] = useState<GroupKey>("mean");
  const active = GROUPS.find((g) => g.key === group)!;

  const errorCount = (g: GroupKey) => Object.keys(errors).filter((f) => groupOf(f) === g).length;
  const filledCount = (g: GroupKey) =>
    PROPERTIES.filter((p) => values[featureName(g, p.key)]?.trim()).length;

  return (
    <div>
      <div role="tablist" aria-label="Measurement summary" className="flex gap-1 border-b border-rule">
        {GROUPS.map((g) => {
          const selected = g.key === group;
          const errs = errorCount(g.key);
          return (
            <button
              key={g.key}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setGroup(g.key)}
              className={`-mb-px flex-1 rounded-t-md border px-2 py-2.5 text-sm font-medium sm:flex-none sm:px-4 outline-none focus-visible:ring-2 focus-visible:ring-hema ${
                selected ? "border-rule border-b-white bg-white text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {g.label}
              <span className={`ml-2 text-xs ${errs ? "font-semibold text-eosin" : "text-muted"}`}>
                {errs ? `${errs} to fix` : `${filledCount(g.key)}/10`}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="rounded-b-lg border border-t-0 border-rule bg-white p-5">
        <p className="mb-5 text-sm text-muted">{active.description}.</p>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {PROPERTIES.map((p) => {
            const name = featureName(group, p.key);
            const error = errors[name];
            return (
              <label key={name} className="block">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">{p.label}</span>
                  <span className="truncate text-xs text-muted">{p.hint}</span>
                </span>
                <input
                  inputMode="decimal"
                  name={name}
                  value={values[name] ?? ""}
                  onChange={(e) => onChange(name, e.target.value)}
                  aria-invalid={!!error}
                  className={`mt-1.5 w-full rounded-md border bg-slide px-3 py-2 text-[15px] outline-none focus-visible:border-hema focus-visible:ring-2 focus-visible:ring-hema/25 ${
                    error ? "border-eosin" : "border-rule"
                  }`}
                />
                {error && <span className="mt-1 block text-xs text-eosin">{error}</span>}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
