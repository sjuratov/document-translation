# ADR-003: Agent Architecture Selection

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Product Owner  
**Technical Story:** Horology Document Translation MVP

## Context

The document translation workflow requires orchestration of multiple AI services (OCR and translation) in a sequential pipeline. We need an architecture that:

- Coordinates OCR → Translation for multiple pages sequentially
- Integrates with Azure OpenAI (translation) and Mistral Document AI (OCR)
- Emits real-time progress updates to frontend via Server-Sent Events
- Handles errors gracefully with retry logic
- Maintains workflow state across page processing
- Supports future extensibility (e.g., parallel processing, additional languages)

### Workflow Requirements

```
For each selected page:
  1. Extract page as image (PyMuPDF)
  2. OCR image → extract text (Mistral Document AI)
  3. Translate text EN→SR (Azure OpenAI GPT-4o)
  4. Emit progress event via SSE
  5. Handle errors and retries
  6. Aggregate results
```

### Technical Constraints

- FastAPI backend (Python 3.11+)
- Sequential processing in MVP (one page at a time)
- No persistent storage (in-memory state only)
- 8-week MVP timeline
- No authentication system (stateless sessions)

### Evaluation Criteria

| Criterion | Weight | Description |
|-----------|--------|-------------|
| **Simplicity** | High | Minimal learning curve, fast MVP implementation |
| **Azure Integration** | High | Native Azure OpenAI support |
| **Tool Abstraction** | High | Clean interface for OCR and translation tools |
| **Error Handling** | Medium | Built-in retry and error recovery |
| **Observability** | Medium | Logging, tracing, debugging support |
| **Future Scalability** | Low | Can evolve to parallel processing post-MVP |

## Decision

We will use **LangChain with a 3-agent system** for workflow orchestration:

1. **Orchestrator Agent:** Workflow coordinator and state manager
2. **OCR Agent:** Text extraction specialist (Mistral Document AI wrapper)
3. **Translation Agent:** Translation specialist (Azure OpenAI wrapper)

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      Orchestrator Agent                         │
│  - Receives page selection from API                             │
│  - Iterates through pages sequentially                          │
│  - Invokes OCR Agent and Translation Agent                      │
│  - Emits SSE progress events                                    │
│  - Aggregates results                                           │
│  - Handles errors and retries                                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┴─────────────┐
                │                           │
                ▼                           ▼
┌───────────────────────────┐   ┌───────────────────────────┐
│      OCR Agent            │   │   Translation Agent       │
│                           │   │                           │
│ Tools:                    │   │ Tools:                    │
│ - ocr_document_page       │   │ - translate_text          │
│   (Mistral Document AI)   │   │   (Azure OpenAI GPT-4o)   │
│ - extract_pdf_page_image  │   │                           │
│   (PyMuPDF wrapper)       │   │ System Prompt:            │
│                           │   │ - Horology domain context │
│ Handles:                  │   │ - 100+ term examples      │
│ - Page extraction         │   │ - Latin script directive  │
│ - Base64 encoding         │   │                           │
│ - API retries (429)       │   │ Handles:                  │
│ - Timeout management      │   │ - Content filtering       │
└───────────────────────────┘   │ - Rate limiting           │
                                │ - Token management        │
                                └───────────────────────────┘
```

### Implementation Details

**LangChain Components:**
- **Framework:** `langchain>=0.1.0`, `langchain-openai>=0.0.5`
- **Agent Type:** Custom Orchestrator (not using built-in agent types)
- **Tool Interface:** LangChain `Tool` abstraction for OCR and translation
- **State Management:** In-memory Python dictionaries (no LangGraph for MVP)

**Agent Responsibilities:**

**1. Orchestrator Agent:**
```python
class OrchestratorAgent:
    def __init__(self, ocr_agent, translation_agent):
        self.ocr_agent = ocr_agent
        self.translation_agent = translation_agent
    
    async def process_document(self, pdf_path, pages, sse_emitter):
        results = []
        for i, page_num in enumerate(pages):
            try:
                # OCR stage
                sse_emitter.emit({"stage": "ocr", "page": i+1, "total": len(pages)})
                ocr_result = await self.ocr_agent.run(page_num, pdf_path)
                
                # Translation stage
                sse_emitter.emit({"stage": "translation", "page": i+1, "total": len(pages)})
                translation = await self.translation_agent.run(ocr_result)
                
                results.append(translation)
                sse_emitter.emit({"stage": "complete", "page": i+1, "total": len(pages)})
            except Exception as e:
                sse_emitter.emit({"stage": "error", "page": i+1, "error": str(e)})
                # Handle retry or skip logic
        
        return results
```

**2. OCR Agent:**
```python
from langchain.tools import Tool

ocr_tool = Tool(
    name="ocr_document_page",
    description="Extract text from PDF page using Mistral Document AI",
    func=lambda args: call_mistral_ocr_api(args["page"], args["pdf_path"])
)

class OCRAgent:
    def __init__(self, ocr_tool):
        self.tool = ocr_tool
    
    async def run(self, page_num, pdf_path):
        return await self.tool.arun({"page": page_num, "pdf_path": pdf_path})
```

**3. Translation Agent:**
```python
from langchain_openai import AzureChatOpenAI
from langchain.tools import Tool

llm = AzureChatOpenAI(
    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
    azure_deployment=os.getenv("AZURE_OPENAI_DEPLOYMENT_NAME"),
    api_version="2024-08-01-preview",
    temperature=0.3
)

translation_tool = Tool(
    name="translate_text",
    description="Translate English text to Serbo-Croatian with horology expertise",
    func=lambda text: llm.invoke([
        {"role": "system", "content": HOROLOGY_PROMPT},
        {"role": "user", "content": text}
    ]).content
)

class TranslationAgent:
    def __init__(self, translation_tool):
        self.tool = translation_tool
    
    async def run(self, text):
        return await self.tool.arun(text)
```

### Why Not LangGraph?

LangGraph is powerful for complex workflows but **rejected for MVP** because:
- Adds unnecessary complexity for sequential processing
- Steeper learning curve (delays MVP)
- State persistence features not needed (in-memory only)
- Graph visualization overhead not valuable for linear workflow

**Post-MVP:** Consider LangGraph when adding parallel processing or conditional branching.

## Consequences

### Positive

1. **Clear Separation of Concerns:** Each agent has single responsibility (SOLID principles)
2. **LangChain Integration:** Native Azure OpenAI support via `langchain-openai`
3. **Tool Abstraction:** LangChain `Tool` interface makes OCR and translation swappable
4. **Testability:** Agents can be unit tested independently with mocked tools
5. **Observability:** LangChain's built-in tracing and logging
6. **Extensibility:** Easy to add new agents (e.g., post-processing, quality scoring)
7. **Community:** Large LangChain ecosystem, extensive documentation
8. **Async Support:** LangChain supports async operations for better performance

### Negative

1. **Dependency Weight:** LangChain adds ~10 dependencies to project
   - **Mitigation:** Acceptable for value gained; all well-maintained packages
2. **Version Churn:** LangChain evolves rapidly, breaking changes possible
   - **Mitigation:** Pin versions in `pyproject.toml`; update deliberately
3. **Abstraction Overhead:** LangChain Tool wrapper adds indirection
   - **Mitigation:** Minimal performance impact; benefit of swappable tools outweighs cost
4. **Learning Curve:** Team must learn LangChain concepts (agents, tools, chains)
   - **Mitigation:** Skills guide at `.github/skills/ms-agent-framework/SKILL.md` available; 1-2 days onboarding
5. **Over-Engineering Risk:** LangChain powerful for simple sequential workflow
   - **Mitigation:** Use minimal subset of features; avoid unnecessary complexity

### Risks and Mitigations

**Medium Priority:**
- **Framework Lock-in:** Deep integration with LangChain makes migration difficult
  - **Mitigation:** Isolate agent logic in dedicated module; use dependency injection
  - **Alternative Path:** Can refactor to simpler approach post-MVP if needed

**Low Priority:**
- **Performance Overhead:** LangChain abstraction adds latency
  - **Mitigation:** Test with target workloads; optimize if needed
  - Latency budget: OCR 20s + Translation 10s = 30s total; LangChain adds <100ms

## Alternatives Considered

### Alternative 1: Microsoft Agent Framework (Semantic Kernel)

**Approach:**
- Use Microsoft's Semantic Kernel for agent orchestration
- Skills guide available at `.github/skills/ms-agent-framework/SKILL.md`

**Pros:**
- **Microsoft Native:** Official Microsoft framework, tighter Azure integration
- **Type Safety:** Strong TypeScript support (also available in Python)
- **Enterprise Focus:** Designed for production enterprise scenarios
- **Planner:** Built-in planning capabilities for complex workflows

**Cons:**
- **Smaller Ecosystem:** Less community adoption than LangChain (fewer examples, plugins)
- **Python Support:** Python SDK less mature than TypeScript version
- **Steeper Learning Curve:** More concepts (kernel, skills, planners, memory)
- **Overhead for MVP:** Enterprise features unnecessary for simple sequential workflow
- **Documentation:** Less comprehensive Python documentation compared to LangChain

**Rejection Rationale:** LangChain's larger ecosystem and simpler mental model better suited for MVP timeline. Semantic Kernel's planning and enterprise features over-engineered for sequential page processing. Better fit for complex multi-step reasoning workflows.

**Post-MVP Consideration:** Revisit if adding advanced planning (e.g., adaptive quality based on document type) or migrating to TypeScript backend.

### Alternative 2: Custom Python Orchestration (No Framework)

**Approach:**
- Implement workflow coordination in plain Python
- Direct function calls: `ocr_page()` → `translate_text()`

**Pros:**
- **Zero Dependencies:** No framework overhead
- **Full Control:** Complete visibility into execution flow
- **Simplicity:** Straightforward imperative code
- **Performance:** No abstraction overhead

**Cons:**
- **Reinventing the Wheel:** Manually implement retry logic, error handling, tracing
- **No Standardization:** Custom patterns harder for new team members to understand
- **Testing Overhead:** Manual mocking of API calls (LangChain tools easier to mock)
- **Future Extensions:** Adding features (parallel processing, caching) requires custom implementation
- **Observability:** Manual instrumentation for logging, tracing

**Rejection Rationale:** Time savings from LangChain's built-in features (retry logic, tracing, tool abstraction) outweigh dependency cost. Estimated 3-4 days saved vs custom implementation for error handling and testing infrastructure alone.

**Simplicity Trade-off:**
- Custom = simple code, complex maintenance (reinvent patterns)
- LangChain = learn once, reuse patterns (leverage ecosystem)

For 8-week MVP with post-launch extensibility, LangChain chosen.

### Alternative 3: Apache Airflow

**Approach:**
- Model workflow as Airflow DAG
- Each page as a task: `ocr_page_1` → `translate_page_1` → `combine`

**Pros:**
- **Proven Orchestration:** Battle-tested workflow engine
- **UI Dashboard:** Built-in monitoring and visualization
- **Retry Logic:** Native task retry and error handling
- **Parallel Execution:** Can parallelize page processing easily

**Cons:**
- **Infrastructure Overhead:** Requires Airflow server, database, workers
- **Overkill for MVP:** Designed for batch ETL workflows, not real-time request-response
- **Deployment Complexity:** Additional container for Airflow vs single FastAPI app
- **Latency:** Airflow scheduler overhead unsuitable for sub-minute processing
- **Learning Curve:** Team must learn Airflow concepts (DAGs, operators, XCom)

**Rejection Rationale:** Airflow designed for scheduled batch jobs (hours/days), not interactive real-time processing (seconds/minutes). Infrastructure complexity incompatible with MVP timeline and "no auth" stateless requirement.

**Post-MVP Consideration:** If pivoting to batch translation service (nightly processing of hundreds of documents), Airflow becomes relevant.

### Alternative 4: Azure Durable Functions

**Approach:**
- Implement workflow as Durable Function orchestration
- Activity functions for OCR and translation

**Pros:**
- **Azure Native:** Fully managed, no infrastructure management
- **Built-in State:** Checkpoint/restart on failures
- **Parallel Execution:** Fan-out/fan-in patterns for parallel pages
- **Monitoring:** Azure Monitor integration

**Cons:**
- **Language Lock-in:** Requires .NET or Node.js (Python support experimental)
- **Architectural Mismatch:** Current stack is FastAPI (Python), not Azure Functions
- **Cold Start Latency:** Functions may have cold start delays
- **Local Development:** Requires Azure Functions Core Tools, more complex than FastAPI
- **Cost Model:** Pay-per-execution vs Container Apps flat pricing

**Rejection Rationale:** Requires rewriting entire backend from FastAPI to Azure Functions. Architectural disruption too large for single orchestration requirement. LangChain within existing FastAPI app more pragmatic.

**Post-MVP Consideration:** If migrating to event-driven architecture or serverless model, worth re-evaluating.

## Related Decisions

- **ADR-001:** Translation Service (Azure OpenAI GPT-4o integrated via Translation Agent)
- **ADR-002:** OCR Service (Mistral Document AI integrated via OCR Agent)
- **ADR-004:** Progress Tracking (SSE events emitted by Orchestrator Agent)

## References

- [LangChain Documentation](https://python.langchain.com/)
- [LangChain Azure OpenAI Integration](https://python.langchain.com/docs/integrations/platforms/microsoft)
- [PRD Section: LangChain Agent Architecture](../prd.md#langchain-agent-architecture)
- [MS Agent Framework Skill](/.github/skills/ms-agent-framework/SKILL.md)
- [Microsoft Semantic Kernel](https://learn.microsoft.com/semantic-kernel/)

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
