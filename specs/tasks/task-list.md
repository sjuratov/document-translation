# Document Translation MVP - Task List

**Project:** Horology Document Translation MVP  
**Timeline:** 8 weeks (7 phases)  
**Total Tasks:** 74  
**Version:** 1.3 (Updated with completion status)
**Status:** Phase 3 In Progress
**Last Updated:** February 1, 2026

---

## Phase 1: Foundation - Setup and PDF Upload (Weeks 1-2) ✅ COMPLETE

### Environment and Infrastructure Setup

**PHASE1-001: Mistral Document AI API Access**
- **Description:** Procure API key for Mistral Document AI and validate endpoint connectivity with test request.
- **Effort:** 4 hours
- **Dependencies:** None
- **Phase:** 1

**PHASE1-002: Azure OpenAI GPT-4o Deployment**
- **Description:** Create GPT-4o deployment on Azure OpenAI and test with simple chat completion.
- **Effort:** 3 hours
- **Dependencies:** None
- **Phase:** 1

**PHASE1-003: Environment Variable Templates**
- **Description:** Create `.env.template` files for backend and frontend with all required variables documented.
- **Effort:** 2 hours
- **Dependencies:** PHASE1-001, PHASE1-002
- **Phase:** 1

**PHASE1-004: Local Development Setup**
- **Description:** Set up uv virtual environment, install backend dependencies from pyproject.toml, verify Python 3.11+.
- **Effort:** 2 hours
- **Dependencies:** None
- **Phase:** 1

**PHASE1-005: Frontend Project Setup**
- **Description:** Install Next.js dependencies, configure TypeScript, set up Tailwind CSS.
- **Effort:** 3 hours
- **Dependencies:** None
- **Phase:** 1

**PHASE1-006: Aspire Orchestration Setup**
- **Description:** Configure apphost.cs for local development with backend and frontend services.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-004, PHASE1-005
- **Phase:** 1

### PDF Upload Backend

**PHASE1-007: PDF Upload API Endpoint**
- **Description:** Implement POST /api/upload endpoint in FastAPI with multipart/form-data handling.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-004
- **Phase:** 1

**PHASE1-008: File Validation Logic**
- **Description:** Implement MIME type, magic byte (%PDF), and size (≤100MB) validation.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-007
- **Phase:** 1

**PHASE1-009: Temp File Storage**
- **Description:** Implement /tmp/uploads/{session_id}/ directory creation and file saving logic.
- **Effort:** 2 hours
- **Dependencies:** PHASE1-007
- **Phase:** 1

**PHASE1-010: PDF Metadata Extraction**
- **Description:** Use PyMuPDF to extract page count and basic metadata, return in upload response.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-009
- **Phase:** 1

**PHASE1-011: File Cleanup Background Task**
- **Description:** Implement async background task to delete files older than 1 hour every 10 minutes.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-009
- **Phase:** 1

**PHASE1-012: Upload Error Handling**
- **Description:** Create user-friendly error responses for invalid format, size exceeded, corrupted PDF, storage full.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-008
- **Phase:** 1

### PDF Upload Frontend

**PHASE1-013: File Upload UI Component**
- **Description:** Create upload component with react-dropzone for drag-and-drop and file selector.
- **Effort:** 5 hours
- **Dependencies:** PHASE1-005
- **Phase:** 1

**PHASE1-014: Client-Side Validation**
- **Description:** Implement client-side file type and size validation before upload.
- **Effort:** 2 hours
- **Dependencies:** PHASE1-013
- **Phase:** 1

**PHASE1-015: Upload Progress Indicator**
- **Description:** Add progress bar for file upload with percentage display.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-013
- **Phase:** 1

**PHASE1-016: File Metadata Display**
- **Description:** Display uploaded filename, size, and page count after successful upload.
- **Effort:** 2 hours
- **Dependencies:** PHASE1-013
- **Phase:** 1

**PHASE1-017: Upload Error Display**
- **Description:** Show user-friendly error messages for validation failures and upload errors.
- **Effort:** 2 hours
- **Dependencies:** PHASE1-013
- **Phase:** 1

### PDF Viewer

**PHASE1-018: react-pdf Integration**
- **Description:** Install and configure react-pdf with PDF.js worker for Next.js.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-005
- **Phase:** 1

**PHASE1-019: Basic PDF Preview Component**
- **Description:** Create PDF preview component to render uploaded document page by page.
- **Effort:** 6 hours
- **Dependencies:** PHASE1-018
- **Phase:** 1

**PHASE1-020: Virtualized Page Rendering**
- **Description:** Implement react-window for virtualized scrolling to handle large PDFs (100+ pages).
- **Effort:** 5 hours
- **Dependencies:** PHASE1-019
- **Phase:** 1

**PHASE1-021: Unit Tests - Upload Validation**
- **Description:** Write pytest tests for file validation (MIME, size, magic bytes).
- **Effort:** 4 hours
- **Dependencies:** PHASE1-008
- **Phase:** 1

**PHASE1-022: Integration Test - Upload Flow**
- **Description:** Test end-to-end upload flow with 10MB, 50MB, 100MB sample PDFs.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-010, PHASE1-013
- **Phase:** 1

---

## Phase 2: Page Selection (Week 3) ✅ COMPLETE

**PHASE2-001: Page Selection State Management** ✅
- **Description:** Implement React state management (useState) for selected pages as Set or Array.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-019
- **Phase:** 2

**PHASE2-002: "Select All" Button**
- **Description:** Add button to select all pages in the document with visual feedback.
- **Effort:** 2 hours
- **Dependencies:** PHASE2-001
- **Phase:** 2

**PHASE2-003: Page Range Input**
- **Description:** Create input field for page range (e.g., "1-10") with parsing and validation.
- **Effort:** 4 hours
- **Dependencies:** PHASE2-001
- **Phase:** 2

**PHASE2-004: Individual Page Checkboxes**
- **Description:** Add checkbox to each page thumbnail for individual page selection.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-020, PHASE2-001
- **Phase:** 2

**PHASE2-005: Comma-Separated Input**
- **Description:** Create input for comma-separated page numbers (e.g., "1, 5, 10") with validation.
- **Effort:** 3 hours
- **Dependencies:** PHASE2-001
- **Phase:** 2

**PHASE2-006: Visual Selection Highlighting**
- **Description:** Highlight selected pages in PDF preview with distinct border/background.
- **Effort:** 3 hours
- **Dependencies:** PHASE2-001, PHASE1-020
- **Phase:** 2

**PHASE2-007: Selection Count Display**
- **Description:** Display "X pages selected" indicator and clear selection button.
- **Effort:** 2 hours
- **Dependencies:** PHASE2-001
- **Phase:** 2

**PHASE2-008: Selection Validation**
- **Description:** Validate page ranges (start < end, within bounds), show error messages for invalid inputs.
- **Effort:** 3 hours
- **Dependencies:** PHASE2-003, PHASE2-005
- **Phase:** 2

**PHASE2-009: Unit Tests - Selection Logic**
- **Description:** Write tests for page range parsing, validation, and state updates.
- **Effort:** 4 hours
- **Dependencies:** PHASE2-003, PHASE2-005
- **Phase:** 2

---

## Phase 3: OCR Integration (Week 4) 🔄 IN PROGRESS

**PHASE3-001: PyMuPDF Page Extraction** ✅
- **Description:** Implement function to extract single page as PNG at 300 DPI using PyMuPDF.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-010
- **Phase:** 3

**PHASE3-002: Base64 Image Encoding** ✅
- **Description:** Implement base64 encoding for PNG images to prepare for Mistral API payload.
- **Effort:** 2 hours
- **Dependencies:** PHASE3-001
- **Phase:** 3

**PHASE3-003: Mistral Document AI REST Client** ✅
- **Description:** Create async HTTP client for Mistral Document AI API with authentication headers.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-001, PHASE3-002
- **Phase:** 3

**PHASE3-004: OCR Tool Implementation**
- **Description:** Create LangChain Tool wrapper for ocr_document_page function.
- **Effort:** 3 hours
- **Dependencies:** PHASE3-003
- **Phase:** 3

**PHASE3-005: OCR Agent Class**
- **Description:** Implement OCR Agent class with run() method to invoke OCR tool.
- **Effort:** 3 hours
- **Dependencies:** PHASE3-004
- **Phase:** 3

**PHASE3-006: OCR Retry Logic** ✅
- **Description:** Implement exponential backoff retry for 429 rate limits (max 3 retries).
- **Effort:** 4 hours
- **Dependencies:** PHASE3-003
- **Phase:** 3

**PHASE3-007: OCR Timeout Handling** ✅
- **Description:** Set 120-second timeout for Mistral API requests with timeout error handling.
- **Effort:** 2 hours
- **Dependencies:** PHASE3-003
- **Phase:** 3

**PHASE3-008: OCR Error Categorization** ✅
- **Description:** Categorize OCR errors (timeout, rate limit, API failure) for user-friendly messages.
- **Effort:** 3 hours
- **Dependencies:** PHASE3-005
- **Phase:** 3

**PHASE3-009: Unit Tests - OCR Agent**
- **Description:** Write tests for OCR agent with mocked Mistral API responses (success, 429, timeout).
- **Effort:** 5 hours
- **Dependencies:** PHASE3-005
- **Phase:** 3

**PHASE3-010: Integration Test - Real OCR API**
- **Description:** Test OCR with real Mistral API using sample native and scanned PDF pages.
- **Effort:** 4 hours
- **Dependencies:** PHASE3-005
- **Phase:** 3

---

## Phase 4: Translation Integration (Week 5) ✅ COMPLETE (via direct implementation)

> **Note:** Phases 3-5 were implemented together using a simplified direct approach:
> - `routers/translate.py` - Single translation endpoint with SSE streaming
> - Uses existing `services/mistral_client.py` for OCR
> - Uses existing `services/openai_client.py` for translation
> - No LangChain agents; simpler sequential processing

**PHASE4-001: Horology Term Glossary** ✅
- **Description:** Compile 100+ English-Serbo-Croatian horology term pairs in JSON format.
- **Effort:** 8 hours
- **Dependencies:** None
- **Phase:** 4
- **Status:** Implemented in `openai_client.py` HOROLOGY_SYSTEM_PROMPT

**PHASE4-002: Translation System Prompt** ✅
- **Description:** Create system prompt with horology domain context and term examples.
- **Effort:** 4 hours
- **Dependencies:** PHASE4-001
- **Phase:** 4

**PHASE4-003: Azure OpenAI Client Setup** ✅
- **Description:** Configure LangChain AzureChatOpenAI client with endpoint, deployment, and temperature settings.
- **Effort:** 3 hours
- **Dependencies:** PHASE1-002
- **Phase:** 4

**PHASE4-004: Translation Tool Implementation**
- **Description:** Create LangChain Tool wrapper for translate_text function with system prompt.
- **Effort:** 4 hours
- **Dependencies:** PHASE4-002, PHASE4-003
- **Phase:** 4

**PHASE4-005: Translation Agent Class**
- **Description:** Implement Translation Agent class with run() method to invoke translation tool.
- **Effort:** 3 hours
- **Dependencies:** PHASE4-004
- **Phase:** 4

**PHASE4-006: Translation Retry Logic**
- **Description:** Implement retry logic for OpenAI rate limits respecting retry-after header.
- **Effort:** 4 hours
- **Dependencies:** PHASE4-003
- **Phase:** 4

**PHASE4-007: Token Usage Tracking**
- **Description:** Log token counts from Azure OpenAI responses to Application Insights.
- **Effort:** 3 hours
- **Dependencies:** PHASE4-003
- **Phase:** 4

**PHASE4-008: Content Filter Handling**
- **Description:** Handle Azure OpenAI content filter errors with partial translation fallback.
- **Effort:** 3 hours
- **Dependencies:** PHASE4-005
- **Phase:** 4

**PHASE4-009: Unit Tests - Translation Agent**
- **Description:** Write tests for translation agent with mocked OpenAI responses.
- **Effort:** 5 hours
- **Dependencies:** PHASE4-005
- **Phase:** 4

**PHASE4-010: Translation Accuracy Validation**
- **Description:** Test 50-term sample set with horology expert review, iterate on prompt.
- **Effort:** 6 hours
- **Dependencies:** PHASE4-005, PHASE4-001
- **Phase:** 4

**PHASE4-011: Horology Term Formatting Implementation**
- **Description:** Update system prompt to format horology terms as **Bold Serbian** (*Italic English*) every occurrence. Add few-shot examples demonstrating correct formatting.
- **Effort:** 4 hours
- **Dependencies:** PHASE4-002
- **Phase:** 4

**PHASE4-012: Term Extraction and Tracking**
- **Description:** Implement logic to extract and track all horology terms during translation for index generation. Store term pairs in translation state.
- **Effort:** 5 hours
- **Dependencies:** PHASE4-005
- **Phase:** 4

**PHASE4-013: Term Index Generation**
- **Description:** Create function to generate English-Serbian and Serbian-English indices from collected terms. Sort alphabetically, deduplicate.
- **Effort:** 4 hours
- **Dependencies:** PHASE4-012
- **Phase:** 4

**PHASE4-014: Markdown Output Formatting**
- **Description:** Ensure translation output is valid Markdown with proper structure (headers, tables, lists, images preserved).
- **Effort:** 4 hours
- **Dependencies:** PHASE4-004
- **Phase:** 4

**PHASE4-015: Document Fidelity - Table Handling**
- **Description:** Implement table structure detection and preservation during translation. Convert to Markdown tables.
- **Effort:** 5 hours
- **Dependencies:** PHASE4-014
- **Phase:** 4

**PHASE4-016: Document Fidelity - Image References**
- **Description:** Extract and preserve image references from OCR output. Embed or reference images in Markdown output.
- **Effort:** 4 hours
- **Dependencies:** PHASE3-005, PHASE4-014
- **Phase:** 4

---

## Phase 5: Orchestrator and SSE Integration (Week 6)

**PHASE5-001: SSE Event Formatting Function**
- **Description:** Create format_sse_event() function to format JSON as SSE event string.
- **Effort:** 2 hours
- **Dependencies:** None
- **Phase:** 5

**PHASE5-002: Orchestrator Agent Class**
- **Description:** Implement Orchestrator Agent with process_document() method for sequential page processing.
- **Effort:** 6 hours
- **Dependencies:** PHASE3-005, PHASE4-005
- **Phase:** 5

**PHASE5-003: SSE Progress Events**
- **Description:** Emit SSE events for OCR start, translation start, page complete stages.
- **Effort:** 4 hours
- **Dependencies:** PHASE5-001, PHASE5-002
- **Phase:** 5

**PHASE5-004: SSE Error Events**
- **Description:** Emit error events with retryable flag and actionable messages.
- **Effort:** 3 hours
- **Dependencies:** PHASE5-001
- **Phase:** 5

**PHASE5-005: SSE Completion Event**
- **Description:** Emit complete event with result_id and download_url when all pages finish.
- **Effort:** 2 hours
- **Dependencies:** PHASE5-003
- **Phase:** 5

**PHASE5-006: SSE Keep-Alive Pings**
- **Description:** Implement 15-second comment pings (": keep-alive\n\n") to prevent timeout.
- **Effort:** 2 hours
- **Dependencies:** PHASE5-001
- **Phase:** 5

**PHASE5-007: Translation API Endpoint (SSE)**
- **Description:** Create POST /api/translate endpoint returning StreamingResponse with SSE media type.
- **Effort:** 5 hours
- **Dependencies:** PHASE5-002, PHASE5-001
- **Phase:** 5

**PHASE5-008: Frontend SSE Hook**
- **Description:** Create useTranslationProgress() React hook with EventSource connection management.
- **Effort:** 6 hours
- **Dependencies:** PHASE1-005
- **Phase:** 5

**PHASE5-009: Frontend Progress Bar**
- **Description:** Display real-time progress bar (0-100%) based on SSE progress events.
- **Effort:** 4 hours
- **Dependencies:** PHASE5-008
- **Phase:** 5

**PHASE5-010: Current Operation Display**
- **Description:** Show "Processing page X of Y - OCR/Translation" indicator.
- **Effort:** 3 hours
- **Dependencies:** PHASE5-008
- **Phase:** 5

**PHASE5-011: SSE Reconnection Logic**
- **Description:** Implement auto-reconnect with exponential backoff (2s, 4s, 8s) on connection errors.
- **Effort:** 4 hours
- **Dependencies:** PHASE5-008
- **Phase:** 5

**PHASE5-012: Integration Test - End-to-End**
- **Description:** Test full workflow: upload → select pages → OCR → translate → download with SSE.
- **Effort:** 6 hours
- **Dependencies:** PHASE5-007, PHASE5-008
- **Phase:** 5

---

## Phase 6: UI Completion and Download (Week 7)

**PHASE6-001: Side-by-Side Layout Component**
- **Description:** Create two-column layout for original PDF and translated Markdown display.
- **Effort:** 4 hours
- **Dependencies:** PHASE1-005
- **Phase:** 6

**PHASE6-002: Markdown Renderer Integration**
- **Description:** Integrate react-markdown to render translated content with bold/italic horology term formatting.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-001
- **Phase:** 6

**PHASE6-003: Synchronized Scrolling**
- **Description:** Implement scroll event handlers to synchronize left and right columns.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-001
- **Phase:** 6

**PHASE6-004: Page Number Indicators**
- **Description:** Display page numbers for both original and translated sections.
- **Effort:** 2 hours
- **Dependencies:** PHASE6-001
- **Phase:** 6

**PHASE6-005: Document Fidelity - Image Display**
- **Description:** Display images from original document in translated view at same positions.
- **Effort:** 5 hours
- **Dependencies:** PHASE6-001, PHASE4-016
- **Phase:** 6

**PHASE6-006: Document Fidelity - Table Display**
- **Description:** Render Markdown tables with styling matching original document tables.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-002, PHASE4-015
- **Phase:** 6

**PHASE6-007: Responsive Mobile Layout**
- **Description:** Implement stacked vertical layout for mobile/tablet screens (<768px).
- **Effort:** 3 hours
- **Dependencies:** PHASE6-001
- **Phase:** 6

**PHASE6-008: Markdown File Generation (Backend)**
- **Description:** Create function to generate UTF-8 encoded .md file with translated content, images, and tables.
- **Effort:** 4 hours
- **Dependencies:** PHASE5-002, PHASE4-014
- **Phase:** 6

**PHASE6-009: Term Index Appending**
- **Description:** Append English-Serbian and Serbian-English horology term indices at end of Markdown file.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-008, PHASE4-013
- **Phase:** 6

**PHASE6-010: Download API Endpoint**
- **Description:** Implement GET /api/download/{result_id} endpoint with file streaming for Markdown.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-008
- **Phase:** 6

**PHASE6-011: Filename Convention**
- **Description:** Implement naming scheme: {original}_translated_SR.md with UTF-8 encoding.
- **Effort:** 2 hours
- **Dependencies:** PHASE6-008
- **Phase:** 6

**PHASE6-012: Download Button UI**
- **Description:** Add download button enabled after SSE completion event received.
- **Effort:** 3 hours
- **Dependencies:** PHASE5-008
- **Phase:** 6

**PHASE6-009: Cleanup After Download**
- **Description:** Delete result files immediately after successful download response.
- **Effort:** 2 hours
- **Dependencies:** PHASE6-006
- **Phase:** 6

**PHASE6-010: Cross-Browser Testing**
- **Description:** Test on Chrome, Firefox, Safari, Edge (latest versions) for compatibility.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-001, PHASE6-008
- **Phase:** 6

**PHASE6-011: E2E Test - Complete Workflow**
- **Description:** Playwright test: upload → select → translate → verify display → download.
- **Effort:** 6 hours
- **Dependencies:** PHASE6-008
- **Phase:** 6

---

## Phase 7: Testing and Launch (Week 8)

**PHASE7-001: Beta Tester Recruitment**
- **Description:** Recruit 5-10 horology enthusiasts from Reddit, forums, Facebook groups.
- **Effort:** 4 hours
- **Dependencies:** None
- **Phase:** 7

**PHASE7-002: Expert Translation Review**
- **Description:** Horology expert reviews 50-100 translated terms, provides feedback on accuracy.
- **Effort:** 8 hours
- **Dependencies:** PHASE4-010, PHASE7-001
- **Phase:** 7

**PHASE7-003: Performance Benchmarking**
- **Description:** Test with 10-page, 50-page, 100-page PDFs and measure time per page.
- **Effort:** 4 hours
- **Dependencies:** PHASE5-012
- **Phase:** 7

**PHASE7-004: Load Testing**
- **Description:** Use Locust to simulate 10 concurrent users uploading PDFs.
- **Effort:** 5 hours
- **Dependencies:** PHASE5-012
- **Phase:** 7

**PHASE7-005: Prompt Optimization**
- **Description:** Refine translation system prompt based on expert feedback from PHASE7-002.
- **Effort:** 4 hours
- **Dependencies:** PHASE7-002
- **Phase:** 7

**PHASE7-006: Application Insights Setup**
- **Description:** Configure Application Insights dashboards for errors, latency, token usage.
- **Effort:** 4 hours
- **Dependencies:** None
- **Phase:** 7

**PHASE7-007: Alerting Rules**
- **Description:** Set up alerts for error rate >5%, memory >80%, disk >80%, API costs.
- **Effort:** 3 hours
- **Dependencies:** PHASE7-006
- **Phase:** 7

**PHASE7-008: Production Deployment**
- **Description:** Deploy to Azure Container Apps via `azd up`, validate environment variables.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-011
- **Phase:** 7

**PHASE7-009: Smoke Testing (Production)**
- **Description:** Run basic upload-translate-download test in production environment.
- **Effort:** 2 hours
- **Dependencies:** PHASE7-008
- **Phase:** 7

**PHASE7-010: User Documentation**
- **Description:** Write README with usage instructions, limitations, and troubleshooting.
- **Effort:** 4 hours
- **Dependencies:** PHASE6-011
- **Phase:** 7

**PHASE7-011: Technical Documentation**
- **Description:** Update architecture docs, API specs, and deployment guide.
- **Effort:** 4 hours
- **Dependencies:** PHASE7-008
- **Phase:** 7

**PHASE7-012: Bug Fix Iteration**
- **Description:** Fix critical and high-severity bugs identified during beta testing.
- **Effort:** 12 hours
- **Dependencies:** PHASE7-001, PHASE7-003
- **Phase:** 7

---

## Task Summary by Phase

| Phase | Tasks | Total Effort | Focus |
|-------|-------|--------------|-------|
| 1 | PHASE1-001 to PHASE1-022 | 78 hours | Setup, upload, preview |
| 2 | PHASE2-001 to PHASE2-009 | 27 hours | Page selection UI |
| 3 | PHASE3-001 to PHASE3-010 | 38 hours | OCR integration |
| 4 | PHASE4-001 to PHASE4-010 | 43 hours | Translation integration |
| 5 | PHASE5-001 to PHASE5-012 | 47 hours | Orchestration and SSE |
| 6 | PHASE6-001 to PHASE6-011 | 37 hours | Display and download |
| 7 | PHASE7-001 to PHASE7-012 | 58 hours | Testing and launch |
| **Total** | **62 tasks** | **328 hours** | **8 weeks (2 engineers)** |

---

## Critical Path Dependencies

```
PHASE1-001, PHASE1-002 → PHASE1-003 → PHASE1-004, PHASE1-005 → PHASE1-006
PHASE1-007 → PHASE1-008 → PHASE1-009 → PHASE1-010
PHASE1-019 → PHASE1-020 → PHASE2-001 → PHASE2-004, PHASE2-006
PHASE3-001 → PHASE3-002 → PHASE3-003 → PHASE3-004 → PHASE3-005
PHASE3-005, PHASE4-005 → PHASE5-002 → PHASE5-007 → PHASE5-012
PHASE5-012 → PHASE6-011 → PHASE7-008 → PHASE7-009
```

---

## Milestone Checklist

### Week 2 Milestone
- [ ] User can upload PDF and see preview (PHASE1-022 complete)
- [ ] Environment variables validated (PHASE1-003 complete)
- [ ] Page count displayed after upload (PHASE1-010 complete)

### Week 3 Milestone
- [ ] User can select pages (all/range/individual) (PHASE2-009 complete)
- [ ] Selected pages highlighted in preview (PHASE2-006 complete)

### Week 4 Milestone
- [ ] OCR extracts text from sample PDF (PHASE3-010 complete)
- [ ] OCR handles retries and errors (PHASE3-006, PHASE3-008 complete)

### Week 5 Milestone
- [ ] Translation produces Serbo-Croatian Latin script (PHASE4-009 complete)
- [ ] Horology terms translate accurately (PHASE4-010 complete)

### Week 6 Milestone
- [ ] End-to-end workflow functional with SSE progress (PHASE5-012 complete)
- [ ] Real-time progress bar updates (PHASE5-009 complete)

### Week 7 Milestone
- [ ] Side-by-side display working (PHASE6-002 complete)
- [ ] Download generates UTF-8 text file (PHASE6-006 complete)

### Week 8 Milestone
- [ ] Beta testing complete with ≥4.0 satisfaction (PHASE7-002 complete)
- [ ] Production deployment successful (PHASE7-008 complete)
- [ ] All critical bugs resolved (PHASE7-012 complete)

---

## Notes

- **Parallelizable Tasks:** PHASE1-004 and PHASE1-005 can run concurrently; PHASE3-* and PHASE4-* can overlap partially if two engineers.
- **Effort Estimates:** Assume 1 engineer full-time (40 hours/week) or 2 engineers (20 hours/week each).
- **Testing Time:** ~20% of total effort allocated to testing (unit, integration, E2E, UAT).
- **Buffer:** Each phase includes ~10% buffer for unexpected issues.
- **Reference:** See specs/prd.md for detailed requirements and specs/adr/ for architectural decisions.
