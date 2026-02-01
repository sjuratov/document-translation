'use client';

import { useState, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

interface PDFViewerProps {
  sessionId: string;
  pageCount: number;
  selectedPages?: number[];
  onPageClick?: (pageNumber: number) => void;
}

const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function PDFViewer({ 
  sessionId, 
  pageCount, 
  selectedPages = [],
  onPageClick 
}: PDFViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomIndex, setZoomIndex] = useState(2); // Default to 1x zoom
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pdfUrl = `${API_URL}/api/pages/${sessionId}/pdf`;
  const zoom = ZOOM_LEVELS[zoomIndex];

  const handleDocumentLoadSuccess = useCallback(() => {
    setIsLoading(false);
    setError(null);
  }, []);

  const handleDocumentLoadError = useCallback((err: Error) => {
    setIsLoading(false);
    setError(`Failed to load PDF: ${err.message}`);
  }, []);

  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= pageCount) {
      setCurrentPage(page);
    }
  }, [pageCount]);

  const zoomIn = useCallback(() => {
    setZoomIndex(prev => Math.min(prev + 1, ZOOM_LEVELS.length - 1));
  }, []);

  const zoomOut = useCallback(() => {
    setZoomIndex(prev => Math.max(prev - 1, 0));
  }, []);

  const handleThumbnailClick = useCallback((pageNum: number) => {
    setCurrentPage(pageNum);
    onPageClick?.(pageNum);
  }, [onPageClick]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="text-center">
          <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-gray-900 rounded-lg overflow-hidden">
      {/* Navigation Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Previous page"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={pageCount}
              value={currentPage}
              onChange={(e) => goToPage(parseInt(e.target.value) || 1)}
              className="w-16 px-2 py-1 text-center border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-sm"
            />
            <span className="text-sm text-gray-500 dark:text-gray-400">
              of {pageCount}
            </span>
          </div>
          
          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= pageCount}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Next page"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            disabled={zoomIndex <= 0}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Zoom out"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
            </svg>
          </button>
          
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400 min-w-[4rem] text-center">
            {Math.round(zoom * 100)}%
          </span>
          
          <button
            onClick={zoomIn}
            disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Zoom in"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Thumbnail Sidebar */}
        <div className="w-32 md:w-40 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto p-2">
          <Document
            file={pdfUrl}
            loading={null}
            error={null}
          >
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((pageNum) => {
              const isSelected = selectedPages.includes(pageNum);
              const isCurrent = pageNum === currentPage;
              
              return (
                <button
                  key={pageNum}
                  onClick={() => handleThumbnailClick(pageNum)}
                  className={`
                    relative w-full mb-2 rounded-lg overflow-hidden transition-all
                    ${isCurrent ? 'ring-2 ring-blue-500' : ''}
                    ${isSelected ? 'ring-2 ring-green-500 bg-green-50 dark:bg-green-900/20' : ''}
                    hover:ring-2 hover:ring-blue-300
                  `}
                >
                  <Page
                    pageNumber={pageNum}
                    width={120}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                  />
                  <div className={`
                    absolute bottom-0 left-0 right-0 py-1 text-xs text-center
                    ${isSelected 
                      ? 'bg-green-500 text-white' 
                      : 'bg-black/50 text-white'}
                  `}>
                    {pageNum}
                    {isSelected && (
                      <svg className="w-3 h-3 inline-block ml-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                </button>
              );
            })}
          </Document>
        </div>

        {/* Main PDF View */}
        <div className="flex-1 overflow-auto flex items-start justify-center p-4">
          {isLoading && (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
            </div>
          )}
          
          <Document
            file={pdfUrl}
            onLoadSuccess={handleDocumentLoadSuccess}
            onLoadError={handleDocumentLoadError}
            loading={null}
            className={isLoading ? 'invisible' : 'visible'}
          >
            <Page
              pageNumber={currentPage}
              scale={zoom}
              className="shadow-lg"
            />
          </Document>
        </div>
      </div>
    </div>
  );
}
