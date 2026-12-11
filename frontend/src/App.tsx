import { useEffect, useState } from "react";
import { api, ValidationError, type ModelInfo, type Patient, type Prediction } from "./api";
import { ALL_FEATURES } from "./features";
import { MeasurementsForm } from "./components/MeasurementsForm";
import { ResultPanel } from "./components/ResultPanel";

const toStrings = (p: Patient) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)]));

export default function App() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [result, setResult] = useState<Prediction | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [examples, setExamples] = useState<Record<"malignant" | "benign", Patient> | null>(null);

  useEffect(() => {
    api.modelInfo().then(setInfo).catch(() => {});
    api.examples().then(setExamples).catch((e: Error) => setGeneralError(e.message));
  }, []);

  function update(feature: string, value: string) {
    setValues((v) => ({ ...v, [feature]: value }));
    setErrors(({ [feature]: _removed, ...rest }) => rest);
    if (result) setStale(true);
  }

  function load(kind: "malignant" | "benign") {
    if (!examples) return;
    setValues(toStrings(examples[kind]));
    setErrors({});
    setGeneralError(null);
    setResult(null);
    setStale(false);
  }

  function clear() {
    setValues({});
    setErrors({});
    setGeneralError(null);
    setResult(null);
    setStale(false);
  }

  async function predict(e: React.FormEvent) {
    e.preventDefault();
    setGeneralError(null);

    // Check in the browser first: quick feedback without a round trip.
    const local: Record<string, string> = {};
    const patient: Patient = {};
    for (const f of ALL_FEATURES) {
      const raw = values[f]?.trim() ?? "";
      if (raw === "") local[f] = "Required";
      else if (!Number.isFinite(Number(raw))) local[f] = "Enter a number";
      else patient[f] = Number(raw);
    }
    if (Object.keys(local).length) {
      setErrors(local);
      setGeneralError(`${Object.keys(local).length} measurements need attention. Tabs with problems are marked.`);
      return;
    }

    // The API still validates everything (never trust the client).
    setLoading(true);
    try {
      setResult(await api.predict(patient));
      setStale(false);
      setErrors({});
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrors(err.fieldErrors);
        setGeneralError(err.general.join(" ") || "Some measurements were rejected. Check the marked fields.");
      } else {
        setGeneralError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }

  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-rule pb-8">
        <div className="max-w-xl">
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
            <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
              <circle cx="16" cy="16" r="14" fill="var(--color-eosin)" />
              <circle cx="16" cy="16" r="6" fill="white" />
            </svg>
            OncoScan
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-muted">
            Enter the cell-nucleus measurements from a breast biopsy to estimate whether the mass is
            malignant or benign, and see which measurements drove the result.
          </p>
        </div>
        {info && (
          <dl className="flex gap-8 text-sm">
            <div>
              <dt className="text-muted">ROC-AUC</dt>
              <dd className="text-xl font-semibold">{info.test_metrics.roc_auc.toFixed(3)}</dd>
            </div>
            <div>
              <dt className="text-muted">Cancers caught</dt>
              <dd className="text-xl font-semibold">{pct(info.test_metrics.recall)}</dd>
            </div>
            <div>
              <dt className="text-muted">Flags correct</dt>
              <dd className="text-xl font-semibold">{pct(info.test_metrics.precision)}</dd>
            </div>
          </dl>
        )}
      </header>

      <main className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <form onSubmit={predict} noValidate className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-muted">Try a real patient:</span>
            <button type="button" onClick={() => load("malignant")} disabled={!examples}
              className="rounded-md border border-rule bg-white px-3 py-1.5 text-sm font-medium hover:border-eosin hover:text-eosin focus-visible:outline-2 focus-visible:outline-hema disabled:opacity-40">
              Malignant sample
            </button>
            <button type="button" onClick={() => load("benign")} disabled={!examples}
              className="rounded-md border border-rule bg-white px-3 py-1.5 text-sm font-medium hover:border-benign hover:text-benign focus-visible:outline-2 focus-visible:outline-hema disabled:opacity-40">
              Benign sample
            </button>
            <button type="button" onClick={clear}
              className="ml-auto px-2 py-1.5 text-sm text-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-hema">
              Clear all
            </button>
          </div>

          <MeasurementsForm values={values} errors={errors} onChange={update} />

          {generalError && (
            <p role="alert" className="mt-4 rounded-md border border-eosin/30 bg-eosin/5 px-4 py-3 text-sm text-eosin">
              {generalError}
            </p>
          )}

          <button type="submit" disabled={loading}
            className="mt-5 w-full rounded-md bg-hema px-5 py-3 text-[15px] font-semibold text-white hover:bg-hema/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hema disabled:opacity-60 sm:w-auto">
            {loading ? "Predicting…" : "Predict"}
          </button>
        </form>

        <section aria-label="Result" className="lg:sticky lg:top-6">
          <ResultPanel result={result} stale={stale} />
        </section>
      </main>

      <footer className="mt-14 border-t border-rule pt-6 text-xs leading-relaxed text-muted">
        Educational project trained on the Wisconsin Diagnostic Breast Cancer dataset (569 patients). Not a medical
        device and not for diagnosis. API documentation: <a className="underline" href="/docs">/docs</a>
      </footer>
    </div>
  );
}
