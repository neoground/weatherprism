"""Parse merged station options. Never serialize the ConfigObj tree."""
import logging
import re
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

LOG = logging.getLogger(__name__)
PAGES = "overview observations archive climate almanac station".split()
CHOICES = {
    "theme": "auto light dark", "accent": "teal violet rose amber",
    "density": "experience compact", "clock": "12 24 auto",
    "region": "language browser en-GB en-US de-DE de-AT de-CH fr-FR es-ES es-MX pt-PT pt-BR it-IT nl-NL pl-PL",
    "preset": "auto metric european us british marine aviation", "downloads": "display canonical",
    "temperature": "°C °F K", "speed": "m/s km/h mph kn", "rain": "mm in",
    "pressure": "hPa mbar kPa inHg mmHg", "height": "m ft", "distance": "km mi nmi",
    "hemisphere": "unknown north south", "climate_profile": "neutral temperate tropical arid",
    "chart_hours": "3 24 72 168", "scene_mode": "off none static animated",
}


def invalid(path, reason):
    raise ValueError(f"WeatherPrism.{path}: {reason}")


def text(value, path):
    if not isinstance(value, str) or not value.strip() or len(value) > 1024:
        invalid(path, "expected non-empty text (quote values containing commas)")
    return value.strip()


def address(value, path):
    value = text(value, path)
    if re.search(r"[\s\\\x00-\x1f]", value) or value.startswith(("/", "?", "#")):
        invalid(path, "use a station-relative path or public HTTPS URL")
    try:
        parts = urlsplit(value)
        port = parts.port
    except ValueError:
        invalid(path, "invalid address")
    if parts.scheme or parts.netloc:
        if parts.scheme != "https" or not parts.hostname or parts.username is not None or port == 0:
            invalid(path, "use HTTPS without credentials")
    elif ".." in parts.path.split("/") or "%" in parts.path or ":" in parts.path.split("/")[0]:
        invalid(path, "use a path inside the station directory")
    return value


def flag(value, path):
    value = str(value).lower()
    if value not in ("true", "false", "yes", "no", "1", "0"):
        invalid(path, "expected true or false")
    return value in ("true", "yes", "1")


def integer(value, path, low, high):
    if not str(value).isascii() or not str(value).isdigit() or not low <= int(value) <= high:
        invalid(path, f"expected integer {low} through {high}")
    return int(value)


def sequence(value, path, allowed):
    items = value if isinstance(value, (list, tuple)) else [value]
    if any(item not in allowed for item in items) or len(set(items)) != len(items):
        invalid(path, "use unique entries from " + ", ".join(allowed))
    return list(items)


def media(options):
    slots = {}
    for name in ("Webcam", "Radar"):
        cfg = options.get(name, {})
        if not isinstance(cfg, dict):
            invalid(name, "expected a subsection")
        allowed = {"enabled", "source", "refresh_seconds", "link", "attribution"}
        if name == "Radar":
            allowed.update(("animated", "poster"))
        for key in cfg:
            if key not in allowed and not re.fullmatch(r"(label|alt|attribution)(_[a-z]{2,3})?", key):
                LOG.warning("WeatherPrism.%s.%s is unknown and ignored", name, key)
        if not flag(cfg.get("enabled", False), name+".enabled"):
            continue
        slot = {"source": address(cfg.get("source"), name+".source"),
                "refresh": integer(cfg.get("refresh_seconds", 300), name+".refresh_seconds", 30, 86400)}
        if name == "Radar" and flag(cfg.get("animated", False), name+".animated"):
            slot["poster"] = address(cfg.get("poster"), name+".poster")
            if slot["poster"] == slot["source"]:
                invalid(name+".poster", "supply a distinct still frame")
        if "link" in cfg:
            slot["link"] = address(cfg["link"], name+".link")
        for key in cfg:
            if re.fullmatch(r"(label|alt|attribution)(_[a-z]{2,3})?", key) and cfg[key]:
                slot[key] = text(cfg[key], name+"."+key)
        slots[name] = slot
    return slots


COPY = ("public_name", "title", "location", "description", "owner", "copyright",
        "preview_alt", "footer_label_1", "footer_label_2", "profile_note", "profile_alt",
        "profile_caption", "profile_label")


def public_options(options, result):
    profile = flag(options.get("profile_enabled", False), "profile_enabled")
    result["indexing"] = flag(options.get("indexing", True), "indexing")
    known = {"profile_enabled", "profile_webcam", "profile_photo", "profile_url", "preview_image", "canonical_url"}
    for key, value in options.items():
        field = re.sub(r"_[a-z]{2,3}$", "", key)
        if key in COPY:
            field = key
        if field not in COPY:
            continue
        known.add(key)
        if key == "public_name" or (field.startswith("profile_") and not profile):
            continue
        if isinstance(value, str) and not value.strip():
            continue
        result[key] = text(value, key)
    for key in ("canonical_url", "preview_image"):
        if options.get(key):
            value = address(options[key], key)
            parts = urlsplit(value)
            if parts.scheme != "https" or "#" in value or (key == "canonical_url" and "?" in value):
                invalid(key, "use an absolute public HTTPS address without a fragment")
            result[key] = value
    if profile:
        for key in ("profile_photo", "profile_url"):
            if options.get(key):
                result[key] = address(options[key], key)
        if flag(options.get("profile_webcam", False), "profile_webcam") and "Webcam" in result["media"]:
            result["profile_webcam"] = True
    return known


def preferences(options, fields):
    text(options.get("public_name"), "public_name")
    if not isinstance(options.get("Sensors", {}), dict):
        invalid("Sensors", "expected sensor subsections")
    for field, spec in options.get("Sensors", {}).items():
        if not isinstance(spec, dict):
            invalid("Sensors."+field, "expected a subsection")
        for key in spec:
            if key not in {"label", "unit", "target", "digits", "section", "kind"} and not re.fullmatch("label_[a-z]{2,3}", key):
                LOG.warning("WeatherPrism.Sensors.%s.%s is unknown and ignored", field, key)
            elif key != "digits":
                text(spec[key], "Sensors."+field+"."+key)
    try:
        ZoneInfo(text(options.get("time_zone"), "time_zone"))
    except (ValueError, ZoneInfoNotFoundError):
        invalid("time_zone", "expected an installed IANA time zone")
    result = {}
    for key, choices in CHOICES.items():
        if key in options:
            value = str(options[key])
            if value not in choices.split():
                invalid(key, "choose from " + choices)
            result[key] = value
    if result.get("scene_mode", "off") == "off":
        result["scene_mode"] = "none"
    result.setdefault("hemisphere", "unknown")
    result.setdefault("climate_profile", "neutral")
    for key, default, low, high in (("rain_break_minutes", 60, 1, 1440),
                                    ("scene_minutes", 30, 5, 60),
                                    ("refresh_seconds", 60, 15, 3600),
                                    ("stale_intervals", 2, 1, 48)):
        result[key] = integer(options.get(key, default), key, low, high)
    if "publish_minutes" in options:
        minutes = integer(options["publish_minutes"], "publish_minutes", 0, 5)
        if minutes not in (0, 5):
            invalid("publish_minutes", "use 0 for native intervals or 5 for one-minute archives")
        result["publish_minutes"] = minutes
    for key in ("language", "scene_package"):
        if key in options:
            result[key] = text(options[key], key)
    if not re.fullmatch("auto|[a-z]{2,3}", result.get("language", "auto")):
        invalid("language", "use auto or a two or three letter language code")
    if not re.fullmatch("[a-z0-9-]+", result.get("scene_package", "robins-retreat")):
        invalid("scene_package", "use a local package ID")
    for key in ("logo", "website"):
        if key in options:
            result[key] = address(options[key], key)
    result["scene_wildlife"] = flag(options.get("scene_wildlife", True), "scene_wildlife")
    result["wind_motion"] = flag(options.get("wind_motion", True), "wind_motion")
    result["weather_tips"] = flag(options.get("weather_tips", True), "weather_tips")
    for key in ("telemetry", "compare", "almanac", "extended_almanac", "show_versions"):
        if key in options:
            result[key] = flag(options[key], key)
    pages = sequence(options.get("pages", PAGES), "pages", PAGES)
    if "overview" not in pages or "observations" not in pages:
        invalid("pages", "include overview and observations for replay links")
    if "climate" in pages and "archive" not in pages:
        invalid("pages", "climate requires archive for drill-down")
    result["pages"] = pages
    if "primary" in options:
        if options["primary"] in fields:
            result["primary"] = options["primary"]
        else:
            LOG.warning("WeatherPrism.primary is outside publish. Using first available sensor.")
    if "instruments" in options and options["instruments"] != "auto":
        value = options["instruments"]
        result["instruments"] = [] if value == "none" else sequence(value, "instruments", fields)
    result["media"] = media(options)
    public_keys = public_options(options, result)
    for n in (1, 2):
        label, url = f"footer_label_{n}", f"footer_url_{n}"
        for key in options:
            if re.fullmatch(url + r"(_[a-z]{2,3})?", key):
                public_keys.add(key)
                if str(options[key]).strip():
                    result[key] = address(options[key], key)
        if any(k.startswith((label, url)) for k in result):
            for field in (label, url):
                if not any(result.get(field + suffix) for suffix in ("", "_en", "_" + result.get("language", "auto"))):
                    invalid(field, "supply a default, station language or English value")
    known = public_keys | {"scene_location"} | set(result) | set(CHOICES) | {"public_name", "time_zone", "publish", "Sensors",
        "archive_fields", "archive_revision", "Webcam", "Radar", "primary", "instruments"}
    for key in set(options) - known:
        LOG.warning("WeatherPrism.%s is unknown and ignored", key)
    return result
