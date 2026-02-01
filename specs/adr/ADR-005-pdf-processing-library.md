# ADR-005: PDF Processing Library (Backend)

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Technical Lead  
**Technical Story:** Horology Document Translation MVP

## Context

The backend needs to extract individual pages from PDF documents and convert them to images for OCR processing with Mistral Document AI. The library must handle PDFs up to 100MB, support both native and scanned documents, and extract pages efficiently for sequential processing.

### Key Requirements

- Extract individual pages from PDF documents as high-quality images
- Support PDFs up to 100MB in size
- Convert pages to PNG format at 300 DPI for optimal OCR accuracy
- Handle both text-based (native) and image-based (scanned) PDFs
- Fast processing with minimal memory overhead
- No system-level dependencies (must work in containerized environment)
- Python 3.11+ compatibility
- Integration with FastAPI backend

### Technical Constraints

- Sequential page processing (one page at a time)
- Target DPI: 300 (balance between OCR accuracy and file size)
- Output format: PNG for lossless quality
- Base64 encoding required for Mistral Document AI API
- Container environment: Azure Container Apps (2 GB memory)
- Processing timeout: <5 seconds per page extraction

## Decision

We will use **PyMuPDF (fitz)** as the primary PDF processing library for the backend.

### Implementation Details

- **Library:** PyMuPDF (fitz) version ≥1.23.0
- **Page Extraction:** `document.load_page()` for zero-based page access
- **Image Rendering:** `page.get_pixmap()` with zoom matrix for DPI control
- **Output Format:** PNG via `pixmap.tobytes("png")`
- **DPI Setting:** 300 DPI (zoom factor = 300/72 = 4.167x)
- **Color Mode:** RGB without alpha channel for smaller file sizes
- **Memory Management:** Close document handle after extraction

### Code Example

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

## Consequences

### Positive

1. **No System Dependencies:** PyMuPDF is self-contained with no external dependencies (unlike pdf2image which requires poppler-utils), simplifying containerization
2. **Excellent Performance:** Written in C with Python bindings, significantly faster than pure Python libraries (3-5x faster than PyPDF2)
3. **High Image Quality:** Produces superior rendering quality at 300 DPI, critical for accurate OCR
4. **Memory Efficient:** Processes pages individually without loading entire document into memory
5. **Flexible DPI Control:** Precise zoom matrix allows exact DPI specification for OCR optimization
6. **Comprehensive PDF Support:** Handles complex PDFs with embedded fonts, vector graphics, and various compression formats
7. **Single Library Solution:** Combines PDF reading and image rendering in one package, reducing dependency chain
8. **Battle-Tested:** Widely used in production (6M+ downloads/month on PyPI), mature and stable

### Negative

1. **Larger Package Size:** ~50MB installed vs ~2MB for PyPDF2
   - **Mitigation:** Acceptable for container deployment; benefits outweigh size cost
2. **GPL/AGPL Licensing:** Commercial use requires commercial license or AGPL compliance
   - **Mitigation:** MVP is open-source (MIT license compatible with AGPL); commercial license if needed for proprietary use
3. **Learning Curve:** API differs from PyPDF2/pdfplumber conventions
   - **Mitigation:** Excellent documentation and examples available; limited surface area for our use case (page extraction only)
4. **Memory Usage at High DPI:** 300 DPI pages can consume 20-30 MB per page in memory
   - **Mitigation:** Process sequentially and close handles after each page; adequate for 2 GB container memory
5. **No Text Extraction Needed:** PyMuPDF has text extraction capabilities we don't use (OCR handles text)
   - **Impact:** Negligible; image rendering is the priority

### Risks and Mitigations

**High Priority:**
- **Large File Processing:** 100MB PDFs with 100+ pages may cause issues
  - **Mitigation:** Sequential processing with immediate cleanup after each page
  - **Testing:** Validate with 50MB, 75MB, 100MB PDFs
  - **Monitor:** Track memory usage per page extraction in production

**Medium Priority:**
- **PNG File Size:** 300 DPI PNG pages can be 2-5 MB each
  - **Mitigation:** Disable alpha channel (alpha=False) to reduce size; OCR API can handle large images
  - **Alternative Considered:** JPEG at high quality, rejected due to lossy compression affecting OCR accuracy

## Alternatives Considered

### Alternative 1: PyPDF2

**Pros:**
- Lightweight (~2 MB installed)
- Pure Python, easier to debug
- Simple API for basic PDF operations
- MIT license (fully open-source)

**Cons:**
- **No built-in image rendering:** Cannot convert pages to images directly
- Requires additional library (Pillow + pdf2image) for rendering
- pdf2image depends on poppler-utils (system dependency, complicates container setup)
- Much slower performance (pure Python)
- Poor handling of complex PDFs (embedded fonts, compression)

**Rejection Rationale:** Lack of native image rendering is a deal-breaker. Adding pdf2image introduces poppler system dependency, which conflicts with our no-dependencies requirement. The two-library approach adds complexity and failure points.

### Alternative 2: pdfplumber

**Pros:**
- Excellent text extraction (better than PyPDF2)
- Built on pdfminer.six (robust parsing)
- Good for data extraction from tables and structured PDFs
- MIT license

**Cons:**
- **No image rendering capabilities:** Focused on text extraction, not page-to-image conversion
- Still requires pdf2image + poppler for rendering
- Slower than PyMuPDF for our use case
- Overkill for simple page extraction

**Rejection Rationale:** No built-in rendering; same poppler dependency issue as PyPDF2. We don't need advanced text extraction (OCR handles that), so pdfplumber's strengths don't apply.

### Alternative 3: pdf2image

**Pros:**
- Designed specifically for PDF-to-image conversion
- Good quality output
- Simple API for rendering

**Cons:**
- **System Dependency on poppler-utils:** Requires apt-get install poppler-utils or brew install poppler  
  - Container image bloat (250+ MB for poppler)
  - Additional failure point (missing system library)
  - Complicates CI/CD and local development setup
- Slower than PyMuPDF (calls external process)
- Not a standalone Python library (wrapper around poppler)

**Rejection Rationale:** System dependency on poppler-utils unacceptable for MVP. While pdf2image is a good tool, the OS-level installation requirement conflicts with our containerization requirements and simplicity goals.

### Alternative 4: Pillow + ReportLab

**Approach:**
- Use ReportLab to read PDF
- Use Pillow (PIL) to render pages

**Pros:**
- Both are lightweight and pure Python
- Widely used libraries
- MIT license

**Cons:**
- **ReportLab is for PDF generation, not parsing:** Not designed for reading/rendering existing PDFs
- Poor support for complex PDFs
- Pillow alone cannot render PDFs
- Would still need another library (back to PyPDF2 or PyMuPDF)

**Rejection Rationale:** Misaligned tool selection; ReportLab excels at PDF creation, not reading. This approach doesn't solve the core problem.

## Related Decisions

- **ADR-002:** OCR Service selection (Mistral Document AI requires base64-encoded images)
- **ADR-006:** Frontend PDF Viewer selection (react-pdf for browser rendering)
- **ADR-008:** Sequential processing strategy (PyMuPDF's efficient page-by-page extraction supports this)

## References

- [PyMuPDF Documentation](https://pymupdf.readthedocs.io/)
- [PyMuPDF GitHub Repository](https://github.com/pymupdf/PyMuPDF)
- [PRD: PDF Processing Implementation Details](../prd.md#pdf-processing-implementation-details)
- [Mistral Document AI Skill](../../.github/skills/mistral-document-ai/SKILL.md)

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
