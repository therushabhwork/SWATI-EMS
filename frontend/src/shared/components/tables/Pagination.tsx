interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function getPageNumbers(page: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis');

  pages.push(totalPages);
  return pages;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="flex items-center justify-between pt-4 border-t border-ems-border text-sm">
      <span className="text-ems-muted">
        Page <span className="font-medium text-ems-text">{page}</span> of{' '}
        <span className="font-medium text-ems-text">{totalPages}</span>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={page <= 1}
          className="px-3 py-1.5 rounded-md border border-ems-border text-xs font-medium text-ems-text hover:bg-ems-bg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          First
        </button>
        {pageNumbers.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-xs text-ems-muted">
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                item === page
                  ? 'border-ems-primary bg-ems-primary text-white'
                  : 'border-ems-border text-ems-text hover:bg-ems-bg'
              }`}
            >
              {item}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={page >= totalPages}
          className="px-3 py-1.5 rounded-md border border-ems-border text-xs font-medium text-ems-text hover:bg-ems-bg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Last
        </button>
      </div>
    </div>
  );
}
