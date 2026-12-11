# Stage 2 – Data loading & exploratory analysis (EDA)

Run: `python -m ml.explore` → prints a summary, saves 4 charts in `reports/figures/`.

## The dataset
Each of the 569 rows is one breast mass. A thin needle took cells from it (fine-needle aspirate),
a microscope image was digitised, and software measured the cell **nuclei**. 10 properties are measured:
radius, texture, perimeter, area, smoothness, compactness, concavity, concave points, symmetry, fractal dimension.
Each property is summarised 3 ways across all nuclei in the image: `mean_`, `error_` (standard error) and `worst_`
(mean of the 3 largest values). 10 × 3 = **30 features**.

## Why we flip the labels (malignant = 1)
scikit-learn stores malignant as 0. In ML the class you care about detecting is the **positive class (1)**, because
metrics like recall and precision are defined for it. Making malignant = 1 means "recall" directly answers
"what fraction of cancers did we catch?". It's flipped once in `ml/data.py` so the rest of the code never gets confused.

## Findings and what each one decides
| Finding | Consequence for the project |
|---|---|
| No missing values, no duplicates | No imputation step needed |
| 357 benign (62.7%) vs 212 malignant (37.3%): imbalanced | Use **stratified** cross-validation so every fold keeps the 63/37 ratio; plain accuracy is misleading (always saying "benign" already scores 62.7%) so we use **ROC-AUC, precision, recall** |
| Features range from ~0.05 (smoothness) to ~2500 (area) | **Scale features** (StandardScaler) for Logistic Regression and SVM, which use distances/weights; Random Forest doesn't need it but it does no harm |
| Concave points, perimeter, radius, area correlate ~0.7–0.8 with malignancy | Strong signal, so a 0.99 ROC-AUC is realistic |
| radius ↔ perimeter correlation 0.998 (multicollinearity) | Features are redundant; we'll use **regularisation** (built into LogisticRegression) and remember it when reading SHAP, since importance gets split between near-duplicate features |

## Key ideas
- **EDA first:** you look at the data before modelling so that your modelling choices are justified, not guessed.
- **`RANDOM_STATE = 42`:** fixing the random seed makes results reproducible: same splits, same numbers every run.
- **`python -m ml.explore`:** runs the file *as a module of the package*, so `from ml.data import ...` works from the project root.
