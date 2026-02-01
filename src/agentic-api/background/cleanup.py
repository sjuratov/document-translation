"""Background task for cleaning up old upload sessions."""

import asyncio
import logging

from utils.file_utils import cleanup_old_sessions

logger = logging.getLogger(__name__)

# Cleanup interval in seconds (10 minutes)
CLEANUP_INTERVAL_SECONDS = 10 * 60

# Global task reference for cancellation
_cleanup_task: asyncio.Task | None = None


async def _cleanup_loop() -> None:
    """Background loop that periodically cleans up old sessions."""
    logger.info("Starting background cleanup task")

    while True:
        try:
            await asyncio.sleep(CLEANUP_INTERVAL_SECONDS)

            # Run cleanup in thread pool to avoid blocking
            loop = asyncio.get_event_loop()
            deleted_count = await loop.run_in_executor(None, cleanup_old_sessions)

            if deleted_count > 0:
                logger.info(f"Background cleanup: removed {deleted_count} old session(s)")
            else:
                logger.debug("Background cleanup: no old sessions to remove")

        except asyncio.CancelledError:
            logger.info("Background cleanup task cancelled")
            break
        except Exception as e:
            logger.exception(f"Error in background cleanup: {e}")
            # Continue running despite errors
            await asyncio.sleep(60)  # Wait a bit before retrying


def start_cleanup_task() -> asyncio.Task:
    """Start the background cleanup task.

    Returns:
        The asyncio Task running the cleanup loop.
    """
    global _cleanup_task

    if _cleanup_task is not None and not _cleanup_task.done():
        logger.warning("Cleanup task already running")
        return _cleanup_task

    _cleanup_task = asyncio.create_task(_cleanup_loop())
    return _cleanup_task


async def stop_cleanup_task() -> None:
    """Stop the background cleanup task gracefully."""
    global _cleanup_task

    if _cleanup_task is None or _cleanup_task.done():
        return

    _cleanup_task.cancel()
    try:
        await _cleanup_task
    except asyncio.CancelledError:
        pass

    _cleanup_task = None
    logger.info("Background cleanup task stopped")
