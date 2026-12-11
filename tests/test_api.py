"""Integration tests: the API end to end through HTTP (via FastAPI's TestClient)."""
import pytest


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "model_loaded": True}


def test_model_info(client):
    body = client.get("/model-info").json()
    assert body["model"] == "logistic_regression"
    assert body["n_features"] == 30
    assert body["test_metrics"]["roc_auc"] >= 0.98


def test_predict_malignant_patient(client, malignant_patient):
    r = client.post("/predict", json=malignant_patient)
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"] == "malignant"
    assert body["probability_malignant"] >= body["threshold"]
    assert len(body["explanation"]["top_contributions"]) == 5
    assert "disclaimer" in body


def test_predict_benign_patient(client, benign_patient):
    body = client.post("/predict", json=benign_patient).json()
    assert body["prediction"] == "benign"
    assert 0 <= body["probability_malignant"] < body["threshold"]


def test_top_k_query_parameter(client, malignant_patient):
    body = client.post("/predict?top_k=3", json=malignant_patient).json()
    assert len(body["explanation"]["top_contributions"]) == 3


def test_key_order_does_not_matter(client, malignant_patient):
    reversed_patient = dict(reversed(list(malignant_patient.items())))
    a = client.post("/predict", json=malignant_patient).json()
    b = client.post("/predict", json=reversed_patient).json()
    assert a["probability_malignant"] == b["probability_malignant"]


# ---- Validation: every bad input must be rejected with 422, never reach the model ----
def _missing(p): p.pop("mean_area"); return p
def _text(p): p["mean_radius"] = "abc"; return p
def _negative(p): p["mean_radius"] = -3.0; return p
def _extra(p): p["mean_raduis"] = 10.0; return p           # typo -> unknown field
def _worst_below_mean(p): p["worst_radius"] = 1.0; return p


@pytest.mark.parametrize("corrupt", [_missing, _text, _negative, _extra, _worst_below_mean],
                         ids=["missing_field", "text_value", "negative_value", "unknown_field", "worst_below_mean"])
def test_invalid_input_is_rejected(client, malignant_patient, corrupt):
    r = client.post("/predict", json=corrupt(malignant_patient))
    assert r.status_code == 422


@pytest.mark.parametrize("top_k", [0, 31])
def test_top_k_out_of_range_is_rejected(client, malignant_patient, top_k):
    assert client.post(f"/predict?top_k={top_k}", json=malignant_patient).status_code == 422


def test_empty_body_is_rejected(client):
    assert client.post("/predict", json={}).status_code == 422


def test_examples_are_valid_and_predicted_correctly(client):
    examples = client.get("/examples").json()
    assert set(examples) == {"malignant", "benign"}
    for label, patient in examples.items():
        assert len(patient) == 30
        assert client.post("/predict", json=patient).json()["prediction"] == label
