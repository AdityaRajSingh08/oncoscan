"""OncoScan API.

Run locally:   uvicorn app.main:app --reload
Then open:     http://127.0.0.1:8000/docs
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, Request

from app.model_service import ModelService
from app.schemas import HealthResponse, ModelInfo, PatientFeatures, PredictionResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once at startup: load model + explainer into memory (not on every request).
    app.state.service = ModelService()
    yield
    # Runs once at shutdown (nothing to clean up).


app = FastAPI(
    title="OncoScan API",
    description="Explainable breast cancer prediction (Wisconsin Diagnostic dataset). "
                "Educational project, not a medical device.",
    version="1.0.0",
    lifespan=lifespan,
)


def get_service(request: Request) -> ModelService:
    service = getattr(request.app.state, "service", None)
    if service is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    return service


@app.get("/health", response_model=HealthResponse, tags=["system"])
def health(request: Request) -> HealthResponse:
    """Liveness check used by Docker / load balancers."""
    return HealthResponse(status="ok", model_loaded=getattr(request.app.state, "service", None) is not None)


@app.get("/model-info", response_model=ModelInfo, tags=["model"])
def model_info(request: Request) -> ModelInfo:
    """Which model is serving, its threshold and its held-out test metrics."""
    m = get_service(request).metadata
    return ModelInfo(
        model=m["model"], threshold=m["threshold"], target_recall=m["target_recall"],
        n_features=len(m["feature_names"]), test_metrics=m["test_metrics_tuned_threshold"],
        sklearn_version=m["sklearn_version"], trained_at=m["trained_at"],
    )


@app.post("/predict", response_model=PredictionResponse, tags=["model"])
def predict(
    patient: PatientFeatures,
    request: Request,
    top_k: int = Query(5, ge=1, le=30, description="How many top SHAP contributions to return"),
) -> PredictionResponse:
    """Predict malignant/benign for one patient, with a SHAP explanation."""
    result = get_service(request).predict(patient.model_dump(), top_k=top_k)
    return PredictionResponse(**result)
