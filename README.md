# Verse Looper

Isolate backing tracks from YouTube videos and loop sections for practice.

Paste a YouTube URL, the app downloads the audio, separates vocals from the backing track using [Demucs](https://github.com/facebookresearch/demucs), and gives you a player with stem controls and loop region selection.

## Setup

### Backend (Python)

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Download the Demucs model (~1GB, one-time)

```bash
./scripts/setup-model.sh
```

### Frontend

```bash
cd frontend
npm install
```

## Running

Start both the backend and frontend:

```bash
# Terminal 1 - Backend
cd backend
source venv/bin/activate
uvicorn server:app --reload

# Terminal 2 - Frontend
cd frontend
npm start
```

The app opens at http://localhost:3000. The frontend proxies API requests to the backend at localhost:8000.

## Usage

1. Paste a YouTube URL and click **Process**
2. Wait for download and stem separation (takes 1-2 minutes)
3. Use the stem toggles to mute/unmute vocals or backing track
4. Click the waveform to seek, or use the progress bar
5. Enable **Loop**, then click **Set Start** / **Set End** to define a loop region
6. Drag loop boundaries on the waveform to adjust

## Cleaning up the model

To free ~1GB of disk space:

```bash
./scripts/clean-model.sh
```

Run `./scripts/setup-model.sh` again to re-download when needed.
