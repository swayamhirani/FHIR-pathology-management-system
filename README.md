# FHIR-Compliant Pathology Information System

An enterprise HL7 FHIR R4 Pathology Information System built with **Next.js, TypeScript, FastAPI, SQLAlchemy (MySQL 8.0+ or PostgreSQL), and `fhir.resources`**, connecting Patients, Clinicians, and Pathology Laboratories in a unified clinical workflow.

---

## Architecture

- **Frontend (`app/`, `components/`, `lib/`)**: Next.js 15 + TypeScript + Tailwind CSS + Radix UI + Lucide icons + OpenStreetMap lab locator.
- **Backend (`backend/app/`)**: FastAPI + async SQLAlchemy 2.0 (`aiomysql` for MySQL 8.0+ or `asyncpg` for PostgreSQL) + JWT RBAC + `fhir.resources.R4B`.
- **Database**: Relational clinical tables with native `JSON`/`JSONB` FHIR R4 resource persistence.

---

## Local Setup & Environment Variables

### 1. Database Setup

#### Option A: MySQL 8.0 (MySQL Workbench)
Run in **MySQL Workbench**:

```sql
CREATE DATABASE IF NOT EXISTS fhir_pathology CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'fhir_admin'@'localhost' IDENTIFIED BY 'fhir_secret';
GRANT ALL PRIVILEGES ON fhir_pathology.* TO 'fhir_admin'@'localhost';
FLUSH PRIVILEGES;
```

Set `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL=mysql+aiomysql://fhir_admin:fhir_secret@localhost:3306/fhir_pathology?charset=utf8mb4
```

#### Option B: PostgreSQL
```sql
CREATE USER fhir_admin WITH PASSWORD 'fhir_secret';
CREATE DATABASE fhir_pathology OWNER fhir_admin;
\c fhir_pathology
CREATE SCHEMA IF NOT EXISTS fhir AUTHORIZATION fhir_admin;
CREATE SCHEMA IF NOT EXISTS audit AUTHORIZATION fhir_admin;
```

Set `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL=postgresql+asyncpg://fhir_admin:fhir_secret@localhost:5432/fhir_pathology
```

On startup, FastAPI automatically creates all tables (`init_db()`) and seeds initial practitioners (`dr.johnson`, `dr.chen`, `dr.davis` — password `doc123`) and pathology laboratories (`citylab`, `healthlab`, `medtest` — password `lab123`).

### 2. Backend Configuration (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
DATABASE_URL=mysql+aiomysql://fhir_admin:fhir_secret@localhost:3306/fhir_pathology?charset=utf8mb4
JWT_SECRET_KEY=replace-with-a-long-random-secret-key
ENVIRONMENT=development
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]

# Optional SMTP (required for real email notifications & password reset emails)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=
SMTP_PASSWORD=
EMAIL_FROM=noreply@fhir-pathology.com

# Optional Payment Gateways (required for real checkout verification)
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

Start the FastAPI backend:

```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend Setup

Optionally set `.env.local` in the project root:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the Next.js server:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000` in your browser and verify backend health at `http://localhost:8000/health`.
