# ADR-008: Processing Strategy

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Product Owner  
**Technical Story:** Horology Document Translation MVP

## Context

The application must process selected pages from PDF documents through two stages: OCR (Mistral Document AI) and Translation (Azure OpenAI GPT-4o). With target processing time of ~30 seconds per page and up to 100 pages per document, we need to decide between sequential (one page at a time), parallel (all pages simultaneously), or hybrid batch processing approaches.

### Key Requirements

- Process selected pages through OCR then Translation
- Target: <30 seconds per page average (OCR ~20s, Translation ~10s)
- Support 1-100 pages per job
- Real-time progress updates via Server-Sent Events (SSE)
- Handle API rate limits gracefully
- Maintain order of pages in output
- Error handling with partial success support
- MVP timeline: 8 weeks

### Technical Constraints

- **OCR API:** Mistral Document AI on Azure AI Foundry
  - Rate limit: ~60 requests/minute (specific to deployment)
  - Timeout: 120 seconds per request
  - Cost: ~$0.05 per page
- **Translation API:** Azure OpenAI GPT-4o
  - Rate limit: Based on TPM (10K tokens/minute target) and RPM
  - Timeout: 60 seconds per request
  - Cost: ~$0.02 per page (1500-2500 tokens)
- **Infrastructure:** Azure Container Apps
  - 2 GB memory per replica
  - 1 vCPU per replica
  - Auto-scaling up to 10 replicas
- **Expected Initial Load:** 10-20 concurrent users, ~3-5 concurrent jobs

## Decision

We will use **Sequential Processing** for the MVP: process one page at a time through OCR, then immediately translate that page before moving to the next page.

### Implementation Details

- **Processing Flow:**
  ```
  For each page in selected_pages:
    1. Extract page as image (PyMuPDF)
    2. OCR page (Mistral API) → text
    3. Translate text (Azure OpenAI) → translation
    4. Emit progress event (SSE)
    5. Store result
  Return all results
  ```

- **Orchestrator Agent Logic:**
  ```python
  async def process_document(upload_id: str, pages: list[int]) -> dict:
      results = []
      
      for i, page_num in enumerate(pages):
          # OCR stage
          emit_progress(page_num, len(pages), "ocr", "processing")
          ocr_result = await ocr_agent.run(page_num, pdf_path)
          
          # Translation stage
          emit_progress(page_num, len(pages), "translation", "processing")
          translation = await translation_agent.run(ocr_result)
          
          # Complete
          emit_progress(page_num, len(pages), "complete", "completed")
          results.append({"page": page_num, "translation": translation})
      
      return {"results": results, "status": "completed"}
  ```

- **Concurrency:** None within a single job (sequential)
- **Job-level concurrency:** Up to 10 concurrent jobs (different users)
- **Progress Granularity:** Per page, per stage (OCR/Translation)

## Consequences

### Positive

1. **Simplest Implementation:** Linear workflow logic, easy to understand and debug
   - No concurrency primitives (locks, semaphores, queues)
   - Straightforward error handling (try-except per page)
   - MVP development time: ~1 week vs 2-3 weeks for parallel
2. **No Rate Limit Complexity:** Single request at a time naturally respects API rate limits
   - No need for custom throttling or request queuing
   - No risk of thundering herd to external APIs
3. **Predictable Resource Usage:** Memory and CPU usage constant per job
   - 2 GB memory sufficient for single page processing
   - No memory spikes from parallel operations
4. **Granular Progress Tracking:** SSE updates after each page completes
   - Users see steady progress every ~30 seconds
   - Can estimate time remaining accurately
5. **Easier Error Handling:** Isolate failures to individual pages
   - If page 5 fails, pages 1-4 succeed and 6+ can continue
   - Clear error attribution (which page failed, which stage)
6. **Deterministic Output Order:** Pages processed in selection order
   - No need to re-sort results after parallel processing
7. **Cost Control:** One API call at a time limits runaway costs from bugs
   - Easier to debug token usage patterns
   - More predictable cost per document

### Negative

1. **Longer Total Processing Time:** 10 pages × 30s = 5 minutes vs ~30-60s with parallelization
   - **Mitigation:** Acceptable for MVP; users informed of processing time upfront
   - **Alternative:** Users can select fewer pages per job
   - **Typical use case:** 5-10 pages average, not 100 pages
2. **Underutilized API Quotas:** If quota is 60 RPM, we use 2 RPM (OCR + Translation)
   - **Mitigation:** Multi-job concurrency (10 users can run simultaneously)
   - **Math:** 10 concurrent jobs × 2 RPM = 20 RPM, still within limits
3. **No Parallelism Within Single Job:** User with 50-page job must wait longer
   - **Mitigation:** 
     - Page-range selection enables users to split large jobs
     - Post-MVP: Add parallel processing as enhancement
   - **User Guidance:** "For best experience, translate 10-20 pages at a time"
4. **Idle CPU Between API Calls:** Waiting for external API responses (20-30s per page)
   - **Mitigation:** Async I/O allows other jobs to run on same container
   - **Impact:** Minimal; container auto-scales for concurrent users

### Risks and Mitigations

**Medium Priority:**
- **User Impatience:** 5-minute wait for 10 pages may feel slow
  - **Mitigation:** 
    - Clear progress indication (page 3 of 10, ~4 minutes remaining)
    - Side-by-side preview of already-completed pages while processing continues
    - Set expectations: "Processing 10 pages takes ~5 minutes"
  - **Post-MVP:** Implement parallel processing for larger jobs

**Low Priority:**
- **Single Point of Failure:** If one API is slow, entire job stalls
  - **Mitigation:** 
    - Separate timeouts for OCR (120s) and Translation (60s)
    - Skip failed pages, continue with others
  - **Impact:** Partial success possible (e.g., 8 of 10 pages succeed)

## Alternatives Considered

### Alternative 1: Parallel Processing (All Pages Simultaneously)

**Approach:**
- Submit all selected pages to OCR API concurrently
- Submit all OCR results to Translation API concurrently
- Aggregate results

**Pros:**
- **Fastest total time:** 10 pages in ~30-40 seconds (limited by slowest page)
- Maximizes API throughput utilization
- Better user experience for large documents (100 pages in ~1 minute vs 50 minutes)

**Cons:**
- **Rate Limiting Nightmares:** 
  - 100 pages × 2 APIs = 200 concurrent requests
  - Guaranteed to exceed RPM limits (60/minute typical)
  - Complex throttling and queuing required (e.g., asyncio.Semaphore, retry logic)
- **Memory Spikes:** 
  - 100 pages × 3 MB per PNG = 300 MB image data in memory
  - Plus API request/response buffers
  - Risk of OOM in 2 GB container
- **Progress Tracking Complexity:**
  - SSE events arrive out of order (page 10 finishes before page 2)
  - Frontend must re-sort for user display
  - "% complete" less meaningful (80% doesn't mean pages 1-80 done)
- **Error Handling Complexity:**
  - Partial failures harder to communicate (which pages failed?)
  - Retry logic must track state for 100+ pages
  - Debugging harder (concurrent logs interleaved)
- **Development Time:** 
  - 2-3 weeks to implement robust parallel system
  - Extensive testing needed (race conditions, rate limits, memory)
  - Conflicts with 8-week MVP timeline

**Rejection Rationale:** Complexity and development time incompatible with MVP goals. Parallel processing is a valuable post-MVP enhancement but not essential. Sequential meets functional requirements with 1/3 the development effort.

### Alternative 2: Hybrid Batch Processing

**Approach:**
- Process pages in small batches (e.g., 5 pages at a time)
- Sequential batches: Batch 1 (pages 1-5), then Batch 2 (pages 6-10)
- Parallel within each batch

**Pros:**
- Faster than pure sequential (5× speedup per batch)
- More controlled than full parallelization
- Balances speed and complexity

**Cons:**
- **Still complex:** Needs semaphore/throttling for batch size
- **Rate limit risk:** 5 parallel × 2 APIs = 10 RPM, manageable but requires tuning
- **Partial complexity benefits:** 70% of parallel complexity for 40% of speed gain
- **Batch size tuning:** 
  - Too small (batch=2): Minimal speed improvement
  - Too large (batch=20): Back to rate limit issues
  - Optimal batch size depends on API quotas (varies per deployment)
- **Memory usage:** Lower than full parallel but higher than sequential
- **MVP timeline risk:** 1.5-2 weeks development

**Rejection Rationale:** Middle-ground approach that doesn't excel at simplicity or speed. Adds complexity without reaching full parallelization benefits. Better to start sequential and jump to full parallel post-MVP (skip the middle step).

### Alternative 3: Parallel OCR, Sequential Translation

**Approach:**
- Submit all pages to OCR API in parallel (faster I/O-bound stage)
- Queue results and translate sequentially (slower, rate-limited stage)

**Pros:**
- Speeds up OCR bottleneck (20s per page)
- Translation less likely to hit rate limits (lower QPM)

**Cons:**
- **Asymmetric complexity:** Different logic for each stage
- **Partial benefit:** ~50% time savings (OCR 20s → 20s for all, Translation still 10s × N)
  - Example: 10 pages: 20s (OCR all) + 100s (Translation sequential) = 120s vs 300s sequential
- **Still has memory concerns:** All OCR results in memory before translation
- **Hard to explain to users:** "OCR is fast but each page translation takes 10 seconds..."

**Rejection Rationale:** Asymmetric design adds confusion. If we're adding parallelization, might as well go fully parallel post-MVP. Partial solution doesn't justify the added complexity.

## Related Decisions

- **ADR-003:** Agent Architecture (Orchestrator coordinates sequential workflow)
- **ADR-004:** Progress Tracking (SSE design assumes sequential progress updates)
- **ADR-007:** Storage Strategy (Local storage works well with sequential processing)
- **Future ADR:** Parallel Processing Enhancement (post-MVP, revisit this decision)

## References

- [PRD: LangChain Agent Architecture](../prd.md#langchain-agent-architecture)
- [PRD: Progress Tracking Implementation](../prd.md#progress-tracking-implementation)
- [Mistral Document AI Rate Limits](https://docs.mistral.ai/capabilities/document_ai/)
- [Azure OpenAI Rate Limits](https://learn.microsoft.com/azure/ai-services/openai/quotas-limits)

## Post-MVP Enhancement Path

**When to Add Parallel Processing:**
- User feedback indicates processing time is primary pain point
- Average job size >20 pages
- Azure OpenAI quota increased to support parallelism (30K+ TPM)

**Implementation Strategy:**
1. Add `processing_mode` parameter: `sequential` (default) or `parallel`
2. Implement `ParallelOrchestrator` agent alongside `SequentialOrchestrator`
3. Use asyncio.gather() for parallel API calls with semaphore throttling
4. A/B test with beta users to validate performance vs complexity trade-off
5. Migrate default to parallel if metrics show improvement

**Estimated Effort:** 1-2 weeks development + 1 week testing

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision (sequential processing) |
