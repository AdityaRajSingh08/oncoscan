import type { Patient } from "./api";
import { ALL_FEATURES, readableName } from "./features";
import { RANGES } from "./ranges";

/** Short number for hints: 0.07613 -> "0.0761", 2501 -> "2501". */
export function short(x: number): string {
  if (x === 0) return "0";
  const digits = Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 1 ? 2 : 3;
  return Number(x.toPrecision(digits === 0 ? 4 : 3)).toString();
}

/** Placeholder hint: the middle 90% of patients in the dataset. */
export function typicalRange(feature: string): string | null {
  const r = RANGES[feature];
  return r ? `${short(r.p5)}–${short(r.p95)}` : null;
}

/** Soft warning when a value lies outside anything the model saw in training. */
export function rangeWarning(feature: string, raw: string | undefined): string | null {
  const r = RANGES[feature];
  const v = Number(raw?.trim());
  if (!r || raw === undefined || raw.trim() === "" || !Number.isFinite(v)) return null;
  if (v < r.min || v > r.max) return `Outside the range seen in training (${short(r.min)}–${short(r.max)})`;
  return null;
}

/** Browser-side checks before calling the API. Returns field errors and the parsed patient. */
export function validate(values: Record<string, string>): { errors: Record<string, string>; patient: Patient } {
  const errors: Record<string, string> = {};
  const patient: Patient = {};
  for (const f of ALL_FEATURES) {
    const raw = values[f]?.trim() ?? "";
    if (raw === "") errors[f] = "Required";
    else if (!Number.isFinite(Number(raw))) errors[f] = "Enter a number";
    else if (Number(raw) < 0) errors[f] = "Can't be negative";
    else patient[f] = Number(raw);
  }
  return { errors, patient };
}

export type ParseResult = { ok: true; values: Record<string, string> } | { ok: false; error: string };

/**
 * Accepts either 30 numbers in the standard dataset order (comma, tab, space or newline separated,
 * e.g. a row copied from a spreadsheet), or a JSON object keyed by feature name.
 */
export function parseMeasurements(text: string): ParseResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "Paste 30 numbers or a JSON object." };

  if (trimmed.startsWith("{")) {
    let obj: Record<string, unknown>;
    try {
      obj = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: "That looks like JSON but couldn't be read. Check the brackets and quotes." };
    }
    const missing = ALL_FEATURES.filter((f) => !(f in obj));
    if (missing.length) {
      const list = missing.slice(0, 3).map(readableName).join(", ");
      return { ok: false, error: `Missing ${missing.length} measurement${missing.length > 1 ? "s" : ""}: ${list}${missing.length > 3 ? "…" : ""}` };
    }
    const bad = ALL_FEATURES.find((f) => typeof obj[f] !== "number" && !Number.isFinite(Number(obj[f])));
    if (bad) return { ok: false, error: `${readableName(bad)} isn't a number.` };
    return { ok: true, values: Object.fromEntries(ALL_FEATURES.map((f) => [f, String(obj[f])])) };
  }

  const parts = trimmed.split(/[\s,;]+/).filter(Boolean);
  if (parts.length !== ALL_FEATURES.length) {
    return { ok: false, error: `Found ${parts.length} values, but 30 are needed (10 averages, 10 spreads, 10 largest-three).` };
  }
  const badIndex = parts.findIndex((p) => !Number.isFinite(Number(p)));
  if (badIndex >= 0) return { ok: false, error: `Value ${badIndex + 1} ("${parts[badIndex]}") isn't a number.` };
  return { ok: true, values: Object.fromEntries(ALL_FEATURES.map((f, i) => [f, parts[i]])) };
}
