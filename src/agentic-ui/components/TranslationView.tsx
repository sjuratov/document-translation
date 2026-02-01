'use client';

import { useRef, useCallback, useState, useEffect, useMemo } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

interface TranslationViewProps {
  sessionId: string;
  selectedPages: number[];  // Only show these pages (1-indexed)
  translatedMarkdown: string;
  onDownload: () => void;
  onTranslateAnother: () => void;
}

const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/**
 * Clean and prepare markdown for display:
 * - Remove header metadata (Translated Document, page count, etc.)
 * - Strip markdown code fences from LLM output
 * - Ensure headings have proper spacing
 * - Normalize line endings
 */
function cleanMarkdownForDisplay(markdown: string): string {
  let cleaned = markdown;
  
  // Normalize line endings (CRLF -> LF)
  cleaned = cleaned.replace(/\r\n/g, '\n');
  cleaned = cleaned.replace(/\r/g, '\n');
  
  // Strip markdown code fences that LLMs sometimes wrap output in
  // Match ```markdown or ```md or ``` at start/end of content blocks
  // This handles cases where the entire translation is wrapped in a code fence
  cleaned = cleaned.replace(/```(?:markdown|md)?\s*\n([\s\S]*?)\n```/gi, '$1');
  
  // Remove the header section: "# Translated Document\n*Translated X of Y pages*\n---"
  cleaned = cleaned.replace(/^#\s*Translated Document\s*\n/i, '');
  cleaned = cleaned.replace(/^\*Translated \d+ of \d+ pages?\*\s*\n/i, '');
  cleaned = cleaned.replace(/^---\s*\n/, '');
  
  // Ensure there's a space after # for headings (e.g., "#Heading" -> "# Heading")
  cleaned = cleaned.replace(/^(#{1,6})([^\s#])/gm, '$1 $2');
  
  // Ensure blank line BEFORE any heading line (required for markdown parsing)
  // This handles cases where headings follow content without proper spacing
  cleaned = cleaned.replace(/([^\n])\n(#{1,6}\s)/g, '$1\n\n$2');
  
  // Also ensure blank line AFTER headings that are immediately followed by content
  // Headings need blank line separation from following content for proper parsing
  cleaned = cleaned.replace(/(#{1,6}\s[^\n]+)\n([^#\n\-\*\d])/g, '$1\n\n$2');
  
  // Ensure blank lines around horizontal rules
  cleaned = cleaned.replace(/([^\n])\n---/g, '$1\n\n---');
  cleaned = cleaned.replace(/---\n([^\n])/g, '---\n\n$1');
  
  // Collapse multiple blank lines into exactly two newlines (one blank line)
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  
  // Trim leading whitespace
  cleaned = cleaned.trimStart();
  
  return cleaned;
}

/**
 * Extract markdown content for a specific page number.
 * Looks for "## Page X" sections and extracts content until the next page or end.
 */
function extractPageContent(markdown: string, pageNumber: number): string {
  // Pattern to match page sections: ## Page X
  const pagePattern = /^## Page (\d+)\s*$/gm;
  
  let pageStart = -1;
  let pageEnd = markdown.length;
  let match;
  
  // Find all page section positions
  const pagePositions: { page: number; start: number }[] = [];
  
  while ((match = pagePattern.exec(markdown)) !== null) {
    pagePositions.push({
      page: parseInt(match[1], 10),
      start: match.index,
    });
  }
  
  // Find the start and end positions for the requested page
  for (let i = 0; i < pagePositions.length; i++) {
    if (pagePositions[i].page === pageNumber) {
      pageStart = pagePositions[i].start;
      // End is either the start of the next page or end of document
      if (i + 1 < pagePositions.length) {
        pageEnd = pagePositions[i + 1].start;
      }
      break;
    }
  }
  
  if (pageStart === -1) {
    // Page not found, return empty or a message
    return `*No translation available for page ${pageNumber}*`;
  }
  
  // Extract the content
  let content = markdown.slice(pageStart, pageEnd);
  
  // Remove trailing horizontal rule if present
  content = content.replace(/\n---\s*$/, '');
  
  return content.trim();
}

export function TranslationView({
  sessionId,
  selectedPages,
  translatedMarkdown,
  onDownload,
  onTranslateAnother,
}: TranslationViewProps) {
  // currentPageIndex is 0-based index into selectedPages array
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(2);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncingScroll, setIsSyncingScroll] = useState(true); // Default to syncing
  
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const markdownContainerRef = useRef<HTMLDivElement>(null);
  const isScrolling = useRef(false);

  // Sort selected pages for consistent ordering
  const sortedPages = useMemo(() => [...selectedPages].sort((a, b) => a - b), [selectedPages]);
  const pageCount = sortedPages.length;
  
  // Current actual PDF page number (1-indexed)
  const currentPdfPage = sortedPages[currentPageIndex] || 1;
  
  // Clean markdown for display (remove header, fix formatting)
  const cleanedMarkdown = useMemo(() => cleanMarkdownForDisplay(translatedMarkdown), [translatedMarkdown]);
  
  // Extract only the content for the current page
  const currentPageMarkdown = useMemo(
    () => extractPageContent(cleanedMarkdown, currentPdfPage),
    [cleanedMarkdown, currentPdfPage]
  );
  
  const pdfUrl = `${API_URL}/api/pages/${sessionId}/pdf`;
  const zoom = ZOOM_LEVELS[zoomIndex];

  const handleDocumentLoadSuccess = useCallback(() => {
    setIsLoading(false);
  }, []);

  const goToPage = useCallback((index: number) => {
    if (index >= 0 && index < pageCount) {
      setCurrentPageIndex(index);
    }
  }, [pageCount]);

  const zoomIn = useCallback(() => {
    setZoomIndex(prev => Math.min(prev + 1, ZOOM_LEVELS.length - 1));
  }, []);

  const zoomOut = useCallback(() => {
    setZoomIndex(prev => Math.max(prev - 1, 0));
  }, []);

  // Synchronized scrolling between panels
  const handlePdfScroll = useCallback(() => {
    if (isScrolling.current || !isSyncingScroll) return;
    isScrolling.current = true;

    const pdfContainer = pdfContainerRef.current;
    const markdownContainer = markdownContainerRef.current;

    if (pdfContainer && markdownContainer) {
      const pdfScrollRatio = pdfContainer.scrollTop / 
        (pdfContainer.scrollHeight - pdfContainer.clientHeight);
      const markdownMaxScroll = markdownContainer.scrollHeight - markdownContainer.clientHeight;
      markdownContainer.scrollTop = pdfScrollRatio * markdownMaxScroll;
    }

    requestAnimationFrame(() => {
      isScrolling.current = false;
    });
  }, [isSyncingScroll]);

  const handleMarkdownScroll = useCallback(() => {
    if (isScrolling.current || !isSyncingScroll) return;
    isScrolling.current = true;

    const pdfContainer = pdfContainerRef.current;
    const markdownContainer = markdownContainerRef.current;

    if (pdfContainer && markdownContainer) {
      const markdownScrollRatio = markdownContainer.scrollTop / 
        (markdownContainer.scrollHeight - markdownContainer.clientHeight);
      const pdfMaxScroll = pdfContainer.scrollHeight - pdfContainer.clientHeight;
      pdfContainer.scrollTop = markdownScrollRatio * pdfMaxScroll;
    }

    requestAnimationFrame(() => {
      isScrolling.current = false;
    });
  }, [isSyncingScroll]);

  // Attach scroll listeners
  useEffect(() => {
    const pdfContainer = pdfContainerRef.current;
    const markdownContainer = markdownContainerRef.current;

    if (pdfContainer) {
      pdfContainer.addEventListener('scroll', handlePdfScroll, { passive: true });
    }
    if (markdownContainer) {
      markdownContainer.addEventListener('scroll', handleMarkdownScroll, { passive: true });
    }

    return () => {
      if (pdfContainer) {
        pdfContainer.removeEventListener('scroll', handlePdfScroll);
      }
      if (markdownContainer) {
        markdownContainer.removeEventListener('scroll', handleMarkdownScroll);
      }
    };
  }, [handlePdfScroll, handleMarkdownScroll]);

  return (
    <div className="flex flex-col h-full">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 gap-3">
        {/* PDF Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => goToPage(currentPageIndex - 1)}
            disabled={currentPageIndex <= 0}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Previous page"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Page {currentPdfPage}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              ({currentPageIndex + 1} of {pageCount} translated)
            </span>
          </div>
          
          <button
            onClick={() => goToPage(currentPageIndex + 1)}
            disabled={currentPageIndex >= pageCount - 1}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Next page"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 ml-4 border-l border-gray-200 dark:border-gray-700 pl-4">
            <button
              onClick={zoomOut}
              disabled={zoomIndex <= 0}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Zoom out"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
              </svg>
            </button>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400 min-w-[3rem] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={zoomIn}
              disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Zoom in"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Sync Scroll Toggle & Actions */}
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isSyncingScroll}
              onChange={(e) => setIsSyncingScroll(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600 dark:text-gray-400">Sync scroll</span>
          </label>

          <button
            onClick={onDownload}
            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </button>

          <button
            onClick={onTranslateAnother}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Translate Another
          </button>
        </div>
      </div>

      {/* Side-by-Side Content */}
      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        {/* PDF Panel */}
        <div className="flex-1 flex flex-col min-h-[400px] md:min-h-0 min-w-0 border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-700">
          <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Original PDF (Page {currentPdfPage})</h3>
          </div>
          <div 
            ref={pdfContainerRef}
            className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-900 flex items-start justify-center p-4"
          >
            {isLoading && (
              <div className="flex items-center justify-center h-96">
                <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
              </div>
            )}
            <Document
              file={pdfUrl}
              onLoadSuccess={handleDocumentLoadSuccess}
              loading={null}
              className={isLoading ? 'invisible' : 'visible'}
            >
              <Page
                pageNumber={currentPdfPage}
                scale={zoom}
                className="shadow-lg"
              />
            </Document>
          </div>
        </div>

        {/* Markdown Panel */}
        <div className="flex-1 flex flex-col min-h-[400px] md:min-h-0 min-w-0 overflow-hidden">
          <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Translated Text</h3>
          </div>
          <div 
            ref={markdownContainerRef}
            className="flex-1 overflow-y-auto overflow-x-hidden bg-white dark:bg-gray-900 p-4 md:p-6"
          >
            <div className="max-w-none w-full" style={{ wordWrap: 'break-word', overflowWrap: 'break-word' }}>
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  // Custom heading renderers for proper styling
                  h1: ({ children }) => (
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2 mb-4 mt-6 first:mt-0">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-6 mb-3">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mt-4 mb-2">
                      {children}
                    </h3>
                  ),
                  p: ({ children }) => (
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4 whitespace-pre-wrap break-words">
                      {children}
                    </p>
                  ),
                  strong: ({ children }) => (
                    <strong className="font-bold text-blue-800 dark:text-blue-300">
                      {children}
                    </strong>
                  ),
                  em: ({ children }) => (
                    <em className="italic text-gray-500 dark:text-gray-400">
                      {children}
                    </em>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-disc pl-5 mb-4 space-y-1 text-gray-700 dark:text-gray-300">
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal pl-5 mb-4 space-y-1 text-gray-700 dark:text-gray-300">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => (
                    <li className="break-words">
                      {children}
                    </li>
                  ),
                  hr: () => (
                    <hr className="border-gray-200 dark:border-gray-700 my-6" />
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-blue-300 dark:border-blue-600 pl-4 italic text-gray-600 dark:text-gray-400 my-4">
                      {children}
                    </blockquote>
                  ),
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-4">
                      <table className="min-w-full border-collapse border border-gray-300 dark:border-gray-600">
                        {children}
                      </table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 px-3 py-2 text-left font-semibold">
                      {children}
                    </th>
                  ),
                  td: ({ children }) => (
                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                      {children}
                    </td>
                  ),
                  img: ({ src, alt }) => (
                    <div className="my-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-sm font-medium">{alt || 'Image'}</span>
                      </div>
                      <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                        Image from original document - see PDF panel
                      </p>
                    </div>
                  ),
                }}
              >
                {currentPageMarkdown}
              </ReactMarkdown>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
