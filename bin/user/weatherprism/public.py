"""Station HTML uses the filtered report only. Never pass the WeeWX config here."""
from datetime import datetime
from html import escape
from zoneinfo import ZoneInfo


def snapshot(shell, report):
    p = report["preferences"]
    def copy(key, default=""):
        return escape(p.get(key+"_en") or p.get(key) or default)

    station = copy("public_name", report["station"])
    title = copy("title") or station+" · WeatherPrism"
    location = copy("location")
    description = copy("description")
    summary = description or "Weather observations from "+station+(" in "+location if location else "")
    tags = [f'<title>{title}</title>', f'<meta name="description" content="{summary}">',
            '<link rel="alternate" type="application/json" href="./data/current.json">',
            '<meta property="og:type" content="website">',
            f'<meta property="og:title" content="{title}">',
            f'<meta property="og:description" content="{summary}">']
    if p.get("canonical_url"):
        url = escape(p["canonical_url"])
        tags += [f'<link rel="canonical" href="{url}">', f'<meta property="og:url" content="{url}">']
    if p.get("preview_image"):
        tags += [f'<meta property="og:image" content="{escape(p["preview_image"])}">',
                 f'<meta property="og:image:alt" content="{copy("preview_alt") or station}">']
    if not p.get("indexing", True):
        tags.append('<meta name="robots" content="noindex">')

    zone = ZoneInfo(report["timeZone"])
    def clock(stamp):
        t = datetime.fromtimestamp(stamp, zone)
        return f'<time datetime="{t.isoformat()}">{t:%Y-%m-%d %H:%M:%S %Z}</time>'

    lines = ['<article id="snapshot" class="wrap">', '<small>WeatherPrism</small>',
             f'<h1>{station}</h1>']
    if report.get("demo"):
        lines.append("<p>Synthetic station</p>")
    for line in (location, description):
        if line:
            lines.append(f"<p>{line}</p>")
    if report["times"]:
        end = report["times"][-1]
        stale = report["generatedAt"]-end > p.get("stale_intervals", 2)*report["durations"][-1]
        lines.append("<p>Observed "+clock(end)+(" · Stale at generation" if stale else "")+"</p>")
        readings = []
        for key in ("outTemp", "outHumidity", "windSpeed", "barometer"):
            if key not in report["order"]:
                continue
            value = report["series"][key][-1]
            if value is None:
                continue
            sensor = report["sensors"][key]
            name = sensor.get("labels", {}).get("en") or sensor["label"]
            number = format(value, f'.{sensor["digits"]}f')
            readings.append(f'<div><dt>{escape(name)}</dt><dd>{number} {escape(sensor["unit"])}</dd></div>')
        if readings:
            lines.append("<dl>"+"".join(readings)+"</dl>")
    else:
        lines.append("<p>No observations available.</p>")
    lines.append("<p>Report generated "+clock(report["generatedAt"])+"</p>")
    if copy("profile_note"):
        lines.append("<p>"+copy("profile_note")+"</p>")
    links = ['<a href="./data/current.json">Station data (JSON)</a>', '<a href="./API.txt">API documentation</a>']
    for key, label in (("website", "Station website"), ("profile_url", "Station details")):
        if p.get(key):
            text = copy("profile_label", label) if key == "profile_url" else label
            links.append(f'<a href="{escape(p[key])}" rel="noreferrer">{text}</a>')
    lines.append("<p>"+" · ".join(links)+"</p></article>")
    # Insert public text last so markup-like values never act as template tokens.
    return shell.replace("<title>WeatherPrism</title>", "\n".join(tags)).replace("<!--snapshot-->", "\n".join(lines))
