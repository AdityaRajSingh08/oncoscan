"""Stage 3 – Compare Logistic Regression, Random Forest and SVM with stratified 5-fold CV.

Run from the project root:   python -m ml.compare
Writes reports/cv_results.csv and reports/figures/05_cv_roc_auc.png
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_validate

from ml.data import RANDOM_STATE, train_test_data
from ml.models import get_models

REPORTS = Path("reports")
METRICS = ["roc_auc", "accuracy", "precision", "recall", "f1"]


def main() -> None:
    X_train, X_test, y_train, y_test = train_test_data()
    print(f"Train: {len(X_train)} rows   Held-out test: {len(X_test)} rows (not used here)\n")

    # 5 folds; each fold keeps the 63/37 benign/malignant ratio (stratified).
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    rows, per_fold_auc = [], {}
    for name, pipeline in get_models().items():
        scores = cross_validate(pipeline, X_train, y_train, cv=cv, scoring=METRICS)
        per_fold_auc[name] = scores["test_roc_auc"]
        row = {"model": name}
        for m in METRICS:
            row[f"{m}_mean"] = scores[f"test_{m}"].mean()
            row[f"{m}_std"] = scores[f"test_{m}"].std()
        rows.append(row)

    results = pd.DataFrame(rows).sort_values("roc_auc_mean", ascending=False)
    REPORTS.mkdir(exist_ok=True)
    results.to_csv(REPORTS / "cv_results.csv", index=False)

    print("Stratified 5-fold CV on the training set (mean ± std):")
    print(f"{'model':<22}" + "".join(f"{m:>18}" for m in METRICS))
    for _, r in results.iterrows():
        print(f"{r['model']:<22}" + "".join(f"{r[m + '_mean']:>11.3f} ± {r[m + '_std']:.3f}" for m in METRICS))

    best = results.iloc[0]["model"]
    print(f"\nBest model by mean ROC-AUC: {best}")
    (REPORTS / "best_model.json").write_text(json.dumps({"best_model": best}, indent=2))

    fig, ax = plt.subplots(figsize=(6, 4))
    ax.boxplot(list(per_fold_auc.values()))
    ax.set_xticks(range(1, len(per_fold_auc) + 1), list(per_fold_auc.keys()))
    ax.set_ylabel("ROC-AUC per fold")
    ax.set_title("Stratified 5-fold CV: ROC-AUC")
    fig.tight_layout(); fig.savefig(REPORTS / "figures" / "05_cv_roc_auc.png", dpi=120); plt.close(fig)


if __name__ == "__main__":
    main()
