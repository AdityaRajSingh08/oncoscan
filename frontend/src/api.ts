// Types mirror the Pydantic schemas in app/schemas.py
export type Patient = Record<string, number>;

export interface Contribution {
  feature: string;
  value: number;
  shap_value: number;
  direction: string;
}

export interface Prediction {
  prediction: "malignant" | "benign";
  probability_malignant: number;
  threshold: number;
  explanation: { base_value: number; top_contributions: Contribution[] };
  disclaimer: string;
}

export interface ModelInfo {
  model: string;
  threshold: number;
  test_metrics: {
    roc_auc: number;
    precision: number;
    recall: number;
    confusion_matrix?: { tn: number; fp: number; fn: number; tp: number };
  };
}

/** FastAPI's 422 body: { detail: [{ loc: ["body", "mean_radius"], msg: "..." }] } */
export class ValidationError extends Error {
  constructor(public fieldErrors: Record<string, string>, public general: string[]) {
    super("Some measurements are invalid");
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error("Can't reach the OncoScan API. Check that the server is running.");
  }
  if (res.status === 422) {
    const body = await res.json();
    const fieldErrors: Record<string, string> = {};
    const general: string[] = [];
    for (const d of body.detail ?? []) {
      const field = d.loc?.[1];
      if (typeof field === "string") fieldErrors[field] = d.msg;
      else {
        const msg = String(d.msg).replace(/^Value error, /, "");
        const rule = msg.match(/^(worst_\w+) must be >= (mean_\w+)/);
        if (rule) fieldErrors[rule[1]] = "Can't be smaller than the average value for this measurement";
        else general.push(msg);
      }
    }
    throw new ValidationError(fieldErrors, general);
  }
  if (!res.ok) throw new Error(`The API returned an error (HTTP ${res.status}).`);
  return res.json() as Promise<T>;
}

export const api = {
  modelInfo: () => request<ModelInfo>("/model-info"),
  examples: () => request<Record<"malignant" | "benign", Patient>>("/examples"),
  predict: (patient: Patient, topK = 8) =>
    request<Prediction>(`/predict?top_k=${topK}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patient),
    }),
};
