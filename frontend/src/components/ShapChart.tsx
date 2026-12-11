import type { Contribution } from "../api";
import { readableName } from "../features";

/** Diverging bars: left = pushed towards benign, right = pushed towards malignant. */
export function ShapChart({ contributions }: { contributions: Contribution[] }) {
  const max = Math.max(...contributions.map((c) => Math.abs(c.shap_value)), 1e-9);
  return (
    <div>
      <div className="mb-2 grid grid-cols-2 text-xs text-muted">
        <span>towards benign</span>
        <span className="text-right">towards malignant</span>
      </div>
      <ul className="space-y-2.5">
        {contributions.map((c) => {
          const width = `${(Math.abs(c.shap_value) / max) * 50}%`;
          const up = c.shap_value > 0;
          return (
            <li key={c.feature}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{readableName(c.feature)}</span>
                <span className="shrink-0 text-xs text-muted">
                  value {c.value.toPrecision(4).replace(/\.?0+$/, "")}
                </span>
              </div>
              <div className="relative mt-1 h-2.5" aria-label={`${up ? "+" : ""}${c.shap_value.toFixed(2)} ${c.direction}`}>
                <div className="absolute inset-y-[-3px] left-1/2 w-px bg-rule" aria-hidden />
                <div
                  className={`absolute inset-y-0 rounded-sm ${up ? "left-1/2 bg-eosin" : "right-1/2 bg-benign"}`}
                  style={{ width }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
