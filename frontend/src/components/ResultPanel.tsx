import type { Prediction } from "../api";
import { RiskScale } from "./RiskScale";
import { ShapChart } from "./ShapChart";

export function ResultPanel({ result, stale }: { result: Prediction | null; stale: boolean }) {
  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-rule p-6 text-sm text-muted">
        <p className="font-medium text-ink">No prediction yet</p>
        <p className="mt-1">
          Load one of the sample patients or enter all 30 measurements, then press <b>Predict</b>.
          The result and the reasons behind it will appear here.
        </p>
      </div>
    );
  }
  const malignant = result.prediction === "malignant";
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  return (
    <div className={`rounded-lg border border-rule bg-white p-6 transition-opacity ${stale ? "opacity-50" : ""}`} aria-live="polite">
      {stale && <p className="mb-3 text-xs font-medium text-muted">Measurements changed. Press Predict to update.</p>}
      <p className="text-sm text-muted">Prediction</p>
      <p className={`text-5xl font-bold tracking-tight ${malignant ? "text-eosin" : "text-benign"}`}>
        {malignant ? "Malignant" : "Benign"}
      </p>
      <p className="mt-3 text-[15px]">
        <b>{pct(result.probability_malignant)}</b> estimated probability of malignancy,{" "}
        {malignant ? "above" : "below"} the {pct(result.threshold)} decision threshold.
      </p>
      <RiskScale probability={result.probability_malignant} threshold={result.threshold} />
      <p className="mt-1 text-xs leading-relaxed text-muted">
        The threshold is set well below 50% on purpose: flagging a few extra benign cases is better than missing a cancer.
      </p>

      <h2 className="mt-8 text-base font-semibold">Why the model decided this</h2>
      <p className="mb-4 mt-1 text-sm text-muted">
        The measurements that moved this prediction the most, measured with SHAP against an average patient.
      </p>
      <ShapChart contributions={result.explanation.top_contributions} />
    </div>
  );
}
