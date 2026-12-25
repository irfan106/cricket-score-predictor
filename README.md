# Cricket Score Predictor

Cricket Score Predictor is now a full-stack application:

- `frontend/`: React + TypeScript + Vite SPA
- `backend/`: FastAPI inference API with anonymous session history
- `models/`: production model artifacts and metadata

The existing notebooks remain the offline data generation and training workflow.

## Product

- Predict first-innings totals for `IPL`, `ODI`, `T20`, and `Test`
- Use format-specific teams, cities, innings lengths, and model metrics
- Show the range 8 in 10 unseen innings finished in, instead of a single number
- Compare the current score with par and with similar past innings, and check a target total
- Follow a match live by tapping each ball, and see what the next few overs could change
- Browse typical, highest and lowest first-innings totals by ground and team on the Stats page
- Save projections per anonymous browser session, record the real total, and export to CSV
- Share any match state by link
- Serve the built frontend from FastAPI in production

## Local development

### 1. Python dependencies

```bash
pip install -r requirements.txt
```

### 2. Frontend dependencies

```bash
cd frontend
npm install
```

### 3. Start the backend

```bash
uvicorn backend.app.main:app --reload
```

### 4. Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies API requests to `http://127.0.0.1:8000`.

## Required artifacts

Local development currently supports model files from the repository root:

- `pipe_ipl.pkl`
- `pipe_odi.pkl`
- `pipe_t20.pkl`
- `pipe_test.pkl`
- `metadata.json`

The API also reads `models/reference_*.npz`, which is committed.

Production deployment should place optimized artifacts inside `models/`.

## Offline training flow

1. Run `data-extraction.ipynb`
2. Run `feature-extraction.ipynb`
3. Optional: run `python optimize_models.py --persist` to benchmark lighter deployable models
4. Run `python build_reference.py` to rebuild `models/reference_*.npz` (par scores, past innings and accuracy).
   The API needs these files, so run it again whenever a model in `models/` changes.

`build_reference.py` measures accuracy on whole innings the model never saw. The R2 and MAE printed by the
notebook and `optimize_models.py` split by ball, so the same innings lands in both halves and they look far better
than real use.

## Docker

Build and run:

```bash
docker compose up --build
```

Mount optimized model artifacts into `./models` before using Docker in production.

## Deployment

Use a single-service deployment where FastAPI serves both the API and the built React app.

- Prepare deployable artifacts with `python optimize_models.py --persist`
- Copy `metadata.json` to `models/metadata.json`
- Deploy with Docker or the included Render Blueprint in `render.yaml`

See `DEPLOYMENT.md` for the exact steps.

## Environment variables

See `.env.example`.

Important defaults:

- `MODEL_DIR=./models`
- `METADATA_PATH=./metadata.json`
- `DATABASE_URL=sqlite:///./cricket_predictor.db`
- `FRONTEND_DIST=./frontend/dist`

## Dataset

https://www.kaggle.com/veeralakrishna/cricsheet-a-retrosheet-for-cricket?select=t20s
