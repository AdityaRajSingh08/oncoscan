"""Shared pytest fixtures.

A fixture is a function that prepares something tests need (a client, sample data...).
pytest injects it into any test that names it as a parameter.
scope="session" = build it once for the whole test run (loading the model is slowish).
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.model_service import ModelService
from app.schemas import PatientFeatures
from ml.data import load_data


@pytest.fixture(scope="session")
def client():
    # "with" runs the app's lifespan, so the model is loaded exactly like in production.
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session")
def service() -> ModelService:
    return ModelService()


@pytest.fixture
def malignant_patient() -> dict:
    # Fresh copy per test, so one test editing it can't affect another.
    return dict(PatientFeatures.model_config["json_schema_extra"]["example"])


@pytest.fixture
def benign_patient() -> dict:
    X, y = load_data()
    return {k: float(v) for k, v in X[y == 0].iloc[0].items()}
