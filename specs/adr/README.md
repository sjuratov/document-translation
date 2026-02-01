# Architecture Decision Records (ADRs)

This directory contains Architecture Decision Records for the Horology Document Translation application. ADRs document significant architectural decisions made during the development of the MVP.

## What is an ADR?

An Architecture Decision Record (ADR) captures an important architectural decision made along with its context and consequences. ADRs help team members understand:

- **Why** a particular technology or approach was chosen
- **What** alternatives were considered
- **What** trade-offs were accepted
- **What** risks and mitigations were identified

## ADR Format

Each ADR follows this structure:

- **Status:** Accepted, Proposed, Deprecated, Superseded
- **Date:** Decision date
- **Context:** Problem statement and requirements
- **Decision:** The chosen approach with implementation details
- **Consequences:** Positive and negative outcomes
- **Alternatives Considered:** Other options evaluated and why they were rejected
- **Related Decisions:** Links to other ADRs
- **References:** External documentation

## Current ADRs

### [ADR-001: Translation Service Selection](ADR-001-translation-service.md)
**Decision:** Azure OpenAI GPT-4o  
**Date:** 2026-02-01  
**Status:** Accepted

Selected Azure OpenAI GPT-4o over Azure AI Translator and hybrid approaches for domain-aware translation of horology terminology. Prioritizes accuracy and flexibility through few-shot prompting over cost optimization for MVP scale.

**Key Trade-offs:**
- ✅ Superior domain accuracy via context-aware reasoning
- ✅ Rapid iteration through prompt engineering
- ❌ Higher token costs (~$0.05-0.10 per page vs $0.01)
- ❌ Rate limiting complexity

---

### [ADR-002: OCR Service Selection](ADR-002-ocr-service.md)
**Decision:** Mistral Document AI (mistral-document-ai-2505)  
**Date:** 2026-02-01  
**Status:** Accepted

Selected Mistral Document AI deployed on Azure AI Foundry over Azure Document Intelligence, Tesseract OCR, and Google Cloud Vision for text extraction from PDF documents.

**Key Trade-offs:**
- ✅ State-of-the-art accuracy (≥95% native, ≥90% scanned)
- ✅ Simple REST API integration
- ✅ Azure platform integration (AI Foundry)
- ❌ Third-party dependency (Mistral API reliability)
- ❌ API key authentication (not Managed Identity)

---

### [ADR-003: Agent Architecture Selection](ADR-003-agent-architecture.md)
**Decision:** LangChain with 3-agent system  
**Date:** 2026-02-01  
**Status:** Accepted

Selected LangChain framework with custom 3-agent architecture (Orchestrator, OCR Agent, Translation Agent) over Microsoft Agent Framework, custom orchestration, and workflow engines.

**Key Trade-offs:**
- ✅ Clear separation of concerns (SOLID principles)
- ✅ Native Azure OpenAI integration
- ✅ Tool abstraction for swappable services
- ❌ Framework dependency (~10 packages)
- ❌ Version churn risk (LangChain evolves rapidly)

**Agents:**
- **Orchestrator:** Workflow coordination, SSE progress emission
- **OCR Agent:** Mistral Document AI wrapper, page extraction
- **Translation Agent:** Azure OpenAI wrapper, horology prompts

---

### [ADR-004: Progress Tracking Mechanism](ADR-004-progress-tracking.md)
**Decision:** Server-Sent Events (SSE)  
**Date:** 2026-02-01  
**Status:** Accepted

Selected Server-Sent Events over WebSocket, HTTP polling, long polling, and task queues for real-time progress updates during document processing.

**Key Trade-offs:**
- ✅ Simple implementation (browser EventSource API)
- ✅ Unidirectional fit (server → client only)
- ✅ Auto-reconnection built-in
- ❌ No bi-directional communication
- ❌ No resume support on reconnection (MVP limitation)

---

### [ADR-005: PDF Processing Library (Backend)](ADR-005-pdf-processing-library.md)
**Decision:** PyMuPDF (fitz)  
**Date:** 2026-02-01  
**Status:** Accepted

Selected PyMuPDF over PyPDF2, pdfplumber, and pdf2image for backend PDF page extraction and image rendering for OCR processing.

**Key Trade-offs:**
- ✅ No system dependencies (self-contained, no poppler required)
- ✅ Excellent performance (C-based, 3-5x faster than PyPDF2)
- ✅ High-quality 300 DPI image rendering
- ✅ Memory efficient page-by-page processing
- ❌ Larger package size (~50 MB vs ~2 MB)
- ❌ GPL/AGPL licensing (commercial license needed for proprietary use)

---

### [ADR-006: PDF Viewer (Frontend)](ADR-006-pdf-viewer-frontend.md)
**Decision:** react-pdf  
**Date:** 2026-02-01  
**Status:** Accepted

Selected react-pdf over direct PDF.js, pdfjs-dist, and React-PDF-Viewer for browser-based PDF rendering and page selection interface.

**Key Trade-offs:**
- ✅ React/Next.js native integration
- ✅ Built on proven PDF.js engine
- ✅ TypeScript support with type definitions
- ✅ Lazy loading and virtualization support
- ✅ Worker thread for non-blocking parsing
- ❌ ~100 KB bundle size impact
- ❌ Memory usage with large PDFs (mitigated by virtualization)

---

### [ADR-007: Storage Strategy](ADR-007-storage-strategy.md)
**Decision:** Local File System (Ephemeral Container Storage)  
**Date:** 2026-02-01  
**Status:** Accepted

Selected local filesystem storage over Azure Blob Storage, Cosmos DB, PostgreSQL, and hybrid approaches for temporary file storage during processing.

**Key Trade-offs:**
- ✅ Zero cloud storage costs (~$20-50/month savings)
- ✅ Simplest implementation (native filesystem operations)
- ✅ Fastest performance (<1 ms I/O vs 10-100 ms network)
- ✅ GDPR compliance built-in (automatic deletion)
- ❌ Data loss on container restart (acceptable for ephemeral data)
- ❌ No multi-container scalability (sticky sessions required)
- ❌ Limited to 10 GB per container

---

### [ADR-008: Processing Strategy](ADR-008-processing-strategy.md)
**Decision:** Sequential Processing (One Page at a Time)  
**Date:** 2026-02-01  
**Status:** Accepted

Selected sequential page processing over parallel processing and hybrid batch approaches for OCR and translation workflow.

**Key Trade-offs:**
- ✅ Simplest implementation (linear workflow, easy debugging)
- ✅ No rate limiting complexity (natural API throttling)
- ✅ Predictable resource usage (constant memory/CPU)
- ✅ Granular progress tracking (per-page SSE updates)
- ✅ Easier error handling (isolated page failures)
- ❌ Longer total processing time (10 pages = 5 min vs ~1 min parallel)
- ❌ Underutilized API quotas (2 RPM vs 60 RPM capacity)

**Post-MVP Enhancement:** Parallel processing planned for Phase 2 if user feedback indicates processing time is primary pain point.

---

## Decision Principles

ADRs in this project follow these principles:

1. **MVP-Focused:** Prioritize 8-week timeline and rapid iteration over perfect scalability
2. **Azure-Native:** Prefer Azure services for unified auth, monitoring, and billing
3. **Simplicity Over Optimization:** Choose simple, proven solutions over complex optimizations
4. **Domain Accuracy First:** Translation quality for horology terms is highest priority
5. **Future-Friendly:** Select technologies that can scale post-MVP without wholesale rewrites

## Related Documentation

- [Product Requirements Document](../prd.md) - Full MVP specification
- [Architecture Overview](../docs/architecture/overview.md) - System architecture
- [API Specification](../docs/integration/apis.md) - REST API contracts
- [Technology Stack](../docs/technology/stack.md) - Dependencies and tools

## ADR Process

To propose a new ADR:

1. Copy template (if available) or use existing ADR structure
2. Number sequentially (e.g., ADR-005)
3. Fill out all sections (especially Context and Alternatives)
4. Submit PR for team review
5. Update status to "Accepted" after approval

To supersede an ADR:

1. Create new ADR with updated decision
2. Mark old ADR status as "Superseded by ADR-XXX"
3. Update references in related documents

---

**Last Updated:** 2026-02-01  
**Maintained By:** Engineering Team
