interface Props {
  probability: number;
  threshold: number;
}

/** 0–100% scale split at the decision threshold, with a marker for this patient. */
export function RiskScale({ probability, threshold }: Props) {
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  const malignant = probability >= threshold;
  return (
    <figure className="mt-5">
      <div className="relative mb-2 h-4 text-xs">
        <span
          className="absolute -translate-x-1/2 whitespace-nowrap font-medium text-ink"
          style={{ left: `clamp(3.5rem, ${pct(threshold)}, calc(100% - 3.5rem))` }}
        >
          threshold {pct(threshold)}
        </span>
      </div>
      <div className="relative h-3 rounded-full">
        <div className="absolute inset-y-0 left-0 rounded-l-full bg-benign/20" style={{ width: pct(threshold) }} />
        <div className="absolute inset-y-0 right-0 rounded-r-full bg-eosin/20" style={{ left: pct(threshold) }} />
        <div className="absolute -inset-y-1.5 w-0.5 bg-ink" style={{ left: pct(threshold) }} aria-hidden />
        <div
          className={`absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow ${
            malignant ? "bg-eosin" : "bg-benign"
          } transition-[left] duration-500`}
          style={{ left: pct(probability) }}
          aria-hidden
        />
      </div>
      <div className="relative mt-2 h-5 text-xs text-muted">
        <span className="absolute left-0">0%</span>
        <span className="absolute right-0">100%</span>
      </div>
      <figcaption className="sr-only">
        Probability of malignancy {pct(probability)}; decision threshold {pct(threshold)}.
      </figcaption>
    </figure>
  );
}
