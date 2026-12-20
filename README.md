# OncoScan

[![CI](https://github.com/AdityaRajSingh08/oncoscan/actions/workflows/ci.yml/badge.svg)](https://github.com/AdityaRajSingh08/oncoscan/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/python-3.11-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.167-009688)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.9-F7931E)

**Explainable breast cancer prediction: API + web app.** Send the 30 cell-nucleus measurements from a breast-mass biopsy;
get back *malignant* or *benign*, the probability, and a **SHAP explanation** of which measurements drove the decision.

![OncoScan web app](reports/figures/10_web_app.png)

> ⚠️ Educational project. Not a medical device and not for diagnosis.

## Results

Three models compared with **stratified 5-fold cross-validation** on the training set (455 patients):

| Model | ROC-AUC | Precision | Recall |
|---|---|---|---|
| **Logistic Regression** | **0.996 ± 0.005** | 0.977 | 0.953 |
| SVM (RBF) | 0.995 ± 0.005 | 0.977 | 0.947 |
| Random Forest | 0.988 ± 0.007 | 0.958 | 0.935 |

The decision threshold was then **tuned from 0.5 to 0.207** (on out-of-fold predictions) to target ≥ 98% recall.
Missing a cancer costs far more than a false alarm. Results on a **held-out test set of 114 unseen patients**:

| Threshold | Precision | Recall | Missed malignant (FN) | False alarms (FP) |
|---|---|---|---|---|
| 0.5 (default) | 0.975 | 0.929 | 3 | 1 |
| **0.207 (tuned)** | **0.932** | **0.976** | **1** | 3 |

Test ROC-AUC: **0.996**

<p align="center">
  <img src="reports/figures/06_threshold_tradeoff.png" width="45%">
  <img src="reports/figures/08_shap_summary.png" width="45%">
</p>

## Web app

React + TypeScript + Tailwind single-page app (`frontend/`), built into the same Docker image and served by FastAPI at `/`.

- **What-if mode**: after a prediction, change any measurement and the prediction, risk scale and SHAP chart update automatically (debounced; out-of-date responses are ignored). Can be switched off.
- **Three ways to enter data**: one-click real sample patients (from `/examples`), **paste all 30 values** at once (a spreadsheet row or JSON), or type them into the **Average / Spread / Largest three** tabs
- **Typical ranges** from the dataset as placeholders, and a **soft warning** when a value is outside anything the model saw in training
- **Risk scale** showing the probability against the tuned 20.7% threshold
- **Diverging SHAP chart** with each measurement's signed contribution
- **Model card**: recall, precision and ROC-AUC on held-out patients, plus the test-set results in plain words (caught, missed, false alarms)
- **Download report**: measurements and prediction as JSON
- Validation in the browser for instant feedback, *and* on the server (Pydantic), with API errors mapped back onto the exact fields
- Responsive down to phone width (the result scrolls into view after predicting), keyboard accessible, respects reduced motion
- **17 Vitest tests** covering parsing, validation, the what-if flow and server-error mapping

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173, proxies API calls to :8000
npm test
```

The typical ranges in `frontend/src/ranges.ts` are generated from the dataset with `python scripts/export_feature_ranges.py`.

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Liveness check (used by the Docker HEALTHCHECK) |
| GET | `/model-info` | Model, threshold, held-out test metrics |
| POST | `/predict?top_k=5` | Prediction + probability + top-k SHAP contributions |
| GET | `/examples` | One real malignant and one real benign patient (used by the web app) |

Interactive docs at `http://127.0.0.1:8000/docs`; the web app at `http://127.0.0.1:8000/`.

**Example response** (abridged):
```json
{
  "prediction": "malignant",
  "probability_malignant": 1.0,
  "threshold": 0.2074,
  "explanation": {
    "base_value": -0.1209,
    "top_contributions": [
      {"feature": "radius_error", "value": 1.095, "shap_value": 2.916, "direction": "towards malignant"},
      {"feature": "worst_symmetry", "value": 0.4601, "shap_value": 2.7701, "direction": "towards malignant"}
    ]
  },
  "disclaimer": "Educational project. Not a medical device; not for diagnosis."
}
```

**Input validation (Pydantic):** all 30 fields required, numeric, ≥ 0, unknown fields rejected,
and a domain rule `worst_X ≥ mean_X`. Invalid requests get HTTP 422 and never reach the model.

## Run it

**With Docker (recommended: UI + API in one container)**
```bash
docker build -t oncoscan:1.1 .
docker run -d -p 8000:8000 --name oncoscan oncoscan:1.1
# open http://127.0.0.1:8000
```

**Frontend development** (hot reload on :5173, API calls proxied to :8000)
```bash
cd frontend && npm install && npm run dev
```

**Locally**
```bash
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

**Reproduce the ML pipeline**
```bash
python -m ml.explore     # EDA + figures
python -m ml.compare     # LR vs RF vs SVM, stratified 5-fold CV
python -m ml.train       # threshold tuning, held-out evaluation, saves models/
python -m ml.explain     # SHAP background + figures
```

**Tests:** `pytest` runs 26 tests: data, model-quality floors (ROC-AUC ≥ 0.98, recall ≥ 0.95), SHAP additivity,
and API integration including every validation rule. CI runs them plus a Docker build and smoke test on every push.

## Design decisions

- **Pipelines** (scaler + model) so cross-validation refits scaling per fold, which prevents data leakage. The same pipeline is served.
- **Held-out test set** used once, after model selection and threshold tuning, for an unbiased final score.
- **Threshold tuned for recall** on out-of-fold predictions, not on the test set.
- **SHAP `LinearExplainer`**: exact, microsecond explanations per request; additivity verified (error < 1e-14).
- **Model loaded once** at startup (FastAPI lifespan); feature order enforced from saved metadata.
- **Pinned dependencies** so the saved model always loads with the scikit-learn version it was trained with.
- **Docker:** multi-stage build (Node builds the UI, then is discarded), slim Python base, dependency layer cached before code, non-root user, health check.
- **One origin:** FastAPI serves the built UI, and the Vite dev server proxies API calls, so no CORS configuration is needed.

## Project structure

```
ml/         data loading, EDA, model comparison, training, SHAP explainer
app/        FastAPI app, Pydantic schemas, model service
frontend/   React + TypeScript + Tailwind web app (Vite)
models/     trained pipeline, metadata (threshold, feature order, metrics), SHAP background
tests/      pytest suite
reports/    CV results and figures
docs/       stage-by-stage notes
```

## Limitations

- 569 samples from a single source; performance on other populations or equipment is unknown.
- Features are strongly correlated, so SHAP credit can split between near-duplicate features. Explanations describe the model, not biology.

## Dataset

[Breast Cancer Wisconsin (Diagnostic)](https://archive.ics.uci.edu/dataset/17/breast+cancer+wisconsin+diagnostic):
W. Wolberg, W. Street, O. Mangasarian, UCI Machine Learning Repository.
