/**
 * Hook for managing translation with SSE progress tracking.
 */

import { useState, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export interface TranslationProgress {
  page: number;
  total: number;
  page_num?: number;
  stage: 'starting' | 'ocr' | 'translation' | 'complete';
  status: 'processing' | 'completed';
  message?: string;
}

export interface TranslationError {
  page: number;
  total: number;
  page_num?: number;
  error: string;
  retryable: boolean;
}

export interface TranslationComplete {
  result_id: string;
  download_url: string;
  translated_pages: number;
  failed_pages: number[];
  total_pages: number;
  content?: string;
}

export interface UseTranslationResult {
  isTranslating: boolean;
  progress: TranslationProgress | null;
  errors: TranslationError[];
  result: TranslationComplete | null;
  translatedContent: string | null;
  startTranslation: (sessionId: string, pages: number[]) => void;
  cancelTranslation: () => void;
  downloadUrl: string | null;
}

export function useTranslation(): UseTranslationResult {
  const [isTranslating, setIsTranslating] = useState(false);
  const [progress, setProgress] = useState<TranslationProgress | null>(null);
  const [errors, setErrors] = useState<TranslationError[]>([]);
  const [result, setResult] = useState<TranslationComplete | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const startTranslation = useCallback(async (sessionId: string, pages: number[]) => {
    // Reset state
    setIsTranslating(true);
    setProgress(null);
    setErrors([]);
    setResult(null);
    setDownloadUrl(null);
    setTranslatedContent(null);

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${API_URL}/api/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          pages: pages,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail?.message || 'Translation request failed');
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      // Read SSE stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        
        // Parse SSE events from buffer
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        let eventType = '';
        let eventData = '';

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            eventData = line.slice(6).trim();
          } else if (line === '' && eventType && eventData) {
            // End of event, process it
            try {
              const data = JSON.parse(eventData);
              
              switch (eventType) {
                case 'progress':
                  setProgress(data as TranslationProgress);
                  break;
                case 'error':
                  setErrors(prev => [...prev, data as TranslationError]);
                  break;
                case 'complete':
                  const completeData = data as TranslationComplete;
                  setResult(completeData);
                  const fullDownloadUrl = `${API_URL}${completeData.download_url}`;
                  setDownloadUrl(fullDownloadUrl);
                  
                  // If content is included inline, use it directly
                  if (completeData.content) {
                    setTranslatedContent(completeData.content);
                  } else {
                    // Fetch content from download URL
                    try {
                      const contentResponse = await fetch(fullDownloadUrl);
                      if (contentResponse.ok) {
                        const content = await contentResponse.text();
                        setTranslatedContent(content);
                      }
                    } catch (fetchError) {
                      console.error('Failed to fetch translated content:', fetchError);
                    }
                  }
                  
                  setIsTranslating(false);
                  break;
              }
            } catch (e) {
              console.error('Failed to parse SSE event:', e);
            }
            
            eventType = '';
            eventData = '';
          }
        }
      }

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('Translation cancelled');
      } else {
        console.error('Translation failed:', error);
        setErrors(prev => [...prev, {
          page: 0,
          total: 0,
          error: error instanceof Error ? error.message : 'Unknown error',
          retryable: true,
        }]);
      }
      setIsTranslating(false);
    }
  }, []);

  const cancelTranslation = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsTranslating(false);
  }, []);

  return {
    isTranslating,
    progress,
    errors,
    result,
    translatedContent,
    startTranslation,
    cancelTranslation,
    downloadUrl,
  };
}
