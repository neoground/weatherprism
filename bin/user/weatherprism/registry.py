"""Public channel definitions. Never enumerate station columns into public output."""
import re

# Caption, WeeWX target, display unit, instrument, decimal places
CHANNELS = {}


def group(kind, unit, target, digits, **names):
    for key, label in names.items():
        CHANNELS[key] = (label, target, unit, kind, digits)


group("temperature", "°C", "degree_C", 1, outTemp="Air temperature", inTemp="Indoor temperature",
      appTemp="Feels like", dewpoint="Dew point", windchill="Wind chill", heatindex="Heat index",
      outWetbulb="Wet bulb", inDewpoint="Indoor dew point", humidex="Humidex")
group("humidity", "%", "percent", 0, outHumidity="Humidity", inHumidity="Indoor humidity")
group("pressure", "hPa", "hPa", 1, barometer="Sea-level pressure", pressure="Station pressure",
      altimeter="Altimeter setting")
group("wind", "m/s", "meter_per_second", 1, windSpeed="Wind speed", windGust="Wind gust")
group("direction", "°", "degree_compass", 0, windDir="Wind direction", windGustDir="Gust direction")
group("amount", "mm", "mm", 2, rain="Interval rain", ET="Evapotranspiration")
group("rate", "mm/h", "mm_per_hour", 1, rainRate="Rain rate")
group("solar", "W/m²", "watt_per_meter_squared", 0, radiation="Solar irradiance", maxSolarRad="Clear-sky model")
group("uv", "UVI", "uv_index", 1, UV="UV index")
group("height", "m", "meter", 0, cloudbase="Cloud base")
group("distance", "km", "km", 1, lightning_distance="Lightning distance")
group("depth", "mm", "mm", 1, snowDepth="Snow depth")
group("state", "count", "count", 0, lightning_strike_count="Lightning strikes")
group("technical", "%", "percent", 0, rxCheckPercent="Reception")
group("technical", "V", "volt", 2, consBatteryVoltage="Console battery", supplyVoltage="Supply voltage")
group("air", "µg/m³", "microgram_per_meter_cubed", 1, pm2_5="PM₂.₅", pm10_0="PM₁₀")

group("air", "µg/m³", "microgram_per_meter_cubed", 1,
      pm1_0="PM₁", no2="Nitrogen dioxide")
group("scalar", "ppm", "ppm", 2, co="Carbon monoxide", so2="Sulfur dioxide")
group("scalar", "ppm", "ppm", 0, co2="Carbon dioxide")
group("scalar", "lux", "lux", 0, illuminance="Illuminance")
group("scalar", "%", "percent", 0, cloudcover="Cloud cover", snowMoisture="Snow moisture")
group("scalar", "s", "second", 0, sunshineDur="Sunshine duration", rainDur="Rain duration")
group("scalar", "dB", "dB", 1, noise="Noise level")
group("technical", "V", "volt", 2, referenceVoltage="Reference voltage", heatingVoltage="Heater voltage")
group("temperature", "°C", "degree_C", 1, heatingTemp="Heater temperature", THSW="THSW index")
group("distance", "km", "km", 2, windrun="Wind run")
group("amount", "mm", "mm", 2, hail="Interval hail", snow="Interval snow")
group("rate", "mm/h", "mm_per_hour", 1, hailRate="Hail rate", snowRate="Snow rate")

# Driver-defined status codes and signal units must not be interpreted as volts.
group("technical", "code", None, 0, txBatteryStatus="Transmitter battery",
      outTempBatteryStatus="Outdoor temperature battery", inTempBatteryStatus="Indoor temperature battery",
      rainBatteryStatus="Rain gauge battery", windBatteryStatus="Wind sensor battery",
      uvBatteryStatus="UV sensor battery", snowBatteryStatus="Snow sensor battery",
      hailBatteryStatus="Hail sensor battery")
for i in range(1, 9):
    CHANNELS[f"batteryStatus{i}"] = (f"Battery status {i}", None, "code", "technical", 0)
    CHANNELS[f"signal{i}"] = (f"Signal {i}", None, "raw", "technical", 1)
TELEMETRY = tuple(key for key, spec in CHANNELS.items() if spec[3] == "technical")

SERIES = {
    "extraTemp": ("Auxiliary temperature", "outTemp"),
    "soilTemp": ("Soil temperature", "outTemp"),
    "leafTemp": ("Leaf temperature", "outTemp"),
    "extraHumid": ("Auxiliary humidity", "outHumidity"),
    "soilMoist": ("Soil tension", None),
    "leafWet": ("Leaf wetness", None),
}


def definition(key, overrides):
    if not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]*", key) or key in {
            "dateTime", "interval", "usUnits", "constructor", "prototype"}:
        raise ValueError(f"Invalid observation ID: {key}")
    spec = CHANNELS.get(key)
    for prefix, (name, base) in SERIES.items():
        suffix = key[len(prefix):]
        if key.startswith(prefix) and suffix.isdigit():
            if base:
                spec = (f"{name} {suffix}", *CHANNELS[base][1:])
            elif prefix == "soilMoist":
                spec = (f"{name} {suffix}", "centibar", "cbar", "soil", 1)
            else:
                spec = (f"{name} {suffix}", None, "index", "scalar", 1)
    builtin = spec is not None
    if not builtin:
        if not overrides.get("unit"):
            raise ValueError(f"Specify a unit for custom observation {key}")
        spec = (key, None, overrides["unit"], "scalar", 2)
    label, target, unit, kind, digits = spec
    kind = overrides.get("kind", kind)
    if kind not in {row[3] for row in CHANNELS.values()} | {"soil", "scalar", "state"}:
        raise ValueError(f"Unsupported instrument for {key}")
    digits = int(overrides.get("digits", digits))
    if not 0 <= digits <= 6:
        raise ValueError("Precision must be 0–6")
    target = overrides.get("target", target)
    if builtin and (target != spec[1] or overrides.get("unit", unit) != unit or kind != spec[3]):
        raise ValueError("Built-in physical definitions cannot be overridden")
    canonical = {"temperature": "°C", "wind": "m/s", "direction": "°",
                 "pressure": "hPa", "solar": "W/m²", "humidity": "%", "uv": "UVI",
                 "amount": "mm", "rate": "mm/h"}
    if kind in canonical and unit != canonical[kind]:
        raise ValueError(f"{kind} requires {canonical[kind]} for physical scaling")
    names = {k[6:]: str(v) for k,v in overrides.items() if re.fullmatch("label_[a-z]{2,3}",k)}
    return dict(label=str(overrides.get("label", label)), labels=names,
                customLabel=not builtin or "label" in overrides, unit=unit, kind=kind,
                digits=digits, section=str(overrides.get("section", "Station" if kind == "technical" else "Environment")),
                target=target)
