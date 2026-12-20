import type { ModelInfo } from "../api";

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/** Plain-language summary of how the model did on patients it never saw during training. */
export function ModelCard({ info }: { info: ModelInfo }) {
  const m = info.test_metrics;
  const cm = m.confusion_matrix;
  return (
    <section aria-labelledby="model-card" className="rounded-lg border border-rule bg-white p-6">
      <h2 id="model-card" className="text-base font-semibold">How reliable is this model?</h2>
      <p className="mt-1 text-sm text-muted">
        Tested on {cm ? cm.tn + cm.fp + cm.fn + cm.tp : "held-out"} patients it never saw during training
        ({info.model.replace(/_/g, " ")}, threshold {pct(info.threshold)}).
      </p>
      <dl className="mt-5 grid grid-cols-3 gap-4 text-sm">
        <div>
          <dt className="text-muted">Cancers caught</dt>
          <dd className="text-2xl font-semibold">{pct(m.recall)}</dd>
          <dd className="text-xs text-muted">recall</dd>
        </div>
        <div>
          <dt className="text-muted">Flags correct</dt>
          <dd className="text-2xl font-semibold">{pct(m.precision)}</dd>
          <dd className="text-xs text-muted">precision</dd>
        </div>
        <div>
          <dt className="text-muted">Ranking quality</dt>
          <dd className="text-2xl font-semibold">{m.roc_auc.toFixed(3)}</dd>
          <dd className="text-xs text-muted">ROC-AUC (1 = perfect)</dd>
        </div>
      </dl>
      {cm && (
        <table className="mt-6 w-full text-sm">
          <caption className="mb-2 text-left text-xs font-medium text-muted">Test-set results</caption>
          <thead>
            <tr className="text-xs text-muted">
              <th className="pb-2 text-left font-medium">Actually…</th>
              <th className="pb-2 text-right font-medium">Flagged malignant</th>
              <th className="pb-2 text-right font-medium">Called benign</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            <tr>
              <th scope="row" className="py-2 text-left font-medium">Malignant ({cm.tp + cm.fn})</th>
              <td className="py-2 text-right"><span className="font-semibold text-benign">✓ {cm.tp}</span> caught</td>
              <td className="py-2 text-right"><span className="font-semibold text-eosin">✗ {cm.fn}</span> missed</td>
            </tr>
            <tr>
              <th scope="row" className="py-2 text-left font-medium">Benign ({cm.tn + cm.fp})</th>
              <td className="py-2 text-right"><span className="font-semibold text-caution">! {cm.fp}</span> false alarm{cm.fp === 1 ? "" : "s"}</td>
              <td className="py-2 text-right"><span className="font-semibold text-benign">✓ {cm.tn}</span> correct</td>
            </tr>
          </tbody>
        </table>
      )}
    </section>
  );
}
