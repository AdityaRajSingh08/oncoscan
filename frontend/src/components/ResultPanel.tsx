import type { Patient, Prediction } from "../api";
import { RiskScale } from "./RiskScale";
import { ShapChart } from "./ShapChart";

interface Props {
  result: Prediction | null;
  patient: Patient | null;
  stale: boolean;
  updating: boolean;
  autoUpdate: boolean;
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

function downloadReport(result: Prediction, patient: Patient) {
  const report = { generated_at: new Date().toISOString(), measurements: patient, ...result };
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `oncoscan-${result.prediction}-${Date.now()}.json` });
  a.click();
  URL.revokeObjectURL(url);
}

export function ResultPanel({ result, patient, stale, updating, autoUpdate }: Props) {
  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-rule bg-white/50 p-6 text-sm text-muted">
        <p className="font-medium text-ink">No prediction yet</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Load a sample patient, paste values, or type all 30 measurements.</li>
          <li>Press <b>Predict</b>.</li>
          <li>Change any value afterwards to see how the prediction responds.</li>
        </ol>
      </div>
    );
  }
  const malignant = result.prediction === "malignant";
  return (
    <div className={`relative rounded-lg border bg-white p-6 transition-opacity ${malignant ? "border-eosin/30" : "border-benign/30"} ${stale && !updating ? "opacity-50" : ""}`}
      aria-live="polite" aria-busy={updating}>
      <div className={`absolute inset-x-0 top-0 h-1 rounded-t-lg ${malignant ? "bg-eosin" : "bg-benign"}`} aria-hidden />
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Prediction</p>
        {updating ? (
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span className="size-3 animate-spin rounded-full border-2 border-rule border-t-hema" aria-hidden />Updating…
          </span>
        ) : stale ? (
          <span className="text-xs font-medium text-muted">{autoUpdate ? "Fix the marked fields to update" : "Press Predict to update"}</span>
        ) : null}
      </div>
      <p key={result.prediction} className={`animate-rise text-5xl font-bold tracking-tight ${malignant ? "text-eosin" : "text-benign"}`}>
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
      <p className="mb-4 mt-1 text-sm text-muted">The measurements that moved this prediction the most.</p>
      <ShapChart contributions={result.explanation.top_contributions} />

      {patient && (
        <button type="button" onClick={() => downloadReport(result, patient)}
          className="mt-6 inline-flex items-center gap-1.5 rounded-md border border-rule px-3 py-1.5 text-sm font-medium text-ink hover:border-hema hover:text-hema focus-visible:outline-2 focus-visible:outline-hema">
          <svg viewBox="0 0 20 20" className="size-4" fill="currentColor" aria-hidden><path d="M10 3a1 1 0 0 1 1 1v7.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L9 11.6V4a1 1 0 0 1 1-1ZM4 15a1 1 0 0 1 1 1h10a1 1 0 1 1 0 2H5a2 2 0 0 1-2-2 1 1 0 0 1 1-1Z" /></svg>
          Download report (JSON)
        </button>
      )}
      <p className="mt-4 text-xs text-muted">{result.disclaimer}</p>
    </div>
  );
}
