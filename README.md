# Cricket Predictor

Enter the score partway through a first innings and get a projected total, with a realistic range around it. Covers the IPL, T20 internationals, ODIs and Tests, and compares each innings with 7,199 past ones.

**Live site:** https://cricket-innings-predictor.onrender.com

It runs on a free server that sleeps when nobody is using it, so the first visit can take up to a minute to load.

![Home page with a working predictor](docs/screenshots/home.png)

## What it does

- **Projected total** with the range that 8 in 10 unseen innings finished in
- **Ball-by-ball input:** tap each ball during a live match and the projection updates, with undo
- **Innings chart:** the current score against past innings, and where similar innings finished
- **Target check:** how often similar innings reached a given total
- **Next few overs:** how attacking, holding the rate or losing wickets would change the total
- **Stats:** median, highest and lowest first-innings totals by ground and team
- **Saved projections:** record the real total later, see how close it was, and download a CSV
- **Shareable links** that hold the full match situation

### Predictor

![Predictor page with scoreboard, innings chart, target check and scenarios](docs/screenshots/predictor.png)

### Stats

![First-innings totals by ground and team](docs/screenshots/stats.png)

### On a phone

![Home, predictor and stats pages on a phone](docs/screenshots/mobile.png)

## How accurate it is

Typical miss in runs, measured on whole innings the model never saw:

| Format | Quarter way | Halfway | Three quarters | Final overs | Past innings |
| --- | ---: | ---: | ---: | ---: | ---: |
| IPL | 23 | 17 | 12 | 6 | 1,146 |
| T20 international | 25 | 17 | 11 | 5 | 2,867 |
| ODI | 43 | 29 | 20 | 8 | 2,320 |
| Test | 102 | 74 | 62 | 54 | 866 |

The training notebook and `optimize_models.py` print much better R2 and MAE figures. Those split the data by ball, so the same innings lands in both training and test data. Use the table above instead; `build_reference.py` produces it.

The models use the two teams, the city, the score, wickets in hand, balls left, the run rate and runs from the last five overs. They do not know the players, the pitch, the weather or the toss.

## Built with

| Part | Tools |
| --- | --- |
| Models | scikit-learn, one per format: random forests for IPL and Test, Extra Trees for T20 and ODI |
| API | FastAPI, SQLAlchemy, SQLite |
| Website | React, TypeScript, Vite, Tailwind CSS, TanStack Query |
| Hosting | One Docker service on Render; FastAPI serves the API and the built website |

```text
backend/             API, prediction logic and tests
frontend/            Website
models/              Trained models, metadata and past-innings data
docs/screenshots/    Images used in this README
build_reference.py   Builds past-innings data and measures accuracy
optimize_models.py   Trains smaller models for deployment
```

## Run it locally

You need Python 3.12 or newer and Node.js 20 or newer. The trained models are included in `models/`.

Install and start the API:

```bash
pip install -r requirements.txt
uvicorn backend.app.main:app --reload
```

In a second terminal, start the website:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API requests are passed on to http://127.0.0.1:8000.

To run everything in Docker instead, then open http://localhost:8000:

```bash
docker compose up --build
```

### Tests

The API tests also need `httpx`:

```bash
pip install httpx
python -m pytest backend/tests
```

Typecheck and build the website:

```bash
cd frontend
npm run build
```

## API

All paths start with `/api/v1`. Interactive docs are at `/docs` while the API is running.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Service status |
| GET | `/formats`, `/formats/{code}` | Formats, teams, cities and accuracy |
| GET | `/formats/{code}/stats` | First-innings totals by ground and team |
| POST | `/projections` | Project a total without saving it |
| GET, POST, DELETE | `/predictions` | List, save or clear this browser's projections |
| PATCH, DELETE | `/predictions/{id}` | Record the real total, or delete one projection |

Format codes are `IPL`, `T20`, `ODI` and `Test`. Example request:

```bash
curl -X POST http://localhost:8000/api/v1/projections \
  -H "Content-Type: application/json" \
  -d '{"format":"IPL","batting_team":"Mumbai Indians","bowling_team":"Chennai Super Kings","city":"Mumbai","current_score":84,"overs_completed":10,"balls_this_over":0,"wickets_out":2,"last_five":41}'
```

## Retrain the models

1. Download the [Cricsheet dataset from Kaggle](https://www.kaggle.com/veeralakrishna/cricsheet-a-retrosheet-for-cricket?select=t20s).
2. Run `data-extraction.ipynb`, then `feature-extraction.ipynb`.
3. Run `python optimize_models.py --persist` to write deployable models to `models/`.
4. Run `python build_reference.py` to rebuild `models/reference_*.npz`. The API needs these files, so repeat this whenever a model changes.
5. Copy `metadata.json` to `models/metadata.json`.

Saved models depend on the library versions they were built with. If you retrain with different versions of scikit-learn, pandas, NumPy or SciPy, update their pins in `requirements.txt` too.

## Deploy

`render.yaml` describes the Render service. Pushing to `main` redeploys the live site. See [DEPLOYMENT.md](DEPLOYMENT.md) for the full steps.

Saved projections on the free plan are temporary: they are lost when the service restarts, redeploys or goes to sleep.

## Settings

Set these as environment variables. `.env.example` lists them all.

| Variable | Default |
| --- | --- |
| `MODEL_DIR` | `./models` |
| `METADATA_PATH` | `./metadata.json` |
| `DATABASE_URL` | `sqlite:///./cricket_predictor.db` |
| `FRONTEND_DIST` | `./frontend/dist` |
