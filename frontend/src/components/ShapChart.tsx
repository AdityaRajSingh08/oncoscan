import type { Contribution } from "../api";
import { readableName } from "../features";

const fmtValue = (v: number) => v.toPrecision(4).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");

/** Diverging bars: left = pushed towards benign, right = pushed towards malignant. */
export function ShapChart({ contributions }: { contributions: Contribution[] }) {
  const max = Math.max(...contributions.map((c) => Math.abs(c.shap_value)), 1e-9);
  return (
    <figure>
      <div className="mb-2 grid grid-cols-2 text-xs font-medium">
        <span className="text-benign">← towards benign</span>
        <span className="text-right text-eosin">towards malignant →</span>
      </div>
      <ul className="space-y-3">
        {contributions.map((c) => {
          const width = `${(Math.abs(c.shap_value) / max) * 50}%`;
          const up = c.shap_value > 0;
          const signed = `${up ? "+" : "−"}${Math.abs(c.shap_value).toFixed(2)}`;
          return (
            <li key={c.feature}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{readableName(c.feature)}</span>
                <span className="shrink-0 text-xs text-muted">
                  value {fmtValue(c.value)} · <span className={`font-semibold ${up ? "text-eosin" : "text-benign"}`}>{signed}</span>
                </span>
              </div>
              <div className="relative mt-1 h-2.5" role="img"
                aria-label={`${readableName(c.feature)}: ${signed}, ${up ? "towards malignant" : "towards benign"}`}>
                <div className="absolute inset-y-[-3px] left-1/2 w-px bg-rule" aria-hidden />
                <div
                  className={`absolute inset-y-0 rounded-[3px] transition-[width] duration-500 ${up ? "left-1/2 bg-eosin" : "right-1/2 bg-benign"}`}
                  style={{ width }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <figcaption className="mt-4 text-xs leading-relaxed text-muted">
        Numbers are SHAP values in log-odds: how far each measurement moved the score away from an average patient.
      </figcaption>
    </figure>
  );
}
