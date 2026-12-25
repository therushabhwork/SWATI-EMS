import asyncio
import time
from typing import Any, Dict, List, Optional
from pymodbus.client import AsyncModbusSerialClient, AsyncModbusTcpClient
from pymodbus.framer import FramerType
from app.core.logging.logger import get_logger
from app.modules.communication.interfaces.base_adapter import ModbusReadResult

logger = get_logger(__name__)


class GatewayConnectionPool:
    """Manages reusable Modbus TCP, RTU-over-TCP, and RS485 serial connections with per-gateway locking."""

    def __init__(self) -> None:
        self._clients: Dict[str, Any] = {}
        self._locks: Dict[str, asyncio.Lock] = {}

    def _key(self, host: str, port: int, protocol: str = "RTU_OVER_TCP", serial_port: Optional[str] = None) -> str:
        if protocol == "MODBUS_RTU_RS485":
            return f"serial:{serial_port or host}"
        return f"{protocol}:{host}:{port}"

    def _get_lock(self, key: str) -> asyncio.Lock:
        if key not in self._locks:
            self._locks[key] = asyncio.Lock()
        return self._locks[key]

    async def _get_or_connect(
        self,
        key: str,
        host: str,
        port: int,
        protocol: str,
        timeout: float,
        serial_port: Optional[str] = None,
        baud_rate: int = 9600,
        data_bits: int = 8,
        parity: str = "NONE",
        stop_bits: int = 1,
    ) -> Any:
        client = self._clients.get(key)
        if client is not None and client.connected:
            return client

        if protocol == "MODBUS_RTU_RS485":
            parity_char = {"NONE": "N", "EVEN": "E", "ODD": "O"}.get(parity.upper(), "N")
            client = AsyncModbusSerialClient(
                port=serial_port or host,
                baudrate=baud_rate,
                bytesize=data_bits,
                parity=parity_char,
                stopbits=stop_bits,
                timeout=timeout,
            )
        else:
            framer = FramerType.RTU if protocol == "RTU_OVER_TCP" else FramerType.SOCKET
            client = AsyncModbusTcpClient(host=host, port=port, framer=framer, timeout=timeout)

        connected = await client.connect()
        if not connected:
            raise ConnectionError(f"Failed to connect to gateway {key}")
        self._clients[key] = client
        logger.info("Connected to Modbus gateway %s", key)
        return client

    async def read_points(
        self,
        host: str,
        port: int,
        protocol: str,
        slave_id: int,
        address: int,
        count: int,
        function_code: int = 3,
        timeout: float = 3.0,
        retries: int = 2,
        serial_port: Optional[str] = None,
        baud_rate: int = 9600,
        data_bits: int = 8,
        parity: str = "NONE",
        stop_bits: int = 1,
    ) -> ModbusReadResult:
        if function_code not in (1, 2, 3, 4):
            raise ValueError(f"Unsupported Modbus function code: {function_code}")

        key = self._key(host, port, protocol, serial_port)
        lock = self._get_lock(key)
        last_exc: Optional[Exception] = None

        async with lock:
            for attempt in range(retries + 1):
                try:
                    client = await self._get_or_connect(
                        key=key,
                        host=host,
                        port=port,
                        protocol=protocol,
                        timeout=timeout,
                        serial_port=serial_port,
                        baud_rate=baud_rate,
                        data_bits=data_bits,
                        parity=parity,
                        stop_bits=stop_bits,
                    )
                    t0 = time.perf_counter()
                    if function_code == 1:
                        response = await client.read_coils(address=address, count=count, slave=slave_id)
                        is_bits = True
                    elif function_code == 2:
                        response = await client.read_discrete_inputs(address=address, count=count, slave=slave_id)
                        is_bits = True
                    elif function_code == 4:
                        response = await client.read_input_registers(address=address, count=count, slave=slave_id)
                        is_bits = False
                    else:
                        response = await client.read_holding_registers(address=address, count=count, slave=slave_id)
                        is_bits = False

                    elapsed_ms = (time.perf_counter() - t0) * 1000.0
                    if response.isError():
                        raise RuntimeError(f"Modbus exception from {key} slave={slave_id} fc={function_code} addr={address}: {response}")

                    values = [int(bool(b)) for b in response.bits[:count]] if is_bits else list(response.registers)
                    return ModbusReadResult(values=values, response_time_ms=elapsed_ms, is_bit_response=is_bits)
                except Exception as exc:
                    last_exc = exc
                    # Drop stale client so next attempt reconnects cleanly
                    stale = self._clients.pop(key, None)
                    if stale is not None:
                        try:
                            stale.close()
                        except Exception:
                            pass
                    if attempt < retries:
                        await asyncio.sleep(0.2 * (attempt + 1))

        raise last_exc or RuntimeError(f"Modbus read failed for {key}")

    async def read_registers(
        self,
        host: str,
        port: int,
        protocol: str,
        slave_id: int,
        address: int,
        count: int,
        function_code: int = 3,
        timeout: float = 3.0,
    ) -> List[int]:
        """Backward-compatible helper returning raw register/bit values."""
        res = await self.read_points(
            host=host,
            port=port,
            protocol=protocol,
            slave_id=slave_id,
            address=address,
            count=count,
            function_code=function_code,
            timeout=timeout,
        )
        return res.values

    async def close_all(self) -> None:
        for key, client in self._clients.items():
            try:
                client.close()
            except Exception:
                pass
            logger.info("Closed Modbus gateway connection %s", key)
        self._clients.clear()
