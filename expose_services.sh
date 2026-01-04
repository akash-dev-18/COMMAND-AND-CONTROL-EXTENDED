#!/bin/bash

# Cleanup function to kill background processes on exit
cleanup() {
    echo ""
    echo "[-] Shutting down services..."
    kill $(jobs -p) 2>/dev/null
    exit
}

trap cleanup SIGINT SIGTERM

echo "[*] Starting Cloudflare Tunnel for Backend (Port 8000)..."
cloudflared tunnel --url http://localhost:8000 > backend_tunnel.log 2>&1 &
BACKEND_TUNNEL_PID=$!

echo "[*] Waiting for Backend Tunnel URL..."
# Loop until URL is found in the log
while ! grep -q "https://.*\.trycloudflare.com" backend_tunnel.log; do
    sleep 1
done

BACKEND_URL=$(grep -o 'https://[^ ]*\.trycloudflare.com' backend_tunnel.log | head -n 1)
echo "[+] Backend Exposed at: $BACKEND_URL"

echo "[*] Starting Backend Service..."
cd backend
# Run uvicorn using the venv python explicitly
./.venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 > ../backend_service.log 2>&1 &
cd ..

echo "[*] Starting Cloudflare Tunnel for Frontend (Port 5173)..."
cloudflared tunnel --url http://localhost:5173 > frontend_tunnel.log 2>&1 &
FRONTEND_TUNNEL_PID=$!

echo "[*] Waiting for Frontend Tunnel URL..."
while ! grep -q "https://.*\.trycloudflare.com" frontend_tunnel.log; do
    sleep 1
done

FRONTEND_URL=$(grep -o 'https://[^ ]*\.trycloudflare.com' frontend_tunnel.log | head -n 1)
echo "[+] Frontend Exposed at: $FRONTEND_URL"

echo "[*] Starting Frontend Service..."
# Inject the Backend URL into the Frontend
export VITE_API_BASE_URL="$BACKEND_URL"
echo "[*] Configured Frontend with VITE_API_BASE_URL=$VITE_API_BASE_URL"

cd frontend
# Install dependencies if needed (silent)
if [ ! -d "node_modules" ]; then
    echo "[*] Installing Frontend Dependencies..."
    npm install > /dev/null 2>&1
fi

# Run vite
npm run dev -- --host > ../frontend_service.log 2>&1 &
cd ..

echo ""
echo "============================================================"
echo "   C2 SERVICES EXPOSED"
echo "============================================================"
echo "   Backend URL : $BACKEND_URL"
echo "   Frontend URL: $FRONTEND_URL"
echo "============================================================"
echo "[-] Press Ctrl+C to stop all services."

# Keep script running
wait
