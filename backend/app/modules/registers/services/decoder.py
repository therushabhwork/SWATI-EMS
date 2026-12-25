import math
import struct
from dataclasses import dataclass
from typing import List, Optional, Sequence


@dataclass(frozen=True)
class RegisterSpec:
    parameter_code: str
    address: int
    count: int
    data_type: str  # BOOL, INT16, UINT16, INT32, UINT32, FLOAT32, INT64, UINT64, FLOAT64
    byte_order: str = "BIG"  # BIG or LITTLE
    word_order: str = "BIG"  # BIG (AB CD) or LITTLE (CD AB)
    scaling_factor: float = 1.0
    scaling_divisor: float = 1.0
    offset: float = 0.0
    byte_layout: Optional[str] = None  # Optional explicit ABCD, CDAB, BADC, DCBA
    unit: str = ""
    function_code: int = 3


def _apply_byte_layout(raw_bytes: bytes, layout: str) -> bytes:
    """Permute 4-byte or 8-byte buffer according to ABCD, CDAB, BADC, or DCBA."""
    l = layout.upper()
    if l not in ("ABCD", "CDAB", "BADC", "DCBA"):
        raise ValueError(f"Unsupported byte_layout: {layout}")
    if len(raw_bytes) == 4:
        a, b, c, d = raw_bytes[0:1], raw_bytes[1:2], raw_bytes[2:3], raw_bytes[3:4]
        mapping = {
            "ABCD": a + b + c + d,
            "CDAB": c + d + a + b,
            "BADC": b + a + d + c,
            "DCBA": d + c + b + a,
        }
        return mapping[l]
    return raw_bytes


def decode_registers(
    raw_registers: Sequence[int],
    data_type: str,
    byte_order: str = "BIG",
    word_order: str = "BIG",
    scaling_factor: float = 1.0,
    scaling_divisor: float = 1.0,
    offset: float = 0.0,
    byte_layout: Optional[str] = None,
) -> float:
    """Decode raw Modbus coils/registers into a validated engineering value."""
    if scaling_divisor == 0:
        raise ValueError("scaling_divisor cannot be zero")

    dt = data_type.upper()
    if dt == "BOOL":
        if not raw_registers:
            raise ValueError("Empty response for BOOL decoding")
        return 1.0 if bool(raw_registers[0]) else 0.0

    expected_regs = {
        "INT16": 1,
        "UINT16": 1,
        "INT32": 2,
        "UINT32": 2,
        "FLOAT32": 2,
        "INT64": 4,
        "UINT64": 4,
        "FLOAT64": 4,
    }
    if dt not in expected_regs:
        raise ValueError(f"Unsupported data_type: {data_type}")
    if len(raw_registers) != expected_regs[dt]:
        raise ValueError(f"Expected {expected_regs[dt]} registers for {dt}, got {len(raw_registers)}")

    bo = byte_order.upper()
    wo = word_order.upper()
    if bo not in ("BIG", "LITTLE"):
        raise ValueError(f"Invalid byte_order: {byte_order}")
    if wo not in ("BIG", "LITTLE"):
        raise ValueError(f"Invalid word_order: {word_order}")

    if byte_layout:
        raw_bytes = b"".join(int(r).to_bytes(2, byteorder="big") for r in raw_registers)
        ordered_bytes = _apply_byte_layout(raw_bytes, byte_layout)
        endian_prefix = ">"
    else:
        regs = list(raw_registers)
        if wo == "LITTLE" and len(regs) > 1:
            regs = list(reversed(regs))
        buf = bytearray()
        for reg in regs:
            buf.extend(int(reg).to_bytes(2, byteorder="big" if bo == "BIG" else "little"))
        ordered_bytes = bytes(buf)
        endian_prefix = ">" if bo == "BIG" else "<"

    fmt_map = {
        "INT16": f"{endian_prefix}h",
        "UINT16": f"{endian_prefix}H",
        "INT32": f"{endian_prefix}i",
        "UINT32": f"{endian_prefix}I",
        "FLOAT32": f"{endian_prefix}f",
        "INT64": f"{endian_prefix}q",
        "UINT64": f"{endian_prefix}Q",
        "FLOAT64": f"{endian_prefix}d",
    }
    raw_val = float(struct.unpack(fmt_map[dt], ordered_bytes)[0])
    if not math.isfinite(raw_val):
        raise ValueError(f"Decoded non-finite value ({raw_val}) for {dt}")

    return (raw_val * scaling_factor / scaling_divisor) + offset


def group_contiguous_registers(
    specs: List[RegisterSpec], max_block_size: int = 120
) -> List[List[RegisterSpec]]:
    """Group contiguous register specs (same function_code) into single Modbus read blocks."""
    if not specs:
        return []
    sorted_specs = sorted(specs, key=lambda s: (s.function_code, s.address))
    groups: List[List[RegisterSpec]] = [[sorted_specs[0]]]

    for spec in sorted_specs[1:]:
        current_group = groups[-1]
        last = current_group[-1]
        same_fc = spec.function_code == last.function_code
        expected_next = last.address + last.count
        group_span = (spec.address + spec.count) - current_group[0].address
        if same_fc and spec.address == expected_next and group_span <= max_block_size:
            current_group.append(spec)
        else:
            groups.append([spec])
    return groups
