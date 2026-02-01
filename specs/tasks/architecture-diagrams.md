# Architecture Diagrams: Document Translation Application

**Version:** 1.0  
**Date:** February 1, 2026  
**Status:** Draft

This document provides comprehensive architecture diagrams for the Horology Document Translation MVP using the C4 model approach (Context, Container, Component, and detailed sequence diagrams).

---

## Table of Contents

1. [L0 - System Context Diagram](#l0---system-context-diagram)
2. [L1 - Container Diagram](#l1---container-diagram)
3. [L2 - Component Diagram](#l2---component-diagram)
4. [L3 - Sequence Diagram](#l3---sequence-diagram)
5. [Deployment Architecture](#deployment-architecture)

---

## L0 - System Context Diagram

High-level view showing the system boundary and external actors/systems.

```mermaid
graph TB
    User[👤 User<br/>Horology Enthusiast<br/>Academic Researcher]
    
    System[📄 Document Translation<br/>Web Application<br/>Translate EN→SR<br/>Horology Focus]
    
    Mistral[🤖 Mistral Document AI<br/>Azure AI Foundry<br/>OCR Service<br/>mistral-document-ai-2505]
    
    OpenAI[🧠 Azure OpenAI<br/>GPT-4o<br/>Translation Service<br/>Domain-Aware]
    
    User -->|1. Upload PDF<br/>2. Select Pages<br/>3. Download Translation| System
    System -->|4. Extract Text<br/>Base64 Images<br/>REST API| Mistral
    System -->|5. Translate Text<br/>EN→SR<br/>Horology Prompts| OpenAI
    
    Mistral -->|OCR Result<br/>Extracted Text| System
    OpenAI -->|Translation<br/>Serbo-Croatian| System
    System -->|Real-time Progress<br/>Side-by-Side View<br/>Downloaded File| User
    
    style User fill:#e1f5ff
    style System fill:#fff4e1
    style Mistral fill:#ffe1f5
    style OpenAI fill:#e1ffe1
    
    classDef external fill:#f0f0f0,stroke:#666,stroke-width:2px
    class Mistral,OpenAI external
```

**Key Interactions:**
- **User → System:** Upload PDF documents (up to 100MB), select specific pages for translation, download translated results
- **System → Mistral Document AI:** Send PDF page images (base64 encoded PNG, 300 DPI) via REST API for OCR text extraction
- **System → Azure OpenAI GPT-4o:** Send extracted English text with horology-specific system prompts for translation to Serbo-Croatian (Latin script)
- **System → User:** Real-time progress updates via SSE, side-by-side comparison view, downloadable text files

---

## L1 - Container Diagram

Detailed view of the application's high-level containers and their interactions.

```mermaid
graph TB
    User[👤 User Browser<br/>Chrome, Firefox, Safari, Edge]
    
    subgraph "Azure Container Apps"
        Frontend[🌐 Next.js Frontend<br/>React 19<br/>Port 3000<br/>react-pdf Viewer<br/>SSE Client]
        
        Backend[⚙️ FastAPI Backend<br/>Python 3.11+<br/>Port 8080<br/>LangChain Agents<br/>SSE Server]
        
        Storage[(💾 Local Storage<br/>/tmp/uploads/<br/>/tmp/results/<br/>Ephemeral<br/>1-hour TTL)]
    end
    
    Mistral[🤖 Mistral Document AI<br/>Azure AI Foundry<br/>REST API<br/>HTTPS]
    
    OpenAI[🧠 Azure OpenAI<br/>GPT-4o Deployment<br/>REST API<br/>Managed Identity]
    
    AppInsights[📊 Application Insights<br/>Monitoring<br/>Logging<br/>Alerts]
    
    User -->|HTTPS<br/>Upload PDF<br/>Multipart/Form-Data| Frontend
    Frontend -->|HTTPS/JSON<br/>Page Selection<br/>Translation Request| Backend
    Backend -->|SSE Stream<br/>Progress Events<br/>text/event-stream| Frontend
    Frontend -.->|Read/Display| User
    
    Backend -->|Store Temp Files| Storage
    Storage -.->|Read Pages| Backend
    
    Backend -->|POST /ocr<br/>Base64 PNG<br/>API Key Auth| Mistral
    Mistral -->|JSON Response<br/>Extracted Text| Backend
    
    Backend -->|POST /chat/completions<br/>System Prompt + Text<br/>Managed Identity| OpenAI
    OpenAI -->|JSON Response<br/>Translation| Backend
    
    Backend -->|Logs, Traces<br/>Custom Metrics| AppInsights
    Frontend -->|Browser Telemetry<br/>Performance| AppInsights
    
    style User fill:#e1f5ff
    style Frontend fill:#fff4e1
    style Backend fill:#ffe1e1
    style Storage fill:#e1ffe1
    style Mistral fill:#ffe1f5
    style OpenAI fill:#e1f5e1
    style AppInsights fill:#f0f0f0
    
    classDef azure fill:#0078d4,stroke:#fff,color:#fff
    class OpenAI,AppInsights azure
```

**Container Responsibilities:**

### Next.js Frontend
- **Technology:** Next.js 16, React 19, TypeScript, TailwindCSS
- **Port:** 3000
- **Responsibilities:**
  - PDF upload interface (react-dropzone)
  - PDF preview and page selection (react-pdf, react-window)
  - Real-time progress tracking (EventSource SSE client)
  - Side-by-side comparison view
  - Download trigger
- **Data Flow:** Receives SSE progress events, displays real-time updates

### FastAPI Backend
- **Technology:** Python 3.11+, FastAPI, LangChain, PyMuPDF
- **Port:** 8080
- **Responsibilities:**
  - File upload validation (PDF format, size limits)
  - LangChain agent orchestration (3-agent system)
  - SSE event streaming
  - PDF page extraction and image conversion
  - Result file generation and cleanup
- **Data Flow:** Coordinates OCR → Translation pipeline, emits progress events

### Local Storage
- **Technology:** Container filesystem (`/tmp`)
- **Retention:** 1-hour TTL, auto-cleanup
- **Paths:**
  - `/tmp/uploads/{session_id}/` - Uploaded PDFs
  - `/tmp/results/{result_id}/` - Translated text files
- **Cleanup:** Background task every 10 minutes, delete on download

### External Services
- **Mistral Document AI:** OCR text extraction from PDF page images
- **Azure OpenAI GPT-4o:** English to Serbo-Croatian translation
- **Application Insights:** Observability, monitoring, alerting

---

## L2 - Component Diagram

Internal components within the FastAPI Backend container, showing the LangChain agent architecture.

```mermaid
graph TB
    subgraph "FastAPI Backend Container"
        subgraph "API Layer"
            UploadAPI[📤 Upload Endpoint<br/>POST /api/upload<br/>Multipart Validation<br/>File Storage]
            
            TranslateAPI[🔄 Translation Endpoint<br/>POST /api/translate<br/>SSE Response<br/>Orchestrator Invocation]
            
            DownloadAPI[📥 Download Endpoint<br/>GET /api/download/:id<br/>File Streaming<br/>Cleanup Trigger]
        end
        
        subgraph "LangChain Agent Framework"
            Orchestrator[🎯 Orchestrator Agent<br/>Workflow Coordinator<br/>Sequential Page Processing<br/>SSE Event Emitter<br/>Error Aggregation]
            
            OCRAgent[👁️ OCR Agent<br/>Text Extraction<br/>Page → Image<br/>Mistral API Client<br/>Retry Logic]
            
            TranslationAgent[🌍 Translation Agent<br/>EN→SR Translation<br/>Horology System Prompt<br/>GPT-4o Client<br/>Token Management]
        end
        
        subgraph "Tools & Utilities"
            OCRTool[🔧 ocr_document_page<br/>LangChain Tool<br/>Mistral REST API<br/>Base64 Encoding]
            
            TranslateTool[🔧 translate_text<br/>LangChain Tool<br/>Azure OpenAI API<br/>Domain Prompts]
            
            PDFProcessor[📄 PDF Processor<br/>PyMuPDF fitz<br/>Page Extraction<br/>PNG Conversion 300 DPI]
            
            Validator[✅ File Validator<br/>MIME Type Check<br/>Magic Bytes<br/>Size Limits]
            
            CleanupTask[🧹 Cleanup Task<br/>Background Timer<br/>10-min Interval<br/>1-hour TTL]
        end
        
        subgraph "State Management"
            JobState[(🗂️ Job State<br/>In-Memory Dict<br/>Session → Job Mapping<br/>TTL Tracking)]
        end
    end
    
    subgraph "Frontend (Next.js)"
        UploadUI[Upload Component]
        PreviewUI[PDF Preview]
        ProgressUI[Progress Component]
        CompareUI[Side-by-Side View]
    end
    
    subgraph "External APIs"
        MistralAPI[Mistral Document AI API]
        OpenAIAPI[Azure OpenAI API]
    end
    
    Storage[(Local Storage<br/>/tmp/)]
    
    %% API Layer Connections
    UploadUI -->|multipart/form-data| UploadAPI
    UploadAPI --> Validator
    Validator --> Storage
    UploadAPI -->|upload_id, metadata| PreviewUI
    
    PreviewUI -->|pages[], upload_id| TranslateAPI
    TranslateAPI --> Orchestrator
    TranslateAPI -->|SSE Stream| ProgressUI
    
    Orchestrator --> OCRAgent
    Orchestrator --> TranslationAgent
    Orchestrator -->|emit events| TranslateAPI
    
    OCRAgent --> OCRTool
    OCRAgent --> PDFProcessor
    OCRTool -->|REST API Call| MistralAPI
    MistralAPI -->|Extracted Text| OCRTool
    
    TranslationAgent --> TranslateTool
    TranslateTool -->|Chat Completion| OpenAIAPI
    OpenAIAPI -->|Translation| TranslateTool
    
    PDFProcessor --> Storage
    
    Orchestrator -->|Store Result| JobState
    JobState -->|result_id| DownloadAPI
    DownloadAPI -->|File Stream| CompareUI
    
    CleanupTask -->|Delete Old Files| Storage
    CleanupTask -->|Clear Expired Jobs| JobState
    
    style UploadAPI fill:#e1f5ff
    style TranslateAPI fill:#ffe1e1
    style DownloadAPI fill:#e1ffe1
    style Orchestrator fill:#fff4e1
    style OCRAgent fill:#ffe1f5
    style TranslationAgent fill:#f5e1ff
    style JobState fill:#f0f0f0
```

**Component Interactions:**

### API Endpoints
1. **Upload Endpoint:**
   - Receives PDF file via multipart/form-data
   - Validates MIME type (`application/pdf`) and magic bytes (`%PDF`)
   - Enforces 100MB size limit
   - Stores in `/tmp/uploads/{session_id}/`
   - Returns `upload_id`, `filename`, `page_count`

2. **Translation Endpoint:**
   - Receives `upload_id` and `pages[]` array
   - Establishes SSE connection (StreamingResponse)
   - Invokes Orchestrator Agent
   - Streams progress events to frontend

3. **Download Endpoint:**
   - Retrieves result by `result_id`
   - Streams UTF-8 text file
   - Triggers cleanup after download

### LangChain Agents (see [ADR-003](../adr/ADR-003-agent-architecture.md))

**Orchestrator Agent:**
- Coordinates sequential page processing
- Iterates through selected pages
- Invokes OCR Agent → Translation Agent for each page
- Emits SSE events: `{stage: "ocr|translation|complete", page: N, total: M}`
- Handles errors and retries
- Aggregates results

**OCR Agent:**
- Uses `ocr_document_page` LangChain Tool
- Extracts page as PNG image (300 DPI) via PyMuPDF
- Base64 encodes image
- Calls Mistral Document AI REST API
- Parses and returns extracted text
- Implements retry logic on 429 rate limits

**Translation Agent:**
- Uses `translate_text` LangChain Tool
- Applies horology-specific system prompt (100+ term examples)
- Calls Azure OpenAI GPT-4o with temperature 0.3
- Validates translation structure
- Returns Serbo-Croatian (Latin script) text

### Tools & Utilities

**ocr_document_page Tool:**
```python
Tool(
    name="ocr_document_page",
    description="Extract text from PDF page using Mistral Document AI",
    func=call_mistral_ocr_api
)
```

**translate_text Tool:**
```python
Tool(
    name="translate_text",
    description="Translate EN→SR with horology expertise",
    func=lambda text: azure_openai_chat_completion(system_prompt, text)
)
```

**PDF Processor:**
- PyMuPDF (fitz) wrapper
- `extract_page_as_image(pdf_path, page_num, dpi=300)` → base64 PNG
- Cleanup temporary page images after OCR

**File Validator:**
- MIME type check: `application/pdf`
- Magic bytes check: `%PDF-1.`
- Size check: ≤ 100MB

**Cleanup Task:**
- Background asyncio task
- Runs every 10 minutes
- Deletes files older than 1 hour
- Clears expired job state from in-memory dict

---

## L3 - Sequence Diagram

Detailed end-to-end workflow from upload to download, showing all interactions.

```mermaid
sequenceDiagram
    actor User
    participant Browser as Browser<br/>(Next.js UI)
    participant API as FastAPI<br/>Backend
    participant Validator as File<br/>Validator
    participant Storage as Local<br/>Storage<br/>/tmp/
    participant Orchestrator as Orchestrator<br/>Agent
    participant OCR as OCR<br/>Agent
    participant PyMuPDF as PDF<br/>Processor
    participant Mistral as Mistral<br/>Document AI
    participant Translation as Translation<br/>Agent
    participant OpenAI as Azure<br/>OpenAI GPT-4o
    
    %% Upload Phase
    rect rgb(230, 245, 255)
        Note over User,Storage: Phase 1: Upload PDF
        User->>Browser: 1. Select/Drop PDF file
        Browser->>Browser: 2. Client-side validation<br/>(type, size)
        Browser->>API: 3. POST /api/upload<br/>multipart/form-data
        API->>Validator: 4. Validate file
        Validator->>Validator: 5. Check MIME type<br/>Check magic bytes<br/>Check size ≤ 100MB
        Validator-->>API: ✅ Valid PDF
        API->>Storage: 6. Save to /tmp/uploads/{session_id}/
        Storage-->>API: File stored
        API-->>Browser: 7. {upload_id, filename, page_count}
        Browser-->>User: Upload complete, show filename
    end
    
    %% Preview & Selection Phase
    rect rgb(255, 250, 230)
        Note over User,Browser: Phase 2: PDF Preview & Page Selection
        Browser->>Browser: 8. Load PDF with react-pdf
        Browser->>Browser: 9. Render pages<br/>(virtualized, lazy load)
        Browser-->>User: Display PDF preview
        User->>Browser: 10. Select pages<br/>(all / range / individual)
        Browser->>Browser: 11. Highlight selected pages
        Browser-->>User: Show selection count
    end
    
    %% Processing Phase
    rect rgb(255, 240, 245)
        Note over User,OpenAI: Phase 3: OCR & Translation (Sequential)
        User->>Browser: 12. Click "Translate"
        Browser->>API: 13. POST /api/translate<br/>{upload_id, pages: [1, 5, 10]}
        API->>API: 14. Establish SSE connection
        API->>Orchestrator: 15. Invoke orchestrator.process()
        
        loop For each selected page (e.g., pages 1, 5, 10)
            rect rgb(255, 240, 255)
                Note over Orchestrator,Mistral: OCR Stage
                Orchestrator->>API: emit("progress", {page: 1, stage: "ocr"})
                API-->>Browser: SSE: progress event
                Browser-->>User: Update: "OCR page 1 of 3"
                
                Orchestrator->>OCR: 16. ocr_agent.run(page=1)
                OCR->>PyMuPDF: 17. Extract page 1 as image
                PyMuPDF->>Storage: Read PDF file
                Storage-->>PyMuPDF: PDF bytes
                PyMuPDF->>PyMuPDF: 18. Render page to PNG<br/>300 DPI, base64 encode
                PyMuPDF-->>OCR: base64_image_data
                
                OCR->>Mistral: 19. POST /ocr<br/>{"image": "data:image/png;base64,..."}
                Note over Mistral: OCR Processing<br/>~10-15 seconds
                Mistral-->>OCR: 20. {"text": "extracted text..."}
                OCR-->>Orchestrator: extracted_text
            end
            
            rect rgb(240, 255, 240)
                Note over Orchestrator,OpenAI: Translation Stage
                Orchestrator->>API: emit("progress", {page: 1, stage: "translation"})
                API-->>Browser: SSE: progress event
                Browser-->>User: Update: "Translating page 1 of 3"
                
                Orchestrator->>Translation: 21. translation_agent.run(text)
                Translation->>OpenAI: 22. POST /chat/completions<br/>system: horology_prompt<br/>user: extracted_text
                Note over OpenAI: GPT-4o Translation<br/>~5-10 seconds
                OpenAI-->>Translation: 23. {"choices": [{"message": {"content": "прев�д..."}}]}
                Translation-->>Orchestrator: translated_text
            end
            
            Orchestrator->>Orchestrator: 24. Aggregate result
            Orchestrator->>API: emit("progress", {page: 1, stage: "complete"})
            API-->>Browser: SSE: progress event
            Browser-->>User: Update: "Page 1 complete ✓"
        end
        
        Orchestrator->>Storage: 25. Save result to /tmp/results/{result_id}.txt
        Orchestrator->>API: emit("complete", {result_id, download_url})
        API-->>Browser: SSE: complete event
        Browser-->>User: "Translation complete! Ready to download"
    end
    
    %% Side-by-Side View Phase
    rect rgb(245, 255, 245)
        Note over User,Browser: Phase 4: Review Side-by-Side
        Browser->>Browser: 26. Render side-by-side view<br/>Original | Translated
        Browser-->>User: Display comparison
        User->>User: 27. Review translation accuracy
    end
    
    %% Download Phase
    rect rgb(240, 248, 255)
        Note over User,Storage: Phase 5: Download Translation
        User->>Browser: 28. Click "Download"
        Browser->>API: 29. GET /api/download/{result_id}
        API->>Storage: 30. Read result file
        Storage-->>API: UTF-8 text content
        API-->>Browser: 31. Stream file<br/>Content-Type: application/octet-stream<br/>Filename: document_translated_SR.txt
        Browser-->>User: 32. Browser download dialog
        User->>User: Save file locally
    end
    
    %% Cleanup Phase
    rect rgb(248, 248, 248)
        Note over API,Storage: Phase 6: Automatic Cleanup
        API->>API: 33. Background task (every 10 min)
        API->>Storage: 34. Delete files older than 1 hour
        Storage-->>API: Cleanup complete
    end
```

**Key Timing Estimates:**
- **Upload:** 1-5 seconds (100MB file)
- **OCR per page:** 10-20 seconds average
- **Translation per page:** 5-10 seconds average
- **Total per page:** 15-30 seconds
- **10-page document:** 2.5-5 minutes total
- **Download generation:** <5 seconds

**Error Handling Points:**
- Step 5: File validation failure → HTTP 400 with clear error message
- Step 19: Mistral API 429 → Retry 3x with exponential backoff, then fail
- Step 22: OpenAI API timeout → Retry 3x, then skip page with error notification
- SSE connection drop → Frontend auto-reconnects, restarts processing

---

## Deployment Architecture

Physical deployment topology on Azure.

```mermaid
graph TB
    Internet((🌐 Internet))
    
    subgraph "Azure Subscription"
        subgraph "Azure Container Apps Environment"
            LB[⚖️ Load Balancer<br/>HTTPS Termination<br/>Auto-scaling]
            
            subgraph "Container App: agentic-ui"
                UI1[Next.js Container 1]
                UI2[Next.js Container 2]
                UI3[Next.js Container N]
            end
            
            subgraph "Container App: agentic-api"
                API1[FastAPI Container 1<br/>1.0 vCPU, 2.0 GB RAM]
                API2[FastAPI Container 2<br/>1.0 vCPU, 2.0 GB RAM]
                API3[FastAPI Container N<br/>Max 10 replicas]
            end
        end
        
        subgraph "Azure AI Foundry"
            MistralDeploy[Mistral Document AI<br/>mistral-document-ai-2505<br/>Managed Deployment]
        end
        
        subgraph "Azure OpenAI Service"
            GPT4o[GPT-4o Deployment<br/>10K TPM Quota<br/>Managed Identity Auth]
        end
        
        AppInsights[📊 Application Insights<br/>Centralized Logging<br/>Distributed Tracing<br/>Custom Metrics]
        
        KeyVault[🔐 Azure Key Vault<br/>Mistral API Key<br/>Secrets Management]
    end
    
    Internet -->|HTTPS| LB
    LB --> UI1 & UI2 & UI3
    UI1 & UI2 & UI3 -->|Internal HTTP| API1 & API2 & API3
    
    API1 & API2 & API3 -->|REST API<br/>API Key from Key Vault| MistralDeploy
    API1 & API2 & API3 -->|REST API<br/>Managed Identity| GPT4o
    API1 & API2 & API3 -->|Retrieve Secrets| KeyVault
    API1 & API2 & API3 -->|Telemetry| AppInsights
    UI1 & UI2 & UI3 -->|Browser Telemetry| AppInsights
    
    style Internet fill:#e1f5ff
    style LB fill:#fff4e1
    style UI1 fill:#e1ffe1
    style UI2 fill:#e1ffe1
    style UI3 fill:#e1ffe1
    style API1 fill:#ffe1e1
    style API2 fill:#ffe1e1
    style API3 fill:#ffe1e1
    style MistralDeploy fill:#ffe1f5
    style GPT4o fill:#f5e1ff
    style AppInsights fill:#f0f0f0
    style KeyVault fill:#fff4cc
```

**Deployment Specifications:**

### Container Apps Configuration
- **Frontend (agentic-ui):**
  - Min replicas: 1
  - Max replicas: 5
  - Scale trigger: HTTP requests
  - Image: Next.js production build
  - Public endpoint: `https://agentic-ui.{domain}`

- **Backend (agentic-api):**
  - Min replicas: 1
  - Max replicas: 10
  - Scale trigger: CPU >70% or concurrent requests >8
  - CPU: 1.0 vCPU (up from 0.5, for PDF processing)
  - Memory: 2.0 GB (up from 1.0 GB, for large PDFs)
  - Ephemeral storage: 10 GB (`/tmp`)
  - Public endpoint: `https://agentic-api.{domain}`

### Auto-Scaling Behavior
- **Scale-out trigger:** 
  - Concurrent requests >8 per replica
  - OR CPU usage >70% sustained for 1 minute
- **Scale-in trigger:**
  - Concurrent requests <3 per replica
  - AND CPU usage <30% sustained for 5 minutes
- **Application-level concurrency limit:** Max 10 concurrent processing jobs (reject with HTTP 503 if exceeded)

### Security Configuration
- **HTTPS Only:** Force HTTPS redirect on load balancer
- **CORS:** Allow frontend origin only (`https://agentic-ui.{domain}`)
- **Managed Identity:** Backend → Azure OpenAI (no API keys)
- **Key Vault:** Mistral API key retrieved at startup
- **No Public IPs:** Internal communication via Container Apps environment network

### Monitoring & Alerts
- **Application Insights:**
  - Distributed tracing enabled (track OCR → Translation flow)
  - Custom metrics: pages processed, OCR latency, translation latency
  - Log analytics: structured JSON logs
  
- **Alert Rules:**
  - Error rate >5% sustained 5 minutes
  - Average processing time >45 seconds/page
  - Memory usage >85%
  - Disk usage (`/tmp`) >80%
  - Azure OpenAI quota >80%
  - API costs >$X/day (configurable threshold)

---

## References

- [PRD: Horology Document Translation](../prd.md)
- [ADR-001: Translation Service Selection](../adr/ADR-001-translation-service.md)
- [ADR-002: OCR Service Selection](../adr/ADR-002-ocr-service.md)
- [ADR-003: Agent Architecture](../adr/ADR-003-agent-architecture.md)
- [ADR-004: Progress Tracking Mechanism](../adr/ADR-004-progress-tracking.md)
- [System Architecture Overview](../docs/architecture/overview.md)
- [Component Details](../docs/architecture/components.md)

---

## Changelog

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2026-02-01 | 1.0 | GitHub Copilot | Initial architecture diagrams created |

---

## Diagram Legend

```mermaid
graph LR
    User[👤 Actor/User]
    System[📦 System/Container]
    Component[⚙️ Component]
    External[🔌 External Service]
    Database[(💾 Data Store)]
    
    User -->|Interaction| System
    System -->|API Call| External
    System -->|Read/Write| Database
    
    style User fill:#e1f5ff
    style System fill:#fff4e1
    style Component fill:#ffe1e1
    style External fill:#ffe1f5
    style Database fill:#e1ffe1
```

**Color Coding:**
- 🟦 **Light Blue:** Users/Actors
- 🟨 **Light Yellow:** Application Containers/Systems
- 🟥 **Light Red:** Internal Components
- 🟪 **Light Purple:** External APIs/Services
- 🟩 **Light Green:** Data Storage
- ⬜ **Gray:** Infrastructure/Monitoring
