#!/usr/bin/env bash
set -euo pipefail

echo "=== TaskFlow DevOps - AWS EC2 / Linux Production Deployment ==="

# Install Docker & Docker Compose if missing (Ubuntu/Debian)
if ! command -v docker >/dev/null 2>&1; then
  echo "Installing Docker..."
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

if [ ! -f .env ]; then
  echo "Creating production .env from backend/.env.example..."
  cp backend/.env.example .env
fi

echo "Building and starting containers (MongoDB + Backend + Frontend)..."
docker compose down --remove-orphans || true
docker compose build --no-cache
docker compose up -d

echo "Waiting for backend health check..."
for i in {1..12}; do
  if curl -fsS http://localhost:5000/api/health; then
    echo ""
    echo "Deployment successful!"
    echo "Frontend: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 || echo 'localhost'):5173"
    echo "Backend Health: http://localhost:5000/api/health"
    exit 0
  fi
  sleep 5
done

echo "Health check failed. Showing container logs:"
docker compose logs --tail=50
exit 1
