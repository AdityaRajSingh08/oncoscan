# Stage 6 – FastAPI + Pydantic API

Run: `uvicorn app.main:app --reload` → open http://127.0.0.1:8000/docs

## Endpoints
| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness check: is the server up and the model loaded? |
| GET | `/model-info` | Model name, threshold, held-out test metrics, sklearn version |
| POST | `/predict?top_k=5` | 30 measurements in → prediction, probability, threshold, SHAP explanation out |

## Files
- `app/schemas.py`: Pydantic models for request and response (the API's contract).
- `app/model_service.py`: loads model, metadata and SHAP background once; `predict()` does the work.
- `app/main.py`: FastAPI app, routes, startup (lifespan).

## Key ideas
- **REST API:** programs talk over HTTP. GET reads, POST sends data. Responses carry a status code (200 OK, 422 invalid input, 503 not ready).
- **FastAPI:** decorators (`@app.post("/predict")`) turn functions into endpoints. Type hints tell FastAPI what to validate,
  how to convert JSON, and what to put in the auto-generated OpenAPI docs at `/docs`.
- **Pydantic:** declares the expected data shape; FastAPI rejects bad requests with 422 before our code runs.
  Our rules: all 30 fields, numbers only, ≥ 0, no unknown fields (`extra="forbid"` catches typos), and a custom
  `model_validator`: worst_X ≥ mean_X (worst is the mean of the 3 largest values, so it can't be smaller than the mean).
- **response_model:** the output is validated and documented too, so the response format is guaranteed.
- **Lifespan:** the model loads once at startup, not per request. Loading from disk on every call would be slow.
- **Separation:** routes (HTTP) → service (ML logic) → artefacts. The service can be tested without HTTP.
- **Feature order:** the service builds the DataFrame with `metadata["feature_names"]`, so JSON key order never matters.
- **Pinned versions:** requirements now use `==` so the model file always loads with the version it was trained with.
