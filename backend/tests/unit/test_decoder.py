import struct
from app.modules.registers.services.address_normalization import normalize_modbus_address
from app.modules.registers.services.decoder import (
    RegisterSpec,
    decode_registers,
    group_contiguous_registers,
)


def test_decode_float32_big_endian():
    # 230.5 V in IEEE 754 big-endian: 0x43668000 -> [0x4366, 0x8000]
    raw = [0x4366, 0x8000]
    val = decode_registers(raw, data_type="FLOAT32", byte_order="BIG", word_order="BIG", scaling_factor=1.0)
    assert abs(val - 230.5) < 1e-5


def test_decode_float32_little_word_order():
    # Word-swapped [0x8000, 0x4366] -> 230.5
    raw = [0x8000, 0x4366]
    val = decode_registers(raw, data_type="FLOAT32", byte_order="BIG", word_order="LITTLE", scaling_factor=1.0)
    assert abs(val - 230.5) < 1e-5


def test_decode_int16_with_scaling():
    raw = [2305]
    val = decode_registers(raw, data_type="INT16", scaling_factor=0.1)
    assert abs(val - 230.5) < 1e-5


def test_group_contiguous_registers():
    specs = [
        RegisterSpec("V_L1", 100, 2, "FLOAT32"),
        RegisterSpec("V_L2", 102, 2, "FLOAT32"),
        RegisterSpec("FREQ", 120, 2, "FLOAT32"),
    ]
    groups = group_contiguous_registers(specs)
    assert len(groups) == 2
    assert [s.parameter_code for s in groups[0]] == ["V_L1", "V_L2"]
    assert [s.parameter_code for s in groups[1]] == ["FREQ"]


def test_decode_bool_and_byte_layouts():
    assert decode_registers([1], data_type="BOOL") == 1.0
    assert decode_registers([0], data_type="BOOL") == 0.0
    # 230.5 V -> 0x43668000 -> CDAB is [0x8000, 0x4366]
    val = decode_registers([0x8000, 0x4366], data_type="FLOAT32", byte_layout="CDAB")
    assert abs(val - 230.5) < 1e-5


def test_address_normalization():
    assert normalize_modbus_address(0, "ZERO_BASED", 3) == 0
    assert normalize_modbus_address(1, "ONE_BASED", 3) == 0
    assert normalize_modbus_address(40001, "MODBUS_REF", 3) == 0
    assert normalize_modbus_address(30101, "MODBUS_REF", 4) == 100
    assert normalize_modbus_address(1, "MODBUS_REF", 1) == 0
