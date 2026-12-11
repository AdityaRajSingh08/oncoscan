# Stage 8 – Docker

```powershell
docker build -t oncoscan:1.0 .
docker run -d -p 8000:8000 --name oncoscan oncoscan:1.0
docker ps                 # STATUS shows (healthy) after ~30s
docker logs oncoscan
docker stop oncoscan; docker rm oncoscan
```

## Key ideas
- **Why Docker:** "works on my machine" problems come from different OS, Python and library versions. An image bundles the OS layer,
  Python, exact packages, code and model, so it runs identically on a laptop, a server or the cloud.
- **Image vs container:** the image is the recipe plus ingredients, frozen and read-only. A container is a running instance of an image.
  One image can start many containers.
- **Dockerfile:** step-by-step build instructions; each instruction creates a cached **layer**.
- **Layer caching:** copy `requirements.txt` and install dependencies *before* copying code. Code changes often; dependencies rarely.
  Rebuilds then reuse the slow pip layer and take seconds.
- **python:3.11-slim:** small base image (smaller download, smaller attack surface), same Python version as training.
- **.dockerignore:** keeps .venv, .git, tests, docs and reports out of the build context, for speed, size and no accidental secrets.
- **Non-root user:** containers run as root by default; a dedicated `appuser` limits damage if the app is compromised.
- **`--host 0.0.0.0`:** inside a container, 127.0.0.1 means "the container itself"; 0.0.0.0 accepts traffic forwarded from outside.
- **`-p 8000:8000`:** port mapping host:container. Your browser hits laptop port 8000, and Docker forwards it into the container.
- **HEALTHCHECK:** Docker calls `/health` periodically; orchestrators (Kubernetes, ECS) use this to restart unhealthy containers.
