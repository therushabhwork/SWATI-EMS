export interface DeviceItem {
  id: string;
  code: string;
  name: string;
  slave_id: number;
  polling_interval_sec: number;
  connection_status: string;
  acquisition_status: string;
  last_error: string | null;
  current_total?: number | null;
  active_power?: number | null;
  current_r?: number | null;
  current_y?: number | null;
  current_b?: number | null;
  total_energy?: number | null;
  last_updated?: string | null;
}

export type DeviceActionType = 'test-connection' | 'start' | 'stop';
