import uuid
from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


ProtocolType = Literal["MODBUS_TCP", "RTU_OVER_TCP", "MODBUS_RTU_RS485"]
ParityType = Literal["NONE", "EVEN", "ODD"]


class EndpointCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=128)
    protocol: ProtocolType = "RTU_OVER_TCP"
    host: str = Field(..., min_length=1, max_length=255)
    port: int = Field(502, ge=1, le=65535)
    serial_port: Optional[str] = None
    baud_rate: int = Field(9600, ge=1200, le=115200)
    data_bits: int = Field(8, ge=7, le=8)
    parity: ParityType = "NONE"
    stop_bits: int = Field(1, ge=1, le=2)
    connect_timeout_sec: float = Field(5.0, ge=0.5, le=60.0)
    response_timeout_sec: float = Field(3.0, ge=0.5, le=60.0)
    retry_attempts: int = Field(3, ge=0, le=10)
    reconnect_interval_sec: float = Field(10.0, ge=1.0, le=300.0)


class DeviceCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=128)
    manufacturer_id: uuid.UUID
    device_model_id: uuid.UUID
    endpoint_id: uuid.UUID
    slave_id: int = Field(1, ge=1, le=247)
    polling_interval_sec: int = Field(10, ge=1, le=3600)
    is_enabled: bool = True
    site: Optional[str] = None
    serial_number: Optional[str] = None
    meter_profile: Optional[str] = None
    description: Optional[str] = None
    installation_date: Optional[date] = None
    device_status: str = "Active"
    retry_count: int = Field(3, ge=0, le=20)
    reconnection_interval_sec: float = Field(10.0, ge=1.0, le=300.0)


class AcquisitionConfigUpdate(BaseModel):
    acquisition_enabled: bool = True
    max_retry_attempts: int = Field(3, ge=0, le=20)
    retry_delay_sec: float = Field(1.0, ge=0.1, le=60.0)
    reconnection_delay_sec: float = Field(10.0, ge=1.0, le=300.0)
    stale_data_threshold_sec: int = Field(60, ge=5, le=86400)
    comm_quality_validation: bool = True


class DeviceOut(BaseModel):
    id: uuid.UUID
    tenant_id: uuid.UUID
    code: str
    name: str
    manufacturer_id: uuid.UUID
    device_model_id: uuid.UUID
    endpoint_id: uuid.UUID
    slave_id: int
    polling_interval_sec: int
    is_enabled: bool
    connection_status: str
    acquisition_status: str
    last_reading_at: Optional[datetime]
    last_error: Optional[str]
    site: Optional[str] = None
    serial_number: Optional[str] = None
    meter_profile: Optional[str] = None
    description: Optional[str] = None
    installation_date: Optional[date] = None
    device_status: str = "Active"
    retry_count: int = 3
    reconnection_interval_sec: float = 10.0
    acquisition_enabled: bool = True
    max_retry_attempts: int = 3
    retry_delay_sec: float = 1.0
    reconnection_delay_sec: float = 10.0
    stale_data_threshold_sec: int = 60
    comm_quality_validation: bool = True
    endpoint_name: Optional[str] = None
    protocol: Optional[str] = None
    host: Optional[str] = None
    port: Optional[int] = None
    connect_timeout_sec: Optional[float] = None
    manufacturer_name: Optional[str] = None
    model_name: Optional[str] = None

    model_config = {"from_attributes": True}
