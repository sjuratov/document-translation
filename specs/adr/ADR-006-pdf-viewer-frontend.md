# ADR-006: PDF Viewer (Frontend)

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Frontend Lead  
**Technical Story:** Horology Document Translation MVP

## Context

The frontend needs to render PDF documents in the browser for preview and page selection. Users must be able to view 100MB PDFs with 100+ pages, select specific pages, and navigate smoothly without browser freezing or excessive memory consumption.

### Key Requirements

- Render PDF documents in React/Next.js application
- Support PDFs up to 100MB (100+ pages)
- Enable page selection via checkboxes on individual pages
- Lazy loading for performance (don't render all pages at once)
- Responsive layout for desktop and mobile browsers
- No server-side dependencies for rendering (client-side only)
- TypeScript support with type definitions
- Next.js 16 / React 19 compatibility
- Minimal bundle size impact

### Technical Constraints

- Client-side rendering only (minimize backend load)
- Memory limit: Browser environments typically limit 2-4 GB
- No text layer or annotation layer needed (preview only)
- Must work with react-window for virtualized scrolling
- Target browsers: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- Processing handled by virtualized list (render only visible pages)

## Decision

We will use **react-pdf** as the frontend PDF rendering library.

### Implementation Details

- **Library:** react-pdf version ^7.7.0
- **Underlying Engine:** PDF.js (Mozilla's battle-tested renderer)
- **Worker:** Separate web worker for PDF parsing to avoid blocking UI
- **Virtualization:** Integration with react-window for lazy page rendering
- **Optimization:** Disable textLayer and annotationLayer for faster preview
- **CDN:** Load PDF.js worker from CDN (reduce bundle size)

### Code Example

```tsx
import { Document, Page, pdfjs } from 'react-pdf';
import { VariableSizeList } from 'react-window';

// Configure worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

function PDFViewer({ file, onPageSelect }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());

  return (
    <Document 
      file={file} 
      onLoadSuccess={({ numPages }) => setNumPages(numPages)}
    >
      <VariableSizeList
        height={800}
        itemCount={numPages || 0}
        itemSize={() => 900}  // Estimated page height
        width="100%"
      >
        {({ index, style }) => (
          <div style={style} className="pdf-page-container">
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

## Consequences

### Positive

1. **React/Next.js Integration:** Purpose-built for React with hooks and component API, seamless integration
2. **PDF.js Foundation:** Built on Mozilla's PDF.js (industry standard, powers Firefox's PDF viewer), proven reliability
3. **TypeScript Support:** First-class TypeScript definitions included, type-safe development
4. **Lazy Loading Built-in:** Component-level lazy loading reduces initial render time
5. **Worker Thread Support:** PDF parsing runs in separate worker, keeps UI responsive
6. **Active Maintenance:** Regular updates, compatible with React 19 and Next.js 16
7. **Performance Optimizations:** Can disable text/annotation layers for preview-only use case (3x faster rendering)
8. **Smaller Bundle:** Worker loaded from CDN, main bundle impact ~100 KB

### Negative

1. **Bundle Size:** Adds ~100 KB to client bundle (PDF.js core + react-pdf wrapper)
   - **Mitigation:** Load worker from CDN; acceptable for feature-rich PDF viewer
2. **Memory Usage with Large PDFs:** 100-page PDFs consume significant memory even with lazy loading
   - **Mitigation:** Virtualized rendering with react-window (only render 3-5 visible pages)
   - **Testing:** Verify with 100MB PDFs in Chrome, Firefox, Safari
3. **Limited Customization:** react-pdf abstracts some PDF.js features
   - **Mitigation:** Direct PDF.js access available via getDocument if needed
   - **Impact:** Minimal; our use case is straightforward (page rendering + selection)
4. **Worker Configuration Required:** CDN worker URL must be set globally
   - **Mitigation:** Single configuration line in app initialization
5. **Re-renders on State Change:** Page selection triggers component updates
   - **Mitigation:** Optimize with React.memo for Page components; virtualization limits renders to visible pages only

### Risks and Mitigations

**High Priority:**
- **Browser Memory Exhaustion:** 100MB PDF with 100 pages may crash browser tab
  - **Mitigation:** 
    - Virtualized rendering (only 3-5 pages in DOM at once)
    - Disable text and annotation layers (halves memory usage)
    - Client-side warning for PDFs >50 MB ("Large file, may be slow")
  - **Testing:** Test with 100 MB PDFs across browsers; monitor memory usage

**Medium Priority:**
- **Slow Initial Load:** Large PDFs take time to parse metadata
  - **Mitigation:** 
    - Show loading spinner during Document.onLoadSuccess
    - Worker thread keeps UI responsive
    - Display page count as soon as available (before rendering)
  - **Target:** <3 seconds to show page count for 100MB PDF

## Alternatives Considered

### Alternative 1: PDF.js (Direct Integration)

**Pros:**
- No wrapper library overhead
- Full control over PDF.js API
- Slightly smaller bundle size (~80 KB)
- Maximum customization

**Cons:**
- **Manual React Integration:** Must manually manage canvas rendering, lifecycle, state
- No React-specific hooks or components
- Imperative API vs React's declarative style
- More complex code for page management
- Longer development time (2-3x for equivalent functionality)

**Rejection Rationale:** react-pdf provides 90% of the control with 50% of the code. For MVP timeline (8 weeks), the wrapper's productivity gain outweighs minor bundle size increase. Direct PDF.js integration would slow development significantly.

### Alternative 2: pdfjs-dist

**Pros:**
- Official PDF.js npm package
- Regular updates from Mozilla
- Strong community support

**Cons:**
- **Same as PDF.js Direct Integration:** No React bindings
- Requires building React wrapper from scratch
- Offers no advantage over react-pdf (which uses pdfjs-dist underneath)

**Rejection Rationale:** pdfjs-dist is the underlying engine of react-pdf. Using it directly provides no benefit while requiring significantly more boilerplate code.

### Alternative 3: React-PDF-Viewer

**Pros:**
- Feature-rich UI components (toolbar, zoom controls, thumbnails)
- Dark mode support
- Plugins for annotations, search, etc.

**Cons:**
- **Heavier bundle size:** ~300 KB (3x larger than react-pdf)
- Opinionated UI that may not match design
- More complex API for simple use case
- Includes features we don't need (annotations, bookmarks, etc.)

**Rejection Rationale:** Overkill for MVP. We only need basic page rendering and selection, not a full-featured PDF viewer. The 200 KB extra bundle size and complexity aren't justified.

### Alternative 4: @react-pdf/renderer

**Pros:**
- Great for PDF generation
- React-native style API
- Server-side rendering

**Cons:**
- **Wrong use case:** Designed for creating PDFs, not viewing them
- Cannot render existing PDF documents
- Solves the opposite problem

**Rejection Rationale:** This library is for generating PDFs programmatically (like invoices, reports), not for displaying uploaded user PDFs. Completely misaligned with requirements.

### Alternative 5: Browser's Native PDF Viewer (iframe)

**Approach:**
- Embed PDF in iframe with browser's native viewer
- Use blob URLs or data URIs

**Pros:**
- Zero JavaScript bundle cost
- Browser-optimized rendering
- Built-in zoom, search, print

**Cons:**
- **No programmatic page selection:** Cannot add checkboxes or custom UI over pages
- Cannot control which pages are displayed
- Different UX across browsers (Chrome vs Firefox vs Safari)
- No lazy loading (browser loads entire PDF)
- Poor mobile experience

**Rejection Rationale:** Inability to implement page selection UI is a fatal flaw. Native viewer is read-only; we need interactive controls.

## Related Decisions

- **ADR-005:** Backend PDF processing library (PyMuPDF for server-side extraction)
- **ADR-008:** Sequential processing strategy (complements page selection in UI)
- Frontend uses react-pdf for preview only; backend handles OCR processing

## References

- [react-pdf Documentation](https://github.com/wojtekmaj/react-pdf)
- [react-pdf Examples](https://github.com/wojtekmaj/react-pdf/tree/main/sample)
- [PDF.js Official Site](https://mozilla.github.io/pdf.js/)
- [PRD: Frontend PDF Viewer Implementation](../prd.md#frontend-pdf-viewer-implementation)

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
