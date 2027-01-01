import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { apiClient } from '../../../shared/services/apiClient';
import {
  GatewayConfigurationStep,
  GatewayFormState,
} from '../devices/components/registration/GatewayConfigurationStep';
import {
  MeterDetailsStep,
  MeterFormState,
} from '../devices/components/registration/MeterDetailsStep';
import {
  RegisterMappingDraft,
  RegisterMappingStep,
} from '../devices/components/registration/RegisterMappingStep';
import { RegistrationStepper } from '../devices/components/registration/RegistrationStepper';
import { ReviewPublishStep } from '../devices/components/registration/ReviewPublishStep';

function formatApiError(err: any, fallback: string): string {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        if (typeof d === 'string') return d;
        const loc = Array.isArray(d?.loc) ? d.loc.slice(1).join('.') : '';
        return loc ? `${loc}: ${d?.msg ?? 'Invalid value'}` : d?.msg ?? JSON.stringify(d);
      })
      .join(' | ');
  }
  if (detail && typeof detail === 'object') {
    return detail.msg || JSON.stringify(detail);
  }
  return fallback;
}

interface DeviceCreatePageProps {
  apiPrefix?: string;
  redirectBase?: string;
}

export function DeviceCreatePage({
  apiPrefix = '/tenant/admin',
  redirectBase = '/tenant/admin/devices',
}: DeviceCreatePageProps = {}) {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [catalog, setCatalog] = useState<{ manufacturers: any[]; models: any[] }>({
    manufacturers: [],
    models: [],
  });
  const [endpoints, setEndpoints] = useState<any[]>([]);
  const [sites, setSites] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [savingGateway, setSavingGateway] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [gateway, setGateway] = useState<GatewayFormState>({
    endpointId: '',
    showNewGateway: false,
    epName: 'Main RS485 Gateway',
    epProtocol: 'RTU_OVER_TCP',
    epHost: '192.168.1.100',
    epPort: 502,
    serialPort: '/dev/ttyUSB0',
    baudRate: 9600,
    dataBits: 8,
    parity: 'NONE',
    stopBits: 1,
    connectTimeout: 5.0,
    responseTimeout: 3.0,
  });

  const [meter, setMeter] = useState<MeterFormState>({
    code: '',
    name: '',
    manufacturerId: '',
    modelId: '',
    endpointId: '',
    slaveId: 1,
    pollingInterval: 10,
    meterProfile: 'ABB M1M 12',
    site: 'Main Factory',
    serialNumber: '',
    installationDate: '',
    deviceStatus: 'Active',
    description: '',
  });

  const [registerMappings, setRegisterMappings] = useState<RegisterMappingDraft[]>([]);
  const [retryCount, setRetryCount] = useState(3);
  const [reconnectionInterval, setReconnectionInterval] = useState(10);
  const [confirmed, setConfirmed] = useState(false);

  const loadData = async () => {
    const [catRes, epRes, sitesRes] = await Promise.all([
      apiClient.get(`${apiPrefix}/catalog`),
      apiClient.get(`${apiPrefix}/endpoints`),
      apiClient.get(`${apiPrefix}/sites`).catch(() => ({ data: [] })),
    ]);
    setCatalog(catRes.data);
    setEndpoints(epRes.data);
    setSites((sitesRes.data || []).map((s: any) => s.name).filter(Boolean));
    if (catRes.data.manufacturers.length > 0 && !meter.manufacturerId) {
      const firstMfgId = catRes.data.manufacturers[0].id;
      const matchingModel = (catRes.data.models || []).find((m: any) => m.manufacturer_id === firstMfgId);
      setMeter((prev) => ({
        ...prev,
        manufacturerId: firstMfgId,
        modelId: prev.modelId || matchingModel?.id || catRes.data.models[0]?.id || '',
      }));
    } else if (catRes.data.models.length > 0 && !meter.modelId) {
      setMeter((prev) => ({ ...prev, modelId: catRes.data.models[0].id }));
    }
    if (epRes.data.length > 0 && !gateway.endpointId) {
      const firstId = epRes.data[0].id;
      setGateway((prev) => ({ ...prev, endpointId: firstId }));
      setMeter((prev) => ({ ...prev, endpointId: prev.endpointId || firstId }));
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const updateGateway = <K extends keyof GatewayFormState>(
    field: K,
    value: GatewayFormState[K]
  ) => {
    setGateway((prev) => ({ ...prev, [field]: value }));
    if (field === 'endpointId' && typeof value === 'string') {
      setMeter((prev) => ({ ...prev, endpointId: value }));
    }
  };

  const updateMeter = <K extends keyof MeterFormState>(field: K, value: MeterFormState[K]) => {
    setMeter((prev) => ({ ...prev, [field]: value }));
  };

  const validateStep = (step: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (step === 0) {
      if (!gateway.endpointId && !gateway.showNewGateway) {
        nextErrors.endpointId = 'Please select a saved gateway or create a new one.';
      }
      if (gateway.showNewGateway) {
        if (!gateway.epName.trim()) nextErrors.epName = 'Gateway name is required.';
        if (!gateway.epHost.trim()) nextErrors.epHost = 'IP address is required.';
        if (!gateway.epPort || gateway.epPort <= 0) nextErrors.epPort = 'Valid port is required.';
      }
    } else if (step === 1) {
      if (!meter.code.trim()) nextErrors.code = 'Device code is required.';
      if (!meter.name.trim()) nextErrors.name = 'Device name is required.';
      if (!meter.manufacturerId) nextErrors.manufacturerId = 'Manufacturer is required.';
      if (!meter.modelId) nextErrors.modelId = 'Model is required.';
      if (!meter.endpointId) nextErrors.endpointId = 'Gateway endpoint is required.';
      if (!meter.slaveId || meter.slaveId < 1 || meter.slaveId > 247) {
        nextErrors.slaveId = 'Slave ID must be between 1 and 247.';
      }
      if (!meter.pollingInterval || meter.pollingInterval < 1) {
        nextErrors.pollingInterval = 'Polling interval must be at least 1 second.';
      }
    } else if (step === 3) {
      if (retryCount < 0) nextErrors.retryCount = 'Retry count cannot be negative.';
      if (reconnectionInterval < 1) {
        nextErrors.reconnectionInterval = 'Reconnection interval must be at least 1 second.';
      }
      if (!confirmed) {
        nextErrors.confirmed = 'Please confirm that the configuration is correct before publishing.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveGateway = async () => {
    if (!validateStep(0) || savingGateway) return;
    setSavingGateway(true);
    setApiError('');
    try {
      const res = await apiClient.post(`${apiPrefix}/endpoints`, {
        name: gateway.epName,
        protocol: gateway.epProtocol,
        host: gateway.epHost,
        port: Number(gateway.epPort),
        serial_port: gateway.epProtocol === 'MODBUS_RTU_RS485' ? gateway.serialPort : null,
        baud_rate: Number(gateway.baudRate),
        data_bits: Number(gateway.dataBits),
        parity: gateway.parity,
        stop_bits: Number(gateway.stopBits),
        connect_timeout_sec: Number(gateway.connectTimeout),
        response_timeout_sec: Number(gateway.responseTimeout),
      });
      await loadData();
      setGateway((prev) => ({ ...prev, endpointId: res.data.id, showNewGateway: false }));
      setMeter((prev) => ({ ...prev, endpointId: res.data.id }));
    } catch (err: any) {
      setApiError(formatApiError(err, 'Failed to create gateway endpoint'));
    } finally {
      setSavingGateway(false);
    }
  };

  const handleContinue = () => {
    if (!validateStep(currentStep)) return;
    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    setCurrentStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(0) || !validateStep(1) || !validateStep(3) || submitting) return;
    setSubmitting(true);
    setApiError('');
    try {
      const deviceRes = await apiClient.post(`${apiPrefix}/devices`, {
        code: meter.code,
        name: meter.name,
        manufacturer_id: meter.manufacturerId,
        device_model_id: meter.modelId,
        endpoint_id: meter.endpointId,
        slave_id: Number(meter.slaveId),
        polling_interval_sec: Number(meter.pollingInterval),
        is_enabled: meter.deviceStatus === 'Active',
        site: meter.site || null,
        serial_number: meter.serialNumber || null,
        meter_profile: meter.meterProfile || null,
        installation_date: meter.installationDate || null,
        device_status: meter.deviceStatus,
        description: meter.description || null,
        retry_count: Number(retryCount),
        reconnection_interval_sec: Number(reconnectionInterval),
      });

      const createdDeviceId = deviceRes.data?.id;
      if (createdDeviceId && registerMappings.length > 0) {
        for (const m of registerMappings) {
          await apiClient.post(`${apiPrefix}/devices/${createdDeviceId}/registers`, {
            parameter_code: m.parameter_code,
            parameter_name: m.parameter_name || null,
            category: m.category,
            description: m.description || null,
            function_code: Number(m.function_code),
            address_format: m.address_format,
            address: Number(m.address),
            count: Number(m.count),
            data_type: m.data_type,
            byte_order: m.byte_order,
            word_order: m.word_order,
            scaling_factor: Number(m.scaling_multiplier),
            scaling_multiplier: Number(m.scaling_multiplier),
            scaling_divisor: Number(m.scaling_divisor),
            offset: Number(m.offset),
            decimal_precision: Number(m.decimal_precision),
            min_valid_value: m.min_valid_value ? Number(m.min_valid_value) : null,
            max_valid_value: m.max_valid_value ? Number(m.max_valid_value) : null,
            unit: m.unit || null,
            is_enabled: m.is_enabled,
            polling_interval_override_sec: m.polling_interval_override_sec
              ? Number(m.polling_interval_override_sec)
              : null,
          });
        }
      }

      navigate(createdDeviceId ? `${redirectBase}/${createdDeviceId}` : redirectBase);
    } catch (err: any) {
      setApiError(formatApiError(err, 'Failed to publish device'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEndpoint = useMemo(
    () => endpoints.find((e) => e.id === gateway.endpointId),
    [endpoints, gateway.endpointId]
  );
  const manufacturerName = useMemo(
    () => catalog.manufacturers.find((m) => m.id === meter.manufacturerId)?.name ?? '',
    [catalog.manufacturers, meter.manufacturerId]
  );
  const modelName = useMemo(
    () => catalog.models.find((m) => m.id === meter.modelId)?.name ?? '',
    [catalog.models, meter.modelId]
  );

  return (
    <div className="space-y-2">
      <PageHeader
        title="Add New Device"
        description="Configure your gateway, meter, Modbus registers and acquisition settings."
      />

      <RegistrationStepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepClick={setCurrentStep}
      />

      {apiError && (
        <div className="p-3 text-xs bg-red-50 border border-ems-danger/30 text-[var(--status-disconnected)] rounded-md">
          {apiError}
        </div>
      )}

      <div className="py-5">
        {currentStep === 0 && (
          <GatewayConfigurationStep
            endpoints={endpoints}
            state={gateway}
            errors={errors}
            savingGateway={savingGateway}
            onChange={updateGateway}
            onSaveGateway={handleSaveGateway}
          />
        )}
        {currentStep === 1 && (
          <MeterDetailsStep
            catalog={catalog}
            endpoints={endpoints}
            sites={sites}
            state={meter}
            errors={errors}
            onChange={updateMeter}
            onCreateManufacturer={async (name) => {
              const res = await apiClient.post(`${apiPrefix}/manufacturers`, { name });
              const created = res.data;
              setCatalog((prev) => ({
                ...prev,
                manufacturers: prev.manufacturers.some((m) => m.id === created.id)
                  ? prev.manufacturers
                  : [...prev.manufacturers, created],
              }));
              updateMeter('manufacturerId', created.id);
              updateMeter('modelId', '');
            }}
            onCreateModel={async (name) => {
              if (!meter.manufacturerId) return;
              const res = await apiClient.post(`${apiPrefix}/device-models`, {
                manufacturer_id: meter.manufacturerId,
                name,
              });
              const created = res.data;
              setCatalog((prev) => ({
                ...prev,
                models: prev.models.some((m) => m.id === created.id) ? prev.models : [...prev.models, created],
              }));
              updateMeter('modelId', created.id);
            }}
            onCreateSite={(name) => {
              setSites((prev) => (prev.includes(name) ? prev : [...prev, name]));
              updateMeter('site', name);
            }}
          />
        )}
        {currentStep === 2 && (
          <RegisterMappingStep
            deviceName={meter.name}
            meterProfile={meter.meterProfile}
            mappings={registerMappings}
            onChangeMappings={setRegisterMappings}
          />
        )}
        {currentStep === 3 && (
          <ReviewPublishStep
            gateway={gateway}
            selectedEndpoint={selectedEndpoint}
            meter={meter}
            manufacturerName={manufacturerName}
            modelName={modelName}
            mappings={registerMappings}
            retryCount={retryCount}
            reconnectionInterval={reconnectionInterval}
            confirmed={confirmed}
            errors={errors}
            onRetryCountChange={setRetryCount}
            onReconnectionIntervalChange={setReconnectionInterval}
            onConfirmedChange={setConfirmed}
            onJumpToStep={setCurrentStep}
          />
        )}
      </div>

      {/* Footer */}
      <div className="pt-4 border-t border-ems-border flex items-center justify-between">
        <div>
          {currentStep === 0 ? (
            <button
              type="button"
              onClick={() => navigate(redirectBase)}
              className="px-4 py-2 text-sm font-medium border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
              className="px-4 py-2 text-sm font-medium border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
            >
              ← Previous
            </button>
          )}
        </div>

        <div>
          {currentStep < 3 ? (
            <button
              type="button"
              onClick={handleContinue}
              className="px-5 py-2 text-sm font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md transition-colors"
            >
              Continue →
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="px-5 py-2 text-sm font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Publishing...' : 'Publish Configuration'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
