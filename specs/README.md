# Document Translation MVP - Specifications

This directory contains all specifications, architecture decisions, and implementation plans for the Document Translation MVP.

## 📚 Documentation Structure

```
specs/
├── README.md                          ← You are here
├── prd.md                             ← Product Requirements Document (v1.1)
├── adr/                               ← Architecture Decision Records
│   ├── README.md
│   ├── ADR-001-translation-service.md
│   ├── ADR-002-ocr-service.md
│   ├── ADR-003-agent-architecture.md
│   ├── ADR-004-progress-tracking.md
│   ├── ADR-005-pdf-processing-library.md
│   ├── ADR-006-pdf-viewer-frontend.md
│   ├── ADR-007-storage-strategy.md
│   └── ADR-008-processing-strategy.md
├── tasks/                             ← Implementation tasks
│   ├── architecture-diagrams.md       ← Mermaid diagrams (L0-L3)
│   └── task-list.md                   ← 62 tasks across 7 phases
├── features/                          ← Feature specifications
│   ├── ai-chat-interface.md
│   └── spec2cloud-workflow.md
└── docs/                              ← Technical documentation
    ├── README.md
    ├── architecture/
    ├── infrastructure/
    ├── integration/
    └── technology/
```

## 🎯 Quick Start

### For Product Managers
Start with **[prd.md](prd.md)** to understand:
- Product vision and goals
- User personas and success metrics
- Features and acceptance criteria
- 8-week timeline with 7 phases

### For Architects
Review **[adr/](adr/)** for technical decisions:
- ADR-001: Why Azure OpenAI GPT-4o for translation
- ADR-002: Why Mistral Document AI for OCR
- ADR-003: Why LangChain 3-agent architecture
- ADR-004-008: Technology stack choices

### For Developers
Start with **[tasks/](tasks/)**:
1. Review [architecture-diagrams.md](tasks/architecture-diagrams.md) for system design
2. Follow [task-list.md](tasks/task-list.md) for implementation (62 tasks)

## 🏗️ Architecture Overview

### Technology Stack
- **Frontend**: Next.js 16, React 19, TypeScript, react-pdf
- **Backend**: Python FastAPI, LangChain, PyMuPDF, uv
- **OCR**: Mistral Document AI (Azure AI Foundry)
- **Translation**: Azure OpenAI GPT-4o
- **Storage**: Local file system (MVP)
- **Progress**: Server-Sent Events (SSE)

### Agent Architecture
```
Orchestrator Agent
    ├── OCR Agent (Mistral Document AI wrapper)
    └── Translation Agent (Azure OpenAI GPT-4o wrapper)
```

### Workflow
1. User uploads PDF (max 100MB)
2. Frontend displays PDF preview (react-pdf)
3. User selects pages (All, Range, or Individual)
4. Backend processes sequentially:
   - OCR each page with Mistral
   - Translate each page with GPT-4o
   - Stream progress via SSE
5. Display original + translated side-by-side
6. Download translated document

## 📊 Project Timeline

| Phase | Weeks | Focus | Tasks |
|-------|-------|-------|-------|
| 1 | 1-2 | Setup & Upload | 22 tasks |
| 2 | 3 | Page Selection | 9 tasks |
| 3 | 4 | OCR Integration | 10 tasks |
| 4 | 5 | Translation + Term Formatting | 16 tasks |
| 5 | 6 | Agent Orchestration | 12 tasks |
| 6 | 7 | UI/UX + Download | 16 tasks |
| 7 | 8 | Testing & Launch | 12 tasks |

**Total**: 74 tasks, ~360 hours, 8 weeks

## 🎓 Domain Focus

**Horology** (watches, clocks, timekeeping)
- Specialized terminology translation (EN → Serbo-Croatian)
- GPT-4o few-shot prompting with horology glossary (100+ terms)
- Expert validation during testing phase

## 📋 Key Decisions

| Decision | Choice | ADR |
|----------|--------|-----|
| Translation Service | Azure OpenAI GPT-4o | [ADR-001](adr/ADR-001-translation-service.md) |
| OCR Service | Mistral Document AI | [ADR-002](adr/ADR-002-ocr-service.md) |
| Agent Framework | LangChain | [ADR-003](adr/ADR-003-agent-architecture.md) |
| Progress Tracking | SSE | [ADR-004](adr/ADR-004-progress-tracking.md) |
| PDF Processing | PyMuPDF | [ADR-005](adr/ADR-005-pdf-processing-library.md) |
| PDF Viewer | react-pdf | [ADR-006](adr/ADR-006-pdf-viewer-frontend.md) |
| Storage | Local File System | [ADR-007](adr/ADR-007-storage-strategy.md) |
| Processing | Sequential | [ADR-008](adr/ADR-008-processing-strategy.md) |

## ✅ MVP Scope

### Included
- ✅ PDF upload (max 100MB)
- ✅ PDF visualization with react-pdf
- ✅ Page selection (All, Range, Individual)
- ✅ OCR with Mistral Document AI
- ✅ Translation EN → Serbo-Croatian with GPT-4o
- ✅ **Document Fidelity**: Preserve images, tables, headers, paragraphs
- ✅ **Idiomatic Translation**: Natural Serbian, not literal word-for-word
- ✅ **Horology Term Formatting**: **Bold Serbian** (*Italic English*) every occurrence
- ✅ **Markdown Output**: All translations formatted in Markdown
- ✅ **Term Indices**: English-Serbian and Serbian-English glossaries at end
- ✅ Side-by-side original/translated display
- ✅ Progress bar with SSE
- ✅ Download translated document (.md format)

### Excluded (Post-MVP)
- ❌ Edit translation before downloading
- ❌ User authentication
- ❌ Cloud storage (Azure Blob)
- ❌ Multi-language support beyond EN→SR
- ❌ Parallel page processing
- ❌ Translation memory/caching

## 🔒 Security & Privacy

- **API Keys**: Environment variables (Mistral), Azure Key Vault (production)
- **Authentication**: EntraID OAuth for Azure OpenAI, API Key for Mistral
- **Data Retention**: 1-hour automatic cleanup
- **GDPR**: Local storage, no persistent user data
- **Validation**: MIME type + magic bytes for uploads

## 📈 Success Metrics

1. **Translation Accuracy**: 95%+ for horology terms (expert validation)
2. **Processing Time**: <30s per page (OCR + translation)
3. **User Satisfaction**: 4.0+ rating (beta testers)
4. **System Performance**: 100MB PDFs processed successfully

## 🚀 Getting Started

1. **Read**: [prd.md](prd.md) for product overview
2. **Review**: [adr/README.md](adr/README.md) for architecture decisions
3. **Visualize**: [tasks/architecture-diagrams.md](tasks/architecture-diagrams.md) for system design
4. **Implement**: [tasks/task-list.md](tasks/task-list.md) for development tasks

## 📝 Document Versions

- **PRD**: v1.2 (Technical review + Translation output requirements)
- **ADRs**: 8 decisions documented
- **Tasks**: 74 tasks across 7 phases
- **Last Updated**: February 1, 2026

## 🤝 Contributing

For questions or updates:
1. Review existing specs first
2. Update relevant documents (PRD, ADRs, tasks)
3. Increment version numbers
4. Document changes in AGENTS.md

---

**Ready to build?** Start with Phase 1 tasks in [task-list.md](tasks/task-list.md)!
