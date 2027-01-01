import { useCallback, useMemo, useState } from 'react';

export interface ReadingFilterValues {
  device_ids: string[];
  parameter_codes: string[];
  qualities: string[];
  units: string[];
  min_value: string;
  max_value: string;
  measured_from: string;
  measured_to: string;
  reading_id: string;
  received_from: string;
  received_to: string;
  min_sample_seq: string;
  max_sample_seq: string;
  ingestion_batch_ids: string;
}

export const EMPTY_READING_FILTERS: ReadingFilterValues = {
  device_ids: [],
  parameter_codes: [],
  qualities: [],
  units: [],
  min_value: '',
  max_value: '',
  measured_from: '',
  measured_to: '',
  reading_id: '',
  received_from: '',
  received_to: '',
  min_sample_seq: '',
  max_sample_seq: '',
  ingestion_batch_ids: '',
};

export function useReadingFilters() {
  const [applied, setApplied] = useState<ReadingFilterValues>(EMPTY_READING_FILTERS);
  const [draft, setDraft] = useState<ReadingFilterValues>(EMPTY_READING_FILTERS);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => {
    setDraft(applied);
    setDrawerOpen(true);
  }, [applied]);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const applyDraft = useCallback(() => {
    setApplied(draft);
    setDrawerOpen(false);
  }, [draft]);

  const clearAll = useCallback(() => {
    setDraft(EMPTY_READING_FILTERS);
    setApplied(EMPTY_READING_FILTERS);
  }, []);

  const removeFilter = useCallback((key: keyof ReadingFilterValues) => {
    const emptyVal = Array.isArray(EMPTY_READING_FILTERS[key]) ? [] : '';
    setApplied((prev) => ({ ...prev, [key]: emptyVal }));
    setDraft((prev) => ({ ...prev, [key]: emptyVal }));
  }, []);

  const activeCount = useMemo(() => {
    let count = 0;
    if (applied.device_ids.length) count++;
    if (applied.parameter_codes.length) count++;
    if (applied.qualities.length) count++;
    if (applied.units.length) count++;
    if (applied.min_value || applied.max_value) count++;
    if (applied.measured_from || applied.measured_to) count++;
    if (applied.reading_id) count++;
    if (applied.received_from || applied.received_to) count++;
    if (applied.min_sample_seq || applied.max_sample_seq) count++;
    if (applied.ingestion_batch_ids) count++;
    return count;
  }, [applied]);

  const toQueryParams = useCallback((filters: ReadingFilterValues) => {
    const params: Record<string, string | number> = { limit: 100 };
    if (filters.device_ids.length) params.device_ids = filters.device_ids.join(',');
    if (filters.parameter_codes.length) params.parameter_codes = filters.parameter_codes.join(',');
    if (filters.qualities.length) params.qualities = filters.qualities.join(',');
    if (filters.units.length) params.units = filters.units.join(',');
    if (filters.min_value) params.min_value = Number(filters.min_value);
    if (filters.max_value) params.max_value = Number(filters.max_value);
    if (filters.measured_from) params.measured_from = new Date(filters.measured_from).toISOString();
    if (filters.measured_to) params.measured_to = new Date(filters.measured_to).toISOString();
    if (filters.reading_id) params.reading_id = Number(filters.reading_id);
    if (filters.received_from) params.received_from = new Date(filters.received_from).toISOString();
    if (filters.received_to) params.received_to = new Date(filters.received_to).toISOString();
    if (filters.min_sample_seq) params.min_sample_seq = Number(filters.min_sample_seq);
    if (filters.max_sample_seq) params.max_sample_seq = Number(filters.max_sample_seq);
    if (filters.ingestion_batch_ids) params.ingestion_batch_ids = filters.ingestion_batch_ids;
    return params;
  }, []);

  const updateDraft = useCallback((next: ReadingFilterValues) => {
    setDraft(next);
    setApplied(next);
  }, []);

  return {
    applied,
    draft,
    setDraft: updateDraft,
    drawerOpen,
    openDrawer,
    closeDrawer,
    applyDraft,
    clearAll,
    removeFilter,
    activeCount,
    toQueryParams,
  };
}
