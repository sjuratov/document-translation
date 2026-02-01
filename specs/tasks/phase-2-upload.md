# Phase 2: PDF Upload Enhancement & Page Selection

**Duration:** Week 3  
**Goal:** Complete PDF upload system and implement flexible page selection interface

---

## PHASE2-001: Enhanced File Upload Error Handling

**Title:** Improve error messaging and recovery for upload failures

**Description:**
Enhance upload error handling with specific error codes, user-friendly messages, and recovery suggestions.

**Dependencies:** PHASE1-006

**Estimated Hours:** 3

**Acceptance Criteria:**
- [ ] Categorized error types (file_too_large, invalid_format, corrupted_pdf, storage_full)
- [ ] User-friendly error messages for each type
- [ ] Error responses include recovery suggestions
- [ ] Unique error IDs for support tracking
- [ ] Frontend displays errors in dedicated error component
- [ ] Retry mechanism for transient errors

**Files to Create/Modify:**
- `src/agentic-api/utils/errors.py` (create)
- `src/agentic-api/api/upload.py` (update)
- `src/agentic-ui/components/ErrorDisplay.tsx` (create)
- `src/agentic-ui/components/PDFUpload.tsx` (update)

**Technical Notes:**
```python
class UploadError(Exception):
    code: str
    message: str
    user_message: str
    retry_able: bool
    error_id: str

# Example errors
FILE_TOO_LARGE = UploadError(
    code="file_too_large",
    message="File exceeds 100MB limit",
    user_message="Your file is too large. Please upload a PDF smaller than 100MB.",
    retryable=False
)
```

---

## PHASE2-002: Upload Progress Indicator

**Title:** Implement real-time upload progress tracking

**Description:**
Add progress bar for file upload with percentage and estimated time remaining.

**Dependencies:** PHASE1-009

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] Progress bar shows 0-100% during upload
- [ ] Percentage text displayed
- [ ] Estimated time remaining calculated
- [ ] Upload speed displayed (MB/s)
- [ ] Works for both small and large files (1MB - 100MB)
- [ ] Cancellable upload
- [ ] Progress bar hidden after success

**Files to Create/Modify:**
- `src/agentic-ui/components/UploadProgress.tsx` (create)
- `src/agentic-ui/components/PDFUpload.tsx` (update)
- `src/agentic-ui/lib/api.ts` (update with progress tracking)

**Technical Notes:**
```typescript
async function uploadWithProgress(
  file: File,
  onProgress: (progress: number) => void
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress((e.loaded / e.total) * 100);
      }
    });
    
    // Configure and send request
  });
}
```

---

## PHASE2-003: Page Selection State Management

**Title:** Implement React state management for page selection

**Description:**
Create state management hooks and utilities for managing page selection (all, range, individual).

**Dependencies:** PHASE1-010

**Estimated Hours:** 5

**Acceptance Criteria:**
- [ ] Custom hook `usePageSelection` managing selection state
- [ ] Supports three selection modes: ALL, RANGE, INDIVIDUAL
- [ ] Methods: selectAll, selectRange, selectPages, deselectPages, clearSelection
- [ ] Returns: selectedPages (Set), selectionMode, pageCount
- [ ] Selection validation (pages within bounds)
- [ ] State persists across component re-renders
- [ ] TypeScript types for all modes

**Files to Create/Modify:**
- `src/agentic-ui/hooks/usePageSelection.ts` (create)
- `src/agentic-ui/types/page-selection.ts` (create)

**Technical Notes:**
```typescript
interface PageSelectionState {
  mode: 'ALL' | 'RANGE' | 'INDIVIDUAL';
  selectedPages: Set<number>;
  pageCount: number;
}

export function usePageSelection(totalPages: number) {
  const [state, setState] = useState<PageSelectionState>({
    mode: 'INDIVIDUAL',
    selectedPages: new Set(),
    pageCount: totalPages
  });
  
  const selectAll = () => {
    setState({
      mode: 'ALL',
      selectedPages: new Set(Array.from({ length: totalPages }, (_, i) => i + 1)),
      pageCount: totalPages
    });
  };
  
  // Other methods...
  return { ...state, selectAll, selectRange, selectPages, ... };
}
```

---

## PHASE2-004: Page Selection UI - All Pages Option

**Title:** Create "Select All Pages" checkbox component

**Description:**
Implement UI component for selecting all pages in the document with single click.

**Dependencies:** PHASE2-003

**Estimated Hours:** 2

**Acceptance Criteria:**
- [ ] Checkbox labeled "All pages"
- [ ] Shows total page count when checked (e.g., "All pages (25)")
- [ ] Selecting "All" clears other selection modes
- [ ] Visually distinct when active
- [ ] Keyboard accessible
- [ ] Emits selection to parent component

**Files to Create/Modify:**
- `src/agentic-ui/components/PageSelection/AllPagesOption.tsx` (create)
- `src/agentic-ui/components/PageSelection/index.tsx` (create)

**Technical Notes:**
```tsx
export function AllPagesOption({ totalPages, selected, onSelect }) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={selected}
        onChange={(e) => onSelect(e.target.checked)}
      />
      <span>All pages {selected && `(${totalPages})`}</span>
    </label>
  );
}
```

---

## PHASE2-005: Page Selection UI - Range Input

**Title:** Create page range input component

**Description:**
Implement input fields for specifying page range (start-end) with validation.

**Dependencies:** PHASE2-003

**Estimated Hours:** 5

**Acceptance Criteria:**
- [ ] Two input fields: "From" and "To"
- [ ] Real-time validation (start < end, within bounds)
- [ ] Error messages for invalid ranges
- [ ] Visual feedback for valid selection
- [ ] Auto-corrects impossible values (e.g., start > total → total)
- [ ] Emits array of pages on valid range
- [ ] Keyboard navigation between fields

**Files to Create/Modify:**
- `src/agentic-ui/components/PageSelection/RangeInput.tsx` (create)
- `src/agentic-ui/utils/validation.ts` (create)

**Technical Notes:**
```tsx
export function RangeInput({ totalPages, onRangeSelect }) {
  const [start, setStart] = useState(1);
  const [end, setEnd] = useState(1);
  const [error, setError] = useState<string | null>(null);
  
  const validateRange = () => {
    if (start < 1 || start > totalPages) {
      setError(`Start must be between 1 and ${totalPages}`);
      return false;
    }
    if (end < start || end > totalPages) {
      setError(`End must be between ${start} and ${totalPages}`);
      return false;
    }
    setError(null);
    return true;
  };
  
  useEffect(() => {
    if (validateRange()) {
      const pages = Array.from(
        { length: end - start + 1 },
        (_, i) => start + i
      );
      onRangeSelect(pages);
    }
  }, [start, end]);
  
  // Render inputs with error states
}
```

---

## PHASE2-006: Page Selection UI - Individual Pages Input

**Title:** Create comma-separated individual pages input

**Description:**
Implement text input for specifying non-contiguous pages (e.g., "1, 5, 10, 23").

**Dependencies:** PHASE2-003

**Estimated Hours:** 6

**Acceptance Criteria:**
- [ ] Text input accepting comma-separated page numbers
- [ ] Real-time parsing and validation
- [ ] Handles whitespace gracefully ("1, 5" and "1,5" both valid)
- [ ] Error messages for invalid inputs (non-numeric, out of bounds)
- [ ] Shows count of selected pages
- [ ] Duplicates automatically removed
- [ ] Sorts pages numerically
- [ ] Visual preview of selected pages

**Files to Create/Modify:**
- `src/agentic-ui/components/PageSelection/IndividualPagesInput.tsx` (create)
- `src/agentic-ui/utils/page-parser.ts` (create)

**Technical Notes:**
```typescript
// utils/page-parser.ts
export function parsePageList(input: string, maxPage: number): {
  pages: number[];
  errors: string[];
} {
  const parts = input.split(',').map(s => s.trim());
  const pages = new Set<number>();
  const errors: string[] = [];
  
  for (const part of parts) {
    const num = parseInt(part, 10);
    if (isNaN(num)) {
      errors.push(`"${part}" is not a valid page number`);
    } else if (num < 1 || num > maxPage) {
      errors.push(`Page ${num} is out of range (1-${maxPage})`);
    } else {
      pages.add(num);
    }
  }
  
  return {
    pages: Array.from(pages).sort((a, b) => a - b),
    errors
  };
}
```

---

## PHASE2-007: Visual Page Selection in Preview

**Title:** Add checkbox overlays to PDF preview for page selection

**Description:**
Enhance PDF viewer with clickable checkboxes on each page thumbnail for direct selection.

**Dependencies:** PHASE1-010, PHASE2-003

**Estimated Hours:** 6

**Acceptance Criteria:**
- [ ] Checkbox overlay on each page in preview
- [ ] Clicking checkbox toggles selection
- [ ] Visual highlight for selected pages (border, background)
- [ ] Checkbox state syncs with other selection methods
- [ ] Selecting via checkbox switches to INDIVIDUAL mode
- [ ] Hover effect on pages
- [ ] Accessible (keyboard navigation)

**Files to Create/Modify:**
- `src/agentic-ui/components/PDFViewer.tsx` (update)
- `src/agentic-ui/components/PageThumbnail.tsx` (create)

**Technical Notes:**
```tsx
function PageThumbnail({ pageNumber, selected, onToggle }) {
  return (
    <div className={`relative ${selected ? 'ring-2 ring-blue-500' : ''}`}>
      <Page
        pageNumber={pageNumber}
        width={200}
        renderTextLayer={false}
        renderAnnotationLayer={false}
      />
      <div className="absolute top-2 right-2">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onToggle(pageNumber, e.target.checked)}
          className="w-5 h-5"
        />
      </div>
      <div className="text-center mt-1">Page {pageNumber}</div>
    </div>
  );
}
```

---

## PHASE2-008: Page Selection Summary Component

**Title:** Create selection summary display with count and preview

**Description:**
Build component showing selected pages count, mode, and preview of selection before processing.

**Dependencies:** PHASE2-003

**Estimated Hours:** 3

**Acceptance Criteria:**
- [ ] Displays selection mode (All, Range, Individual)
- [ ] Shows count of selected pages (e.g., "5 pages selected")
- [ ] Lists selected pages when mode is INDIVIDUAL (e.g., "1, 5, 10, 23")
- [ ] Shows range when mode is RANGE (e.g., "Pages 5-10")
- [ ] Clear selection button
- [ ] Estimated processing time display (30s × page count)

**Files to Create/Modify:**
- `src/agentic-ui/components/PageSelection/SelectionSummary.tsx` (create)

**Technical Notes:**
```tsx
export function SelectionSummary({ mode, selectedPages, onClear }) {
  const count = selectedPages.size;
  const estimatedTime = count * 30; // 30s per page
  
  return (
    <div className="bg-blue-50 p-4 rounded">
      <h3 className="font-semibold">Selection Summary</h3>
      <p>{count} page{count !== 1 ? 's' : ''} selected</p>
      {mode === 'RANGE' && (
        <p>Range: {Math.min(...selectedPages)}-{Math.max(...selectedPages)}</p>
      )}
      {mode === 'INDIVIDUAL' && count <= 10 && (
        <p>Pages: {Array.from(selectedPages).sort((a,b) => a-b).join(', ')}</p>
      )}
      <p className="text-sm text-gray-600">
        Estimated time: ~{Math.ceil(estimatedTime / 60)} min
      </p>
      <button onClick={onClear}>Clear Selection</button>
    </div>
  );
}
```

---

## PHASE2-009: Page Selection Integration

**Title:** Integrate all page selection components into main UI

**Description:**
Combine all selection components into cohesive UI flow with proper state management.

**Dependencies:** PHASE2-004, PHASE2-005, PHASE2-006, PHASE2-007, PHASE2-008

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] All selection methods accessible from one screen
- [ ] Switching between methods clears previous selection
- [ ] Visual feedback for active selection method
- [ ] Consistent state across all components
- [ ] Mobile-responsive layout
- [ ] "Translate" button enabled when pages selected
- [ ] "Translate" button disabled when no selection

**Files to Create/Modify:**
- `src/agentic-ui/components/DocumentProcessor.tsx` (create - main orchestrator)
- `src/agentic-ui/app/page.tsx` (update)

**Technical Notes:**
```tsx
export function DocumentProcessor({ uploadId, totalPages }) {
  const pageSelection = usePageSelection(totalPages);
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <PDFViewer
          uploadId={uploadId}
          selectedPages={pageSelection.selectedPages}
          onPageToggle={pageSelection.togglePage}
        />
      </div>
      <div>
        <PageSelectionPanel
          totalPages={totalPages}
          pageSelection={pageSelection}
        />
        <SelectionSummary {...pageSelection} />
        <button
          disabled={pageSelection.selectedPages.size === 0}
          onClick={() => startTranslation(pageSelection.selectedPages)}
        >
          Translate Selected Pages
        </button>
      </div>
    </div>
  );
}
```

---

## PHASE2-010: Page Selection Validation

**Title:** Implement comprehensive page selection validation

**Description:**
Add validation layer to ensure page selections are valid before sending to backend.

**Dependencies:** PHASE2-003

**Estimated Hours:** 3

**Acceptance Criteria:**
- [ ] Validates at least one page selected
- [ ] Validates all page numbers within document bounds
- [ ] Prevents submission with invalid selections
- [ ] Clear error messages for validation failures
- [ ] Visual indicators for invalid states
- [ ] Unit tests for all validation rules

**Files to Create/Modify:**
- `src/agentic-ui/utils/validation.ts` (update)
- `src/agentic-ui/tests/validation.test.ts` (create)

**Technical Notes:**
```typescript
export function validatePageSelection(
  selectedPages: Set<number>,
  totalPages: number
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (selectedPages.size === 0) {
    errors.push('Please select at least one page');
  }
  
  for (const page of selectedPages) {
    if (page < 1 || page > totalPages) {
      errors.push(`Page ${page} is out of range (1-${totalPages})`);
    }
  }
  
  return { valid: errors.length === 0, errors };
}
```

---

## PHASE2-011: Backend Page Selection Endpoint

**Title:** Create API endpoint to receive page selection data

**Description:**
Implement endpoint to receive and validate page selection before starting processing.

**Dependencies:** PHASE1-006

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] POST `/api/translate` endpoint accepts upload_id and pages array
- [ ] Validates upload_id exists
- [ ] Validates pages array not empty
- [ ] Validates all pages within PDF bounds
- [ ] Returns validation errors with 400 status
- [ ] Placeholder response for successful validation
- [ ] Unit tests for all validation cases

**Files to Create/Modify:**
- `src/agentic-api/api/translate.py` (create)
- `src/agentic-api/models/translation.py` (create - Pydantic models)
- `src/agentic-api/main.py` (update - register endpoint)
- `src/agentic-api/tests/test_translate.py` (create)

**Technical Notes:**
```python
from pydantic import BaseModel, validator
from typing import List

class TranslationRequest(BaseModel):
    upload_id: str
    pages: List[int]
    output_format: str = "txt"
    
    @validator('pages')
    def validate_pages(cls, v):
        if not v:
            raise ValueError('At least one page must be selected')
        if any(p < 1 for p in v):
            raise ValueError('Page numbers must be >= 1')
        return sorted(list(set(v)))  # Remove duplicates, sort

@app.post("/api/translate")
async def translate_document(request: TranslationRequest):
    # Validate upload_id exists
    # Validate pages within bounds
    # Return validation result (actual processing in Phase 5)
```

---

## PHASE2-012: UI Polish and Accessibility

**Title:** Enhance page selection UI with accessibility features

**Description:**
Add keyboard navigation, screen reader support, and visual polish to page selection components.

**Dependencies:** PHASE2-009

**Estimated Hours:** 5

**Acceptance Criteria:**
- [ ] All interactive elements keyboard accessible
- [ ] Tab order logical (top to bottom, left to right)
- [ ] ARIA labels for all form inputs
- [ ] Screen reader announcements for selection changes
- [ ] Focus indicators visible and clear
- [ ] Touch-friendly tap targets (min 44x44px)
- [ ] Color contrast meets WCAG 2.1 AA standards
- [ ] Error messages associated with inputs (aria-describedby)

**Files to Create/Modify:**
- `src/agentic-ui/components/PageSelection/*.tsx` (update all)
- `src/agentic-ui/styles/accessibility.css` (create)

**Technical Notes:**
```tsx
<input
  type="checkbox"
  id="select-all"
  aria-label={`Select all ${totalPages} pages`}
  onChange={handleSelectAll}
/>

<input
  type="number"
  aria-label="Start page"
  aria-describedby={error ? "range-error" : undefined}
  aria-invalid={!!error}
/>

{error && (
  <div id="range-error" role="alert" className="text-red-600">
    {error}
  </div>
)}
```

---

## PHASE2-013: Client-Side Page Selection Persistence

**Title:** Persist page selection in browser session storage

**Description:**
Save page selection to session storage to preserve state during page refresh.

**Dependencies:** PHASE2-003

**Estimated Hours:** 3

**Acceptance Criteria:**
- [ ] Selection saved to sessionStorage on change
- [ ] Selection restored on component mount
- [ ] Cleared when document upload changes
- [ ] Handles serialize/deserialize of Set to Array
- [ ] Works across browser tabs (same session)
- [ ] Graceful handling when storage unavailable

**Files to Create/Modify:**
- `src/agentic-ui/hooks/usePageSelection.ts` (update)
- `src/agentic-ui/utils/storage.ts` (create)

**Technical Notes:**
```typescript
const STORAGE_KEY = 'pdf-page-selection';

export function usePageSelection(uploadId: string, totalPages: number) {
  const [selectedPages, setSelectedPages] = useState<Set<number>>(() => {
    // Restore from sessionStorage
    const stored = sessionStorage.getItem(`${STORAGE_KEY}-${uploadId}`);
    if (stored) {
      try {
        return new Set(JSON.parse(stored));
      } catch {
        return new Set();
      }
    }
    return new Set();
  });
  
  useEffect(() => {
    // Save to sessionStorage
    sessionStorage.setItem(
      `${STORAGE_KEY}-${uploadId}`,
      JSON.stringify(Array.from(selectedPages))
    );
  }, [selectedPages, uploadId]);
  
  // Rest of hook...
}
```

---

## PHASE2-014: Performance Testing - Large PDFs

**Title:** Performance test page selection with large PDFs

**Description:**
Test UI performance and responsiveness with 100MB PDFs and 100+ pages.

**Dependencies:** PHASE2-009

**Estimated Hours:** 4

**Acceptance Criteria:**
- [ ] Test with 50-page, 100-page, 150-page PDFs
- [ ] Measure page selection interaction latency (<200ms)
- [ ] Verify virtualized rendering works (no memory spikes)
- [ ] Test checkbox selection on all pages (should complete <1s)
- [ ] Measure initial render time (<3s)
- [ ] Browser memory usage monitored (Chrome DevTools)
- [ ] Performance benchmarks documented

**Files to Create/Modify:**
- `docs/performance-benchmarks.md` (create)
- `src/agentic-ui/tests/performance/` (create directory with test PDFs)

**Technical Notes:**
- Use Chrome DevTools Performance tab
- Monitor heap size during page selection
- Test on low-end devices (simulated throttling)
- Document frame rate during scrolling
- Target: 60fps during scroll, <500ms for selection operations

---

## PHASE2-015: Unit Tests for Page Selection

**Title:** Write comprehensive tests for page selection logic

**Description:**
Create test suite for page selection state management and validation.

**Dependencies:** PHASE2-003, PHASE2-010

**Estimated Hours:** 5

**Acceptance Criteria:**
- [ ] Test all selection modes (ALL, RANGE, INDIVIDUAL)
- [ ] Test selectAll, selectRange, selectPages methods
- [ ] Test deselection and clearSelection
- [ ] Test validation edge cases (empty, out of bounds)
- [ ] Test mode switching behavior
- [ ] Test page persistence to sessionStorage
- [ ] Code coverage ≥80% for selection modules
- [ ] All tests pass in CI/CD

**Files to Create/Modify:**
- `src/agentic-ui/tests/hooks/usePageSelection.test.ts` (create)
- `src/agentic-ui/tests/utils/validation.test.ts` (create)
- `src/agentic-ui/tests/utils/page-parser.test.ts` (create)

**Technical Notes:**
```typescript
import { renderHook, act } from '@testing-library/react';
import { usePageSelection } from '@/hooks/usePageSelection';

describe('usePageSelection', () => {
  it('should select all pages', () => {
    const { result } = renderHook(() => usePageSelection('test-id', 10));
    
    act(() => {
      result.current.selectAll();
    });
    
    expect(result.current.selectedPages.size).toBe(10);
    expect(result.current.mode).toBe('ALL');
  });
  
  it('should select page range', () => {
    const { result } = renderHook(() => usePageSelection('test-id', 10));
    
    act(() => {
      result.current.selectRange(3, 7);
    });
    
    expect(result.current.selectedPages.size).toBe(5);
    expect(Array.from(result.current.selectedPages)).toEqual([3,4,5,6,7]);
  });
});
```

---

## Phase 2 Success Criteria Checklist

- [ ] All three page selection methods (All/Range/Individual) functional
- [ ] Visual highlighting of selected pages in preview
- [ ] Input validation prevents invalid selections
- [ ] Selection summary shows count and estimated time
- [ ] Page selection state persists across component re-renders
- [ ] Backend endpoint validates page selection
- [ ] UI is keyboard accessible and screen reader compatible
- [ ] Performance acceptable with 100+ page PDFs
- [ ] Unit tests passing with ≥80% coverage
- [ ] Integration between upload and selection complete

**Estimated Total Hours:** 62 hours (1 week, 1 developer)
