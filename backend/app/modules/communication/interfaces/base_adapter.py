from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import List


@dataclass(frozen=True)
class ModbusReadResult:
    """Standardized response from any Modbus communication adapter."""

    values: List[int]
    response_time_ms: float
    is_bit_response: bool = False


class BaseModbusAdapter(ABC):
    """Manufacturer- and converter-independent Modbus adapter interface."""

    @abstractmethod
    async def read_points(
        self,
        slave_id: int,
        address: int,
        count: int,
        function_code: int,
        timeout: float = 3.0,
        retries: int = 2,
    ) -> ModbusReadResult:
        """Read coils (FC01), discrete inputs (FC02), holding (FC03), or input registers (FC04)."""
        raise NotImplementedError

    @abstractmethod
    async def close(self) -> None:
        """Close underlying transport connection."""
        raise NotImplementedError
