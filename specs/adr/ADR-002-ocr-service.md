# ADR-002: OCR Service Selection

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Product Owner  
**Technical Story:** Horology Document Translation MVP

## Context

The document translation application must extract text from both native (text-based) PDFs and scanned (image-based) PDFs before translation. We need an OCR service that:

- Handles both native and scanned PDFs with high accuracy
- Integrates with Azure infrastructure (prefer managed services)
- Supports page-by-page processing for large documents (100MB, 100+ pages)
- Returns structured text preserving document layout
- Meets performance targets: <20 seconds per page average

### Evaluation Criteria

| Criterion | Weight | Description |
|-----------|--------|-------------|
| **Accuracy** | High | ≥95% for printed text, ≥90% for scanned documents |
| **Integration Complexity** | High | Must integrate with FastAPI + LangChain agent framework |
| **Performance** | High | <20 seconds per page average |
| **Cost** | Medium | Within MVP budget (~$300/month total infrastructure) |
| **Azure Native** | Medium | Prefer Azure services for unified auth and monitoring |
| **Flexibility** | Low | Ability to customize OCR parameters |

### Technical Constraints

- FastAPI backend with LangChain agent architecture
- Sequential page processing (no parallelization in MVP)
- Local storage only (PDF pages extracted as temporary image files)
- Azure deployment via Container Apps
- Managed Identity authentication preferred

## Decision

We will use **Mistral Document AI (mistral-document-ai-2505)** deployed on Azure AI Foundry as the OCR service.

### Implementation Details

- **Deployment:** Mistral Document AI model on Azure AI Foundry
- **Integration:** LangChain OCR Agent with custom tool wrapper
- **API Protocol:** REST API with base64-encoded image payload
- **Image Format:** PNG at 300 DPI (extracted via PyMuPDF)
- **Authentication:** API key (stored in environment variables locally, Azure Key Vault in production)
- **Timeout:** 120 seconds per request
- **Retry Strategy:** Exponential backoff on 429 rate limits (max 3 retries)

### Tool Implementation Pattern

```python
from langchain.tools import Tool
import base64
import requests

def ocr_document_page(page_num: int, pdf_path: str) -> str:
    """Extract text from PDF page using Mistral Document AI."""
    # Extract page as PNG image (300 DPI)
    img_base64 = extract_page_as_image(pdf_path, page_num, dpi=300)
    
    # Call Mistral Document AI REST API
    response = requests.post(
        endpoint,
        headers={"Authorization": f"Bearer {api_key}"},
        json={"image": f"data:image/png;base64,{img_base64}"},
        timeout=120
    )
    
    return response.json()["text"]

ocr_tool = Tool(
    name="ocr_document_page",
    description="Extract text from a PDF page using Mistral Document AI",
    func=ocr_document_page
)
```

### Page Extraction Strategy

- Use **PyMuPDF (fitz)** for page-to-image conversion
- 300 DPI resolution (optimal balance: accuracy vs file size)
- PNG format (better quality than JPEG for text)
- Base64 encode for REST API transmission
- Delete temporary image files immediately after OCR

## Consequences

### Positive

1. **State-of-the-Art Accuracy:** Mistral Document AI achieves high accuracy on both printed and scanned documents
2. **Azure Integration:** Deployed on Azure AI Foundry, unified with Azure OpenAI infrastructure
3. **Simple API:** REST API integration straightforward (vs complex SDKs)
4. **Flexible Deployment:** Can be hosted on Azure AI Foundry with managed scaling
5. **Skill Documentation:** Pre-existing skill guide at `.github/skills/mistral-document-ai/SKILL.md` accelerates implementation
6. **Multi-Format Support:** Handles both native and scanned PDFs without separate logic
7. **Layout Preservation:** Returns structured text with basic formatting retained

### Negative

1. **API Key Management:** Requires API key authentication (not Managed Identity)
   - **Mitigation:** Store in Azure Key Vault in production, environment variables for local dev
2. **Third-Party Dependency:** Mistral API reliability outside Azure's control
   - **Mitigation:** Comprehensive retry logic, timeout handling, error monitoring
3. **Rate Limiting Complexity:** Must handle 429 responses gracefully
   - **Mitigation:** Exponential backoff, max 3 retries, clear error messages to users
4. **Image Conversion Overhead:** PDF-to-image conversion adds processing time
   - **Mitigation:** PyMuPDF is fast (~1-2s per page); acceptable within <20s target
5. **Base64 Encoding Size:** Increases payload size by ~33%
   - **Mitigation:** Acceptable for REST API; 300 DPI PNG typically <2MB per page
6. **Cost Uncertainty:** Pricing may vary; usage-based billing harder to predict
   - **Mitigation:** Monitor API costs via Azure Cost Management; set budget alerts

### Risks and Mitigations

**High Priority:**
- **API Reliability:** Mistral API downtime or degraded performance
  - Monitor via Application Insights
  - Log API latency and error rates
  - Alert on >5% error rate sustained for 5 minutes
  - **Contingency:** Document fallback to Azure Document Intelligence (post-MVP)

**Medium Priority:**
- **OCR Accuracy Variability:** Poor quality scans may produce incorrect text
  - Test with low, medium, high quality scanned PDFs during development
  - Provide side-by-side view so users can verify OCR results
  - Allow manual retry for failed pages

**Low Priority:**
- **Quota Exhaustion:** Hitting API rate limits during high usage
  - Request adequate quota from provider
  - Implement application-level rate limiting (max 10 concurrent jobs)
  - Return HTTP 503 when capacity reached

## Alternatives Considered

### Alternative 1: Azure Document Intelligence (formerly Form Recognizer)

**Pros:**
- **Azure Native:** Full Managed Identity support, seamless Azure integration
- **Proven Track Record:** Mature service with high availability SLA
- **Rich Features:** Layout analysis, table extraction, form recognition
- **Predictable Pricing:** Clear per-page pricing model ($0.001-0.01 per page)
- **SDK Support:** Official Python SDK with async support

**Cons:**
- **Higher Cost:** ~$0.01 per page vs Mistral's potentially lower pricing
- **Complexity Overhead:** Feature-rich API requires more configuration for simple OCR
- **SDK Overhead:** Heavier SDK increases dependencies (vs simple REST API)
- **Over-Engineering:** Layout and form analysis unnecessary for pure text extraction

**Rejection Rationale:** Higher cost and unnecessary features for MVP requirements. Mistral Document AI's specialized focus on document OCR better matches our use case. Azure Document Intelligence more suited for structured form extraction, which we don't need.

**Post-MVP Consideration:** Viable fallback option if Mistral API proves unreliable; can switch with minimal LangChain tool refactoring.

### Alternative 2: Tesseract OCR (Open Source)

**Pros:**
- **Zero API Cost:** Self-hosted, no per-page fees
- **Full Control:** No external dependencies or rate limits
- **Privacy:** OCR processing stays within container boundaries
- **Offline Capable:** No internet dependency for OCR

**Cons:**
- **Lower Accuracy:** ~85-90% vs 95%+ for cloud services, especially on scanned documents
- **System Dependencies:** Requires Tesseract installation in Docker container (larger image)
- **Manual Tuning:** Requires preprocessing (deskewing, noise removal) for optimal results
- **Performance:** Slower than cloud APIs without GPU acceleration
- **Maintenance Burden:** Self-managed updates, language pack management

**Rejection Rationale:** Lower accuracy unacceptable for horology technical documents where precision matters. Cost savings (~$50-100/month) not significant enough to justify accuracy degradation and maintenance overhead for MVP.

**Post-MVP Consideration:** Could be used for bulk processing or cost-sensitive users as a "standard quality" option alongside premium OCR.

### Alternative 3: Google Cloud Vision API

**Pros:**
- **High Accuracy:** Proven OCR accuracy comparable to Mistral
- **Mature Service:** Long-standing product with extensive documentation
- **Straightforward API:** Simple REST API similar to Mistral
- **Language Support:** Excellent multi-language support including Serbo-Cyrillic

**Cons:**
- **Multi-Cloud Complexity:** Introduces GCP dependency alongside Azure
- **Cross-Cloud Auth:** Requires separate GCP service account, key management
- **Monitoring Fragmentation:** Separate observability stack (Cloud Monitoring vs Application Insights)
- **Billing Complexity:** Separate GCP billing vs unified Azure invoice
- **Network Latency:** Cross-cloud API calls may add latency

**Rejection Rationale:** Multi-cloud operational complexity outweighs any marginal accuracy benefits. Unified Azure platform preferred for MVP simplicity (single auth, monitoring, billing). Mistral on Azure AI Foundry achieves comparable accuracy within Azure ecosystem.

### Alternative 4: Hybrid OCR (Native PDF Text + Mistral for Scans)

**Approach:**
- Extract text directly from native PDFs using PyMuPDF's `get_text()`
- Only use Mistral OCR for scanned pages (detected via image content analysis)

**Pros:**
- **Cost Optimization:** Avoid OCR API costs for native PDFs (~50-70% of documents)
- **Faster Processing:** Direct text extraction <1s vs OCR ~10-15s
- **Perfect Accuracy:** Native text extraction is 100% accurate (no OCR errors)

**Cons:**
- **Detection Complexity:** Reliably detecting scanned vs native pages is non-trivial
  - PyMuPDF `get_text()` returns empty for image-only pages (simple)
  - But some PDFs mix text and scanned pages (complex)
- **Edge Cases:** Hybrid PDFs with mixed page types require per-page logic
- **Testing Overhead:** Need to test both code paths thoroughly
- **User Confusion:** Different processing times for different page types may confuse users

**Rejection Rationale:** Added complexity not justified for MVP. Unified OCR path provides consistent UX and simpler debugging. Native text extraction optimization can be added post-MVP if cost becomes an issue.

**Post-MVP Consideration:** Implement as optimization when usage data shows significant native PDF traffic.

## Related Decisions

- **ADR-001:** Translation Service (Azure OpenAI GPT-4o)
- **ADR-003:** Agent Architecture (LangChain 3-agent system with OCR Agent tool)
- **ADR-004:** Progress Tracking (SSE for OCR progress updates)

## References

- [Mistral Document AI Skill Guide](/.github/skills/mistral-document-ai/SKILL.md)
- [Mistral AI Documentation](https://docs.mistral.ai/capabilities/document_ai/)
- [PRD Section: Feature 4 - OCR Processing](../prd.md#feature-4-ocr-processing-with-mistral-document-ai)
- [Azure AI Foundry Documentation](https://learn.microsoft.com/azure/ai-studio/)
- [PyMuPDF Documentation](https://pymupdf.readthedocs.io/)

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
