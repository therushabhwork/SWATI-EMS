interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between pt-4 border-t border-ems-border text-sm">
      <span className="text-ems-muted">
        Page <span className="font-medium text-ems-text">{page}</span> of{' '}
        <span className="font-medium text-ems-text">{totalPages}</span>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={page <= 1}
          className="px-3 py-1.5 rounded-md border border-ems-border text-xs font-medium text-ems-text hover:bg-ems-bg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          First
        </button>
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
