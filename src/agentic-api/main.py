import contextlib
import logging

import fastapi
from fastapi.middleware.cors import CORSMiddleware
import telemetry

from background.cleanup import start_cleanup_task, stop_cleanup_task
from routers import pages_router, translate_router, upload_router

logger = logging.getLogger(__name__)


@contextlib.asynccontextmanager
async def lifespan(app: fastapi.FastAPI):
    """Application lifespan handler for startup/shutdown events."""
    # Startup
    telemetry.configure_opentelemetry()
    start_cleanup_task()
    logger.info("Application started with background cleanup task")

    yield

    # Shutdown
    await stop_cleanup_task()
    logger.info("Application shutdown complete")


app = fastapi.FastAPI(
    title="Document Translation API",
    description="Horology PDF translation service - Upload, OCR, and translate PDF documents",
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Local Next.js dev server
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "https://*.azurestaticapps.net",  # Azure Static Web Apps
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(upload_router)
app.include_router(pages_router)
app.include_router(translate_router)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "healthy", "message": "Agentic API is running"}


@app.get("/health")
async def health():
    """Health check endpoint for container orchestration."""
    return {"status": "healthy"}