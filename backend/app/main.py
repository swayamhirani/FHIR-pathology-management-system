"""
FHIR Pathology Information Management System — FastAPI Main Application
"""

import uvicorn
from contextlib import asynccontextmanager
import asyncpg
import pymysql
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.config import get_settings
from app.database import init_db, close_db, engine, async_session_factory
from app.api.auth import router as auth_router
from app.api.patients import router as patients_router
from app.api.service_requests import router as service_requests_router
from app.api.diagnostic_reports import router as reports_router
from app.api.organizations import router as orgs_router
from app.api.appointments import router as appointments_router
from app.api.specimens import router as specimens_router
from app.api.observations import router as observations_router
from app.api.prescriptions import router as prescriptions_router
from app.api.payments import router as payments_router
from app.api.fhir import router as fhir_router
from app.seed import seed_initial_directory

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup and shutdown events."""
    try:
        if engine.dialect.name == "postgresql":
            async with engine.begin() as conn:
                await conn.execute(text("CREATE SCHEMA IF NOT EXISTS fhir;"))
                await conn.execute(text("CREATE SCHEMA IF NOT EXISTS audit;"))
        await init_db()
        async with async_session_factory() as session:
            await seed_initial_directory(session)
        print("Database tables initialized and directory seeded successfully.")
    except Exception as e:
        print(f"Warning: Could not initialize DB on startup: {e}")

    yield

    await close_db()
    print("Database connections closed.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise HL7 FHIR R4 Compliant Pathology System API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(patients_router)
app.include_router(service_requests_router)
app.include_router(reports_router)
app.include_router(orgs_router)
app.include_router(appointments_router)
app.include_router(specimens_router)
app.include_router(observations_router)
app.include_router(prescriptions_router)
app.include_router(payments_router)
app.include_router(fhir_router)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_request: Request, exc: SQLAlchemyError):
    """Return structured 503 JSON (preserving CORS headers) when DB queries fail."""
    return JSONResponse(
        status_code=503,
        content={
            "detail": f"Database connection failed ({exc.__class__.__name__}). Verify MySQL/PostgreSQL is running and backend/.env DATABASE_URL is configured."
        },
    )


@app.exception_handler(asyncpg.PostgresError)
async def asyncpg_exception_handler(_request: Request, exc: asyncpg.PostgresError):
    """Return structured 503 JSON inside CORSMiddleware when asyncpg connection/auth fails."""
    return JSONResponse(
        status_code=503,
        content={
            "detail": f"PostgreSQL connection failed ({exc}). Configure DATABASE_URL in backend/.env."
        },
    )


@app.exception_handler(pymysql.MySQLError)
async def mysql_exception_handler(_request: Request, exc: pymysql.MySQLError):
    """Return structured 503 JSON inside CORSMiddleware when MySQL connection/auth fails."""
    return JSONResponse(
        status_code=503,
        content={
            "detail": f"MySQL connection failed ({exc}). Configure DATABASE_URL in backend/.env."
        },
    )


@app.exception_handler(OSError)
async def os_exception_handler(_request: Request, exc: OSError):
    """Return structured 503 JSON inside CORSMiddleware on socket/DB connection errors."""
    return JSONResponse(
        status_code=503,
        content={
            "detail": f"Service connection error ({exc}). Verify PostgreSQL is running and backend/.env is configured."
        },
    )


@app.get("/health", tags=["Health Check"])
async def health_check():
    """Health check endpoint."""
    db_ok = False
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
            db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "unavailable",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
    }


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
