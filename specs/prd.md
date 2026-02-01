# Product Requirements Document: Document Translation Web Application

**Version:** 1.2  
**Date:** February 1, 2026  
**Status:** Technical Review Complete + Translation Output Requirements Added  
**Product:** Horology Document Translation MVP

---

## Technical Review Summary

**Review Date:** February 1, 2026  
**Reviewer:** GitHub Copilot (Technical Architecture Review)  
**Status:** ✅ Technically Feasible with Enhancements Applied

### v1.2 Updates: Translation Output Requirements

The following critical requirements were added in v1.2:

1. **Document Fidelity:** Translated documents must preserve the visual structure of originals (images, tables, headers, paragraphs)

2. **Idiomatic Translation:** Translations must be in the spirit of Serbian language, not literal word-for-word

3. **Markdown Output Format:** All translated content formatted in Markdown

4. **Horology Term Formatting (CRITICAL):**
   - Serbian terms in **Bold**, English terms in *Italic* within parentheses
   - Format: **Serbian Term** (*English Term*)
   - Applied **every time** the term appears (not just first occurrence)
   - Example: **mesingani nazubljeni breg** (*brass notched cam*)

5. **Horology Term Indices:** 
   - English-Serbian index at end of document
   - Serbian-English index at end of document
   - Alphabetically sorted, terms appear once per index

### Key Enhancements Made

This PRD has been technically reviewed and updated with the following enhancements:

1. **LangChain Agent Architecture:** Added detailed 3-agent system design (Orchestrator, OCR Agent, Translation Agent) with coordination logic and tool definitions

2. **API Specifications:** Complete API contracts for upload, translation (SSE), and download endpoints with request/response schemas

3. **Environment Configuration:** Comprehensive environment variable documentation for both local development and production deployment

4. **PDF Processing Details:** Specific library selections (PyMuPDF for backend, react-pdf for frontend) with implementation code examples

5. **Progress Tracking Implementation:** Detailed SSE implementation with code samples for backend (FastAPI) and frontend (React)

6. **Security Enhancements:** API key management, rate limiting, file validation, CORS configuration, and data privacy measures

7. **Error Handling Strategy:** Categorized errors with retry logic, exponential backoff, and user-facing error messages

8. **Testing Requirements:** Comprehensive unit, integration, performance, and UAT testing plans with specific tools and coverage targets

9. **Technical Dependencies:** Complete dependency lists for backend (Python) and frontend (Node.js) with version specifications

10. **Risk Analysis:** Expanded from 5 to 12 risks with detailed mitigation strategies and monitoring plans

11. **Technical Validation Checklist:** Phase-by-phase validation checkpoints to ensure implementation quality

12. **Open Questions:** 13 technical and business questions with recommendations for resolution

### Technical Feasibility Assessment

**✅ Fully Feasible Components:**
- PDF upload and validation (FastAPI + multipart/form-data)
- PDF preview and page selection (react-pdf + react-window)
- OCR integration (Mistral Document AI REST API)
- Translation (Azure OpenAI GPT-4o with domain prompts)
- Progress tracking (Server-Sent Events)
- Download generation (UTF-8 text files)

**⚠️ Components Requiring Careful Implementation:**
- Large file handling (100MB PDFs) - requires memory management and virtualized rendering
- SSE connection stability - needs reconnection logic and fallback to polling
- Concurrent request handling - needs rate limiting and resource monitoring
- Horology term accuracy - requires domain expert collaboration and prompt iteration

**❌ No Blockers Identified**

### Technical Risks Summary

- **High Impact Risks:** 4 (Mistral API reliability, large file performance, translation quality, concurrent processing)
- **Medium Impact Risks:** 6 (SSE stability, frontend performance, cost overrun, disk space, rate limiting, API lock-in)
- **Low Impact Risks:** 2 (browser compatibility, user adoption)
- **All Risks Have Defined Mitigations**

### Recommendations

1. **Prioritize:** Complete environment setup and API access validation in Week 1
2. **Prototype:** Build minimal OCR + Translation flow in Week 2 to validate integration before full implementation
3. **Test Early:** Performance test with 100MB PDFs by Week 4 to identify scaling issues
4. **Recruit:** Engage horology expert for term glossary by Week 2 to ensure translation quality
5. **Monitor:** Set up Application Insights dashboards and alerts in Week 6 before beta testing

### Next Steps

1. Resolve **Open Questions** 1, 2, 3, 7, and 10 (marked as "Week 1 decisions")
2. Review and approve LangChain agent architecture with engineering team
3. Procure Mistral Document AI API key and validate access
4. Create environment variable templates for local development
5. Schedule horology expert consultation for term glossary compilation
6. Begin Phase 1 development (Foundation - PDF upload and preview)

---

## Executive Summary

A web-based document translation application that enables users to upload English PDF documents and receive Serbo-Croatian translations with a focus on horology (watches, clocks, timekeeping) terminology accuracy. The MVP provides OCR capabilities for both native and scanned PDFs, selective page translation, and side-by-side comparison of original and translated text.

---

## Problem Statement

### Current Challenges
1. **Limited Translation Resources**: Horology enthusiasts and researchers struggle to find accurate translations of technical English watch documentation into Serbo-Croatian
2. **Generic Translation Tools**: Existing translation services lack domain-specific terminology knowledge for horology, resulting in inaccurate technical translations
3. **PDF Processing Complexity**: Users need to manually extract text from PDFs before translation, creating friction in the workflow
4. **No Visual Comparison**: Most translation tools don't provide side-by-side comparison, making it difficult to verify translation accuracy

### Target Pain Points
- Time-consuming manual extraction of text from PDF documents
- Poor translation quality of specialized horology terminology
- Inability to selectively translate specific pages from large documents
- Lack of visual verification tools for translation accuracy

---

## Product Vision

Build an MVP web application that streamlines the translation of English PDF documents (particularly horology-related content) to Serbo-Croatian by combining intelligent OCR, domain-aware AI translation, and intuitive visual comparison tools.

---

## Goals and Objectives

### Primary Goals
1. **Accurate Domain Translation**: Achieve high-quality translations of horology-specific terminology from English to Serbo-Croatian
2. **Seamless PDF Processing**: Enable users to upload and translate PDF documents without manual text extraction
3. **User Control**: Provide flexible page selection to optimize processing time and costs
4. **Translation Verification**: Offer side-by-side comparison to validate translation quality

### Success Criteria
- Users can successfully upload and translate PDF documents up to 100MB
- OCR accurately extracts text from both native and scanned PDFs
- Translation maintains technical accuracy for horology terminology
- Processing time remains under 30 seconds per page
- Users can download translated documents in a usable format

### Non-Goals (Out of Scope for MVP)
- In-app editing of translations before download
- User authentication and account management
- Cloud storage integration
- Support for multiple language pairs beyond EN→SR
- Parallel page processing optimization
- Translation memory or caching mechanisms
- Real-time collaborative translation
- Mobile application

---

## User Personas

### Persona 1: The Horology Enthusiast
**Name:** Marko  
**Age:** 35  
**Background:** Watch collector and amateur horologist in Serbia  
**Goals:**
- Translate vintage watch manuals and technical documentation from English to Serbo-Croatian
- Understand complex watchmaking terminology in native language
- Build a personal library of translated horology references

**Pain Points:**
- Generic translation tools butcher technical watch terminology
- Manual copy-paste workflow is time-consuming
- Difficulty understanding nuanced technical specifications

**Use Case:** Translates 20-page vintage Omega service manual to better understand maintenance procedures for his collection.

### Persona 2: The Academic Researcher
**Name:** Dr. Ana Petrović  
**Age:** 42  
**Background:** History professor researching Eastern European timekeeping traditions  
**Goals:**
- Translate English historical documents about horology into Serbo-Croatian for research publication
- Maintain accuracy of technical and historical terminology
- Efficiently process large volumes of academic papers

**Pain Points:**
- Need for precise translation of both historical and technical terms
- Time constraints in processing research materials
- Verification of translation accuracy for academic rigor

**Use Case:** Translates selected chapters from English horology textbooks to cite in Serbo-Croatian academic papers.

---

## Features and Requirements

### Feature 1: PDF Document Upload
**Priority:** P0 (Must Have)

**Description:** Users can upload PDF documents for translation.

**Requirements:**
- Support PDF file format only
- Maximum file size: 100MB
- Drag-and-drop upload interface
- File validation (format, size)
- Clear error messages for invalid uploads
- Display uploaded file name and size

**Technical Notes:**
- Local storage only (no cloud persistence)
- FastAPI file upload endpoint
- Next.js file upload component with progress indicator

---

### Feature 2: PDF Visualization/Preview
**Priority:** P0 (Must Have)

**Description:** Display uploaded PDF to enable informed page selection.

**Requirements:**
- Render PDF preview in browser
- Support scrolling through all pages
- Display page numbers
- Thumbnail view for quick navigation
- Zoom controls (fit to width, fit to page)
- Clear page count indicator

**Technical Notes:**
- Use PDF.js or React-PDF for rendering
- Client-side rendering to minimize backend load

---

### Feature 3: Page Selection Interface
**Priority:** P0 (Must Have)

**Description:** Flexible page selection to control translation scope and cost.

**Requirements:**
- **Option 1 - All Pages:**
  - Single button/checkbox to select entire document
  - Clear indication of total page count
  
- **Option 2 - Page Range:**
  - Input fields for start and end page (e.g., 1-5)
  - Validation for valid range (start < end, within document bounds)
  - Visual feedback of selected range in preview
  
- **Option 3 - Individual Pages:**
  - Multi-select interface for non-contiguous pages (e.g., 1, 4, 10)
  - Checkbox selection from thumbnail view
  - Manual input field with comma separation
  - Visual highlighting of selected pages in preview

- **General Requirements:**
  - Clear indication of number of pages selected
  - Estimated processing time based on selection
  - Easy method to clear/reset selection
  - Validation error messages for invalid inputs

**Technical Notes:**
- State management for page selection in React
- Visual feedback in PDF preview component
- Backend receives array of page numbers to process

---

### Feature 4: OCR Processing with Mistral Document AI
**Priority:** P0 (Must Have)

**Description:** Extract text from both native and scanned PDFs using Mistral Document AI.

**Requirements:**
- Process selected pages through Mistral Document AI model
- Support both text-based and image-based (scanned) PDFs
- Extract text while preserving document structure where possible
- Handle multi-column layouts
- Display OCR progress for each page
- Error handling for OCR failures

**Technical Notes:**
- Integration with Mistral Document AI (mistral-document-ai-2505) on Azure AI Foundry
- REST API calls from FastAPI backend
- Base64 encoding for PDF pages
- Sequential page processing (no parallelization in MVP)
- Refer to `.github/skills/mistral-document-ai/SKILL.md` for implementation

---

### Feature 5: Translation with Azure OpenAI GPT-4o
**Priority:** P0 (Must Have)

**Description:** Translate extracted text from English to Serbo-Croatian with horology domain awareness, preserving document fidelity and applying specialized term formatting.

**Requirements:**
- Use GPT-4o model for translation
- Apply domain-specific prompting for horology terminology
- **Translation in Spirit of Serbian Language:** Ensure translations are idiomatic and natural in Serbian, not literal word-for-word translations
- **Markdown Output Format:** All translated text must be formatted in Markdown
- **Document Fidelity:** Preserve the visual structure of the original document:
  - Maintain images (embedded or referenced)
  - Preserve table structures with translated content
  - Keep headers, lists, and paragraphs intact
  - Preserve numerical values and units
- **Horology Term Formatting (CRITICAL):**
  - Serbian horology terms (watch mechanism parts, tools, devices, etc.) must be written in **Bold** font
  - Immediately after each Serbian term, show the original English term in *Italic* font within parentheses
  - Example: **mesingani nazubljeni breg** (*brass notched cam*), **klin za predzastoj** (*warning stop pin*)
  - This formatting must be applied **every time** the term appears (not just first occurrence)
- Display translation progress per page

**Technical Notes:**
- System prompt with horology domain context and term formatting rules
- Few-shot examples of horology terms with proper formatting (e.g., "escapement" → "**eskapa** (*escapement*)")
- Temperature setting for consistent translations (0.3-0.5)
- Max tokens configuration based on page length
- Sequential processing per page after OCR
- Prompt must explicitly instruct: "Format all horology terms as **Serbian Term** (*English Term*) every time they appear"

**Domain-Specific Prompt Elements:**
```
You are a specialized translator for horology (watchmaking and timekeeping) 
documentation from English to Serbo-Croatian.

CRITICAL FORMATTING RULES:
1. The translation must be in the spirit of the Serbian language - natural and 
   idiomatic, not literal word-for-word translations.
2. Output must be formatted in Markdown.
3. For EVERY horology term (watch mechanism parts, tools, devices, materials):
   - Write the Serbian term in **Bold**
   - Immediately after, in parentheses, write the English term in *Italic*
   - Example: "...the **eskapa** (*escapement*) controls the release..."
   - Example: "...using a **mesingani nazubljeni breg** (*brass notched cam*)..."
   - IMPORTANT: Apply this formatting EVERY time the term appears, not just the first occurrence.
4. Preserve all images, tables, headers, lists, and paragraph structure.
5. Maintain technical accuracy for specialized terms:
   - Movement components (escapement, balance wheel, mainspring)
   - Complications (chronograph, perpetual calendar, moon phase)
   - Materials (sapphire crystal, titanium, ceramic)
6. Preserve numerical specifications and units exactly.
7. Track all horology terms for the index generation at the end.

EXAMPLE TRANSLATION:
Original: "The escapement controls the release of energy from the mainspring."
Serbian: "**Eskapa** (*escapement*) kontroliše oslobađanje energije iz **glavne opruge** (*mainspring*)."
```

---

### Feature 6: Side-by-Side Display
**Priority:** P0 (Must Have)

**Description:** Visual comparison of original and translated text for verification, with full document fidelity.

**Requirements:**
- Split-screen layout with original on left, translation on right
- Page-by-page synchronized scrolling
- Clear visual separation between original and translated content
- Page number indicators for both sides
- Responsive layout for different screen sizes
- Ability to view original PDF rendering alongside extracted text
- **Document Fidelity in Display:**
  - Show images from original document in translated view (same position)
  - Render tables with translated content preserving structure
  - Display Markdown formatting (bold horology terms, italic English terms)
  - Preserve visual hierarchy (headings, lists, paragraphs)
- **Horology Term Highlighting:** Bold terms with italic parenthetical English should be visually distinct

**Technical Notes:**
- React component with two-column layout
- Synchronized scroll event handlers
- Mobile: stacked layout instead of side-by-side
- Use Markdown renderer (react-markdown) for translated content
- Image references from original PDF should be embedded or linked

---

### Feature 7: Progress Indicators
**Priority:** P1 (Should Have)

**Description:** Real-time feedback on OCR and translation progress.

**Requirements:**
- Overall progress bar (0-100%)
- Current operation indicator (OCR vs Translation)
- Current page being processed (e.g., "Processing page 3 of 10")
- Estimated time remaining
- Clear completion notification
- Error notifications with actionable messages

**Technical Notes:**
- WebSocket or Server-Sent Events for real-time updates
- Frontend progress component updates based on backend events
- Fallback to polling if WebSocket unavailable

---

### Feature 8: Download Translated Document
**Priority:** P0 (Must Have)

**Description:** Export translated text in Markdown format with preserved document fidelity and horology term indices.

**Requirements:**
- Download button available after translation completes
- **Export format: Markdown (.md)** with full formatting preserved
- Filename: `{original-name}_translated_SR.md`
- Include metadata: translation date, page range processed
- One-click download (no additional configuration)
- **Document Fidelity in Export:**
  - Preserve all images (embedded or as references)
  - Preserve table structures with translated content
  - Maintain Markdown formatting (bold terms, italic English)
  - Keep headers, lists, paragraphs intact
- **Horology Term Indices (REQUIRED):**
  - At the end of the translated document, include:
    1. **English-Serbian Index:** Alphabetical list of all horology terms (English → Serbian)
    2. **Serbian-English Index:** Alphabetical list of all horology terms (Serbian → English)
  - Each term should appear only once in each index
  - Format: `English Term → Serbian Term` and `Serbian Term → English Term`

**Technical Notes:**
- Backend generates Markdown file with UTF-8 encoding
- Translation Agent must track all horology terms during translation
- Generate indices programmatically from collected terms
- Images: embed as base64 or include as references to extracted images
- Tables: render as Markdown tables
- Cleanup temporary files after download

**Index Format Example:**
```markdown
---
## Index of Horology Terms

### English-Serbian
| English | Serbian |
|---------|----------|
| balance wheel | točak ravnoteže |
| brass notched cam | mesingani nazubljeni breg |
| escapement | eskapa |
| warning stop pin | klin za predzastoj |

### Serbian-English
| Serbian | English |
|---------|----------|
| eskapa | escapement |
| klin za predzastoj | warning stop pin |
| mesingani nazubljeni breg | brass notched cam |
| točak ravnoteže | balance wheel |
```

---

## Technical Architecture

### Technology Stack
- **Frontend:** Next.js 16, React 19, TypeScript
- **Backend:** FastAPI (Python 3.11+)
- **Agent Framework:** LangChain with 3 agents (Orchestrator, OCR Agent, Translation Agent)
- **OCR:** Mistral Document AI (mistral-document-ai-2505) via REST API on Azure AI Foundry
- **Translation:** Azure OpenAI GPT-4o
- **PDF Processing:** 
  - Frontend: react-pdf (better Next.js integration than PDF.js)
  - Backend: PyMuPDF (fitz) for page extraction and image conversion
- **Progress Tracking:** Server-Sent Events (SSE)
- **Deployment:** Azure Container Apps
- **Orchestration:** .NET Aspire (local development)

### System Architecture
```
User Browser (Next.js + react-pdf)
    ↓ HTTPS Upload PDF (multipart/form-data)
FastAPI Backend (File Upload Endpoint)
    ↓ Validate & Store Temporarily
LangChain Orchestrator Agent
    ↓ Coordinate Workflow
    ├── OCR Agent (Tool: Mistral Document AI)
    │   ↓ Extract pages as images (PyMuPDF)
    │   ↓ Base64 encode
    │   ↓ POST to Mistral REST API
    │   ↓ Parse OCR response
    │
    └── Translation Agent (Tool: Azure OpenAI GPT-4o)
        ↓ Translate extracted text
        ↓ Apply horology domain prompts
        ↓ Return translations
    
FastAPI Backend (Generate output)
    ↓ Combine translations
    ↓ Generate downloadable file
User Browser (Download)
```

### LangChain Agent Architecture

**Three-Agent System:**

1. **Orchestrator Agent**
   - **Role:** Workflow coordination and state management
   - **Responsibilities:**
     - Receive page selection from API
     - Iterate through pages sequentially
     - Invoke OCR Agent for each page
     - Pass OCR results to Translation Agent
     - Aggregate translated pages
     - Emit progress events via SSE
     - Handle errors and retries
   - **Tools:** None (coordinates other agents)

2. **OCR Agent**
   - **Role:** Text extraction from PDF pages
   - **Responsibilities:**
     - Receive page number and PDF file path
     - Extract page as image (PNG, 300 DPI)
     - Base64 encode image
     - Call Mistral Document AI REST API
     - Parse and return extracted text
     - Handle OCR errors
   - **Tools:** 
     - `ocr_document_page` (Mistral Document AI integration)
     - `extract_pdf_page_image` (PyMuPDF wrapper)

3. **Translation Agent**
   - **Role:** English to Serbo-Croatian translation
   - **Responsibilities:**
     - Receive English text from OCR Agent
     - Apply horology-specific system prompt
     - Call Azure OpenAI GPT-4o
     - Validate translation quality
     - Preserve text structure
     - Return translated text
   - **Tools:**
     - `translate_text` (Azure OpenAI wrapper with domain prompts)

**Agent Communication Flow:**
```python
Orchestrator Agent:
  for page in selected_pages:
    ocr_result = OCR_Agent.invoke({"page": page, "pdf_path": pdf_path})
    translation = Translation_Agent.invoke({"text": ocr_result, "page": page})
    emit_progress(page, total_pages)
    aggregated_results.append(translation)
  return aggregated_results
```

### Data Flow
1. **Upload Phase**:
   - User uploads PDF via Next.js frontend (react-dropzone component)
   - POST `/api/upload` with `multipart/form-data`
   - FastAPI validates:
     - MIME type: `application/pdf`
     - File signature (magic bytes: `%PDF`)
     - File size ≤ 100MB
   - Store in `/tmp/uploads/{session_id}/{filename}`
   - Return: `{"upload_id": "uuid", "filename": "...", "pages": 25}`

2. **Preview Phase**:
   - Frontend loads PDF with react-pdf
   - Lazy load pages (virtualized rendering)
   - User selects pages via UI

3. **Processing Phase**:
   - POST `/api/translate` with `{"upload_id": "uuid", "pages": [1, 3, 5]}`
   - Backend establishes SSE connection
   - Orchestrator Agent starts workflow:
     - For each page:
       - OCR Agent: Extract page → call Mistral API → return text
       - Translation Agent: Translate text → call GPT-4o → return translation
       - Emit SSE event: `{"type": "progress", "page": 1, "total": 3, "status": "completed"}`
   - On completion, emit: `{"type": "complete", "download_url": "/api/download/{result_id}"}`

4. **Download Phase**:
   - GET `/api/download/{result_id}`
   - Backend generates file:
     - Text: UTF-8 encoded .txt with BOM for Windows compatibility
     - PDF: Use ReportLab to generate new PDF with translated text
   - Stream file response with proper headers
   - Cleanup: Delete temp files after download or 1-hour timeout

5. **Cleanup Phase**:
   - Background task runs every 10 minutes
   - Delete files in `/tmp/uploads/` older than 1 hour
   - Delete completed results older than 1 hour

### Storage Strategy (MVP)
- **Upload Storage:** `/tmp/uploads/{session_id}/` on container filesystem
- **Processing Storage:** In-memory for intermediate results, temp files for page images
- **Output Storage:** `/tmp/results/{result_id}/` for completed translations
- **Cleanup Policy:** 
  - Delete uploaded files after 1 hour (regardless of status)
  - Delete result files immediately after download or 1 hour (whichever first)
  - Background cleanup task every 10 minutes
- **Disk Space Management:** 
  - Monitor `/tmp` usage (alert if >80%)
  - Max 10 concurrent uploads (reject with HTTP 503 if exceeded)
  - Each upload limited to 100MB

### Environment Configuration

**Backend (.env or Azure environment variables):**
```bash
# Mistral Document AI
MISTRAL_DOCUMENT_AI_ENDPOINT=https://{resource-name}.services.ai.azure.com/providers/mistral/azure/ocr
MISTRAL_DOCUMENT_AI_KEY=your_api_key_here

# Azure OpenAI
AZURE_OPENAI_ENDPOINT=https://{resource-name}.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o-deployment
AZURE_OPENAI_API_VERSION=2024-08-01-preview
AZURE_CLIENT_ID=managed_identity_client_id  # Production only

# Application
MAX_FILE_SIZE_MB=100
MAX_CONCURRENT_UPLOADS=10
TEMP_FILE_RETENTION_HOURS=1
ALLOWED_ORIGINS=http://localhost:3000,https://agentic-ui.{azure_domain}

# Timeouts (seconds)
MISTRAL_API_TIMEOUT=120
OPENAI_API_TIMEOUT=60
PAGE_PROCESSING_TIMEOUT=180
```

**Frontend (.env.local):**
```bash
NEXT_PUBLIC_API_URL=http://localhost:8080  # Local
# NEXT_PUBLIC_API_URL=https://agentic-api.{azure_domain}  # Production
NEXT_PUBLIC_MAX_FILE_SIZE_MB=100
```

### API Contracts

#### 1. Upload Endpoint
**POST `/api/upload`**

Request:
```http
POST /api/upload HTTP/1.1
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary...

------WebKitFormBoundary...
Content-Disposition: form-data; name="file"; filename="document.pdf"
Content-Type: application/pdf

{binary PDF data}
------WebKitFormBoundary...--
```

Response (Success):
```json
{
  "upload_id": "550e8400-e29b-41d4-a716-446655440000",
  "filename": "document.pdf",
  "size_bytes": 5242880,
  "page_count": 25,
  "uploaded_at": "2026-02-01T14:30:00Z"
}
```

Response (Error):
```json
{
  "error": "file_too_large",
  "message": "File size exceeds 100MB limit",
  "max_size_mb": 100
}
```

#### 2. Translation Endpoint (SSE)
**POST `/api/translate`**

Request:
```json
{
  "upload_id": "550e8400-e29b-41d4-a716-446655440000",
  "pages": [1, 5, 10],
  "output_format": "txt"  // or "pdf"
}
```

Response (SSE stream):
```
event: progress
data: {"page": 1, "total": 3, "stage": "ocr", "status": "processing"}

event: progress
data: {"page": 1, "total": 3, "stage": "translation", "status": "processing"}

event: progress
data: {"page": 1, "total": 3, "stage": "complete", "status": "completed"}

event: progress
data: {"page": 2, "total": 3, "stage": "ocr", "status": "processing"}

...

event: complete
data: {"result_id": "result-uuid-here", "download_url": "/api/download/result-uuid-here"}
```

SSE Error Event:
```
event: error
data: {"page": 2, "error": "ocr_failed", "message": "Mistral API returned 429", "retryable": true}
```

#### 3. Download Endpoint
**GET `/api/download/{result_id}`**

Response Headers:
```http
HTTP/1.1 200 OK
Content-Type: application/octet-stream
Content-Disposition: attachment; filename="document_translated_SR.txt"
Content-Length: 12345
```

### PDF Processing Implementation Details

**Backend PDF Libraries:**
- **PyMuPDF (fitz):** Primary library for page extraction and image conversion
  - Fast performance
  - Excellent image quality control
  - No system dependencies (self-contained)
  - Supports page-to-image conversion directly

**Page Extraction Process:**
```python
import fitz  # PyMuPDF
import base64

def extract_page_as_image(pdf_path: str, page_num: int, dpi: int = 300) -> str:
    """Extract a single page as base64-encoded PNG."""
    doc = fitz.open(pdf_path)
    page = doc.load_page(page_num)  # 0-indexed
    
    # Render page to image (pixmap)
    zoom = dpi / 72  # 72 is base DPI
    mat = fitz.Matrix(zoom, zoom)
    pix = page.get_pixmap(matrix=mat, alpha=False)
    
    # Convert to PNG bytes
    img_bytes = pix.tobytes("png")
    
    # Base64 encode for Mistral API
    img_base64 = base64.b64encode(img_bytes).decode('utf-8')
    
    doc.close()
    return img_base64
```

**OCR Integration:**
- Extract page at 300 DPI (optimal for OCR accuracy vs file size)
- Format: PNG (better quality than JPEG for text)
- Base64 encode (Mistral API requirement)
- Include in Mistral API request as `data:image/png;base64,{encoded_data}`

### Frontend PDF Viewer Implementation

**Library:** react-pdf (not PDF.js directly)

**Rationale:**
- Better React/Next.js integration
- Built on PDF.js (proven rendering)
- TypeScript support
- Lazy loading built-in

**Implementation:**
```tsx
import { Document, Page, pdfjs } from 'react-pdf';
import { VariableSizeList } from 'react-window';

// Configure worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

function PDFViewer({ file, onPageSelect }) {
  const [numPages, setNumPages] = useState(null);
  const [selectedPages, setSelectedPages] = useState(new Set());

  return (
    <Document file={file} onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
      <VariableSizeList
        height={800}
        itemCount={numPages}
        itemSize={() => 900}  // Estimated page height
        width="100%"
      >
        {({ index, style }) => (
          <div style={style}>
            <Page
              pageNumber={index + 1}
              width={600}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
            <Checkbox
              checked={selectedPages.has(index + 1)}
              onChange={(e) => {
                const newSelected = new Set(selectedPages);
                if (e.target.checked) {
                  newSelected.add(index + 1);
                } else {
                  newSelected.delete(index + 1);
                }
                setSelectedPages(newSelected);
                onPageSelect(Array.from(newSelected));
              }}
            />
          </div>
        )}
      </VariableSizeList>
    </Document>
  );
}
```

**Memory Management:**
- Virtualized rendering (react-window): Only render visible pages
- Disable text layer and annotation layer for preview (faster rendering)
- Load PDF once, render pages on-demand
- Maximum 100MB file tested and verified

### Progress Tracking Implementation

**Technology:** Server-Sent Events (SSE)

**Rationale over WebSocket:**
- Simpler unidirectional communication (backend → frontend)
- Auto-reconnection built into browser EventSource API
- No need for bidirectional communication
- Better for progress updates (one-way stream)

**Backend (FastAPI):**
```python
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from typing import AsyncIterator
import asyncio

@app.post("/api/translate")
async def translate_document(request: TranslationRequest):
    async def event_stream() -> AsyncIterator[str]:
        for page_num in request.pages:
            # OCR stage
            yield f"event: progress\ndata: {json.dumps({
                'page': page_num, 
                'total': len(request.pages), 
                'stage': 'ocr', 
                'status': 'processing'
            })}\n\n"
            
            ocr_result = await ocr_agent.run(page_num)
            
            # Translation stage
            yield f"event: progress\ndata: {json.dumps({
                'page': page_num, 
                'total': len(request.pages), 
                'stage': 'translation', 
                'status': 'processing'
            })}\n\n"
            
            translation = await translation_agent.run(ocr_result)
            
            # Complete stage
            yield f"event: progress\ndata: {json.dumps({
                'page': page_num, 
                'total': len(request.pages), 
                'stage': 'complete', 
                'status': 'completed'
            })}\n\n"
        
        # Final completion
        yield f"event: complete\ndata: {json.dumps({
            'result_id': result_id, 
            'download_url': f'/api/download/{result_id}'
        })}\n\n"
    
    return StreamingResponse(event_stream(), media_type="text/event-stream")
```

**Frontend (React):**
```tsx
function useTranslationProgress(uploadId: string, pages: number[]) {
  const [progress, setProgress] = useState([]);
  const [isComplete, setIsComplete] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    const eventSource = new EventSource(
      `${API_URL}/api/translate`,
      { 
        method: 'POST',
        body: JSON.stringify({ upload_id: uploadId, pages })
      }
    );

    eventSource.addEventListener('progress', (event) => {
      const data = JSON.parse(event.data);
      setProgress(prev => [...prev, data]);
    });

    eventSource.addEventListener('complete', (event) => {
      const data = JSON.parse(event.data);
      setDownloadUrl(data.download_url);
      setIsComplete(true);
      eventSource.close();
    });

    eventSource.addEventListener('error', (event) => {
      console.error('SSE error:', event);
      eventSource.close();
    });

    return () => eventSource.close();
  }, [uploadId, pages]);

  return { progress, isComplete, downloadUrl };
}
```

### API Rate Limits and Quota Management

#### Mistral Document AI API
- **Rate Limits:** Check specific deployment limits (typically 60 requests/minute)
- **Timeout:** 120 seconds per request
- **Retry Strategy:**
  - Retry on 429 (Rate Limit) with exponential backoff
  - Max 3 retries
  - Initial delay: 2 seconds, multiply by 2 each retry
  - Jitter: ±20% randomization to avoid thundering herd

#### Azure OpenAI GPT-4o
- **Rate Limits:** Based on deployment TPM (Tokens Per Minute) and RPM (Requests Per Minute)
- **Timeout:** 60 seconds per request
- **Retry Strategy:**
  - Retry on 429 with `retry-after` header
  - Max 3 retries
  - Exponential backoff: 1s, 2s, 4s
- **Token Management:**
  - Estimate tokens before request (1 page ≈ 1500-2500 tokens)
  - Monitor token usage via response `usage` field
  - Alert if approaching quota limits

#### Application-Level Rate Limiting
- **Per IP/Session:** Max 3 concurrent processing jobs
- **Global:** Max 10 concurrent processing jobs (based on container capacity)
- **Implementation:** In-memory counter with TTL
- **Response:** HTTP 429 with `Retry-After` header when limit exceeded

### Error Handling and Retry Strategy

**Error Categories:**

1. **Upload Errors**
   - Invalid file format → HTTP 400, message: "Only PDF files supported"
   - File too large → HTTP 413, message: "File exceeds 100MB limit"
   - Corrupted PDF → HTTP 422, message: "PDF file is corrupted or invalid"
   - Storage full → HTTP 507, message: "Server storage temporarily full, try again later"

2. **OCR Errors**
   - Mistral API timeout → Retry 3x, then fail with "OCR service timeout"
   - Mistral API 401 → Fail immediately, log "Invalid API key"
   - Mistral API 429 → Retry with backoff, fail after 3 attempts
   - Network error → Retry 3x with exponential backoff
   - Invalid response → Skip page, continue with others, report in final results

3. **Translation Errors**
   - OpenAI API timeout → Retry 3x, then fail
   - OpenAI API 429 → Retry with `retry-after` header
   - Content filter error → Log warning, return partial translation with notice
   - Invalid response → Retry 1x, then use fallback (original text)

4. **Download Errors**
   - File generation failed → HTTP 500, message with retry option
   - Result not found → HTTP 404, message: "Translation result expired or not found"

**Retry Logic Implementation:**
```python
import asyncio
from tenacity import (
    retry,
    stop_after_attempt,
    wait_exponential,
    retry_if_exception_type,
    before_sleep_log
)

@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    retry=retry_if_exception_type((TimeoutError, HTTPError)),
    before_sleep=before_sleep_log(logger, logging.WARNING)
)
async def call_mistral_api_with_retry(page_data):
    # Implementation here
    pass
```

**User-Facing Error Messages:**
- Always provide actionable guidance
- Include error ID for support tracking
- Distinguish between retryable and non-retryable errors
- Examples:
  - ❌ "Error occurred" → ✅ "OCR failed for page 5. You can retry or skip this page."
  - ❌ "500 error" → ✅ "Translation service temporarily unavailable. Try again in a few minutes."

---

## Non-Functional Requirements

### Performance
- **Upload Time:** < 5 seconds for 100MB file
- **OCR Processing:** < 20 seconds per page average
- **Translation:** < 10 seconds per page average
- **Total Processing:** < 30 seconds per page end-to-end
- **Download Generation:** < 5 seconds regardless of document size

### Scalability
- **Concurrent Users:** Support 10 simultaneous users (MVP)
- **File Handling:** Single file per user session
- **Queue Management:** FIFO processing queue if concurrent requests exceed capacity

### Reliability
- **Uptime:** 95% availability for MVP
- **Error Recovery:** Graceful degradation with user-friendly error messages
- **Timeout Handling:** 5-minute maximum per processing job

### Security
- **Input Validation:** Strict PDF format and size validation
- **File Type Verification:** 
  - Check MIME type from Content-Type header
  - Verify PDF magic bytes (`%PDF-1.` at file start)
  - Reject files with mismatched extension and signature
- **Resource Limits:** Enforce 100MB max file size
- **Cleanup:** Automatic deletion of uploaded files after 1 hour
- **No Persistence:** No long-term storage of user documents
- **API Key Security:**
  - Store Mistral API key in Azure Key Vault (production)
  - Environment variables for local development only
  - Never log API keys
  - Rotate keys quarterly
- **Authentication:**
  - Azure Managed Identity for Azure OpenAI (production)
  - API key authentication for Mistral Document AI
- **CORS Configuration:**
  - Allow origins: Frontend URL only
  - Allowed methods: POST, GET
  - Allowed headers: Content-Type, Authorization
  - Credentials: false
- **Rate Limiting:**
  - Per-IP: 10 requests/minute for upload
  - Per-IP: 3 concurrent processing jobs
  - Global: 10 concurrent processing jobs
- **Content Security:**
  - No execution of PDF embedded scripts
  - Sandboxed PDF rendering in frontend
  - Server-side: Read-only PDF processing
- **Data Privacy:**
  - No logging of document content
  - Log only metadata (file size, page count, processing time)
  - GDPR compliance: Auto-delete after processing
- **Virus Scanning:**
  - Optional: Integrate with Azure Defender for Storage (post-MVP)
  - MVP: Rely on file signature validation only

### Usability
- **Response Time:** UI feedback within 200ms of user actions
- **Error Messages:** Clear, actionable error messages in user-friendly language
- **Loading States:** Visual feedback during all processing operations
- **Accessibility:** WCAG 2.1 Level AA compliance for core features

---

## Success Metrics

### Primary Metrics

#### 1. Translation Accuracy
- **Measurement:** Human evaluation score (1-5 scale) for horology term accuracy
- **Target:** Average score ≥ 4.0 for domain-specific terms
- **Method:** Sample 50 translated horology terms, review by domain expert

#### 2. Processing Time per Page
- **Measurement:** Average time from page submission to translation completion
- **Target:** < 30 seconds per page (95th percentile)
- **Method:** Backend logging of processing timestamps

#### 3. User Satisfaction
- **Measurement:** Post-translation survey rating (1-5 scale)
- **Target:** Average satisfaction ≥ 4.0
- **Method:** Optional feedback form after download

### Secondary Metrics

#### 4. Completion Rate
- **Measurement:** Percentage of uploads that result in successful downloads
- **Target:** ≥ 90% completion rate
- **Method:** Analytics tracking upload → download funnel

#### 5. Error Rate
- **Measurement:** Percentage of processing jobs that fail
- **Target:** < 5% error rate
- **Method:** Backend error logging and monitoring

#### 6. Page Selection Usage
- **Measurement:** Distribution of selection methods (all/range/individual)
- **Purpose:** Understand user behavior for future optimization
- **Method:** Analytics tracking of selection type

---

## Acceptance Criteria

### Must-Have Acceptance Criteria

#### AC1: PDF Upload and Validation
- [ ] User can upload PDF file via drag-and-drop or file selector
- [ ] System accepts PDF files up to 100MB
- [ ] System rejects non-PDF files with clear error message
- [ ] System rejects files > 100MB with file size error
- [ ] File name and size displayed after successful upload

#### AC2: PDF Preview
- [ ] Uploaded PDF renders in browser preview
- [ ] All pages are scrollable and viewable
- [ ] Page numbers are clearly displayed
- [ ] Zoom controls function correctly
- [ ] Preview loads within 3 seconds for 100MB file

#### AC3: Page Selection
- [ ] "All pages" option selects entire document
- [ ] Range input accepts valid start-end format (e.g., 1-5)
- [ ] Individual pages input accepts comma-separated list (e.g., 1, 4, 10)
- [ ] Invalid selections show validation errors
- [ ] Selected page count is displayed before processing
- [ ] Visual indication of selected pages in preview

#### AC4: OCR Processing
- [ ] Selected pages processed through Mistral Document AI
- [ ] Text extracted from native PDF pages
- [ ] Text extracted from scanned/image PDF pages
- [ ] OCR progress displayed for each page
- [ ] OCR errors handled gracefully with error message

#### AC5: Translation
- [ ] Extracted text translated from English to Serbo-Croatian
- [ ] Horology-specific terms translated accurately (90% accuracy on test set)
- [ ] Text structure preserved (paragraphs, line breaks)
- [ ] Translation progress displayed for each page
- [ ] Translation errors handled gracefully

#### AC6: Side-by-Side Display
- [ ] Original and translated text displayed simultaneously
- [ ] Page numbers match between original and translation
- [ ] Layout is readable on desktop screens (≥1280px width)
- [ ] Layout adapts for tablet/mobile screens

#### AC7: Progress Tracking
- [ ] Overall progress bar updates in real-time
- [ ] Current page being processed is displayed
- [ ] Current operation (OCR/Translation) is indicated
- [ ] Processing completes within 30 seconds per page (average)

#### AC8: Download
- [ ] Download button enabled after successful translation
- [ ] Downloaded file contains all translated pages
- [ ] Filename follows naming convention: `{original}_translated_SR.{ext}`
- [ ] File encoding supports Serbo-Croatian characters (UTF-8)
- [ ] Downloaded file is readable and properly formatted

### Should-Have Acceptance Criteria

#### AC9: Error Handling
- [ ] Network errors display user-friendly messages
- [ ] OCR failures provide retry option
- [ ] Translation failures provide retry option
- [ ] File upload failures show clear recovery steps

#### AC10: Performance
- [ ] Page load time < 2 seconds
- [ ] Upload feedback within 1 second
- [ ] Processing starts within 2 seconds of submission
- [ ] No UI freezing during processing

---

## User Stories

### Epic 1: Document Upload and Preview

**US1.1:** As a user, I want to upload a PDF document by dragging and dropping it into the browser, so that I can quickly start the translation process.

**US1.2:** As a user, I want to see a preview of my uploaded PDF, so that I can verify I uploaded the correct document.

**US1.3:** As a user, I want to see clear error messages if my file is too large or not a PDF, so that I understand what went wrong and how to fix it.

### Epic 2: Page Selection

**US2.1:** As a user, I want to translate all pages with a single click, so that I don't have to manually select each page for complete documents.

**US2.2:** As a user, I want to specify a page range (e.g., 5-10), so that I can translate only the relevant sections of large documents.

**US2.3:** As a user, I want to select individual non-contiguous pages (e.g., 1, 5, 9), so that I can translate only specific pages that interest me.

**US2.4:** As a user, I want to see which pages I've selected highlighted in the preview, so that I can verify my selection before processing.

### Epic 3: Translation Processing

**US3.1:** As a horology enthusiast, I want the translator to understand watch-specific terminology, so that my translations are technically accurate.

**US3.2:** As a user, I want to see real-time progress of OCR and translation, so that I know the system is working and how long to wait.

**US3.3:** As a user, I want clear error messages if OCR or translation fails, so that I understand what went wrong.

### Epic 4: Review and Download

**US4.1:** As a user, I want to see original and translated text side-by-side, so that I can verify translation accuracy before downloading.

**US4.2:** As a user, I want to download my translated document in a single click, so that I can use it in other applications.

**US4.3:** As a researcher, I want the downloaded file to preserve formatting and structure, so that I can maintain document readability.

---

## Timeline and Phases

### Phase 1: Foundation (Weeks 1-2)
**Goal:** Set up infrastructure and basic document upload

**Deliverables:**
- Environment setup (local and Azure)
  - Mistral Document AI API key procurement
  - Azure OpenAI deployment validation
  - Environment variable templates created
- Project setup on agentic-shell-python template
- Backend: PDF upload endpoint (FastAPI with file validation)
- Backend: Temp file storage implementation
- Frontend: PDF upload UI component (react-dropzone)
- Frontend: File validation logic (client-side)
- Frontend: PDF preview component with react-pdf
- Testing: Unit tests for file upload validation

**Success Criteria:**
- User can upload PDF ≤ 100MB via drag-and-drop
- File validation rejects invalid files with clear messages
- PDF preview renders correctly (tested with 10-page and 100-page PDFs)
- Temp files stored in `/tmp/uploads/{session_id}/`
- Environment variables documented and loaded correctly

**Technical Milestones:**
- [ ] Mistral API accessible (test with curl)
- [ ] Azure OpenAI deployment tested with simple chat
- [ ] PyMuPDF successfully extracts pages from sample PDFs
- [ ] react-pdf renders 100MB PDF without browser freeze
- [ ] File upload API handles multipart/form-data correctly

---

### Phase 2: Page Selection (Week 3)
**Goal:** Implement page selection interface

**Deliverables:**
- Frontend: Page selection UI (all/range/individual)
- Frontend: Input validation for page ranges and individual pages
- Frontend: Visual highlighting of selected pages in preview
- Frontend: State management for page selection (React useState/useReducer)
- Backend: API contract for receiving page selection data
- Testing: Unit tests for page selection logic

**Success Criteria:**
- All three selection methods function correctly
- Invalid inputs show immediate validation errors
- Selected pages are highlighted in preview
- Page selection state persists during interaction
- Backend correctly receives and validates page arrays

**Technical Milestones:**
- [ ] Checkbox selection works for individual pages
- [ ] Range input (e.g., "1-10") parses correctly
- [ ] Comma-separated input (e.g., "1, 5, 10") parses correctly
- [ ] "Select All" button works
- [ ] Visual feedback matches selection state

---

### Phase 3: OCR Integration (Week 4)
**Goal:** Integrate Mistral Document AI for text extraction

**Deliverables:**
- LangChain OCR Agent implementation
- OCR tool: `ocr_document_page` (Mistral API wrapper)
- Tool: `extract_pdf_page_image` (PyMuPDF wrapper, 300 DPI PNG)
- Base64 encoding implementation
- Error handling for OCR failures
- Retry logic with exponential backoff
- Basic progress tracking (SSE stub)
- Testing: Unit tests for OCR agent (mocked API)
- Testing: Integration test with real Mistral API

**Success Criteria:**
- Text extracted from native PDFs (≥95% accuracy)
- Text extracted from scanned PDFs (≥90% accuracy)
- OCR failures handled gracefully with retries
- Retry logic respects 429 rate limits
- Progress events emitted (SSE)
- OCR response time <20 seconds per page (average)

**Technical Milestones:**
- [ ] Page-to-image conversion produces 300 DPI PNGs
- [ ] Base64 encoding works correctly
- [ ] Mistral API request/response cycle successful
- [ ] Retry logic tested with mocked 429 responses
- [ ] Error messages are actionable

**Reference:** `.github/skills/mistral-document-ai/SKILL.md`

---

### Phase 4: Translation Integration (Week 5)
**Goal:** Implement Azure OpenAI GPT-4o translation

**Deliverables:**
- LangChain Translation Agent implementation
- Translation tool: `translate_text` (Azure OpenAI wrapper)
- Horology-specific system prompt (with domain terminology)
- Domain term glossary (100+ terms in prompt context)
- Translation error handling and retry logic
- Token usage tracking and logging
- Progress tracking for translation stage (SSE)
- Testing: Unit tests for translation agent (mocked API)
- Testing: Integration test with real Azure OpenAI

**Success Criteria:**
- English text translated to Serbo-Croatian (Latin script)
- Horology terms translated accurately (≥90% on test set of 50 terms)
- Text structure preserved (paragraphs, lists, formatting)
- Translation failures handled gracefully with retries
- Progress updates sent to frontend via SSE
- Translation response time <10 seconds per page (average)

**Technical Milestones:**
- [ ] System prompt includes horology term examples
- [ ] GPT-4o uses Latin script consistently
- [ ] Token estimation working (avg tokens per page)
- [ ] Retry logic handles OpenAI rate limits
- [ ] Translation accuracy validated by expert review (sample set)

---

### Phase 5: Orchestrator and Full Integration (Week 6)
**Goal:** Complete LangChain Orchestrator Agent and end-to-end workflow

**Deliverables:**
- LangChain Orchestrator Agent implementation
- Workflow coordination logic (sequential page processing)
- State management between OCR and Translation agents
- Complete SSE implementation (real-time progress)
- SSE connection management (reconnection, keep-alive)
- Error aggregation and reporting
- Partial success handling (some pages fail, others succeed)
- Testing: Integration tests for full workflow
- Testing: SSE connection stability tests

**Success Criteria:**
- Orchestrator coordinates OCR → Translation for all selected pages
- Progress bar updates in real-time (0-100%)
- Current page and operation displayed in UI
- SSE connection stable for 100-page processing job
- Reconnection works if connection drops
- Partial failures reported clearly to user
- End-to-end processing time <30 seconds per page (average)

**Technical Milestones:**
- [ ] Orchestrator iterates through pages sequentially
- [ ] OCR Agent and Translation Agent invoked correctly
- [ ] SSE events emitted for each stage (OCR, Translation, Complete)
- [ ] Keep-alive pings prevent timeout
- [ ] Error events include retry options
- [ ] Frontend EventSource handles all event types

---

### Phase 6: UI Completion and Download (Week 7)
**Goal:** Complete side-by-side display and download functionality

**Deliverables:**
- Frontend: Side-by-side comparison component
- Frontend: Synchronized scrolling (original vs translated)
- Frontend: Responsive layout (desktop, tablet, mobile)
- Backend: Download generation API endpoint
- Backend: Text file generation (UTF-8 with BOM)
- Backend: File cleanup after download
- Frontend: Download button and progress indication
- Testing: E2E tests for complete workflow
- Testing: Cross-browser compatibility tests

**Success Criteria:**
- Original and translated text displayed side-by-side
- Page numbers match between columns
- Scrolling synchronized between columns
- Layout responsive (stacked on mobile)
- Download button enabled after completion
- Downloaded file properly formatted (.txt, UTF-8)
- Filename convention followed: `{original}_translated_SR.txt`
- Temp files cleaned up after download
- All acceptance criteria met

**Technical Milestones:**
- [ ] Side-by-side component renders correctly
- [ ] Scroll event handlers synchronized
- [ ] Mobile layout stacks vertically
- [ ] Download API streams file response
- [ ] UTF-8 encoding supports Serbo-Croatian characters
- [ ] Cleanup task deletes temp files
- [ ] Cross-browser testing passed (Chrome, Firefox, Safari, Edge)

---

### Phase 7: Beta Testing and Launch (Week 8)
**Goal:** User testing, bug fixes, and production deployment

**Deliverables:**
- Beta testing with 5-10 horology enthusiasts
- Translation accuracy review by horology expert
- Bug fixes based on feedback
- Performance tuning and optimization
- Production deployment to Azure Container Apps
- Monitoring dashboards configured (Application Insights)
- Alerting rules configured
- User documentation (README, user guide)
- Technical documentation updates

**Success Criteria:**
- Beta testers successfully translate documents (≥90% success rate)
- Average satisfaction score ≥4.0 from beta testers
- Translation accuracy score ≥4.0 from expert review
- Processing time <30 seconds/page (95th percentile)
- Error rate <5% in production
- All critical and high-severity bugs resolved
- Successful Azure deployment
- Monitoring alerts tested and active

**Technical Milestones:**
- [ ] 5+ beta testers recruited from horology communities
- [ ] Expert review completed (50-100 term validation)
- [ ] Performance benchmarks met in production
- [ ] Application Insights dashboards created
- [ ] Alerting rules tested (manually trigger alerts)
- [ ] User guide published
- [ ] Technical documentation complete

---

## Technical Dependencies and System Requirements

### Backend Python Dependencies

**Core Framework:**
```toml
[project]
dependencies = [
    "fastapi>=0.110.0",
    "uvicorn[standard]>=0.27.0",
    "python-multipart>=0.0.9",  # File upload support
    "sse-starlette>=2.0.0",      # Server-Sent Events
]
```

**LangChain and AI:**
```toml
dependencies = [
    "langchain>=0.1.0",
    "langchain-openai>=0.0.5",
    "langchain-core>=0.1.0",
    "azure-identity>=1.15.0",
    "openai>=1.12.0",
]
```

**PDF Processing:**
```toml
dependencies = [
    "pymupdf>=1.23.0",  # PyMuPDF for PDF manipulation
]
```

**HTTP and Utilities:**
```toml
dependencies = [
    "requests>=2.31.0",
    "aiohttp>=3.9.0",   # Async HTTP for API calls
    "tenacity>=8.2.0",  # Retry logic
    "pydantic>=2.6.0",  # Data validation
    "python-dotenv>=1.0.0",
]
```

**System Dependencies:**
- **None required** (PyMuPDF is self-contained, no poppler needed)

### Frontend Dependencies

**Core Framework:**
```json
{
  "dependencies": {
    "next": "^15.1.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "typescript": "^5.3.0"
  }
}
```

**PDF Rendering:**
```json
{
  "dependencies": {
    "react-pdf": "^7.7.0",
    "pdfjs-dist": "^3.11.0"
  }
}
```

**UI Components:**
```json
{
  "dependencies": {
    "react-dropzone": "^14.2.0",
    "react-window": "^1.8.10",
    "eventsource-parser": "^1.1.1"
  }
}
```

**Styling:**
```json
{
  "dependencies": {
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  }
}
```

### Azure Infrastructure Requirements

**Required Resources:**
- Azure Container Apps Environment
- Azure OpenAI Service (GPT-4o deployment)
- Azure AI Foundry Project
- Mistral Document AI deployment (on AI Foundry)
- Application Insights
- Log Analytics Workspace

**Optional Resources (Post-MVP):**
- Azure Key Vault (for API key storage)
- Azure Storage Account (if moving away from temp filesystem)
- Azure Front Door (CDN and WAF)

### Development Environment Setup

**Local Development Prerequisites:**
- Python 3.11 or higher
- Node.js 20 or higher
- .NET 8 SDK (for Aspire orchestration)
- Azure CLI (`az`)
- Docker Desktop (optional, for container testing)

**IDE Recommendations:**
- VS Code with extensions:
  - Python
  - Pylance
  - ESLint
  - Prettier
  - Azure Account
  - GitHub Copilot

**Environment Files:**

`.env` (backend):
```bash
MISTRAL_DOCUMENT_AI_ENDPOINT=https://...
MISTRAL_DOCUMENT_AI_KEY=...
AZURE_OPENAI_ENDPOINT=https://...
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o
AZURE_OPENAI_API_VERSION=2024-08-01-preview
```

`.env.local` (frontend):
```bash
NEXT_PUBLIC_API_URL=http://localhost:8080
```

---

## Testing Requirements

### Unit Testing

**Backend (pytest):**
- **File Upload Validation:**
  - Test valid PDF upload
  - Test file size limit enforcement
  - Test invalid file type rejection
  - Test corrupted PDF handling
  - Test MIME type verification
  
- **PDF Processing:**
  - Test page extraction (1st, middle, last pages)
  - Test page-to-image conversion
  - Test base64 encoding
  - Test multi-page PDF handling
  
- **OCR Agent:**
  - Mock Mistral API responses
  - Test successful OCR extraction
  - Test API error handling
  - Test retry logic
  - Test timeout handling
  
- **Translation Agent:**
  - Mock Azure OpenAI responses
  - Test translation with horology terms
  - Test text structure preservation
  - Test error handling
  - Test retry logic
  
- **Orchestrator Agent:**
  - Test sequential page processing
  - Test progress event emission
  - Test error aggregation
  - Test partial failure handling

**Frontend (Vitest/Jest):**
- **Upload Component:**
  - Test file selection
  - Test drag-and-drop
  - Test file validation (client-side)
  - Test progress indicator
  
- **PDF Viewer:**
  - Test PDF loading
  - Test page rendering
  - Test page selection (all/range/individual)
  - Test lazy loading
  
- **Progress Tracking:**
  - Test SSE connection
  - Test progress updates
  - Test completion handling
  - Test error handling
  - Test reconnection

**Target Coverage:** 80% minimum for critical paths

### Integration Testing

**API Integration Tests:**
- **Upload → Processing → Download Flow:**
  - End-to-end happy path
  - Test with 1-page PDF
  - Test with 10-page PDF
  - Test with 100MB PDF
  
- **Page Selection Scenarios:**
  - All pages
  - Page range (5-10)
  - Non-contiguous pages (1, 5, 10)
  - Single page
  
- **Error Scenarios:**
  - Mistral API failure (mock 500 response)
  - OpenAI API rate limit (mock 429)
  - Network timeout
  - Partial page failures

**External API Integration:**
- **Mistral Document AI:**
  - Test with real API using sample PDFs
  - Verify OCR accuracy (≥95% for printed text)
  - Test with scanned PDFs
  - Measure response times
  
- **Azure OpenAI:**
  - Test with real deployment
  - Verify horology term translations
  - Measure token usage
  - Test rate limiting behavior

### Performance Testing

**Load Testing (Apache JMeter or Locust):**
- **Concurrent Users:**
  - Simulate 10 concurrent users uploading PDFs
  - Monitor response times, error rates
  - Verify rate limiting kicks in correctly
  
- **File Size Testing:**
  - Test 1MB, 10MB, 50MB, 100MB PDFs
  - Verify upload times < 5 seconds
  - Monitor memory usage on backend
  
- **Processing Time:**
  - Measure OCR time per page (target: < 20s)
  - Measure translation time per page (target: < 10s)
  - End-to-end time per page (target: < 30s)

**Stress Testing:**
- Test with 20 concurrent uploads (2x capacity)
- Verify graceful degradation (503 responses)
- Monitor container resource usage

### User Acceptance Testing (UAT)

**Test Cases:**
1. **Horology Expert Review:**
   - Provide 10 sample horology PDFs
   - Experts rate translation accuracy (1-5 scale)
   - Target: ≥4.0 average for domain terms
   - Collect term glossary feedback
   
2. **Workflow Testing:**
   - 5-10 beta testers complete full workflow
   - Upload → Select pages → Translate → Download
   - Measure time to complete
   - Collect UX feedback
   
3. **Error Recovery:**
   - Deliberately trigger errors (invalid files, API failures)
   - Verify error messages are clear and actionable
   - Test retry mechanisms

**Test Data Requirements:**
- **Sample PDFs:**
  - 5 native PDF documents (various lengths: 5, 10, 25, 50, 100 pages)
  - 3 scanned PDF documents (low, medium, high quality scans)
  - 2 horology-specific PDFs with technical terminology
  - 1 corrupted PDF (for error testing)
  - 1 100MB PDF (stress testing)
  
- **Terminology Validation Set:**
  - 100 English horology terms with expected Serbo-Croatian translations
  - Use for automated translation accuracy checks

### Testing Tools

**Backend:**
- **pytest:** Unit and integration testing
- **pytest-asyncio:** Async test support
- **pytest-mock:** Mocking external APIs
- **coverage.py:** Code coverage reporting
- **locust:** Load testing

**Frontend:**
- **Vitest:** Unit testing (faster than Jest for Vite/Next.js)
- **React Testing Library:** Component testing
- **Playwright:** E2E testing
- **MSW (Mock Service Worker):** API mocking

**CI/CD:**
- **GitHub Actions:** Run tests on every PR
- **Pre-commit hooks:** Linting, type checking
- **Coverage gates:** Fail if coverage < 80%

### Testing Schedule

**Phase 1 (Week 1-2):**
- Set up testing infrastructure
- Write unit tests for file validation
- Write unit tests for PDF processing

**Phase 2 (Week 3-4):**
- Integration tests for OCR agent
- Integration tests for translation agent
- Mock external API responses

**Phase 3 (Week 5-6):**
- End-to-end integration tests
- Frontend component tests
- Real API integration tests (with test account)

**Phase 4 (Week 7):**
- Performance and load testing
- UAT with beta testers
- Bug fixes based on test results

**Phase 5 (Week 8):**
- Final regression testing
- Production smoke tests
- Monitoring and alerting validation

---

## Risks and Mitigation

### Technical Risks

#### Risk 1: Mistral Document AI API Reliability
**Impact:** High  
**Probability:** Medium  
**Description:** Mistral API may experience downtime, rate limiting, or degraded performance affecting OCR capability.  
**Mitigation:**
- Implement comprehensive retry logic with exponential backoff
- Set realistic timeout values (120 seconds per request)
- Monitor API status and latency via Application Insights
- Provide clear error messages with retry options to users
- **Contingency:** Consider fallback OCR service (e.g., Azure Document Intelligence) for critical failures
- Track API SLA and response times in production

#### Risk 2: Large File Processing Performance
**Impact:** High  
**Probability:** Medium  
**Description:** 100MB PDFs may cause memory issues, slow processing, or timeouts.  
**Mitigation:**
- Conservative file size limit (100MB enforced strictly)
- Page-by-page processing (not entire document at once)
- Use PyMuPDF streaming where possible
- Implement per-page timeout (180 seconds)
- Monitor container memory usage (alert at 80%)
- **Testing:** Performance test with 50MB, 75MB, 100MB PDFs before launch
- **Scaling:** Configure Container Apps to scale up memory if needed (1GB → 2GB)

#### Risk 3: Translation Quality for Domain Terms
**Impact:** High  
**Probability:** Medium  
**Description:** GPT-4o may not accurately translate specialized horology terminology without proper prompts.  
**Mitigation:**
- Develop comprehensive horology term glossary (100+ terms)
- Use few-shot prompting with examples in system prompt
- Test with domain experts during UAT
- Iterate on system prompts based on feedback
- Provide side-by-side view for user verification
- **Long-term:** Build domain-specific fine-tuned model or use RAG with terminology database

#### Risk 4: Concurrent Processing Resource Exhaustion
**Impact:** High  
**Probability:** Medium  
**Description:** Multiple users processing large PDFs simultaneously may exhaust container resources or API quotas.  
**Mitigation:**
- Implement application-level rate limiting (max 10 concurrent jobs)
- Per-user/IP limits (3 concurrent jobs)
- Monitor Azure OpenAI quota usage (set alerts at 80%)
- Container Apps auto-scaling (up to 10 replicas)
- Return HTTP 503 with retry-after when capacity reached
- **Monitoring:** Real-time dashboard for concurrent job count

#### Risk 5: SSE Connection Stability
**Impact:** Medium  
**Probability:** Medium  
**Description:** SSE connections may drop during long processing jobs, causing frontend to lose progress updates.  
**Mitigation:**
- Implement automatic reconnection in frontend EventSource
- Include job ID in SSE connection for resuming progress
- Keep-alive pings every 30 seconds to prevent timeout
- Fallback to polling if SSE fails repeatedly
- Persist job state on backend (in-memory cache with TTL)
- **Testing:** Test with intentional connection drops

#### Risk 6: PDF Rendering Frontend Performance
**Impact:** Medium  
**Probability:** Low  
**Description:** Large PDFs (100MB, 100+ pages) may cause browser memory issues or slow rendering.  
**Mitigation:**
- Use react-window for virtualized rendering (only render visible pages)
- Disable text layer and annotation layer in preview
- Lazy load pages on-demand
- Client-side validation before upload (warn on >50MB)
- **Testing:** Test with 100-page PDFs in various browsers
- **Fallback:** Simple file upload without preview for very large files

#### Risk 7: Mistral API Cost Overrun
**Impact:** Medium  
**Probability:** Medium  
**Description:** High usage may lead to unexpected API costs for Mistral Document AI.  
**Mitigation:**
- Track API call count and costs via Azure Cost Management
- Set budget alerts (monthly threshold)
- Implement per-user daily limits (e.g., 100 pages/day)
- Consider pricing tier optimization
- **Monitoring:** Daily cost review during initial launch period

#### Risk 8: File Storage Disk Space Exhaustion
**Impact:** Medium  
**Probability:** Low  
**Description:** Temp file storage on container filesystem may fill up with abandoned uploads.  
**Mitigation:**
- Background cleanup task runs every 10 minutes
- Delete files older than 1 hour automatically
- Monitor `/tmp` disk usage (alert at 80%)
- Reject uploads when disk usage >90% (HTTP 507)
- **Container Configuration:** Allocate adequate ephemeral storage (10GB)

#### Risk 9: Azure OpenAI Rate Limiting
**Impact:** High  
**Probability:** Low  
**Description:** Exceeding TPM/RPM quotas causes translation failures.  
**Mitigation:**
- Request adequate quota from Azure (10K TPM minimum)
- Implement token estimation before API calls
- Respect retry-after headers on 429 responses
- Monitor token usage in Application Insights
- **Alerting:** Alert when usage >80% of quota
- **Fallback:** Queue requests when at capacity (post-MVP)

#### Risk 10: Browser Compatibility Issues
**Impact:** Low  
**Probability:** Low  
**Description:** PDF rendering or SSE may not work in older browsers.  
**Mitigation:**
- Support only modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- Display browser compatibility warning for unsupported versions
- Feature detection for SSE support (fallback to polling)
- Test across major browsers during development

### Business Risks

#### Risk 11: Low User Adoption
**Impact:** Medium  
**Probability:** Low  
**Mitigation:**
- Target specific horology communities (forums, Reddit, Facebook groups) before launch
- Provide free MVP access (no usage limits initially)
- Gather user feedback early (alpha/beta programs)
- Share success stories and examples
- Create tutorial video demonstrating workflow

#### Risk 12: API Dependency Lock-in
**Impact:** Low  
**Probability:** Medium  
**Description:** Heavy reliance on Mistral Document AI creates vendor lock-in risk.  
**Mitigation:**
- Abstract OCR logic behind agent tool interface
- Design for swappable OCR providers
- **Long-term:** Evaluate alternative OCR services (Azure Document Intelligence, Google Cloud Vision)
- Keep integration loosely coupled via LangChain tools

---

## Open Questions

### Technical Decisions

1. **Output Format Priority:** Should we prioritize plain text (.txt) or PDF output for MVP? Or offer both?
   - **Recommendation:** Start with plain text (.txt) for simplicity
   - **Text format:** UTF-8 with BOM, preserve paragraph structure
   - **Post-MVP:** Add PDF generation with ReportLab
   - **Decision needed by:** Week 1

2. **Cyrillic vs Latin Script:** Should Serbo-Croatian translation use Cyrillic or Latin alphabet?
   - **Recommendation:** Default to Latin script (more common in modern usage)
   - **Prompt specification:** Explicitly instruct GPT-4o to use Latin script
   - **Post-MVP:** Add script selection toggle (Latin/Cyrillic)
   - **Decision needed by:** Week 1

3. **Term Glossary Source:** Where should we source the horology term translations for the prompt?
   - **Recommendation:** Collaborate with a Serbian horology expert to compile initial glossary
   - **Target:** 100-150 key terms with verified translations
   - **Format:** JSON file for easy prompt integration
   - **Sources:** Watch manufacturer manuals, Serbian horology forums, academic papers
   - **Decision needed by:** Week 2

4. **Processing Queue Implementation:** How should we handle concurrent users exceeding system capacity?
   - **Current:** Simple counter-based rejection (HTTP 503)
   - **Alternative:** Implement job queue with position tracking
   - **Recommendation:** Start with rejection, add queue post-MVP if needed
   - **Decision needed by:** Week 3

5. **Session Management:** How long should we retain uploaded files and results?
   - **Current Recommendation:** 1-hour timeout or immediate cleanup after download
   - **Alternative:** Extend to 24 hours with session tokens for retrieval
   - **Decision:** Keep 1-hour for MVP (simpler, more secure)
   - **Decision needed by:** Week 2

6. **SSE vs WebSocket:** Confirm SSE is sufficient for progress tracking?
   - **Recommendation:** SSE is sufficient (unidirectional, simpler)
   - **Validation:** Test with long-running jobs (100-page PDFs)
   - **Fallback:** Implement polling as backup
   - **Decision needed by:** Week 3

7. **Container Resource Allocation:** Initial CPU/memory configuration?
   - **Recommendation:**
     - CPU: 1.0 vCPU per replica (up from 0.5)
     - Memory: 2.0 GB per replica (up from 1.0 GB)
     - Reason: PDF processing is memory-intensive
   - **Testing:** Validate with 100MB PDF processing
   - **Decision needed by:** Week 4

8. **Error Handling Strategy:** Should partial failures allow partial downloads?
   - **Scenario:** If pages 1-5 succeed but page 6 fails, offer download of pages 1-5?
   - **Recommendation:** Yes, allow partial downloads with clear indication of failed pages
   - **UI:** Show "5 of 6 pages translated successfully. Page 6 failed (OCR timeout)."
   - **Decision needed by:** Week 5

9. **Monitoring and Alerting Thresholds:** What metrics should trigger alerts?
   - **Recommendations:**
     - API error rate >5% (5 minutes sustained)
     - Average processing time >45 seconds/page
     - Memory usage >85%
     - Disk usage >80%
     - Azure OpenAI quota usage >80%
     - API costs >$X per day (TBD based on budget)
   - **Decision needed by:** Week 6

10. **Local Development Strategy:** How to handle external API dependencies locally?
    - **Current:** Use real APIs with separate dev deployments
    - **Alternative:** Mock APIs for offline development
    - **Recommendation:** Hybrid approach
      - Real APIs for integration testing
      - Mock APIs for unit tests and CI/CD
      - Environment flag to toggle (ENABLE_API_MOCKS=true/false)
    - **Decision needed by:** Week 1

### Business Decisions

11. **User Limits:** Should we impose per-user daily limits?
    - **Recommendation:** Not for MVP (no auth, hard to track)
    - **Alternative:** Per-IP daily limits (100 pages/day)
    - **Decision needed by:** Week 7

12. **Analytics Tracking:** What user behavior should we track?
    - **Recommendations:**
      - File size distribution
      - Page count distribution
      - Page selection methods (all/range/individual)
      - Processing success/failure rates
      - Average processing time per page
      - Browser/device types
      - Error categories distribution
    - **Privacy:** No document content tracking, only metadata
    - **Decision needed by:** Week 5

13. **Beta Tester Recruitment:** How to recruit 5-10 horology enthusiasts?
    - **Channels:**
      - r/Watches subreddit
      - Horology Facebook groups (Serbian/Balkan focused)
      - WatchUSeek forum
      - Local Serbian watch collector clubs
    - **Incentive:** Free lifetime access, acknowledgment in docs
    - **Decision needed by:** Week 6

---

## Technical Validation Checklist

**Pre-Development (Week 1):**
- [ ] Mistral Document AI endpoint accessible and API key validated
- [ ] Azure OpenAI GPT-4o deployment created and tested
- [ ] Environment variables documented and templates created
- [ ] LangChain agent architecture design reviewed and approved
- [ ] PyMuPDF tested with sample PDFs (page extraction, image conversion)
- [ ] react-pdf tested with 100MB PDF in browser
- [ ] SSE implementation prototyped (backend + frontend)
- [ ] Horology term glossary compilation started (target: 50 terms)

**Phase 1 Validation (Week 2):**
- [ ] File upload accepts PDFs up to 100MB
- [ ] File validation rejects non-PDFs and oversized files
- [ ] PDF preview renders correctly for 10-page and 100-page PDFs
- [ ] Lazy loading works (no memory issues with large PDFs)
- [ ] MIME type and magic byte validation implemented
- [ ] Temp file storage and cleanup working
- [ ] Error messages are user-friendly and actionable

**Phase 2 Validation (Week 3):**
- [ ] All three page selection methods work (all/range/individual)
- [ ] Visual highlighting of selected pages in preview
- [ ] Input validation for page ranges (boundary checks)
- [ ] Page selection state persists during interaction
- [ ] Can select/deselect pages via checkbox and input fields

**Phase 3 Validation (Week 4):**
- [ ] Mistral Document AI API integration working
- [ ] Page extraction to PNG at 300 DPI successful
- [ ] Base64 encoding working correctly
- [ ] OCR correctly extracts text from native PDFs
- [ ] OCR correctly extracts text from scanned PDFs
- [ ] Retry logic handles 429 rate limit responses
- [ ] OCR errors are caught and surfaced to user
- [ ] Unit tests for OCR agent passing (80%+ coverage)

**Phase 4 Validation (Week 5):**
- [ ] Azure OpenAI GPT-4o translation working
- [ ] Horology system prompt tested and refined
- [ ] Translation preserves text structure (paragraphs, lists)
- [ ] Translation handles horology terms correctly (≥90% accuracy on test set)
- [ ] Retry logic for 429 responses working
- [ ] Token usage tracking implemented
- [ ] Unit tests for translation agent passing (80%+ coverage)

**Phase 5 Validation (Week 6):**
- [ ] SSE connection establishes successfully
- [ ] Progress events emitted for each page (OCR, translation, complete)
- [ ] Frontend displays progress bar correctly
- [ ] Current page and operation shown in UI
- [ ] SSE reconnection works after connection drop
- [ ] Side-by-side display shows original and translated text
- [ ] Responsive layout works on mobile/tablet
- [ ] UI performance acceptable (no janky scrolling or freezing)

**Phase 6 Validation (Week 7):**
- [ ] Download button enabled after completion
- [ ] Text file download works (.txt format, UTF-8 encoding)
- [ ] Filename follows convention: `{original}_translated_SR.txt`
- [ ] Downloaded file is readable and properly formatted
- [ ] Serbo-Croatian characters display correctly
- [ ] Temp files cleaned up after download
- [ ] Partial downloads work if some pages fail
- [ ] End-to-end integration tests passing

**Phase 7 Validation (Week 8):**
- [ ] Beta testers successfully complete workflow (5/5 success rate)
- [ ] Average satisfaction score ≥4.0 from beta testers
- [ ] Translation accuracy rated ≥4.0 by horology experts
- [ ] Processing time <30 seconds/page (95th percentile)
- [ ] Error rate <5% in production testing
- [ ] All acceptance criteria met
- [ ] No critical or high-severity bugs remaining
- [ ] Production deployment successful
- [ ] Monitoring dashboards configured
- [ ] Alerting rules tested and active
- [ ] Documentation complete (user guide, technical docs)

---

## Open Questions

---

## Appendix

### A. Horology Terminology Examples

Common English horology terms requiring accurate Serbo-Croatian translation:

| English | Serbo-Croatian | Notes |
|---------|----------------|-------|
| Escapement | Eskapa | Critical component |
| Balance wheel | Zamajac | Movement component |
| Mainspring | Glavna opruga | Power source |
| Tourbillon | Turbion | Complication |
| Chronograph | Hronograf | Complication |
| Perpetual calendar | Večnički kalendar | Complication |
| Moon phase | Mesečeve mene | Complication |
| Power reserve | Rezerva snage | Indicator |
| Sapphire crystal | Safirno staklo | Material |
| Automatic movement | Automatski mehanizam | Movement type |

### B. Related Documentation

- Technical Architecture: [specs/docs/architecture/overview.md](docs/architecture/overview.md)
- API Specification: [specs/docs/integration/apis.md](docs/integration/apis.md)
- Mistral Document AI Skill: `.github/skills/mistral-document-ai/SKILL.md`
- MS Agent Framework Skill: `.github/skills/ms-agent-framework/SKILL.md`
- Technology Stack: [specs/docs/technology/stack.md](docs/technology/stack.md)

### C. Technical Implementation Notes

#### LangChain Agent Implementation Pattern

**Agent Structure:**
```python
from langchain.agents import AgentExecutor
from langchain.tools import Tool
from langchain_openai import AzureChatOpenAI

# Define tools
ocr_tool = Tool(
    name="ocr_document_page",
    description="Extract text from a PDF page using Mistral Document AI",
    func=lambda args: ocr_agent_tool(args["page_num"], args["pdf_path"])
)

translation_tool = Tool(
    name="translate_text",
    description="Translate English text to Serbo-Croatian with horology domain expertise",
    func=lambda text: translation_agent_tool(text)
)

# Create agents
orchestrator = AgentExecutor(
    agent=...,
    tools=[ocr_tool, translation_tool],
    verbose=True
)
```

#### SSE Implementation Best Practices

**Backend Considerations:**
- Use `async generators` for memory efficiency
- Include `event:` and `data:` prefixes in SSE format
- Send keep-alive comments every 30 seconds: `: keep-alive\n\n`
- Close connection cleanly on completion or error
- Handle client disconnection gracefully

**Frontend Considerations:**
- Use `EventSource` API (built-in browser support)
- Attach listeners for `progress`, `complete`, `error` events
- Implement reconnection logic with exponential backoff
- Close connection when component unmounts
- Handle CORS properly (credentials: false)

#### PDF Processing Performance Tips

**Memory Optimization:**
- Process pages sequentially, not in parallel (for MVP)
- Delete temporary page images immediately after OCR
- Use PyMuPDF's `get_pixmap()` instead of saving to disk
- Close documents after processing: `doc.close()`

**Quality vs Speed Trade-offs:**
- 300 DPI: Optimal balance (accurate OCR, reasonable file size)
- 150 DPI: Faster but lower accuracy
- 600 DPI: Higher accuracy but much slower and larger files

#### Error Handling Patterns

**Categorize Errors:**
- **Retryable:** Network timeouts, 429 rate limits, transient errors
- **Non-retryable:** 401 auth failures, 400 bad requests, file corruption
- **Partial failures:** Some pages succeed, others fail

**User Communication:**
- Always provide context: "OCR failed for page 5 due to timeout"
- Offer actions: "Retry", "Skip this page", "Cancel"
- Log error IDs for support tracking

#### Security Checklist

**File Upload:**
- [ ] Validate MIME type from header
- [ ] Verify PDF magic bytes
- [ ] Enforce size limit (reject >100MB)
- [ ] Sanitize filenames (remove special chars)
- [ ] Generate unique session IDs for storage

**API Keys:**
- [ ] Store in Azure Key Vault (production)
- [ ] Never log keys
- [ ] Rotate quarterly
- [ ] Use environment variables only

**Data Privacy:**
- [ ] Auto-delete files after 1 hour
- [ ] Don't log document content
- [ ] No long-term storage
- [ ] Clear temp files on error

### D. Reference Links

- Mistral Document AI Documentation: https://docs.mistral.ai/capabilities/document_ai/
- Azure OpenAI GPT-4o: https://learn.microsoft.com/azure/ai-services/openai/
- PDF.js Documentation: https://mozilla.github.io/pdf.js/
- FastAPI File Uploads: https://fastapi.tiangolo.com/tutorial/request-files/

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-01 | Initial | Initial PRD creation for MVP |
| 1.1 | 2026-02-01 | GitHub Copilot | Technical review and enhancements: Added LangChain agent architecture, API contracts, environment config, error handling, testing requirements, enhanced risks, technical validation checklist, and implementation notes |

---

## Approval

**Product Owner:** _[Pending]_  
**Engineering Lead:** _[Pending]_  
**Date:** _[Pending]_
