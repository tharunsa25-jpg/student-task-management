# Student Task Management System with Automated CI/CD Pipeline Using Jenkins and Docker

A full-stack **MERN-based Student Task Management System** (`TaskFlow DevOps`) engineered with an automated **Jenkins CI/CD pipeline**, **Docker & Docker Compose** multi-container orchestration, **Jest + Supertest** automated testing, and a live **DevOps Monitoring Dashboard**.

## Key Features

### Student Web Application
- **Authentication & Security:** Student registration, login, JWT authentication, and `bcryptjs` password hashing.
- **Dashboard & Analytics:** Task completion percentage, status & priority charts (`Recharts`), overdue task alerts, and upcoming deadlines.
- **Task Management (CRUD):** Create, edit, delete, search, and filter tasks by status (`Pending`, `In Progress`, `Completed`), priority (`High`, `Medium`, `Low`), and overdue state.
- **Profile Management:** Update student details (Name, Student ID, Department, Semester, Avatar color) and password.
- **Modern UI:** Responsive sidebar layout, Light & Dark mode toggle, and smooth animations.

### DevOps & Automation
- **Jenkins CI/CD (`Jenkinsfile`):** 8-stage pipeline (Git Checkout → Dependency Installation → Code Validation → Automated Testing → Docker Image Build → Container Deployment → Health Check → Deployment Verification).
- **Docker Automation:** Multi-stage Nginx frontend Dockerfile, Node.js backend Dockerfile, and `docker-compose.yml` with MongoDB 7 persistent volume, bridge network, and health checks.
- **DevOps Monitoring Page:** Real-time connection to `/api/health`, `/api/devops/status`, Jenkins REST API, Docker container status, and Jest JUnit XML test reports.
- **Automated Testing:** Jest + Supertest integration suite (`backend/tests/auth.test.js`, `backend/tests/tasks.test.js`).

## Quick Start (Local Development)

```bash
# 1. Backend
cd backend
cp .env.example .env
npm install
npm run test:ci
npm run dev

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

## Docker Compose Deployment

```bash
docker compose up -d --build
docker compose ps
```

## AWS EC2 Deployment

```bash
chmod +x scripts/deploy-ec2.sh
./scripts/deploy-ec2.sh
```
