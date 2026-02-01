/**
 * API types matching backend responses for Document Translation MVP
 */

export interface PageMetadata {
  page_number: number;
  width: number;
  height: number;
  has_text: boolean;
  has_images: boolean;
}

export interface UploadResponse {
  session_id: string;
  filename: string;
  file_size: number;
  page_count: number;
  pages: PageMetadata[];
  upload_timestamp: string;
  status: 'uploaded' | 'processing' | 'ready' | 'error';
  message?: string;
}

export interface TranslationProgress {
  session_id: string;
  status: 'pending' | 'extracting' | 'translating' | 'generating' | 'completed' | 'error';
  current_page: number;
  total_pages: number;
  percentage: number;
  message?: string;
  estimated_time_remaining?: number;
}

export interface TranslationResult {
  session_id: string;
  status: 'completed' | 'error';
  original_filename: string;
  translated_filename?: string;
  download_url?: string;
  pages_translated: number;
  total_pages: number;
  translation_time_seconds: number;
  error_message?: string;
}

export interface PageSelection {
  mode: 'all' | 'range' | 'individual';
  selectedPages: number[];
  rangeStart?: number;
  rangeEnd?: number;
}

export interface TranslationRequest {
  session_id: string;
  pages: number[];
  source_language: string;
  target_language: string;
}
