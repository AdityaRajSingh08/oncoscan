# Stage 5 – SHAP explanations

Run: `python -m ml.explain` (after `python -m ml.train`)

## What SHAP answers
"Why did the model give *this* patient *this* score?" For every feature, a SHAP value says how much it pushed the
prediction up (towards malignant) or down (towards benign) compared with an average patient.

## Shapley values (the idea)
From cooperative game theory: players (features) cooperate to produce a payout (the prediction). A feature's Shapley value is
its average marginal contribution over every possible order in which features could be added. It is the only attribution
method that is fair in a precise mathematical sense, and it satisfies **additivity**:

    base value + sum of all SHAP values = model output for this patient

Our check: max error over 114 test patients = 7e-15 (floating-point zero).

## Details in OncoScan
- **Units are log-odds**, the model's raw score before the sigmoid. Log-odds add up, probabilities don't, which is why
  SHAP explains log-odds. Example patient: base −0.12, sum of contributions +18.47, log-odds 18.35, probability ≈ 1.000.
- **LinearExplainer:** for a linear model SHAP has a closed form: weight × (scaled value − background mean). Exact and fast,
  which matters because the API computes it on every request.
- **Background data:** 100 training patients = the "average patient" reference that the base value is measured from.
  Saved as `models/shap_background.joblib` so the API doesn't need the training data.
- **Explanations shown with raw values** (area = 2010), but computed on the scaled values the model actually sees.

## Reading the charts
- `08_shap_summary.png` (global, beeswarm): one dot per patient per feature. Horizontal position = push on the prediction;
  colour = the feature's value (red high, blue low). worst_texture: red dots on the right, so high texture → malignant.
- `09_shap_waterfall_example.png` (local): one patient, starting from the base value E[f(X)] and adding each feature's push until f(x).

## Multicollinearity gotcha
compactness_error shows high values pushing towards *benign*. Biologically odd, but it's a linear model with strongly
correlated features: the weight learned for one feature partly corrects for its correlated "twins". SHAP faithfully explains
**the model**, not biology. Explanations show what the model relies on, which is not necessarily causation.
