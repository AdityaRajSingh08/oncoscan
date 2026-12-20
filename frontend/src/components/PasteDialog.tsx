import { useEffect, useRef, useState } from "react";
import { parseMeasurements } from "../measurements";

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (values: Record<string, string>) => void;
}

/** Fill all 30 fields at once from a spreadsheet row or a JSON object. */
export function PasteDialog({ open, onClose, onApply }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function apply() {
    const result = parseMeasurements(text);
    if (!result.ok) return setError(result.error);
    onApply(result.values);
    setText("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="paste-title" className="animate-rise w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h2 id="paste-title" className="text-lg font-semibold">Paste measurements</h2>
        <p className="mt-1 text-sm text-muted">
          Paste 30 numbers in the standard dataset order (10 averages, then 10 spreads, then 10 largest-three), for
          example a row copied from a spreadsheet. A JSON object keyed by feature name also works.
        </p>
        <label htmlFor="paste-box" className="sr-only">Measurements</label>
        <textarea
          id="paste-box"
          ref={box}
          rows={6}
          value={text}
          onChange={(e) => { setText(e.target.value); setError(null); }}
          placeholder={"17.99, 10.38, 122.8, 1001, 0.1184, …"}
          className="mt-4 w-full rounded-md border border-rule bg-slide px-3 py-2 font-mono text-[13px] outline-none focus-visible:border-hema focus-visible:ring-2 focus-visible:ring-hema/25"
        />
        {error && <p role="alert" className="mt-2 text-sm text-eosin">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose}
            className="rounded-md px-4 py-2 text-sm font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-hema">
            Cancel
          </button>
          <button type="button" onClick={apply}
            className="rounded-md bg-hema px-4 py-2 text-sm font-semibold text-white hover:bg-hema/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hema">
            Fill form
          </button>
        </div>
      </div>
    </div>
  );
}
