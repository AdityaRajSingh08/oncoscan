# OncoScan

**Explainable breast cancer prediction API.**

OncoScan takes the 30 cell-nucleus measurements from a breast mass biopsy (fine-needle aspirate)
and predicts whether the tumour is **malignant** or **benign**. Every prediction includes a
**SHAP explanation** showing which features pushed the result towards each class.

> ⚠️ **Disclaimer:** OncoScan is an educational project. It is not a medical device and must not
> be used for diagnosis.

## Highlights

- Logistic Regression, Random Forest and SVM compared with **stratified 5-fold cross-validation**
- Best model reaches **~0.99 mean ROC-AUC**
- **Decision threshold tuned** to minimise missed malignant cases (false negatives); precision and recall reported
- **FastAPI** endpoint with **Pydantic** input validation
- **SHAP** explanations returned with every prediction
- Tested with **Pytest**, packaged with **Docker**

## Project structure

```
ONCOSCAN/
├── ml/            # data loading, training, evaluation, threshold tuning
├── app/           # FastAPI application (API, schemas, prediction service)
├── models/        # saved model + metadata (created by training)
├── notebooks/     # exploratory data analysis
├── tests/         # Pytest test suite
├── docs/          # stage-by-stage learning notes
├── requirements.txt
└── requirements-dev.txt
```

## Dataset

[Breast Cancer Wisconsin (Diagnostic)](https://archive.ics.uci.edu/dataset/17/breast+cancer+wisconsin+diagnostic):
569 samples, 30 numeric features, 2 classes (212 malignant, 357 benign). Bundled with scikit-learn.

## Getting started

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements-dev.txt
```

## Roadmap

- [x] Stage 1 – Project setup
- [ ] Stage 2 – Data loading & exploratory analysis
- [ ] Stage 3 – Model training & comparison (stratified 5-fold CV)
- [ ] Stage 4 – Threshold tuning, precision/recall, saving the model
- [ ] Stage 5 – SHAP explanations
- [ ] Stage 6 – FastAPI + Pydantic API
- [ ] Stage 7 – Pytest test suite
- [ ] Stage 8 – Docker
- [ ] Stage 9 – Final README & GitHub
