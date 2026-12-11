"""Stage 4 – Tune the decision threshold, evaluate once on the test set, save the model.

Run from the project root:   python -m ml.train
Writes models/oncoscan_model.joblib and models/metadata.json
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import sklearn
from sklearn.metrics import (confusion_matrix, precision_recall_curve, precision_score,
                             recall_score, roc_auc_score)
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from ml.data import FEATURE_NAMES, RANDOM_STATE, train_test_data
from ml.models import get_models

MODEL_NAME = "logistic_regression"   # winner of Stage 3 (reports/best_model.json)
TARGET_RECALL = 0.98                 # we want to catch at least 98% of malignant cases
MODELS_DIR, FIG_DIR = Path("models"), Path("reports/figures")


def pick_threshold(y_true, proba, target_recall: float) -> float:
    """Return the HIGHEST threshold whose recall is still >= target_recall.

    Lowering the threshold always raises recall but lowers precision, so the highest
    threshold that meets the recall goal gives us the fewest false alarms possible.
    """
    precision, recall, thresholds = precision_recall_curve(y_true, proba)
    # precision/recall have one more element than thresholds; drop the last point.
    ok = recall[:-1] >= target_recall
    return float(thresholds[ok].max())


def evaluate(y_true, proba, threshold: float) -> dict:
    pred = (proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, pred).ravel()
    return {
        "threshold": round(threshold, 4),
        "roc_auc": round(roc_auc_score(y_true, proba), 4),
        "precision": round(precision_score(y_true, pred), 4),
        "recall": round(recall_score(y_true, pred), 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def show(title: str, m: dict) -> None:
    cm = m["confusion_matrix"]
    print(f"{title:<34} thr={m['threshold']:.3f}  precision={m['precision']:.3f}  recall={m['recall']:.3f}  "
          f"missed cancers (FN)={cm['fn']}  false alarms (FP)={cm['fp']}")


def main() -> None:
    X_train, X_test, y_train, y_test = train_test_data()
    pipeline = get_models()[MODEL_NAME]

    # ---- 1. Out-of-fold probabilities on the TRAINING set ----
    # Every training row gets a probability from a model that did NOT see it in training.
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    oof_proba = cross_val_predict(pipeline, X_train, y_train, cv=cv, method="predict_proba")[:, 1]

    # ---- 2. Choose the threshold from those out-of-fold predictions ----
    threshold = pick_threshold(y_train, oof_proba, TARGET_RECALL)
    print("Cross-validated (training set):")
    show("  default threshold 0.5", evaluate(y_train, oof_proba, 0.5))
    show(f"  tuned for recall >= {TARGET_RECALL}", evaluate(y_train, oof_proba, threshold))

    # ---- 3. Fit on ALL training data, then use the test set exactly once ----
    pipeline.fit(X_train, y_train)
    test_proba = pipeline.predict_proba(X_test)[:, 1]
    test_default = evaluate(y_test, test_proba, 0.5)
    test_tuned = evaluate(y_test, test_proba, threshold)
    print(f"\nHeld-out test set ({len(y_test)} unseen patients):")
    show("  default threshold 0.5", test_default)
    show("  tuned threshold", test_tuned)
    print(f"  test ROC-AUC: {test_tuned['roc_auc']:.4f}")

    # ---- 4. Save model + metadata ----
    MODELS_DIR.mkdir(exist_ok=True)
    joblib.dump(pipeline, MODELS_DIR / "oncoscan_model.joblib")
    metadata = {
        "model": MODEL_NAME,
        "threshold": round(threshold, 4),
        "target_recall": TARGET_RECALL,
        "feature_names": FEATURE_NAMES,
        "classes": {"0": "benign", "1": "malignant"},
        "test_metrics_default_threshold": test_default,
        "test_metrics_tuned_threshold": test_tuned,
        "sklearn_version": sklearn.__version__,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    (MODELS_DIR / "metadata.json").write_text(json.dumps(metadata, indent=2))
    print(f"\nSaved {MODELS_DIR / 'oncoscan_model.joblib'} and metadata.json")

    # ---- 5. Charts ----
    precision, recall, thr = precision_recall_curve(y_train, oof_proba)
    fig, ax = plt.subplots(figsize=(6, 4))
    ax.plot(thr, precision[:-1], label="precision")
    ax.plot(thr, recall[:-1], label="recall")
    ax.axvline(0.5, color="grey", ls=":", label="default 0.5")
    ax.axvline(threshold, color="#C8553D", ls="--", label=f"tuned {threshold:.2f}")
    ax.set_xlabel("decision threshold"); ax.set_ylim(0.5, 1.01); ax.legend()
    ax.set_title("Precision vs recall as the threshold moves (CV, train)")
    fig.tight_layout(); fig.savefig(FIG_DIR / "06_threshold_tradeoff.png", dpi=120); plt.close(fig)

    fig, axes = plt.subplots(1, 2, figsize=(8, 3.6))
    for ax, (title, m) in zip(axes, [("threshold 0.5", test_default), (f"tuned {threshold:.2f}", test_tuned)]):
        cm = m["confusion_matrix"]
        grid = np.array([[cm["tn"], cm["fp"]], [cm["fn"], cm["tp"]]])
        ax.imshow(grid, cmap="Blues")
        for (i, j), v in np.ndenumerate(grid):
            ax.text(j, i, v, ha="center", va="center", fontsize=14)
        ax.set_xticks([0, 1], ["pred benign", "pred malignant"]); ax.set_yticks([0, 1], ["benign", "malignant"])
        ax.set_title(f"Test set, {title}")
    fig.tight_layout(); fig.savefig(FIG_DIR / "07_confusion_matrices.png", dpi=120); plt.close(fig)


if __name__ == "__main__":
    main()
