'use client';

import { useState, useCallback, useEffect } from 'react';
import type { PageSelection } from '@/types/api';

interface PageSelectorProps {
  pageCount: number;
  onSelectionChange: (selection: PageSelection) => void;
  initialSelection?: PageSelection;
}

export function PageSelector({ 
  pageCount, 
  onSelectionChange,
  initialSelection 
}: PageSelectorProps) {
  const [mode, setMode] = useState<'all' | 'range' | 'individual'>(
    initialSelection?.mode || 'all'
  );
  const [rangeStart, setRangeStart] = useState<number>(initialSelection?.rangeStart || 1);
  const [rangeEnd, setRangeEnd] = useState<number>(initialSelection?.rangeEnd || pageCount);
  const [individualPages, setIndividualPages] = useState<Set<number>>(
    new Set(initialSelection?.mode === 'individual' ? initialSelection.selectedPages : [])
  );
  const [individualInput, setIndividualInput] = useState<string>('');

  // Calculate selected pages based on mode
  const getSelectedPages = useCallback((): number[] => {
    switch (mode) {
      case 'all':
        return Array.from({ length: pageCount }, (_, i) => i + 1);
      case 'range':
        const start = Math.max(1, Math.min(rangeStart, pageCount));
        const end = Math.max(start, Math.min(rangeEnd, pageCount));
        return Array.from({ length: end - start + 1 }, (_, i) => start + i);
      case 'individual':
        return Array.from(individualPages).sort((a, b) => a - b);
      default:
        return [];
    }
  }, [mode, pageCount, rangeStart, rangeEnd, individualPages]);

  // Notify parent of selection changes
  useEffect(() => {
    const selectedPages = getSelectedPages();
    onSelectionChange({
      mode,
      selectedPages,
      rangeStart: mode === 'range' ? rangeStart : undefined,
      rangeEnd: mode === 'range' ? rangeEnd : undefined,
    });
  }, [mode, rangeStart, rangeEnd, individualPages, getSelectedPages, onSelectionChange]);

  const handleModeChange = useCallback((newMode: 'all' | 'range' | 'individual') => {
    setMode(newMode);
    if (newMode === 'range') {
      setRangeStart(1);
      setRangeEnd(pageCount);
    }
  }, [pageCount]);

  const handleRangeStartChange = useCallback((value: string) => {
    const num = parseInt(value) || 1;
    setRangeStart(Math.max(1, Math.min(num, pageCount)));
  }, [pageCount]);

  const handleRangeEndChange = useCallback((value: string) => {
    const num = parseInt(value) || pageCount;
    setRangeEnd(Math.max(rangeStart, Math.min(num, pageCount)));
  }, [pageCount, rangeStart]);

  const togglePage = useCallback((pageNum: number) => {
    setIndividualPages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(pageNum)) {
        newSet.delete(pageNum);
      } else {
        newSet.add(pageNum);
      }
      return newSet;
    });
  }, []);

  const parseIndividualInput = useCallback((input: string) => {
    const pages = new Set<number>();
    const parts = input.split(/[,\s]+/).filter(Boolean);
    
    for (const part of parts) {
      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-');
        const start = parseInt(startStr);
        const end = parseInt(endStr);
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = Math.max(1, start); i <= Math.min(pageCount, end); i++) {
            pages.add(i);
          }
        }
      } else {
        const num = parseInt(part);
        if (!isNaN(num) && num >= 1 && num <= pageCount) {
          pages.add(num);
        }
      }
    }
    
    setIndividualPages(pages);
  }, [pageCount]);

  const handleIndividualInputChange = useCallback((value: string) => {
    setIndividualInput(value);
    parseIndividualInput(value);
  }, [parseIndividualInput]);

  const selectAllPages = useCallback(() => {
    const allPages = new Set(Array.from({ length: pageCount }, (_, i) => i + 1));
    setIndividualPages(allPages);
    setIndividualInput(`1-${pageCount}`);
  }, [pageCount]);

  const clearSelection = useCallback(() => {
    setIndividualPages(new Set());
    setIndividualInput('');
  }, []);

  const selectedPages = getSelectedPages();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Select Pages to Translate
      </h3>

      {/* Mode Selection */}
      <div className="space-y-3 mb-4">
        <label className="flex items-center gap-3 cursor-pointer group">
          <input
            type="radio"
            name="pageSelection"
            checked={mode === 'all'}
            onChange={() => handleModeChange('all')}
            className="w-4 h-4 text-blue-500 focus:ring-blue-500"
          />
          <span className="text-gray-700 dark:text-gray-300 group-hover:text-blue-500">
            All Pages ({pageCount} pages)
          </span>
        </label>

        <label className="flex items-center gap-3 cursor-pointer group">
          <input
            type="radio"
            name="pageSelection"
            checked={mode === 'range'}
            onChange={() => handleModeChange('range')}
            className="w-4 h-4 text-blue-500 focus:ring-blue-500"
          />
          <span className="text-gray-700 dark:text-gray-300 group-hover:text-blue-500">
            Page Range
          </span>
        </label>

        {mode === 'range' && (
          <div className="ml-7 flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={pageCount}
              value={rangeStart}
              onChange={(e) => handleRangeStartChange(e.target.value)}
              className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-sm"
              placeholder="From"
            />
            <span className="text-gray-500">to</span>
            <input
              type="number"
              min={rangeStart}
              max={pageCount}
              value={rangeEnd}
              onChange={(e) => handleRangeEndChange(e.target.value)}
              className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-sm"
              placeholder="To"
            />
            {rangeStart > rangeEnd && (
              <span className="text-red-500 text-sm">Invalid range</span>
            )}
          </div>
        )}

        <label className="flex items-center gap-3 cursor-pointer group">
          <input
            type="radio"
            name="pageSelection"
            checked={mode === 'individual'}
            onChange={() => handleModeChange('individual')}
            className="w-4 h-4 text-blue-500 focus:ring-blue-500"
          />
          <span className="text-gray-700 dark:text-gray-300 group-hover:text-blue-500">
            Individual Pages
          </span>
        </label>

        {mode === 'individual' && (
          <div className="ml-7 space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={individualInput}
                onChange={(e) => handleIndividualInputChange(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-sm"
                placeholder="e.g., 1, 3, 5-10"
              />
              <button
                onClick={selectAllPages}
                className="px-3 py-2 text-sm text-blue-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md"
              >
                Select All
              </button>
              <button
                onClick={clearSelection}
                className="px-3 py-2 text-sm text-gray-500 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                Clear
              </button>
            </div>
            
            {/* Page Grid */}
            <div className="max-h-40 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg p-2">
              <div className="grid grid-cols-8 md:grid-cols-10 gap-1">
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => togglePage(pageNum)}
                    className={`
                      w-8 h-8 text-xs rounded-md transition-colors
                      ${individualPages.has(pageNum)
                        ? 'bg-blue-500 text-white font-medium'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'}
                    `}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selection Summary */}
      <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-semibold text-blue-500">{selectedPages.length}</span>
            {' '}page{selectedPages.length !== 1 ? 's' : ''} selected
          </span>
          {selectedPages.length > 0 && selectedPages.length <= 10 && (
            <span className="text-xs text-gray-500 dark:text-gray-500">
              Pages: {selectedPages.join(', ')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
