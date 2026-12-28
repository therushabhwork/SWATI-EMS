import { ReactNode } from 'react';

interface KpiGridProps {
  children: ReactNode;
  columns?: 3 | 4 | 6;
}

const columnClasses: Record<3 | 4 | 6, string> = {
  3: 'max-w-4xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3',
  6: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3',
};

export function KpiGrid({ children, columns = 3 }: KpiGridProps) {
  return <div className={`grid ${columnClasses[columns]}`}>{children}</div>;
}
