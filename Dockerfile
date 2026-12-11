# ---------- Stage 1: build the React web UI ----------
# Node is only needed to BUILD the UI into static HTML/CSS/JS. This whole stage is thrown away
# afterwards; only its output (dist/) is copied into the final image. That's a multi-stage build.
FROM node:22-slim AS frontend
WORKDIR /fe
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------- Stage 2: the OncoScan API image ----------
# 1. Base image: official Python 3.11, "slim" variant (Debian without extras, roughly 5x smaller than the full one).
#    3.11 matches the Python the model was trained with.
FROM python:3.11-slim

# 2. Environment settings
#    PYTHONDONTWRITEBYTECODE: don't write .pyc files into the image
#    PYTHONUNBUFFERED:       print logs immediately (so `docker logs` shows them live)
#    PIP_NO_CACHE_DIR:       don't keep pip's download cache, which only bloats the image
#    MPLBACKEND=Agg:         matplotlib without a display
#    NUMBA_CACHE_DIR:        SHAP uses numba, which needs a writable cache folder when running as non-root
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MPLBACKEND=Agg \
    NUMBA_CACHE_DIR=/tmp/numba_cache

# 3. All following commands run inside /app in the image
WORKDIR /app

# 4. Install dependencies FIRST (layer caching):
#    Docker caches each step. requirements.txt rarely changes, so this slow step is reused
#    on rebuilds and only the quick "copy code" steps below are redone when code changes.
COPY requirements.txt .
RUN pip install -r requirements.txt

# 5. Copy only what the API needs at runtime (no tests, notebooks, docs; see .dockerignore)
COPY ml/ ml/
COPY app/ app/
COPY models/ models/
# The built web UI from stage 1, served by FastAPI at /
COPY --from=frontend /fe/dist app/static

# 6. Security: don't run as root. If the app were ever compromised, the attacker gets a powerless user.
RUN useradd --create-home --uid 1000 appuser
USER appuser

# 7. Document the port the app listens on
EXPOSE 8000

# 8. Docker checks /health every 30s and marks the container healthy or unhealthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request, sys; sys.exit(0 if urllib.request.urlopen('http://localhost:8000/health').status == 200 else 1)"

# 9. Start the server. 0.0.0.0 = accept connections from outside the container
#    (127.0.0.1 would only accept connections from inside it).
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
