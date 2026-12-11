# Stage 10 – React web app

Dev: run the API (`uvicorn app.main:app --reload`), then `cd frontend && npm install && npm run dev` → http://localhost:5173
Production: `docker build -t oncoscan:1.1 .` → the UI is at http://127.0.0.1:8000/

## Stack
| Tool | Why |
|---|---|
| React 19 | Component-based UI; state drives what's on screen |
| TypeScript | Types for API responses mirror the Pydantic schemas, so mistakes are caught at build time |
| Vite | Dev server with instant hot reload; production build bundles + minifies to static files |
| Tailwind CSS 4 | Utility classes; design tokens (colours, font) defined once in `@theme` in `index.css` |

## Structure (`frontend/src`)
- `api.ts`: typed `fetch` wrapper; turns FastAPI's 422 `detail` list into per-field errors.
- `features.ts`: the 10 properties × 3 groups; human-readable names.
- `App.tsx`: page state (values, errors, result, loading) and the predict flow.
- `components/`: `MeasurementsForm` (tabs + inputs), `ResultPanel`, `RiskScale`, `ShapChart`.

## Key ideas
- **State and re-rendering:** `useState` holds the form values and the result; when state changes, React re-renders only what depends on it.
- **Controlled inputs:** each input's value comes from state, so loading a sample or clearing is just setting state.
- **Validate twice:** the browser checks for blanks or non-numbers for instant feedback; the server validates everything again
  (never trust the client). Server errors are mapped back onto fields, including the custom `worst ≥ mean` rule.
- **Stale results:** editing after a prediction greys out the result until you predict again, so the screen never shows a result for different inputs.
- **One origin, no CORS:** in dev, Vite proxies `/predict` etc. to :8000; in production FastAPI serves the built files.
  The browser always talks to a single origin, so cross-origin (CORS) rules never apply.
- **StaticFiles mounted last:** API routes and `/docs` are matched first; anything else falls through to the UI.
- **Multi-stage Docker build:** stage 1 (Node) runs `npm ci && npm run build`; stage 2 (Python) copies only `dist/`.
  Node and node_modules never reach the final image.
- **Design:** colours come from H&E staining, the dyes on real biopsy slides (hematoxylin violet, eosin pink).
  Malignant = eosin, benign = teal; the threshold is drawn on the risk scale because it is the decision that matters.
- **Accessibility:** real `<label>`s, tab roles, visible keyboard focus, `aria-live` result, `prefers-reduced-motion` respected.
