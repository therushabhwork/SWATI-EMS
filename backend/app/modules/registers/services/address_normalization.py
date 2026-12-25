def normalize_modbus_address(raw_address: int, address_format: str, function_code: int) -> int:
    """Normalize user-entered Modbus address into a 0-based protocol offset."""
    if raw_address < 0:
        raise ValueError("Modbus address cannot be negative")

    fmt = address_format.upper()
    if fmt == "ZERO_BASED":
        if raw_address > 65535:
            raise ValueError("Zero-based address must be <= 65535")
        return raw_address

    if fmt == "ONE_BASED":
        if raw_address < 1 or raw_address > 65536:
            raise ValueError("One-based address must be between 1 and 65536")
        return raw_address - 1

    if fmt == "MODBUS_REF":
        if function_code == 1 and 1 <= raw_address <= 9999:
            return raw_address - 1
        if function_code == 2 and 10001 <= raw_address <= 19999:
            return raw_address - 10001
        if function_code == 4 and 30001 <= raw_address <= 39999:
            return raw_address - 30001
        if function_code == 3 and 40001 <= raw_address <= 49999:
            return raw_address - 40001
        raise ValueError(
            f"Address {raw_address} is incompatible with Modbus reference notation for FC{function_code:02d}"
        )

    raise ValueError(f"Unsupported address_format: {address_format}")
