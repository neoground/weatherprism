"""Synthetic hourly seasonality before the native recent fixture."""
from datetime import datetime, timezone
from math import cos, sin, pi
from random import Random
from zoneinfo import ZoneInfo


def older(first):
    rng = Random(31)
    start = int(datetime(2021, 1, 1, tzinfo=timezone.utc).timestamp()) - 3600
    wet = False
    zone = ZoneInfo("Europe/Berlin")
    for t in range(start+3600, first, 3600):
        dt = datetime.fromtimestamp(t, timezone.utc)
        h = (t-start)/3600
        if "2024-04-11" <= datetime.fromtimestamp(t-1, zone).date().isoformat() <= "2024-04-13":
            continue
        cycle = cos(2*pi*(dt.timetuple().tm_yday-201)/365.25)
        wave = cos(2*pi*(dt.hour-14)/24)
        wet = rng.random() < (.75 if wet else .023)
        temp = 10.8 + 10.6*cycle + (4.6+cycle)*wave + 4*sin(h/31) + 3*cos(h/113) + rng.uniform(-.7,.7)
        speed = max(0, 3+1.4*wave+1.2*sin(h/77)+rng.uniform(-1.6,1.6))
        yield dict(dateTime=t, interval=60, outTemp=round(temp,2),
                   rain=round(rng.expovariate(1.2),1) if wet else 0,
                   rainRate=round(4+3*sin(h/11),2) if wet else 0,
                   sunshineDur=round(3600*max(0,wave)*(.8 if not wet else 0)),
                   windDir=(235+53*sin(h/76)+21*cos(h/6)+35*cycle)%360 if speed else None,
                   barometer=round(1015 + 9*cos(h/72) + 4*sin(h/20),1),
                   outHumidity=round(min(99, 73-16*wave-6*cycle+12*wet+rng.uniform(-6,6))),
                   windSpeed=round(speed,2), windGust=round(speed*1.6+rng.random()*2,2))
