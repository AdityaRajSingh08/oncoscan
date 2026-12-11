# Stage 7 – Pytest test suite

Run: `pytest`  (25 tests, < 1 second)

## Files
| File | Type | What it protects |
|---|---|---|
| `tests/conftest.py` | fixtures | shared test client, model service, sample patients |
| `tests/test_data.py` | unit | dataset shape, label flip (malignant = 1), stratified reproducible split |
| `tests/test_model.py` | model quality | test ROC-AUC ≥ 0.98, recall ≥ 0.95 at tuned threshold, feature order matches |
| `tests/test_explain.py` | unit | SHAP additivity, top-k sorted by influence, direction labels |
| `tests/test_api.py` | integration | endpoints, predictions, key order, every validation rule → 422 |

## Key ideas
- **Unit test:** checks one small piece in isolation (a function). Fast, and pinpoints the failure.
- **Integration test:** checks pieces working together, here a full HTTP request → validation → model → SHAP → JSON response.
- **Arrange / Act / Assert:** set up input, call the code, check the result.
- **Fixtures** (`conftest.py`): reusable setup injected by name. `scope="session"` loads the model once for all tests;
  function-scoped patient fixtures give each test a fresh copy so tests can't affect each other.
- **`@pytest.mark.parametrize`:** one test function, many inputs; each runs and reports separately.
- **TestClient:** sends real HTTP requests to the app in-process, without starting a server. `with TestClient(app)` runs the startup (lifespan).
- **Model-quality tests:** in ML, code can be bug-free while the model degrades (bad retrain, wrong sklearn version, shuffled
  columns). Asserting metric floors turns "the model got worse" into a failing build.
- **Negative tests:** testing that bad input fails correctly matters as much as testing that good input works.
