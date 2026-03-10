#!/bin/bash
# Start both backend and frontend. Ctrl+C stops everything.

cd "$(dirname "$0")"

# Download model if missing
TORCH_HOME="${TORCH_HOME:-$HOME/.cache/verse-looper/torch}"
if [ ! -d "$TORCH_HOME/hub" ] || [ -z "$(ls -A "$TORCH_HOME/hub" 2>/dev/null)" ]; then
  echo "Demucs model not found. Downloading (~1GB)..."
  ./scripts/setup-model.sh
fi

# Install frontend deps if needed
if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  (cd frontend && npm install)
fi

# Start backend
(cd backend && source venv/bin/activate && uvicorn server:app --reload --port 8000) &
BACKEND_PID=$!

# Start frontend
(cd frontend && npm start) &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT

echo ""
echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo "Press Ctrl+C to stop."
echo ""

wait
