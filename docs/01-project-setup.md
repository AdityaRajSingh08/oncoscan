# Stage 1 – Project setup

## What OncoScan is
A machine-learning **API**: another program (or you, via the browser docs page) sends 30 numbers
describing cell nuclei from a biopsy, and the API answers "malignant" or "benign", with a probability
and an explanation. There is no image processing and no frontend. The product is the API.

## 1. Python virtual environment (`.venv`)
**What:** a private copy of Python plus its own folder of installed packages, living inside the project.
**Why:** different projects need different package versions. Without a venv, every `pip install` goes into
your one global Python, and upgrading a package for project A can break project B. A venv isolates
OncoScan, so its dependencies are exactly what `requirements.txt` says, and Docker can reproduce them later.
**How it works:** `python -m venv .venv` creates the folder. *Activating* it changes your terminal's PATH
so that `python` and `pip` point at `.venv\Scripts\` instead of the global install. You'll see `(.venv)` in the prompt.

## 2. `requirements.txt` vs `requirements-dev.txt`
- `requirements.txt` holds what the **running app** needs (scikit-learn, SHAP, FastAPI...). Docker installs only this,
  which keeps the image small.
- `requirements-dev.txt` starts with `-r requirements.txt` (meaning "include that file") and adds tools that only
  developers need: pytest, httpx (used by FastAPI's test client), jupyter and seaborn.
- `>=1.5` means "this version or newer". Once everything is installed and working, we'll *pin* exact versions
  (`==`) so the build is reproducible.

## 3. Why each library
| Library | Role in OncoScan |
|---|---|
| scikit-learn | dataset, the 3 models, cross-validation, metrics, pipelines |
| pandas / NumPy | tables and numeric arrays |
| SHAP | explains individual predictions (feature contributions) |
| joblib | saves/loads the trained model to a file |
| matplotlib / seaborn | plots for analysis |
| FastAPI | web framework that turns Python functions into HTTP endpoints |
| Uvicorn | the server program that actually runs the FastAPI app |
| Pydantic | validates incoming JSON (right fields, right types, sensible ranges) |
| pytest / httpx | automated tests |

## 4. Folder layout. Why separate `ml/` and `app/`?
**Separation of concerns.** Training happens once, offline: it produces a model file in `models/`.
The API only *loads* that file and serves predictions. Keeping them apart means the API never retrains
by accident, the Docker image can skip notebooks, and each part can be tested on its own.
`__init__.py` files mark `app/`, `ml/` and `tests/` as Python **packages**, so you can write
`from ml.data import load_data`.

## 5. `.gitignore`
Tells Git which files never to commit: the venv (huge and machine-specific), caches and secrets.
The trained model (a few hundred KB) *is* committed so the API works straight after cloning.

## 6. Git
Version control: every commit is a snapshot you can return to. Interviewers will look at the GitHub history,
so we commit after each stage with a clear message.
