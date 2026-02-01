# ADR-004: Progress Tracking Mechanism

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Product Owner  
**Technical Story:** Horology Document Translation MVP

## Context

The document translation workflow processes PDFs page-by-page sequentially, with each page requiring:
- OCR extraction: 5-20 seconds
- Translation: 5-10 seconds
- **Total per page: 10-30 seconds**

For a 10-page document, total processing time is **1.5-5 minutes**. Users need real-time feedback to:
- Understand processing is active (not frozen)
- See which page is currently being processed
- Know estimated time remaining
- Detect errors early

### Requirements

- **Real-time updates:** Progress bar updates as each page completes
- **Granular status:** Show current operation (OCR vs Translation) and page number
- **Low latency:** < 1 second delay between backend event and frontend display
- **Reliability:** Connection stable for 5+ minute processing jobs
- **Simplicity:** Minimal complexity for 8-week MVP timeline

### Technical Constraints

- **Backend:** FastAPI (Python 3.11+)
- **Frontend:** Next.js 16 / React 19
- **Deployment:** Azure Container Apps (HTTP/HTTPS only, no raw TCP)
- **No Authentication:** Stateless sessions, simplified connection management
- **Error Handling:** Must gracefully handle connection drops

### Evaluation Criteria

| Criterion | Weight | Description |
|-----------|--------|-------------|
| **Simplicity** | High | Minimal implementation complexity |
| **Browser Support** | High | Works in all modern browsers without plugins |
| **Reliability** | High | Stable for 5+ minute connections |
| **Latency** | Medium | <1s delay for progress updates |
| **Bi-directional Need** | Low | Server → client only (no client → server mid-processing) |

## Decision

We will use **Server-Sent Events (SSE)** for real-time progress tracking.

### Implementation Details

**Protocol:** HTTP-based server-sent events (MIME type: `text/event-stream`)

**Event Types:**
- `progress` - Page processing update (OCR, translation stages)
- `complete` - All pages finished, download ready
- `error` - Processing error on specific page

**Backend Implementation (FastAPI):**

```python
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from typing import AsyncIterator
import asyncio
import json

@app.post("/api/translate")
async def translate_document(request: TranslationRequest):
    async def event_stream() -> AsyncIterator[str]:
        for i, page_num in enumerate(request.pages):
            try:
                # OCR stage
                yield format_sse_event("progress", {
                    "page": i + 1,
                    "total": len(request.pages),
                    "stage": "ocr",
                    "status": "processing"
                })
                
                ocr_result = await ocr_agent.run(page_num, pdf_path)
                
                # Translation stage
                yield format_sse_event("progress", {
                    "page": i + 1,
                    "total": len(request.pages),
                    "stage": "translation",
                    "status": "processing"
                })
                
                translation = await translation_agent.run(ocr_result)
                
                # Complete stage
                yield format_sse_event("progress", {
                    "page": i + 1,
                    "total": len(request.pages),
                    "stage": "complete",
                    "status": "completed"
                })
                
            except Exception as e:
                yield format_sse_event("error", {
                    "page": i + 1,
                    "error": type(e).__name__,
                    "message": str(e),
                    "retryable": is_retryable(e)
                })
        
        # Final completion
        yield format_sse_event("complete", {
            "result_id": result_id,
            "download_url": f"/api/download/{result_id}"
        })
    
    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"  # Disable nginx buffering
        }
    )

def format_sse_event(event_type: str, data: dict) -> str:
    """Format data as SSE event."""
    return f"event: {event_type}\ndata: {json.dumps(data)}\n\n"
```

**Keep-Alive Strategy:**
- Send comment every 15 seconds: `: keep-alive\n\n`
- Prevents proxy/load balancer timeouts
- Browser doesn't display comments (SSE spec)

**Frontend Implementation (React):**

```tsx
import { useEffect, useState } from 'react';

function useTranslationProgress(uploadId: string, pages: number[]) {
  const [progress, setProgress] = useState<ProgressEvent[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initiate translation with POST (returns SSE stream)
    const eventSource = new EventSource(
      `${API_URL}/api/translate?upload_id=${uploadId}&pages=${pages.join(',')}`
    );

    eventSource.addEventListener('progress', (event) => {
      const data = JSON.parse(event.data);
      setProgress((prev) => [...prev, data]);
    });

    eventSource.addEventListener('complete', (event) => {
      const data = JSON.parse(event.data);
      setDownloadUrl(data.download_url);
      setIsComplete(true);
      eventSource.close();
    });

    eventSource.addEventListener('error', (event) => {
      const data = JSON.parse(event.data);
      setError(data.message);
      // Keep connection open for retries (don't close unless fatal)
    });

    // Handle connection errors
    eventSource.onerror = () => {
      console.error('SSE connection error');
      // Implement reconnection logic
      setTimeout(() => {
        // Reconnect with same parameters
      }, 2000);
    };

    return () => eventSource.close();
  }, [uploadId, pages]);

  return { progress, isComplete, downloadUrl, error };
}
```

**Connection Management:**
- **Timeouts:** No explicit timeout; rely on keep-alive
- **Reconnection:** Exponential backoff (2s, 4s, 8s) on connection errors
- **Resume:** Not supported in MVP (restart processing on reconnection)
- **Cleanup:** Close EventSource when component unmounts

## Consequences

### Positive

1. **Simple Implementation:** Built into browsers via `EventSource` API (no polyfills needed)
2. **Unidirectional Perfect Fit:** Server → client only; no client → server needed mid-processing
3. **Auto-Reconnection:** Browser `EventSource` automatically reconnects on connection drop
4. **HTTP-Based:** Works over standard HTTP/HTTPS (no WebSocket upgrade negotiation)
5. **Load Balancer Friendly:** Standard HTTP, no special proxy configuration needed
6. **Low Latency:** Sub-second delivery of events over persistent connection
7. **Debugging Simplicity:** Events visible in browser Network tab (versus binary WebSocket frames)
8. **CORS Support:** Standard HTTP headers, easy to configure `Access-Control-Allow-Origin`

### Negative

1. **No Bi-directional Communication:** Cannot send messages from client during processing
   - **Mitigation:** Not needed for MVP; user cannot cancel translation mid-processing anyway
   - **Post-MVP:** If adding pause/cancel, upgrade to WebSocket
2. **Connection Limit:** Browsers limit SSE connections per domain (typically 6)
   - **Mitigation:** Only 1 SSE connection per user session (upload → translate → download flow)
   - Unlikely to hit limit with typical usage patterns
3. **Text-Only Payload:** SSE spec requires UTF-8 text (not binary)
   - **Mitigation:** JSON encoding suitable for progress metadata; no binary data needed
4. **No Resume Support:** If connection drops mid-processing, cannot resume from last page
   - **Mitigation:** MVP restarts processing from beginning on reconnection
   - **Post-MVP:** Implement job ID and resume logic (backend stores state)
5. **Keep-Alive Overhead:** Comment pings consume bandwidth
   - **Mitigation:** Minimal overhead (~10 bytes / 15 seconds = 0.0005 KB/s)

### Risks and Mitigations

**High Priority:**
- **Connection Stability:** Long-running connections may drop on mobile/poor networks
  - **Mitigation:** Auto-reconnect with exponential backoff
  - **Fallback:** Implement polling as backup (check status every 5s if SSE fails)
  - Monitor SSE error rates in Application Insights

**Medium Priority:**
- **Proxy/CDN Buffering:** Reverse proxies may buffer SSE events (defeats real-time)
  - **Mitigation:** Set `X-Accel-Buffering: no` header (nginx), `Cache-Control: no-cache`
  - Test with Azure Container Apps reverse proxy in staging

**Low Priority:**
- **Browser Compatibility:** Older browsers (IE11) don't support EventSource
  - **Mitigation:** Support only modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
  - Display compatibility warning for unsupported browsers

## Alternatives Considered

### Alternative 1: WebSocket

**Approach:**
- Establish WebSocket connection before processing
- Send JSON messages bidirectionally

**Pros:**
- **Bi-directional:** Client can send cancel/pause commands during processing
- **Binary Support:** Can send binary data (not needed for progress updates)
- **Lower Overhead:** No HTTP headers on each message (vs SSE)
- **Standardized:** WebSocket protocol well-defined (RFC 6455)

**Cons:**
- **Complexity:** Requires WebSocket upgrade handshake, separate connection management
- **FastAPI Integration:** Requires `websockets` library, different endpoint pattern
- **Debugging:** Binary frames harder to inspect than SSE text in Network tab
- **Reconnection:** No built-in auto-reconnect (must implement manually)
- **State Management:** Must track connection ID and associate with processing job
- **Proxy Complications:** Some corporate proxies block WebSocket upgrades

**Rejection Rationale:** Bi-directional communication not needed for MVP (no cancel/pause feature). SSE simpler to implement and debug. WebSocket overkill for one-way progress updates.

**Post-MVP Consideration:** Adopt WebSocket when adding interactive features (pause, cancel, resume, interactive quality feedback).

### Alternative 2: HTTP Polling

**Approach:**
- Client polls `/api/status/{job_id}` every 2-5 seconds
- Backend stores job state in-memory cache (Redis or dict)

**Pros:**
- **Extreme Simplicity:** Standard REST endpoint, no persistent connections
- **Stateless:** Each poll is independent HTTP request
- **Firewall Friendly:** No long-lived connections, works anywhere HTTP works
- **Resume-Friendly:** Can resume polling from any client/device with job ID

**Cons:**
- **Latency:** 2-5 second delay between updates (vs sub-second SSE)
- **Resource Overhead:** Each poll is full HTTP request/response cycle
- **Inefficiency:** 99% of polls return "still processing" (wasted bandwidth)
- **Backend State Required:** Must store job progress in cache (more complexity)
- **Scaling:** N concurrent users = N polling requests/sec (higher load)

**Example Polling Overhead:**
- 10 users, 5-minute jobs, 2-second polling interval
- = 10 × (300s / 2s) = 1,500 requests
- vs SSE: 10 connections × ~20 events = 200 messages

**Rejection Rationale:** Poor user experience (5-second lag on progress updates). Inefficient resource usage. SSE provides better UX with simpler backend (no state caching).

**Fallback Strategy:** Implement polling as **fallback** if SSE connection fails repeatedly (3+ reconnection failures).

### Alternative 3: Long Polling

**Approach:**
- Client sends request to `/api/translate`
- Server holds connection open until next event, returns JSON, closes
- Client immediately opens new long poll

**Pros:**
- **Better than Polling:** Lower latency than periodic polling
- **Firewall Friendly:** Standard HTTP, no WebSocket upgrade
- **State Management:** Simpler than WebSocket (each request independent)

**Cons:**
- **Complexity:** Must track "last event ID" to avoid missing events
- **Connection Churn:** Constant open/close cycles (vs SSE persistent connection)
- **Race Conditions:** Client may miss events during reconnection window
- **Overhead:** Full HTTP handshake for each event (headers, cookies)
- **Implementation:** More code than SSE (manual event queue management)

**Rejection Rationale:** SSE provides same benefits with less code and better guarantees (no missed events on persistent connection). Long polling is "worse SSE" for this use case.

### Alternative 4: Task Queue with Callbacks (Azure Service Bus)

**Approach:**
- Submit translation job to Azure Service Bus queue
- Worker processes job, sends progress to SignalR/Pusher
- Client subscribes to SignalR for updates

**Pros:**
- **Decoupled:** Job submission separate from execution
- **Scalable:** Multiple workers can process queue
- **Resilient:** Jobs persist if workers fail

**Cons:**
- **Infrastructure Overhead:** Requires Service Bus, SignalR/Pusher, worker processes
- **Latency:** Message routing adds latency (100-500ms)
- **Complexity:** Three components (API, queue, worker) vs one (FastAPI)
- **Cost:** Additional Azure resources (Service Bus, SignalR)
- **Overkill for MVP:** Designed for distributed systems, not single-container MVP

**Rejection Rationale:** Massive architectural overhead for simple sequential processing. Service Bus + SignalR suitable for multi-worker, high-scale systems. MVP is single-container, single-worker.

**Post-MVP Consideration:** If scaling to 100+ concurrent users with parallel processing, queue-based architecture becomes appropriate.

## Integration with LangChain Orchestrator

The Orchestrator Agent emits SSE events at key workflow points:

```python
class OrchestratorAgent:
    def __init__(self, ocr_agent, translation_agent, sse_emitter):
        self.ocr_agent = ocr_agent
        self.translation_agent = translation_agent
        self.sse = sse_emitter
    
    async def process_document(self, pdf_path, pages):
        for i, page_num in enumerate(pages):
            # Emit OCR start
            self.sse.emit("progress", {
                "page": i + 1, 
                "total": len(pages), 
                "stage": "ocr"
            })
            
            ocr_result = await self.ocr_agent.run(page_num, pdf_path)
            
            # Emit translation start
            self.sse.emit("progress", {
                "page": i + 1, 
                "total": len(pages), 
                "stage": "translation"
            })
            
            translation = await self.translation_agent.run(ocr_result)
            
            # Emit page complete
            self.sse.emit("progress", {
                "page": i + 1, 
                "total": len(pages), 
                "stage": "complete"
            })
        
        # Emit final completion
        self.sse.emit("complete", {"result_id": result_id})
```

See **ADR-003** for full Orchestrator Agent architecture.

## Testing Strategy

**Manual Testing:**
- Test with 1-page, 10-page, 50-page documents
- Simulate connection drops (disable network mid-processing)
- Test on slow networks (Chrome DevTools throttling)
- Test across browsers (Chrome, Firefox, Safari, Edge)

**Automated Testing:**
- Unit test SSE event formatting (`format_sse_event()`)
- Integration test: Mock Orchestrator, verify events emitted in correct order
- E2E test: Playwright script connects to SSE, validates event sequence

**Monitoring:**
- Track SSE connection duration (Application Insights custom metric)
- Alert on abnormally high connection error rates (>5%)
- Log client disconnects (distinguish graceful vs error)

## Related Decisions

- **ADR-003:** Agent Architecture (Orchestrator Agent emits SSE events)
- **ADR-001:** Translation Service (translation stage emits progress events)
- **ADR-002:** OCR Service (OCR stage emits progress events)

## References

- [Server-Sent Events Specification (HTML5)](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [FastAPI StreamingResponse](https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse)
- [MDN EventSource API](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)
- [PRD Section: Progress Tracking Implementation](../prd.md#progress-tracking-implementation)

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
