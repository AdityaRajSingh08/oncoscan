"""Stage 2 – Exploratory Data Analysis (EDA).

Run from the project root:   python -m ml.explore
Prints a summary of the dataset and saves 4 figures to reports/figures/.
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")  # draw to files, no window needed
import matplotlib.pyplot as plt

from ml.data import CLASS_NAMES, load_data

FIG_DIR = Path("reports/figures")


def main() -> None:
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    X, y = load_data()

    # ---------- 1. Basic shape & quality checks ----------
    print(f"Samples: {X.shape[0]}   Features: {X.shape[1]}")
    print(f"Missing values: {int(X.isna().sum().sum())}")
    print(f"Duplicate rows: {int(X.duplicated().sum())}")

    # ---------- 2. Class balance ----------
    counts = y.value_counts().sort_index()
    print("\nClass balance:")
    for label, n in counts.items():
        print(f"  {CLASS_NAMES[label]:<10} {n:>4}  ({n / len(y):.1%})")

    fig, ax = plt.subplots(figsize=(5, 4))
    ax.bar([CLASS_NAMES[i] for i in counts.index], counts.values, color=["#4C9F70", "#C8553D"])
    ax.set_title("Class balance")
    ax.set_ylabel("Number of samples")
    fig.tight_layout(); fig.savefig(FIG_DIR / "01_class_balance.png", dpi=120); plt.close(fig)

    # ---------- 3. Feature scales differ hugely ----------
    mean_cols = [c for c in X.columns if c.startswith("mean_")]
    print("\nRanges of the 10 'mean_' features (note the very different scales):")
    print(X[mean_cols].describe().T[["min", "mean", "max"]].round(3).to_string())

    fig, ax = plt.subplots(figsize=(8, 4))
    ax.boxplot([X[c] for c in mean_cols], showfliers=False)
    ax.set_xticks(range(1, len(mean_cols) + 1), [c.replace("mean_", "") for c in mean_cols], rotation=45, ha="right")
    ax.set_yscale("log")
    ax.set_title("Feature scales (log axis): area is ~10,000x larger than smoothness")
    fig.tight_layout(); fig.savefig(FIG_DIR / "02_feature_scales.png", dpi=120); plt.close(fig)

    # ---------- 4. Which features separate the classes best? ----------
    # Correlation of each feature with the label (1 = malignant).
    corr_with_target = X.corrwith(y).sort_values(ascending=False)
    print("\nTop 8 features most correlated with malignancy:")
    print(corr_with_target.head(8).round(3).to_string())

    top4 = corr_with_target.index[:4]
    fig, axes = plt.subplots(1, 4, figsize=(14, 3.5))
    for ax, col in zip(axes, top4):
        for label, color in [(0, "#4C9F70"), (1, "#C8553D")]:
            ax.hist(X.loc[y == label, col], bins=30, alpha=0.6, color=color, label=CLASS_NAMES[label])
        ax.set_title(col)
    axes[0].legend()
    fig.suptitle("Top 4 features: malignant tumours have larger, more irregular nuclei")
    fig.tight_layout(); fig.savefig(FIG_DIR / "03_top_features.png", dpi=120); plt.close(fig)

    # ---------- 5. Features are strongly correlated with each other ----------
    corr = X[mean_cols].corr()
    fig, ax = plt.subplots(figsize=(7, 6))
    im = ax.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1)
    labels = [c.replace("mean_", "") for c in mean_cols]
    ax.set_xticks(range(len(labels)), labels, rotation=45, ha="right")
    ax.set_yticks(range(len(labels)), labels)
    fig.colorbar(im, ax=ax)
    ax.set_title("Correlation between 'mean_' features")
    fig.tight_layout(); fig.savefig(FIG_DIR / "04_correlation.png", dpi=120); plt.close(fig)
    print(f"\nradius vs perimeter correlation: {X['mean_radius'].corr(X['mean_perimeter']):.3f}")

    print(f"\nSaved 4 figures to {FIG_DIR}/")


if __name__ == "__main__":
    main()
