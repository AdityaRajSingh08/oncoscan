"""Data loading for OncoScan.

Loads the Breast Cancer Wisconsin (Diagnostic) dataset that ships with scikit-learn
and returns it as a pandas DataFrame (features) and Series (labels).

Label convention used everywhere in OncoScan:
    1 = malignant (the "positive" class: the one we must not miss)
    0 = benign
scikit-learn's raw dataset uses the opposite (0 = malignant), so we flip it here once.
"""
from __future__ import annotations

import pandas as pd
from sklearn.datasets import load_breast_cancer

RANDOM_STATE = 42          # fixed seed so every run gives identical splits/results
TARGET_NAME = "malignant"
CLASS_NAMES = {0: "benign", 1: "malignant"}


def load_data() -> tuple[pd.DataFrame, pd.Series]:
    """Return (X, y): 569 rows x 30 feature columns, and 0/1 labels (1 = malignant)."""
    raw = load_breast_cancer(as_frame=True)
    X = raw.data.copy()
    # Column names contain spaces ("mean radius"); snake_case is easier to use as
    # JSON keys in the API later ("mean_radius").
    X.columns = [c.replace(" ", "_") for c in X.columns]
    y = (raw.target == 0).astype(int).rename(TARGET_NAME)  # flip: malignant -> 1
    return X, y


FEATURE_NAMES: list[str] = list(load_data()[0].columns)


def train_test_data(test_size: float = 0.2):
    """Split once into train (80%) and a held-out test set (20%).

    - stratify=y keeps the benign/malignant ratio identical in both parts.
    - The test set is NOT touched during model comparison or threshold tuning;
      it is used once, at the very end, to get an honest final score.
    """
    from sklearn.model_selection import train_test_split

    X, y = load_data()
    return train_test_split(X, y, test_size=test_size, stratify=y, random_state=RANDOM_STATE)
