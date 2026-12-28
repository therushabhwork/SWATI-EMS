export interface HistoricalReadingItem {
  id: string | number;
  device_id: string;
  meter_name?: string | null;
  meter_code?: string | null;
  site?: string | null;
  parameter_code: string;
  parameter_name?: string | null;
  value: number | null;
  unit?: string | null;
  quality?: string | null;
  measured_at: string;
}

export type ReadingViewMode = 'cards' | 'timeline';
