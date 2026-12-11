"""Stage 5 – SHAP explanations.

Two parts:
  * OncoExplainer – a small class the API will import to explain ONE prediction.
  * main()        – builds the SHAP background data, checks the maths, saves charts.

Run from the project root:   python -m ml.explain
Writes models/shap_background.joblib and reports/figures/08_*.png, 09_*.png
"""
from __future__ import annotations

from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap

from ml.data import FEATURE_NAMES, RANDOM_STATE, train_test_data

MODELS_DIR, FIG_DIR = Path("models"), Path("reports/figures")
BACKGROUND_SIZE = 100


class OncoExplainer:
    """Explains predictions of the saved Pipeline(StandardScaler -> LogisticRegression).

    SHAP values are in LOG-ODDS units (the model's raw score before the sigmoid):
        base_value + sum(contributions) == model's log-odds for this patient
    Positive contribution  -> pushes towards MALIGNANT
    Negative contribution  -> pushes towards BENIGN
    """

    def __init__(self, pipeline, background: pd.DataFrame):
        self.scaler = pipeline.named_steps["scaler"]
        self.model = pipeline.named_steps["model"]
        background_scaled = self.scaler.transform(background[FEATURE_NAMES])
        # LinearExplainer computes exact SHAP values for linear models in microseconds.
        self.explainer = shap.LinearExplainer(self.model, shap.maskers.Independent(background_scaled))

    def explanation(self, X: pd.DataFrame) -> shap.Explanation:
        """SHAP Explanation for one or more rows, with RAW feature values attached for display."""
        X = X[FEATURE_NAMES]
        exp = self.explainer(self.scaler.transform(X))
        return shap.Explanation(values=exp.values, base_values=exp.base_values,
                                data=X.to_numpy(), feature_names=FEATURE_NAMES)

    def explain_one(self, row: pd.DataFrame, top_k: int = 5) -> dict:
        """JSON-friendly explanation of a single patient (used by the API)."""
        exp = self.explanation(row)
        values = exp.values[0]
        order = np.argsort(-np.abs(values))           # biggest influence first
        contributions = [
            {
                "feature": FEATURE_NAMES[i],
                "value": float(row.iloc[0][FEATURE_NAMES[i]]),
                "shap_value": round(float(values[i]), 4),
                "direction": "towards malignant" if values[i] > 0 else "towards benign",
            }
            for i in order[:top_k]
        ]
        return {"base_value": round(float(exp.base_values[0]), 4), "top_contributions": contributions}


def main() -> None:
    X_train, X_test, y_train, y_test = train_test_data()
    pipeline = joblib.load(MODELS_DIR / "oncoscan_model.joblib")

    # ---- 1. Background data: a sample of TRAINING patients = the "average patient" reference ----
    background = X_train.sample(BACKGROUND_SIZE, random_state=RANDOM_STATE)
    joblib.dump(background, MODELS_DIR / "shap_background.joblib")
    explainer = OncoExplainer(pipeline, background)

    # ---- 2. Sanity check: SHAP values must add up to the model's log-odds (additivity) ----
    exp = explainer.explanation(X_test)
    reconstructed = exp.base_values + exp.values.sum(axis=1)
    log_odds = pipeline.decision_function(X_test)
    print(f"Additivity check (max error over {len(X_test)} test patients): "
          f"{np.abs(reconstructed - log_odds).max():.2e}")

    # ---- 3. Global view: which features matter most across all test patients ----
    mean_abs = pd.Series(np.abs(exp.values).mean(axis=0), index=FEATURE_NAMES).sort_values(ascending=False)
    print("\nTop 8 features by mean |SHAP| on the test set:")
    print(mean_abs.head(8).round(3).to_string())

    plt.figure()
    shap.plots.beeswarm(exp, max_display=12, show=False)
    plt.title("SHAP summary (test set): red = high feature value")
    plt.tight_layout(); plt.savefig(FIG_DIR / "08_shap_summary.png", dpi=120, bbox_inches="tight"); plt.close("all")

    # ---- 4. Local view: explain one malignant test patient ----
    i = int(np.where(y_test.to_numpy() == 1)[0][0])
    patient = X_test.iloc[[i]]
    proba = pipeline.predict_proba(patient)[0, 1]
    print(f"\nExample patient (truly malignant): predicted probability {proba:.3f}")
    for c in explainer.explain_one(patient)["top_contributions"]:
        print(f"  {c['feature']:<24} value={c['value']:<10.4g} SHAP={c['shap_value']:+.3f}  ({c['direction']})")

    plt.figure()
    shap.plots.waterfall(exp[i], max_display=10, show=False)
    plt.tight_layout(); plt.savefig(FIG_DIR / "09_shap_waterfall_example.png", dpi=120, bbox_inches="tight"); plt.close("all")
    print("\nSaved models/shap_background.joblib and 2 SHAP charts")


if __name__ == "__main__":
    main()
