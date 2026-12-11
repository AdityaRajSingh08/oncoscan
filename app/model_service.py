"""Loads the trained artefacts ONCE and turns validated input into a prediction + explanation."""
from __future__ import annotations

import json
from pathlib import Path

import joblib
import pandas as pd

from ml.explain import OncoExplainer

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"


class ModelService:
    def __init__(self, models_dir: Path = MODELS_DIR):
        self.metadata = json.loads((models_dir / "metadata.json").read_text())
        self.pipeline = joblib.load(models_dir / "oncoscan_model.joblib")
        background = joblib.load(models_dir / "shap_background.joblib")
        self.explainer = OncoExplainer(self.pipeline, background)
        self.threshold: float = self.metadata["threshold"]
        self.feature_names: list[str] = self.metadata["feature_names"]

    def predict(self, features: dict[str, float], top_k: int = 5) -> dict:
        # One-row DataFrame with columns in EXACTLY the training order.
        row = pd.DataFrame([features])[self.feature_names]
        proba = float(self.pipeline.predict_proba(row)[0, 1])
        return {
            "prediction": "malignant" if proba >= self.threshold else "benign",
            "probability_malignant": round(proba, 4),
            "threshold": self.threshold,
            "explanation": self.explainer.explain_one(row, top_k=top_k),
        }
