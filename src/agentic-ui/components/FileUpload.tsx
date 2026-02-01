'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import type { UploadResponse } from '@/types/api';
import { useUpload } from '@/hooks/useUpload';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

interface FileUploadProps {
  onUploadComplete: (response: UploadResponse) => void;
  disabled?: boolean;
}

export function FileUpload({ onUploadComplete, disabled = false }: FileUploadProps) {
  const { uploadFile, isUploading, progress, error, reset } = useUpload();
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateFile = useCallback((file: File): string | null => {
    if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
      return 'Only PDF files are accepted';
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File size exceeds 100MB limit (${(file.size / 1024 / 1024).toFixed(1)}MB)`;
    }
    return null;
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setValidationError(null);
    reset();

    if (acceptedFiles.length === 0) {
      return;
    }

    const file = acceptedFiles[0];
    const validationResult = validateFile(file);

    if (validationResult) {
      setValidationError(validationResult);
      return;
    }

    try {
      const response = await uploadFile(file);
      onUploadComplete(response);
    } catch (err) {
      // Error is already handled in useUpload hook
      console.error('Upload failed:', err);
    }
  }, [uploadFile, onUploadComplete, validateFile, reset]);

  const onDropRejected = useCallback(() => {
    setValidationError('Only PDF files are accepted');
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxSize: MAX_FILE_SIZE,
    multiple: false,
    disabled: disabled || isUploading,
  });

  const displayError = validationError || error;

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-xl p-8 md:p-12
          transition-all duration-200 cursor-pointer
          ${isDragActive && !isDragReject 
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
            : isDragReject
            ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
            : displayError
            ? 'border-red-300 bg-red-50 dark:bg-red-900/10'
            : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-gray-800'}
          ${(disabled || isUploading) ? 'opacity-60 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center justify-center text-center">
          {isUploading ? (
            <>
              <div className="w-16 h-16 mb-4">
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
              <p className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
                Uploading...
              </p>
              <div className="w-full max-w-xs bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-blue-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                {progress}% complete
              </p>
            </>
          ) : (
            <>
              <div className={`
                w-16 h-16 rounded-full flex items-center justify-center mb-4
                ${isDragActive ? 'bg-blue-100 dark:bg-blue-800' : 'bg-gray-100 dark:bg-gray-700'}
              `}>
                <svg 
                  className={`w-8 h-8 ${isDragActive ? 'text-blue-500' : 'text-gray-400 dark:text-gray-500'}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" 
                  />
                </svg>
              </div>
              
              <p className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isDragActive ? 'Drop your PDF here' : 'Drag & drop your PDF here'}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                or click to browse
              </p>
              
              <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  PDF only
                </span>
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                  </svg>
                  Max 100MB
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {displayError && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-red-600 dark:text-red-400">{displayError}</p>
          </div>
          <button
            onClick={() => {
              setValidationError(null);
              reset();
            }}
            className="mt-2 text-sm text-red-500 hover:text-red-600 underline"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
