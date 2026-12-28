import { Link } from 'react-router-dom';
import { StatusText } from '../../../../../shared/components/ui/StatusText';

interface DeviceHeaderProps {
  device: any;
  canEdit?: boolean;
}

export function DeviceHeader({ device, canEdit = true }: DeviceHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-ems-border">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-ems-text truncate">{device.name}</h1>
          <StatusText status={device.acquisition_status} />
          <StatusText status={device.connection_status} />
        </div>
        <p className="text-xs text-ems-muted mt-1">
          {device.code} | {device.site || '—'} | Slave ID: {device.slave_id} |{' '}
          {device.meter_profile || '—'}
        </p>
      </div>

      {canEdit && (
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={`/tenant/admin/devices/${device.id}/edit`}
            className="px-3 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
          >
            Edit Device
          </Link>
          <Link
            to={`/tenant/admin/devices/view/registers?deviceId=${device.id}`}
            state={{ deviceId: device.id, deviceName: device.name }}
            className="px-3 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md transition-colors"
          >
            Register Mappings
          </Link>
        </div>
      )}
    </div>
  );
}
