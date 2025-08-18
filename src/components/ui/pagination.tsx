import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  showSummary?: boolean;
  totalItems?: number;
  itemsPerPage?: number;
  itemName?: string;
}

export function Pagination({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  showSummary = false,
  totalItems = 0,
  itemsPerPage = 24,
  itemName = "items"
}: PaginationProps) {
  const [pageInput, setPageInput] = useState('');
  const [showInput, setShowInput] = useState(false);

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(pageInput);
    if (pageNum >= 1 && pageNum <= totalPages) {
      onPageChange(pageNum);
      setPageInput('');
      setShowInput(false);
    }
  };

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow numbers
    if (value === '' || /^\d+$/.test(value)) {
      setPageInput(value);
    }
  };

  if (totalPages <= 1) return null;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  return (
    <div className="space-y-4">
             {/* Main Pagination Controls */}
       <div className="flex items-center justify-center gap-2">
         {/* First Page - Hidden on mobile */}
         <button
           onClick={() => onPageChange(1)}
           disabled={currentPage === 1}
           className="hidden sm:flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
           title="First page"
         >
           <ChevronsLeft className="w-4 h-4" />
           First
         </button>

         {/* Previous Page */}
         <button
           onClick={() => onPageChange(currentPage - 1)}
           disabled={currentPage === 1}
           className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
         >
           <ChevronLeft className="w-4 h-4" />
           Previous
         </button>
         
         {/* Page Numbers - Mobile version (3 pages) */}
         <div className="flex items-center gap-1 sm:hidden">
           {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
             let pageNum;
             if (totalPages <= 3) {
               pageNum = i + 1;
             } else if (currentPage <= 2) {
               pageNum = i + 1;
             } else if (currentPage >= totalPages - 1) {
               pageNum = totalPages - 2 + i;
             } else {
               pageNum = currentPage - 1 + i;
             }

             return (
               <button
                 key={pageNum}
                 onClick={() => onPageChange(pageNum)}
                 className={`px-3 py-2 text-sm rounded-md transition-colors ${
                   pageNum === currentPage 
                     ? 'bg-blue-600 text-white' 
                     : 'border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
                 }`}
               >
                 {pageNum}
               </button>
             );
           })}
         </div>

         {/* Page Numbers - Desktop version (5 pages) */}
         <div className="hidden sm:flex items-center gap-1">
           {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
             let pageNum;
             if (totalPages <= 5) {
               pageNum = i + 1;
             } else if (currentPage <= 3) {
               pageNum = i + 1;
             } else if (currentPage >= totalPages - 2) {
               pageNum = totalPages - 4 + i;
             } else {
               pageNum = currentPage - 2 + i;
             }

             return (
               <button
                 key={pageNum}
                 onClick={() => onPageChange(pageNum)}
                 className={`px-3 py-2 text-sm rounded-md transition-colors ${
                   pageNum === currentPage 
                     ? 'bg-blue-600 text-white' 
                     : 'border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
                 }`}
               >
                 {pageNum}
               </button>
             );
           })}
         </div>

         {/* Next Page */}
         <button
           onClick={() => onPageChange(currentPage + 1)}
           disabled={currentPage === totalPages}
           className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
         >
           Next
           <ChevronRight className="w-4 h-4" />
         </button>

         {/* Last Page - Hidden on mobile */}
         <button
           onClick={() => onPageChange(totalPages)}
           disabled={currentPage === totalPages}
           className="hidden sm:flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
           title="Last page"
         >
           Last
           <ChevronsRight className="w-4 h-4" />
         </button>
       </div>

      {/* Go to Page Input */}
      <div className="flex items-center justify-center gap-2">
        {!showInput ? (
          <button
            onClick={() => setShowInput(true)}
            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
          >
            Go to page...
          </button>
        ) : (
          <form onSubmit={handlePageInputSubmit} className="flex items-center gap-2">
            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Go to page:</span>
            <input
              type="text"
              value={pageInput}
              onChange={handlePageInputChange}
              placeholder={`1-${totalPages}`}
              className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              autoFocus
              onBlur={() => {
                // Auto-hide input if user clicks away without entering anything
                if (!pageInput) {
                  setShowInput(false);
                }
              }}
            />
            <button
              type="submit"
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Go
            </button>
            <button
              type="button"
              onClick={() => {
                setShowInput(false);
                setPageInput('');
              }}
              className="px-2 py-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {/* Summary */}
      {showSummary && (
        <div className="text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
          Showing {startIndex + 1}-{endIndex} of {totalItems} {itemName}
        </div>
      )}
    </div>
  );
}
