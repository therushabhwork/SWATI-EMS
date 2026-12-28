import { KeyboardEvent, MouseEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoreVertical, Play, Square } from 'lucide-react';
import { StatusText } from '../../../../shared/components/ui/StatusText';
import { DeviceActionType, DeviceItem } from '../types/device.types';

interface DeviceCardProps {
  device: DeviceItem;
  isExpanded: boolean;
  isSelected?: boolean;
  actionLoading: string | null;
  onToggleExpand: (id: string) => void;
  onToggleSelect?: (id: string) => void;
  onAction: (id: string, action: DeviceActionType) => void;
}

function formatMetric(value: number | null | undefined, unit: string): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Reading unavailable';
  }
  return `${value.toFixed(2)} ${unit}`;
}

export function DeviceCard({
  device,
  isExpanded,
  isSelected = false,
  actionLoading,
  onToggleExpand,
  onToggleSelect,
  onAction,
}: DeviceCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: globalThis.MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggleExpand(device.id);
    }
  };

  const stopProp = (e: MouseEvent) => e.stopPropagation();
  const isRunning = device.acquisition_status === 'RUNNING';
  const busy = actionLoading === device.id;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={isExpanded}
      onClick={() => onToggleExpand(device.id)}
      onKeyDown={handleKeyDown}
      className={`border border-ems-border rounded-lg p-4 bg-ems-surface transition-colors cursor-pointer hover:border-ems-primary/60 focus:outline-none focus:ring-2 focus:ring-ems-primary/30 ${
        isExpanded ? 'col-span-full border-ems-primary/70' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        {onToggleSelect && (
          <div onClick={stopProp} className="pt-0.5 shrink-0">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(device.id)}
              aria-label={`Select ${device.name}`}
              className="accent-ems-primary cursor-pointer"
            />
          </div>
        )}
        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-ems-text truncate">
              {device.name}{' '}
              {isExpanded && <span className="text-ems-muted font-normal">({device.code})</span>}
            </h3>
            <StatusText status={device.connection_status} className="shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-xs text-ems-muted truncate">{device.code}</div>
            <StatusText
              status={device.acquisition_status}
              prefix="Acquisition"
              className="shrink-0 text-[11px] font-normal"
            />
          </div>
        </div>

        {/* 3 Vertical Dots Menu */}
        <div ref={menuRef} onClick={stopProp} className="relative shrink-0 -mt-1.5 -mr-1.5">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Device actions"
            className="p-1 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-36 bg-ems-surface border border-ems-border rounded-md shadow-sm py-1 z-20">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMenuOpen(false);
                  onAction(device.id, 'test-connection');
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg disabled:opacity-50"
              >
                {busy ? 'Working...' : 'Test'}
              </button>
              <Link
                to={`/tenant/admin/devices/${device.id}`}
                onClick={() => setMenuOpen(false)}
                className="block w-full text-left px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
              >
                Details
              </Link>
              <Link
                to={`/tenant/admin/devices/view/registers?deviceId=${device.id}`}
                state={{ deviceId: device.id, deviceName: device.name }}
                onClick={() => setMenuOpen(false)}
                className="block w-full text-left px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
              >
                Registers
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Compact View */}
      {!isExpanded ? (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-md border border-ems-border">
              <div className="text-[11px] text-ems-muted">Current</div>
              <div className="text-xs font-medium text-ems-text mt-0.5 truncate">
                {formatMetric(device.current_total, 'A')}
              </div>
            </div>
            <div className="p-2 rounded-md border border-ems-border">
              <div className="text-[11px] text-ems-muted">Active Power</div>
              <div className="text-xs font-medium text-ems-text mt-0.5 truncate">
                {formatMetric(device.active_power, 'kW')}
              </div>
            </div>
          </div>

          <div className="text-xs space-y-1">
            <div className="font-medium text-ems-muted">Phase Current</div>
            <div className="grid grid-cols-3 gap-2 text-ems-text">
              <div>R: {formatMetric(device.current_r, 'A')}</div>
              <div>Y: {formatMetric(device.current_y, 'A')}</div>
              <div>B: {formatMetric(device.current_b, 'A')}</div>
            </div>
          </div>

          <div className="text-xs">
            <span className="text-ems-muted">Energy: </span>
            <span className="font-medium text-ems-text">{formatMetric(device.total_energy, 'kWh')}</span>
          </div>

          <div className="text-[11px] text-ems-muted">
            Updated: {device.last_updated || 'Reading unavailable'}
          </div>
        </div>
      ) : (
        /* Expanded View */
        <div className="mt-4 pt-4 border-t border-ems-border grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="space-y-1.5">
            <div className="font-semibold uppercase tracking-wide text-ems-muted">
              Current Measurements
            </div>
            <div>Total Current: {formatMetric(device.current_total, 'A')}</div>
            <div>Phase R: {formatMetric(device.current_r, 'A')}</div>
            <div>Phase Y: {formatMetric(device.current_y, 'A')}</div>
            <div>Phase B: {formatMetric(device.current_b, 'A')}</div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold uppercase tracking-wide text-ems-muted">
              Power Measurements
            </div>
            <div>Active Power: {formatMetric(device.active_power, 'kW')}</div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold uppercase tracking-wide text-ems-muted">
              Energy Measurements
            </div>
            <div>Total Energy: {formatMetric(device.total_energy, 'kWh')}</div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold uppercase tracking-wide text-ems-muted">
              Device Information
            </div>
            <div>Device Code: {device.code}</div>
            <div>Slave ID: {device.slave_id}</div>
            <div>Polling Interval: {device.polling_interval_sec}s</div>
            <div>Last Updated: {device.last_updated || 'Reading unavailable'}</div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div
        onClick={stopProp}
        className="mt-4 pt-3 border-t border-ems-border flex items-center justify-end"
      >
        {isRunning ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(device.id, 'stop')}
            title="Stop acquisition"
            aria-label="Stop acquisition"
            className="p-2 border border-ems-danger/40 text-[var(--status-disconnected)] rounded-md hover:bg-red-50 disabled:opacity-50 transition-colors"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(device.id, 'start')}
            title="Start acquisition"
            aria-label="Start acquisition"
            className="p-2 bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
          </button>
        )}
      </div>
    </div>
  );
}
