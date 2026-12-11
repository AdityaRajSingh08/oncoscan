"""The three candidate models, each wrapped in a scikit-learn Pipeline.

A Pipeline chains preprocessing + model into ONE object. When cross-validation calls
pipeline.fit(train_fold), the scaler learns its mean/std from the training fold only,
then the same numbers are used to transform the validation fold. That prevents data leakage.
"""
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

from ml.data import RANDOM_STATE


def get_models() -> dict[str, Pipeline]:
    return {
        "logistic_regression": Pipeline([
            ("scaler", StandardScaler()),
            # C = inverse regularisation strength. Smaller C = simpler model.
            ("model", LogisticRegression(C=1.0, max_iter=5000)),
        ]),
        "random_forest": Pipeline([
            # Trees split on thresholds of one feature at a time, so scaling is not needed.
            ("model", RandomForestClassifier(n_estimators=300, random_state=RANDOM_STATE, n_jobs=-1)),
        ]),
        "svm": Pipeline([
            ("scaler", StandardScaler()),
            # RBF kernel = curved decision boundary; probability=True lets it output probabilities.
            ("model", SVC(kernel="rbf", C=1.0, probability=True, random_state=RANDOM_STATE)),
        ]),
    }
