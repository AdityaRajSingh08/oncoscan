import { useCallback, useEffect, useRef, useState } from "react";
import { api, ValidationError, type ModelInfo, type Patient, type Prediction } from "./api";
import { MeasurementsForm } from "./components/MeasurementsForm";
import { ModelCard } from "./components/ModelCard";
import { PasteDialog } from "./components/PasteDialog";
import { ResultPanel } from "./components/ResultPanel";
import { validate } from "./measurements";

const toStrings = (p: Patient) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)]));
const AUTO_UPDATE_DELAY_MS = 450;

export default function App() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [result, setResult] = useState<Prediction | null>(null);
  const [resultPatient, setResultPatient] = useState<Patient | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(true);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [examples, setExamples] = useState<Record<"malignant" | "benign", Patient> | null>(null);

  const requestId = useRef(0);
  const resultRef = useRef<HTMLElement>(null);
  const edited = useRef(false);

  useEffect(() => {
    api.modelInfo().then(setInfo).catch(() => {});
    api.examples().then(setExamples).catch((e: Error) => setGeneralError(e.message));
  }, []);

  /** Validates in the browser, then asks the API. Ignores responses that arrive after a newer request. */
  const runPredict = useCallback(async (current: Record<string, string>, manual: boolean) => {
    const { errors: local, patient } = validate(current);
    if (Object.keys(local).length) {
      setErrors(local);
      if (manual) setGeneralError(`${Object.keys(local).length} measurements need attention. Tabs with problems are marked.`);
      return;
    }
    setErrors({});
    setGeneralError(null);
    const id = ++requestId.current;
    setLoading(true);
    try {
      const prediction = await api.predict(patient);
      if (id !== requestId.current) return;
      setResult(prediction);
      setResultPatient(patient);
      setStale(false);
      if (manual && window.matchMedia?.("(max-width: 1023px)").matches) {
        requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    } catch (err) {
      if (id !== requestId.current) return;
      if (err instanceof ValidationError) {
        setErrors(err.fieldErrors);
        setGeneralError(err.general.join(" ") || "Some measurements were rejected. Check the marked fields.");
      } else {
        setGeneralError((err as Error).message);
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // What-if mode: once there is a result, edits re-predict automatically after a short pause.
  useEffect(() => {
    if (!edited.current || !result || !autoUpdate) return;
    const t = setTimeout(() => runPredict(values, false), AUTO_UPDATE_DELAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to edits, not to the result itself
  }, [values, autoUpdate]);

  function update(feature: string, value: string) {
    edited.current = true;
    setValues((v) => ({ ...v, [feature]: value }));
    setErrors(({ [feature]: _removed, ...rest }) => rest);
    if (result) setStale(true);
  }

  function replaceAll(next: Record<string, string>, predictNow: boolean) {
    edited.current = false;
    requestId.current++;
    setValues(next);
    setErrors({});
    setGeneralError(null);
    setResult(null);
    setResultPatient(null);
    setStale(false);
    setLoading(false);
    if (predictNow) runPredict(next, true);
  }

  const load = (kind: "malignant" | "benign") => examples && replaceAll(toStrings(examples[kind]), true);
  const clear = () => replaceAll({}, false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    runPredict(values, true);
  }

  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  const filled = Object.values(values).filter((v) => v.trim() !== "").length;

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
            Enter the cell-nucleus measurements from a breast biopsy to estimate whether the mass is malignant or
            benign, and see which measurements drove the result.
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
        <form onSubmit={submit} noValidate className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 w-full text-sm text-muted sm:w-auto">Try a real patient:</span>
            <button type="button" onClick={() => load("malignant")} disabled={!examples}
              className="rounded-md border border-rule bg-white px-3 py-1.5 text-sm font-medium hover:border-eosin hover:text-eosin focus-visible:outline-2 focus-visible:outline-hema disabled:opacity-40">
              Malignant sample
            </button>
            <button type="button" onClick={() => load("benign")} disabled={!examples}
              className="rounded-md border border-rule bg-white px-3 py-1.5 text-sm font-medium hover:border-benign hover:text-benign focus-visible:outline-2 focus-visible:outline-hema disabled:opacity-40">
              Benign sample
            </button>
            <button type="button" onClick={() => setPasteOpen(true)}
              className="rounded-md border border-rule bg-white px-3 py-1.5 text-sm font-medium hover:border-hema hover:text-hema focus-visible:outline-2 focus-visible:outline-hema">
              Paste values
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

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
            <button type="submit" disabled={loading}
              className="w-full rounded-md bg-hema px-6 py-3 text-[15px] font-semibold text-white hover:bg-hema/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hema disabled:opacity-60 sm:w-auto">
              {loading ? "Predicting…" : "Predict"}
            </button>
            <span className="text-sm text-muted">{filled}/30 measurements</span>
            <label className="flex items-center gap-2 text-sm text-muted sm:ml-auto">
              <input type="checkbox" checked={autoUpdate} onChange={(e) => setAutoUpdate(e.target.checked)}
                className="size-4 accent-hema" />
              Update the prediction as I edit
            </label>
          </div>
        </form>

        <section ref={resultRef} aria-label="Result" className="scroll-mt-4 space-y-6 lg:sticky lg:top-6">
          <ResultPanel result={result} patient={resultPatient} stale={stale} updating={loading && !!result} autoUpdate={autoUpdate} />
        </section>
      </main>

      {info && <div className="mt-10 max-w-2xl"><ModelCard info={info} /></div>}

      <footer className="mt-14 border-t border-rule pt-6 text-xs leading-relaxed text-muted">
        Educational project trained on the Wisconsin Diagnostic Breast Cancer dataset (569 patients). Not a medical
        device and not for diagnosis. API documentation: <a className="underline" href="/docs">/docs</a>
      </footer>

      <PasteDialog open={pasteOpen} onClose={() => setPasteOpen(false)} onApply={(v) => replaceAll(v, true)} />
    </div>
  );
}
