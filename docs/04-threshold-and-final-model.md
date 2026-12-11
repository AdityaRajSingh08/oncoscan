# Stage 4 – Threshold tuning, final test score, saving the model

Run: `python -m ml.train`

## Results
| | Threshold | Precision | Recall | Missed cancers (FN) | False alarms (FP) |
|---|---|---|---|---|---|
| CV, default | 0.50 | 0.976 | 0.953 | 8 | 4 |
| CV, tuned | 0.207 | 0.928 | 0.982 | 3 | 13 |
| **Test, default** | 0.50 | 0.975 | 0.929 | 3 | 1 |
| **Test, tuned** | 0.207 | 0.932 | 0.976 | **1** | 3 |

Test ROC-AUC: **0.996** on 114 never-seen patients.

## Key ideas
- **The threshold:** a classifier outputs a probability; the threshold converts it into a yes/no. 0.5 is a default, not a law.
  Lowering it flags more patients as malignant, so recall goes up (fewer missed cancers) and precision goes down (more false alarms).
- **Why we trade that way:** a false negative sends a cancer patient home; a false positive means an extra test. The costs are not equal.
- **Rule used:** the *highest* threshold that still gives recall ≥ 0.98 on cross-validated predictions, which gives the target recall with the fewest false alarms.
- **Out-of-fold predictions (`cross_val_predict`):** every training row gets a probability from a model that never saw it.
  Tuning on those is honest; tuning on the test set would be leakage, because the test set would stop being "unseen".
- **Confusion matrix:** TN (benign → benign), FP (benign → malignant), FN (malignant → benign), TP (malignant → malignant).
  Precision = TP / (TP + FP); Recall = TP / (TP + FN).
- **Saving:** `joblib.dump` saves the whole Pipeline (scaler + model) to one file. `metadata.json` records the threshold, feature order,
  metrics and sklearn version, because the API needs the threshold and the exact feature order, and a model file can fail to load with a different sklearn version.
