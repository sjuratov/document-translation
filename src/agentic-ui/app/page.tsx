'use client';

import { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { FileUpload } from '@/components/FileUpload';
import { PageSelector } from '@/components/PageSelector';
import { useTranslation } from '@/hooks/useTranslation';
import type { UploadResponse, PageSelection } from '@/types/api';

// Dynamic import for PDFViewer to avoid SSR issues with react-pdf
const PDFViewer = dynamic(
  () => import('@/components/PDFViewer').then((mod) => mod.PDFViewer),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-96 bg-gray-100 dark:bg-gray-800 rounded-lg">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }
);

// Dynamic import for TranslationView to avoid SSR issues with react-pdf
const TranslationView = dynamic(
  () => import('@/components/TranslationView').then((mod) => mod.TranslationView),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-96 bg-gray-100 dark:bg-gray-800 rounded-lg">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }
);

type WorkflowStep = 'upload' | 'preview' | 'translate' | 'result';

export default function Page() {
  const [currentStep, setCurrentStep] = useState<WorkflowStep>('upload');
  const [uploadData, setUploadData] = useState<UploadResponse | null>(null);
  const [pageSelection, setPageSelection] = useState<PageSelection | null>(null);

  const {
    isTranslating,
    progress,
    errors,
    result,
    translatedContent,
    startTranslation,
    cancelTranslation,
    downloadUrl,
  } = useTranslation();

  const handleUploadComplete = useCallback((response: UploadResponse) => {
    setUploadData(response);
    setCurrentStep('preview');
  }, []);

  const handleSelectionChange = useCallback((selection: PageSelection) => {
    setPageSelection(selection);
  }, []);

  const handleStartTranslation = useCallback(async () => {
    if (!uploadData || !pageSelection || pageSelection.selectedPages.length === 0) {
      return;
    }

    setCurrentStep('translate');
    startTranslation(uploadData.session_id, pageSelection.selectedPages);
  }, [uploadData, pageSelection, startTranslation]);

  // Transition to result view when translation completes with content
  useEffect(() => {
    if (result && translatedContent && currentStep === 'translate') {
      setCurrentStep('result');
    }
  }, [result, translatedContent, currentStep]);

  const handleReset = useCallback(() => {
    setCurrentStep('upload');
    setUploadData(null);
    setPageSelection(null);
    cancelTranslation();
  }, [cancelTranslation]);

  const handleDownload = useCallback(() => {
    if (downloadUrl) {
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = 'translation.md';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, [downloadUrl]);

  const canTranslate = pageSelection && pageSelection.selectedPages.length > 0;

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-block p-3 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
            <svg 
              className="w-10 h-10 text-blue-600 dark:text-blue-400" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" 
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Horology Document Translation
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            English to Serbo-Croatian translation with domain expertise
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-4">
            <StepIndicator 
              number={1} 
              label="Upload PDF" 
              isActive={currentStep === 'upload'}
              isCompleted={currentStep !== 'upload'}
            />
            <div className={`w-12 h-0.5 ${currentStep !== 'upload' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <StepIndicator 
              number={2} 
              label="Preview & Select" 
              isActive={currentStep === 'preview'}
              isCompleted={currentStep === 'translate' || currentStep === 'result'}
            />
            <div className={`w-12 h-0.5 ${currentStep === 'translate' || currentStep === 'result' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <StepIndicator 
              number={3} 
              label="Translate" 
              isActive={currentStep === 'translate'}
              isCompleted={currentStep === 'result'}
            />
            <div className={`w-12 h-0.5 ${currentStep === 'result' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
            <StepIndicator 
              number={4} 
              label="Result" 
              isActive={currentStep === 'result'}
              isCompleted={false}
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
          {currentStep === 'upload' && (
            <div className="p-8">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6 text-center">
                Upload Your Document
              </h2>
              <FileUpload onUploadComplete={handleUploadComplete} />
            </div>
          )}

          {currentStep === 'preview' && uploadData && (
            <div className="flex flex-col lg:flex-row">
              {/* PDF Viewer */}
              <div className="flex-1 h-[600px] lg:h-[700px]">
                <PDFViewer 
                  sessionId={uploadData.session_id}
                  pageCount={uploadData.page_count}
                  selectedPages={pageSelection?.selectedPages || []}
                />
              </div>

              {/* Sidebar */}
              <div className="w-full lg:w-80 p-6 border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-700">
                <div className="space-y-6">
                  {/* File Info */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Document Info
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">Filename</span>
                        <span className="text-gray-900 dark:text-white font-medium truncate max-w-[150px]">
                          {uploadData.filename}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">Size</span>
                        <span className="text-gray-900 dark:text-white font-medium">
                          {formatFileSize(uploadData.file_size)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">Pages</span>
                        <span className="text-gray-900 dark:text-white font-medium">
                          {uploadData.page_count}
                        </span>
                      </div>
                    </div>
                  </div>

                  <hr className="border-gray-200 dark:border-gray-700" />

                  {/* Page Selector */}
                  <PageSelector 
                    pageCount={uploadData.page_count}
                    onSelectionChange={handleSelectionChange}
                  />

                  {/* Actions */}
                  <div className="space-y-3">
                    <button
                      onClick={handleStartTranslation}
                      disabled={!canTranslate}
                      className={`
                        w-full py-3 px-4 rounded-lg font-medium text-white
                        transition-all duration-200
                        ${canTranslate 
                          ? 'bg-blue-500 hover:bg-blue-600 shadow-lg hover:shadow-xl' 
                          : 'bg-gray-400 cursor-not-allowed'}
                      `}
                    >
                      Translate {pageSelection?.selectedPages.length || 0} Page{(pageSelection?.selectedPages.length || 0) !== 1 ? 's' : ''}
                    </button>
                    <button
                      onClick={handleReset}
                      className="w-full py-2 px-4 rounded-lg font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      Upload Different Document
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 'translate' && uploadData && (
            <div className="p-8 text-center">
              <div className="max-w-md mx-auto">
                {isTranslating ? (
                  <>
                    <div className="w-20 h-20 mx-auto mb-6">
                      <svg className="animate-spin w-full h-full text-blue-500" viewBox="0 0 24 24">
                        <circle 
                          className="opacity-25" 
                          cx="12" 
                          cy="12" 
                          r="10" 
                          stroke="currentColor" 
                          strokeWidth="4"
                          fill="none"
                        />
                        <path 
                          className="opacity-75" 
                          fill="currentColor" 
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                      Translating Your Document
                    </h2>
                    
                    {/* Progress info */}
                    {progress && (
                      <div className="mb-4">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mb-2">
                          <div 
                            className="bg-blue-500 h-2.5 rounded-full transition-all duration-300"
                            style={{ width: `${progress.total > 0 ? (progress.page / progress.total) * 100 : 0}%` }}
                          />
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                          {progress.stage === 'starting' 
                            ? 'Starting...' 
                            : `Page ${progress.page} of ${progress.total} - ${progress.stage === 'ocr' ? 'Extracting text' : 'Translating'}...`}
                        </p>
                      </div>
                    )}

                    {/* Error display */}
                    {errors.length > 0 && (
                      <div className="mb-4 text-left">
                        <p className="text-sm text-amber-600 dark:text-amber-400">
                          {errors.length} page(s) had issues:
                        </p>
                        <ul className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {errors.slice(-3).map((err, idx) => (
                            <li key={idx}>Page {err.page_num}: {err.error}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <p className="text-sm text-gray-500 dark:text-gray-500">
                      This may take a few minutes depending on document complexity.
                    </p>
                    <button
                      onClick={cancelTranslation}
                      className="mt-4 px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  </>
                ) : result ? (
                  <>
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                      <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                      Translation Complete!
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-2">
                      Successfully translated {result.translated_pages} of {result.total_pages} pages.
                    </p>
                    {result.failed_pages.length > 0 && (
                      <p className="text-amber-600 dark:text-amber-400 text-sm mb-4">
                        {result.failed_pages.length} page(s) could not be processed.
                      </p>
                    )}
                    <div className="flex flex-col gap-3 mt-6">
                      {downloadUrl && (
                        <a
                          href={downloadUrl}
                          download
                          className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          Download Translation
                        </a>
                      )}
                      <button
                        onClick={handleReset}
                        className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
                      >
                        Translate Another Document
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
                      <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                      Translation Failed
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                      {errors.length > 0 ? errors[0].error : 'An unexpected error occurred.'}
                    </p>
                    <button
                      onClick={handleReset}
                      className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
                    >
                      Try Again
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {currentStep === 'result' && uploadData && translatedContent && pageSelection && (
            <div className="h-[700px]">
              <TranslationView
                sessionId={uploadData.session_id}
                selectedPages={pageSelection.selectedPages}
                translatedMarkdown={translatedContent}
                onDownload={handleDownload}
                onTranslateAnother={handleReset}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-500">
          <p>Specialized in horology terminology and technical documentation</p>
        </div>
      </div>
    </main>
  );
}

interface StepIndicatorProps {
  number: number;
  label: string;
  isActive: boolean;
  isCompleted: boolean;
}

function StepIndicator({ number, label, isActive, isCompleted }: StepIndicatorProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`
        w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm
        transition-colors duration-200
        ${isCompleted 
          ? 'bg-blue-500 text-white' 
          : isActive 
            ? 'bg-blue-500 text-white ring-4 ring-blue-200 dark:ring-blue-800' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}
      `}>
        {isCompleted ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          number
        )}
      </div>
      <span className={`
        text-xs font-medium
        ${isActive || isCompleted ? 'text-blue-500' : 'text-gray-500 dark:text-gray-400'}
      `}>
        {label}
      </span>
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}