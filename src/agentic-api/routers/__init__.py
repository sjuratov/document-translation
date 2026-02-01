"""API routers for the application."""

from routers.pages import router as pages_router
from routers.upload import router as upload_router

__all__ = ["upload_router", "pages_router"]
