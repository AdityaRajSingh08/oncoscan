"""Tests for the SHAP explainer."""
import numpy as np
import pandas as pd
import pytest

from ml.data import train_test_data


def test_shap_values_add_up_to_model_log_odds(service):
    _, X_te, _, _ = train_test_data()
    exp = service.explainer.explanation(X_te)
    reconstructed = exp.base_values + exp.values.sum(axis=1)
    np.testing.assert_allclose(reconstructed, service.pipeline.decision_function(X_te), atol=1e-8)


@pytest.mark.parametrize("top_k", [1, 5, 30])
def test_explain_one_returns_top_k_sorted_by_influence(service, malignant_patient, top_k):
    row = pd.DataFrame([malignant_patient])
    contribs = service.explainer.explain_one(row, top_k=top_k)["top_contributions"]
    assert len(contribs) == top_k
    sizes = [abs(c["shap_value"]) for c in contribs]
    assert sizes == sorted(sizes, reverse=True)
    for c in contribs:
        assert c["direction"] == ("towards malignant" if c["shap_value"] > 0 else "towards benign")
