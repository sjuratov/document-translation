# Phase 1: Foundation - Environment Setup & PDF Upload

**Duration:** Weeks 1-2  
**Goal:** Set up infrastructure and basic document upload functionality

---

## PHASE1-001: Mistral Document AI API Access Setup

**Title:** Provision and validate Mistral Document AI API access

**Description:**
Set up access to Mistral Document AI (mistral-document-ai-2505) deployed on Azure AI Foundry. Obtain API endpoint and key, validate connectivity with test request.

**Dependencies:** None

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] Azure AI Foundry project created or identified
- [ ] Mistral Document AI model deployed and accessible
- [ ] API endpoint URL documented
- [ ] API key obtained and stored securely (local .env for development)
- [ ] Test curl request successfully calls OCR endpoint
- [ ] Response time measured (<5s for single page test)

**Files to Create/Modify:**
- `src/agentic-api/.env.template` (create)
- `docs/setup-guide.md` (create)

**Technical Notes:**
- Endpoint format: `https://{resource-name}.services.ai.azure.com/providers/mistral/azure/ocr`
- Test with sample PDF page (base64 encoded image)
- Document quota limits and rate limits in setup guide
- Refer to `.github/skills/mistral-document-ai/SKILL.md`

---

## PHASE1-002: Azure OpenAI GPT-4o Deployment Setup

**Title:** Provision and validate Azure OpenAI GPT-4o deployment

**Description:**
Create Azure OpenAI deployment with GPT-4o model, configure for translation workload, validate access.

**Dependencies:** None

**Estimated Hours:** 3

**Acceptance Criteria:**
- [ ] Azure OpenAI resource created or identified
- [ ] GPT-4o deployment created with appropriate TPM quota (min 10K TPM)
- [ ] API endpoint and deployment name documented
- [ ] Managed identity or API key configured for authentication
- [ ] Test chat completion request successful
- [ ] Quota limits documented (TPM/RPM)

**Files to Create/Modify:**
- `src/agentic-api/.env.template` (update)
- `docs/azure-openai-setup.md` (create)

**Technical Notes:**
- Deployment name: `gpt-4o-deployment` (or customize)
- API version: `2024-08-01-preview`
- Request minimum 10K TPM quota for production
- Test with simple translation prompt to validate Serbo-Croatian support

---

## PHASE1-003: Backend Environment Configuration

**Title:** Configure backend environment variables and secrets management

**Description:**
Set up environment variable templates, document all required configuration, establish local development environment file structure.

**Dependencies:** PHASE1-001, PHASE1-002

**Estimated Hours:** 2

**Acceptance Criteria:**
- [ ] `.env.template` file created with all variables documented
- [ ] `.env` added to `.gitignore`
- [ ] Environment variable validation on startup
- [ ] Clear error messages for missing required variables
- [ ] Documentation updated with setup instructions

**Files to Create/Modify:**
- `src/agentic-api/.env.template` (complete)
- `src/agentic-api/.gitignore` (update)
- `src/agentic-api/main.py` (add env validation)
- `docs/environment-setup.md` (create)

**Technical Notes:**
```bash
# Required variables
MISTRAL_DOCUMENT_AI_ENDPOINT=
MISTRAL_DOCUMENT_AI_KEY=
AZURE_OPENAI_ENDPOINT=
AZURE_OPENAI_DEPLOYMENT_NAME=
AZURE_OPENAI_API_VERSION=2024-08-01-preview
MAX_FILE_SIZE_MB=100
MAX_CONCURRENT_UPLOADS=10
TEMP_FILE_RETENTION_HOURS=1
ALLOWED_ORIGINS=http://localhost:3000
```

---

## PHASE1-004: Backend Dependencies Installation

**Title:** Install and configure backend Python dependencies

**Description:**
Update pyproject.toml with all required dependencies for FastAPI, LangChain, PDF processing, and Azure integrations.

**Dependencies:** None

**Estimated Hours:** 2

**Acceptance Criteria:**
- [ ] pyproject.toml updated with all dependencies
- [ ] Version pinning for critical packages
- [ ] Successfully installs via `uv pip install -e .`
- [ ] No dependency conflicts
- [ ] Requirements documented in README

**Files to Create/Modify:**
- `src/agentic-api/pyproject.toml` (update)
- `src/agentic-api/README.md` (update)

**Technical Notes:**
```toml
dependencies = [
    "fastapi>=0.110.0",
    "uvicorn[standard]>=0.27.0",
    "python-multipart>=0.0.9",
    "sse-starlette>=2.0.0",
    "langchain>=0.1.0",
    "langchain-openai>=0.0.5",
    "azure-identity>=1.15.0",
    "openai>=1.12.0",
    "pymupdf>=1.23.0",
    "requests>=2.31.0",
    "aiohttp>=3.9.0",
    "tenacity>=8.2.0",
    "pydantic>=2.6.0",
    "python-dotenv>=1.0.0",
]
```

---

## PHASE1-005: Frontend Dependencies Installation

**Title:** Install frontend dependencies for Next.js and PDF handling

**Description:**
Update package.json with dependencies for Next.js, React, PDF rendering, file upload, and UI components.

**Dependencies:** None

**Estimated Hours:** 2

**Acceptance Criteria:**
- [ ] package.json updated with all dependencies
- [ ] Successfully installs via `npm install`
- [ ] No peer dependency warnings
- [ ] TypeScript configured correctly
- [ ] Tailwind CSS configured

**Files to Create/Modify:**
- `src/agentic-ui/package.json` (update)
- `src/agentic-ui/tsconfig.json` (verify)
- `src/agentic-ui/tailwind.config.js` (create/update)

**Technical Notes:**
```json
{
  "dependencies": {
    "next": "^15.1.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-pdf": "^7.7.0",
    "pdfjs-dist": "^3.11.0",
    "react-dropzone": "^14.2.0",
    "react-window": "^1.8.10",
    "eventsource-parser": "^1.1.1"
  }
}
```

---

## PHASE1-006: PDF Upload API Endpoint

**Title:** Implement FastAPI endpoint for PDF file upload

**Description:**
Create `/api/upload` POST endpoint to accept PDF files via multipart/form-data, validate file format and size, store temporarily.

**Dependencies:** PHASE1-003, PHASE1-004

**Estimated Hours:** 6

**Acceptance Criteria:**
- [ ] Endpoint accepts multipart/form-data with file field
- [ ] MIME type validation (application/pdf)
- [ ] PDF magic bytes verification (%PDF)
- [ ] File size validation (max 100MB)
- [ ] Unique upload ID generated (UUID)
- [ ] File stored in `/tmp/uploads/{session_id}/{filename}`
- [ ] Returns JSON: `{upload_id, filename, size_bytes, page_count, uploaded_at}`
- [ ] Error responses with appropriate HTTP codes (400, 413, 422)

**Files to Create/Modify:**
- `src/agentic-api/main.py` (update)
- `src/agentic-api/api/upload.py` (create)
- `src/agentic-api/utils/file_validation.py` (create)
- `src/agentic-api/models/upload.py` (create - Pydantic models)

**Technical Notes:**
```python
from fastapi import UploadFile, File, HTTPException
import magic  # for MIME detection
import fitz  # PyMuPDF for page count

@app.post("/api/upload")
async def upload_pdf(file: UploadFile = File(...)):
    # Validate MIME type
    # Verify PDF magic bytes
    # Check size <= 100MB
    # Generate UUID
    # Save to temp storage
    # Count pages with PyMuPDF
    # Return metadata
```

---

## PHASE1-007: File Validation Utilities

**Title:** Implement comprehensive file validation logic

**Description:**
Create reusable file validation utilities for MIME type checking, magic byte verification, size limits, and filename sanitization.

**Dependencies:** PHASE1-004

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] MIME type validator function
- [ ] PDF magic bytes validator (%PDF-1.x at start)
- [ ] File size checker
- [ ] Filename sanitizer (remove special chars)
- [ ] Corrupted PDF detector
- [ ] Unit tests for all validators (pytest)
- [ ] Clear error messages for each validation failure

**Files to Create/Modify:**
- `src/agentic-api/utils/file_validation.py` (create)
- `src/agentic-api/tests/test_file_validation.py` (create)

**Technical Notes:**
```python
def validate_pdf_signature(file_bytes: bytes) -> bool:
    """Verify PDF magic bytes at start of file."""
    return file_bytes.startswith(b'%PDF-1.')

def validate_mime_type(content_type: str) -> bool:
    """Check if MIME type is application/pdf."""
    return content_type == 'application/pdf'

def sanitize_filename(filename: str) -> str:
    """Remove special characters from filename."""
    # Keep alphanumeric, dots, hyphens, underscores
```

---

## PHASE1-008: Temporary File Storage System

**Title:** Implement temporary file storage and cleanup mechanism

**Description:**
Create file storage system in /tmp with session isolation, automatic cleanup, and resource monitoring.

**Dependencies:** PHASE1-006

**Estimated Hours:** 5

**Acceptance Criteria:**
- [ ] Files stored in `/tmp/uploads/{session_id}/` structure
- [ ] Session ID generation (UUID4)
- [ ] Atomic file writes (temp then rename)
- [ ] Background cleanup task (every 10 minutes)
- [ ] Deletes files older than 1 hour
- [ ] Disk usage monitoring function
- [ ] Rejects uploads when disk >90% full (HTTP 507)
- [ ] Graceful handling of filesystem errors

**Files to Create/Modify:**
- `src/agentic-api/utils/storage.py` (create)
- `src/agentic-api/background_tasks.py` (create)
- `src/agentic-api/tests/test_storage.py` (create)

**Technical Notes:**
```python
import os
import shutil
from datetime import datetime, timedelta

async def cleanup_old_files():
    """Delete files older than TEMP_FILE_RETENTION_HOURS."""
    cutoff = datetime.now() - timedelta(hours=1)
    for session_dir in os.listdir('/tmp/uploads'):
        # Check file age
        # Delete if older than cutoff

@app.on_event("startup")
async def start_cleanup_task():
    # Schedule cleanup every 10 minutes
```

---

## PHASE1-009: Frontend PDF Upload Component

**Title:** Create React component for PDF file upload with drag-and-drop

**Description:**
Build upload component using react-dropzone with visual feedback, validation, and progress indication.

**Dependencies:** PHASE1-005

**Estimated Hours:** 6

**Acceptance Criteria:**
- [ ] Drag-and-drop zone with visual feedback
- [ ] File selector button as fallback
- [ ] Client-side validation (file type, size)
- [ ] Upload progress indicator
- [ ] Success state showing file name and size
- [ ] Error state with clear messages
- [ ] Calls backend `/api/upload` endpoint
- [ ] Stores upload_id in component state
- [ ] TypeScript types for API response

**Files to Create/Modify:**
- `src/agentic-ui/components/PDFUpload.tsx` (create)
- `src/agentic-ui/lib/api.ts` (create - API client functions)
- `src/agentic-ui/types/upload.ts` (create)
- `src/agentic-ui/app/page.tsx` (update - integrate component)

**Technical Notes:**
```tsx
import { useDropzone } from 'react-dropzone';

export function PDFUpload({ onUploadSuccess }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: 100 * 1024 * 1024, // 100MB
    multiple: false,
    onDrop: async (files) => {
      // Upload to API
      // Handle response
    }
  });
  
  // Render drag-drop zone
}
```

---

## PHASE1-010: PDF Preview Component with react-pdf

**Title:** Implement PDF viewer component with lazy loading

**Description:**
Create PDF preview component using react-pdf with virtualized rendering for large documents.

**Dependencies:** PHASE1-005, PHASE1-009

**Estimated Hours:** 8

**Acceptance Criteria:**
- [ ] Renders PDF pages from uploaded file
- [ ] Lazy loading with react-window (virtualized list)
- [ ] Page numbers displayed
- [ ] Scrollable preview (all pages accessible)
- [ ] Zoom controls (fit width, fit page)
- [ ] Text layer disabled for performance
- [ ] Handles large PDFs (100MB, 100+ pages) without freezing
- [ ] Loading states for PDF and individual pages
- [ ] Error handling for corrupted PDFs

**Files to Create/Modify:**
- `src/agentic-ui/components/PDFViewer.tsx` (create)
- `src/agentic-ui/hooks/usePDF.ts` (create)
- `src/agentic-ui/app/page.tsx` (update)

**Technical Notes:**
```tsx
import { Document, Page, pdfjs } from 'react-pdf';
import { VariableSizeList } from 'react-window';

// Configure worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

export function PDFViewer({ file }) {
  const [numPages, setNumPages] = useState(null);
  
  return (
    <Document 
      file={file} 
      onLoadSuccess={({ numPages }) => setNumPages(numPages)}
    >
      <VariableSizeList
        height={800}
        itemCount={numPages}
        itemSize={() => 900}
      >
        {({ index, style }) => (
          <Page
            pageNumber={index + 1}
            renderTextLayer={false}
            renderAnnotationLayer={false}
          />
        )}
      </VariableSizeList>
    </Document>
  );
}
```

---

## PHASE1-011: Frontend Environment Configuration

**Title:** Set up frontend environment variables and API client

**Description:**
Configure frontend environment variables for API URL, create type-safe API client wrapper.

**Dependencies:** PHASE1-005

**Estimated Hours:** 3

**Acceptance Criteria:**
- [ ] `.env.local.template` created with variable documentation
- [ ] `.env.local` added to `.gitignore`
- [ ] API base URL configurable via NEXT_PUBLIC_API_URL
- [ ] API client wrapper with error handling
- [ ] TypeScript types for all API endpoints
- [ ] CORS handling in API calls

**Files to Create/Modify:**
- `src/agentic-ui/.env.local.template` (create)
- `src/agentic-ui/.gitignore` (update)
- `src/agentic-ui/lib/api.ts` (create)
- `src/agentic-ui/types/api.ts` (create)

**Technical Notes:**
```typescript
// lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export async function uploadPDF(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(`${API_URL}/api/upload`, {
    method: 'POST',
    body: formData,
  });
  
  if (!response.ok) {
    throw new APIError(await response.json());
  }
  
  return response.json();
}
```

---

## PHASE1-012: Backend CORS Configuration

**Title:** Configure CORS for frontend-backend communication

**Description:**
Set up CORS middleware in FastAPI to allow requests from frontend origin.

**Dependencies:** PHASE1-003

**Estimated Hours:** 2

**Acceptance Criteria:**
- [ ] CORS middleware configured in FastAPI
- [ ] Allowed origins from environment variable
- [ ] Allowed methods: GET, POST
- [ ] Allowed headers: Content-Type, Authorization
- [ ] Credentials: false
- [ ] Preflight requests handled correctly
- [ ] Works for both local (localhost:3000) and deployed URLs

**Files to Create/Modify:**
- `src/agentic-api/main.py` (update)

**Technical Notes:**
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "").split(","),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
```

---

## PHASE1-013: PyMuPDF Page Extraction Utilities

**Title:** Implement PDF page extraction and counting utilities

**Description:**
Create utilities using PyMuPDF to count pages, extract individual pages, and convert pages to images.

**Dependencies:** PHASE1-004

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] Function to count pages in PDF
- [ ] Function to extract single page as image (PNG, 300 DPI)
- [ ] Function to extract page range
- [ ] Memory-efficient (close documents after use)
- [ ] Error handling for corrupted PDFs
- [ ] Unit tests with sample PDFs
- [ ] Performance benchmarks documented

**Files to Create/Modify:**
- `src/agentic-api/utils/pdf_processing.py` (create)
- `src/agentic-api/tests/test_pdf_processing.py` (create)
- `src/agentic-api/tests/fixtures/sample.pdf` (add test file)

**Technical Notes:**
```python
import fitz  # PyMuPDF

def count_pages(pdf_path: str) -> int:
    """Count total pages in PDF."""
    doc = fitz.open(pdf_path)
    count = doc.page_count
    doc.close()
    return count

def extract_page_as_image(pdf_path: str, page_num: int, dpi: int = 300) -> bytes:
    """Extract page as PNG image bytes."""
    doc = fitz.open(pdf_path)
    page = doc.load_page(page_num)
    zoom = dpi / 72
    mat = fitz.Matrix(zoom, zoom)
    pix = page.get_pixmap(matrix=mat, alpha=False)
    img_bytes = pix.tobytes("png")
    doc.close()
    return img_bytes
```

---

## PHASE1-014: Unit Tests for Upload Endpoint

**Title:** Write comprehensive unit tests for upload functionality

**Description:**
Create pytest test suite for upload endpoint covering success and error cases.

**Dependencies:** PHASE1-006, PHASE1-007

**Estimated Hours:** 5

**Acceptance Criteria:**
- [ ] Test successful PDF upload
- [ ] Test file too large rejection (>100MB)
- [ ] Test invalid MIME type rejection
- [ ] Test invalid PDF (wrong magic bytes)
- [ ] Test corrupted PDF handling
- [ ] Test filename sanitization
- [ ] Test concurrent upload limits
- [ ] Test disk space full scenario (507 response)
- [ ] Code coverage ≥80% for upload module
- [ ] All tests pass in CI/CD

**Files to Create/Modify:**
- `src/agentic-api/tests/test_upload.py` (create)
- `src/agentic-api/tests/conftest.py` (create - pytest fixtures)
- `src/agentic-api/pytest.ini` (create)

**Technical Notes:**
```python
import pytest
from fastapi.testclient import TestClient

def test_upload_valid_pdf(client, sample_pdf):
    response = client.post(
        "/api/upload",
        files={"file": ("test.pdf", sample_pdf, "application/pdf")}
    )
    assert response.status_code == 200
    data = response.json()
    assert "upload_id" in data

def test_upload_file_too_large(client):
    # Create 101MB file mock
    # Assert 413 response
```

---

## PHASE1-015: Integration Testing Setup

**Title:** Set up integration testing infrastructure

**Description:**
Configure integration testing environment with real API calls to Mistral and Azure OpenAI (using test deployments).

**Dependencies:** PHASE1-001, PHASE1-002

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] Separate test environment variables (.env.test)
- [ ] Test Mistral API endpoint configured
- [ ] Test Azure OpenAI deployment configured
- [ ] Integration test markers in pytest
- [ ] Can run unit tests and integration tests separately
- [ ] Integration tests documented (when to run)
- [ ] CI/CD configured to skip integration tests (run manually)

**Files to Create/Modify:**
- `src/agentic-api/.env.test.template` (create)
- `src/agentic-api/pytest.ini` (update with markers)
- `src/agentic-api/tests/integration/test_mistral_api.py` (create)
- `src/agentic-api/tests/integration/test_openai_api.py` (create)
- `docs/testing-guide.md` (create)

**Technical Notes:**
```python
# pytest.ini
[pytest]
markers =
    unit: Unit tests (fast, no external dependencies)
    integration: Integration tests (slow, requires API access)

# Run only unit tests
pytest -m unit

# Run integration tests
pytest -m integration
```

---

## Phase 1 Success Criteria Checklist

- [ ] Mistral Document AI API accessible and validated
- [ ] Azure OpenAI GPT-4o deployed and tested
- [ ] Backend environment configured with all variables
- [ ] Frontend environment configured with API URL
- [ ] User can upload PDF ≤100MB via drag-and-drop
- [ ] File validation rejects invalid files with clear messages
- [ ] PDF preview renders correctly (tested with 10-page and 100-page PDFs)
- [ ] Temp files stored in `/tmp/uploads/{session_id}/`
- [ ] Cleanup task deletes files older than 1 hour
- [ ] Unit tests passing with ≥80% coverage
- [ ] Integration tests documented and runnable

**Estimated Total Hours:** 60 hours (2 weeks, 1 developer)
