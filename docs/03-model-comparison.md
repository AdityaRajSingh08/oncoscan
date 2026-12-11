# Stage 3 – Training & comparing 3 models (stratified 5-fold CV)

Run: `python -m ml.compare`

## Results (training set, 455 rows)
| Model | ROC-AUC | Accuracy | Precision | Recall |
|---|---|---|---|---|
| Logistic Regression | **0.996 ± 0.005** | 0.974 | 0.977 | 0.953 |
| SVM (RBF) | 0.995 ± 0.005 | 0.971 | 0.977 | 0.947 |
| Random Forest | 0.988 ± 0.007 | 0.960 | 0.958 | 0.935 |

Winner: **Logistic Regression**. It's the simplest model, and also the easiest to explain.

## Key ideas
- **Held-out test set (20%, 114 rows):** locked away until Stage 4. If we chose models *and* reported scores on the same
  data, the score would be optimistic. The test set acts like "new patients".
- **K-fold cross-validation:** split the training data into 5 parts; train on 4 and validate on 1; repeat 5 times so every row
  is validated once. Averaging 5 scores is much more reliable than one lucky or unlucky split. The ± std shows stability.
- **Stratified:** each fold keeps the 63/37 benign/malignant ratio.
- **Pipeline & data leakage:** the scaler must learn mean/std from the training fold only. If you scale the whole dataset
  first, information from the validation rows leaks into training and scores get inflated. Putting the scaler inside the
  Pipeline makes cross-validation refit it on each fold automatically.
- **ROC-AUC:** the probability that the model gives a randomly chosen malignant case a higher risk score than a randomly
  chosen benign case. 0.5 = coin flip, 1.0 = perfect ranking. It does not depend on the 0.5 threshold, which is why it's
  the right metric for comparing models *before* we tune the threshold.
- **Precision** = of the cases we flagged malignant, how many really were. **Recall** = of the real malignant cases, how many we caught.

## How each model decides
- **Logistic Regression:** a weighted sum of the (scaled) features, squashed through a sigmoid into a 0–1 probability. Linear boundary; weights are interpretable.
- **Random Forest:** 300 decision trees, each trained on a random sample of rows and features; they vote. Captures non-linear rules; no scaling needed.
- **SVM (RBF kernel):** finds the boundary with the widest margin between classes; the RBF kernel lets that boundary curve. Distance-based, so it needs scaling.
