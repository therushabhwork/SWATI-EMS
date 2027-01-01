import { DeviceCreatePage } from '../../admin/pages/DeviceCreatePage';

export function UserDeviceCreatePage() {
  return <DeviceCreatePage apiPrefix="/tenant/user" redirectBase="/tenant/user/devices" />;
}
