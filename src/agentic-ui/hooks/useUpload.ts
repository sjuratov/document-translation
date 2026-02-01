'use client';

import { useState, useCallback } from 'react';
import type { UploadResponse } from '@/types/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

interface UseUploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
  response: UploadResponse | null;
}

interface UseUploadReturn extends UseUploadState {
  uploadFile: (file: File) => Promise<UploadResponse>;
  reset: () => void;
}

export function useUpload(): UseUploadReturn {
  const [state, setState] = useState<UseUploadState>({
    isUploading: false,
    progress: 0,
    error: null,
    response: null,
  });

  const reset = useCallback(() => {
    setState({
      isUploading: false,
      progress: 0,
      error: null,
      response: null,
    });
  }, []);

  const uploadFile = useCallback(async (file: File): Promise<UploadResponse> => {
    setState(prev => ({
      ...prev,
      isUploading: true,
      progress: 0,
      error: null,
      response: null,
    }));

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const percentage = Math.round((event.loaded / event.total) * 100);
          setState(prev => ({ ...prev, progress: percentage }));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response: UploadResponse = JSON.parse(xhr.responseText);
            setState(prev => ({
              ...prev,
              isUploading: false,
              progress: 100,
              response,
            }));
            resolve(response);
          } catch {
            const error = 'Failed to parse upload response';
            setState(prev => ({
              ...prev,
              isUploading: false,
              error,
            }));
            reject(new Error(error));
          }
        } else {
          let errorMessage = `Upload failed with status ${xhr.status}`;
          try {
            const errorResponse = JSON.parse(xhr.responseText);
            errorMessage = errorResponse.detail || errorResponse.message || errorMessage;
          } catch {
            // Use default error message
          }
          setState(prev => ({
            ...prev,
            isUploading: false,
            error: errorMessage,
          }));
          reject(new Error(errorMessage));
        }
      });

      xhr.addEventListener('error', () => {
        const error = 'Network error during upload';
        setState(prev => ({
          ...prev,
          isUploading: false,
          error,
        }));
        reject(new Error(error));
      });

      xhr.addEventListener('abort', () => {
        const error = 'Upload was cancelled';
        setState(prev => ({
          ...prev,
          isUploading: false,
          error,
        }));
        reject(new Error(error));
      });

      xhr.open('POST', `${API_URL}/api/upload`);
      xhr.send(formData);
    });
  }, []);

  return {
    ...state,
    uploadFile,
    reset,
  };
}
