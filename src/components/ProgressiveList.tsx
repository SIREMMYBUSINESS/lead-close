import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2, ChevronDown } from 'lucide-react';

interface ProgressiveListProps<T> {
  items: T[];
  pageSize?: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  className?: string;
  emptyMessage?: string;
  loadMoreLabel?: string;
}

export function ProgressiveList<T>({
  items,
  pageSize = 10,
  renderItem,
  keyExtractor,
  loading = false,
  onLoadMore,
  hasMore = false,
  className = '',
  emptyMessage = 'No items to display.',
  loadMoreLabel = 'Load more',
}: ProgressiveListProps<T>) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadMoreButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [items, pageSize]);

  const visibleItems = items.slice(0, visibleCount);
  const canLoadMoreLocally = visibleCount < items.length;
  const canLoadMore = canLoadMoreLocally || hasMore;

  const handleLoadMore = useCallback(() => {
    if (canLoadMoreLocally) {
      setVisibleCount((prev) => prev + pageSize);
    } else if (onLoadMore) {
      onLoadMore();
    }
  }, [canLoadMoreLocally, pageSize, onLoadMore]);

  useEffect(() => {
    if (prefersReducedMotion || !canLoadMore || loading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loading) {
          handleLoadMore();
        }
      },
      { rootMargin: '200px' }
    );
    if (sentinelRef.current) observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [canLoadMore, loading, handleLoadMore, prefersReducedMotion]);

  if (items.length === 0 && !loading) {
    return (
      <div className={`text-center py-12 text-gray-400 ${className}`}>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div role="list" aria-label="List items">
        {visibleItems.map((item, index) => (
          <div role="listitem" key={keyExtractor(item, index)}>
            {renderItem(item, index)}
          </div>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-6" role="status" aria-live="polite">
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin mr-2" />
          <span className="text-gray-400 text-sm">Loading more items...</span>
        </div>
      )}

      {canLoadMore && !loading && (
        <div className="flex flex-col items-center gap-3 py-6">
          <button
            ref={loadMoreButtonRef}
            onClick={handleLoadMore}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px] flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label={`${loadMoreLabel} (showing ${visibleCount} of ${items.length + (hasMore ? '+' : '')} items)`}
          >
            <span>{loadMoreLabel}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <p className="text-gray-500 text-xs" aria-hidden="true">
            Showing {visibleCount} of {items.length}
            {hasMore ? '+' : ''} items
          </p>
        </div>
      )}

      <div
        ref={sentinelRef}
        className="h-1"
        aria-hidden="true"
      />

      {!canLoadMore && items.length > pageSize && (
        <div className="text-center py-4 text-gray-500 text-sm" role="status">
          <p>End of list. All {items.length} items shown.</p>
        </div>
      )}
    </div>
  );
}

export default ProgressiveList;
