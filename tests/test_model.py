"""Model-quality tests: fail the build if the saved model gets worse.

In ML, code can be 'correct' while the model is bad. These tests protect the numbers on the CV.
"""
from sklearn.metrics import recall_score, roc_auc_score

from ml.data import FEATURE_NAMES, train_test_data


def test_metadata_matches_training_features(service):
    assert service.feature_names == FEATURE_NAMES
    assert 0 < service.threshold < 0.5          # tuned below 0.5 to favour recall


def test_test_set_roc_auc_is_high(service):
    _, X_te, _, y_te = train_test_data()
    proba = service.pipeline.predict_proba(X_te)[:, 1]
    assert roc_auc_score(y_te, proba) >= 0.98


def test_tuned_threshold_gives_high_recall(service):
    _, X_te, _, y_te = train_test_data()
    pred = (service.pipeline.predict_proba(X_te)[:, 1] >= service.threshold).astype(int)
    assert recall_score(y_te, pred) >= 0.95


def test_lower_threshold_never_reduces_recall(service):
    _, X_te, _, y_te = train_test_data()
    proba = service.pipeline.predict_proba(X_te)[:, 1]
    recall_default = recall_score(y_te, (proba >= 0.5).astype(int))
    recall_tuned = recall_score(y_te, (proba >= service.threshold).astype(int))
    assert recall_tuned >= recall_default
