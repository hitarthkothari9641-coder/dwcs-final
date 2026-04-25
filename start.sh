#!/usr/bin/env bash
set -e

YELLOW='\033[1;33m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
RED='\033[0;31m'
NC='\033[0m'

print_banner() {
  echo ""
  echo -e "${YELLOW}  ⚔️  DYNASTY WARS CONTROL SYSTEM${NC}"
  echo -e "${YELLOW}  Gavel & Globe MUN Club${NC}"
  echo ""
}

print_step() {
  echo -e "${CYAN}▶ $1${NC}"
}

print_ok() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_err() {
  echo -e "${RED}✗ $1${NC}"
}

print_banner

# ─── Check Node ────────────────────────────────────────────────────────────────
if ! command -v node &> /dev/null; then
  print_err "Node.js is required. Install from https://nodejs.org"
  exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  print_err "Node.js 18+ required. Found v$NODE_VERSION"
  exit 1
fi
print_ok "Node.js $(node --version)"

# ─── Backend setup ────────────────────────────────────────────────────────────
print_step "Setting up backend..."
cd "$(dirname "$0")/backend"

if [ ! -f ".env" ]; then
  cp .env.example .env
  print_ok "Created backend/.env from example"
fi

npm install --silent
print_ok "Backend dependencies installed"

npx prisma generate --silent
print_ok "Prisma client generated"

npx prisma migrate dev --name init --skip-seed 2>/dev/null || npx prisma migrate deploy 2>/dev/null || true
print_ok "Database migrated"

npm run db:seed
print_ok "Database seeded (20 dynasties, 4 judges)"

# ─── Frontend setup ───────────────────────────────────────────────────────────
print_step "Setting up frontend..."
cd "../frontend"

if [ ! -f ".env" ]; then
  cp .env.example .env
  print_ok "Created frontend/.env from example"
fi

npm install --silent
print_ok "Frontend dependencies installed"

# ─── Start both servers ───────────────────────────────────────────────────────
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}  Starting Dynasty Wars Control System...${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${CYAN}Admin Panel  →  ${GREEN}http://localhost:3000/admin${NC}"
echo -e "  ${CYAN}               ${GREEN}admin@dwcs.live / admin123${NC}"
echo ""
echo -e "  ${CYAN}Judge Panel  →  ${GREEN}http://localhost:3000/judge${NC}"
echo -e "  ${CYAN}               ${GREEN}judge1@dwcs.live / judge123${NC}"
echo ""
echo -e "  ${CYAN}Display      →  ${GREEN}http://localhost:3000/display${NC}"
echo -e "  ${CYAN}               (no login required — open on projector)${NC}"
echo ""
echo -e "  ${CYAN}Backend API  →  ${GREEN}http://localhost:4000/health${NC}"
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Start backend in background
cd "../backend"
npm run dev &
BACKEND_PID=$!

# Give backend a moment to boot
sleep 2

# Start frontend
cd "../frontend"
npm run dev &
FRONTEND_PID=$!

# Handle Ctrl+C gracefully
trap "echo ''; echo 'Shutting down...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

wait $BACKEND_PID $FRONTEND_PID
