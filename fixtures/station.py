"""Deterministic, synthetic Wetterau archive. All input values already canonical."""
from math import sin, cos, pi
from random import Random

END = 1791720000
OPTIONS = dict(public_name="Wetterau", time_zone="Europe/Berlin", primary="outTemp",
               Sensors={"pondTemp": dict(label="Pond temperature", label_de="Teichtemperatur", unit="°C", kind="temperature", digits=1),
                        "soilTemp1": dict(label="Soil · 10 cm", label_de="Boden · 10 cm"),
                        "soilMoist1": dict(label="Soil tension · 10 cm", label_de="Bodensaugspannung · 10 cm")})


def samples():
    rng = Random(87)
    for i in range(1008):
        if i in (251, 252, 253):
            continue
        stamp = END - (1007-i)*600
        hour = (stamp/3600+2) % 24
        sun = max(0, sin((hour-7.5)*pi/11.5))
        wet = max(0, 1-abs(i-990)/14, 1-abs(i-470)/35, 1-abs(i-662)/7)
        wave = cos((hour-15)*pi/12)
        temp = 11 + 5.3*wave + 2.4*sin(i/58) - wet*1.6 + rng.uniform(-.18,.18)
        speed = max(0, 2.8+1.8*wave + 1.7*sin(i/18) + rng.uniform(-1,1))
        humidity = min(99, 83-13*wave + wet*15 + rng.uniform(-1,1))
        rain = round(wet*rng.random()*5)*.2
        solar = sun*(510+65*sin(i/6)+rng.uniform(-30,30))*(1-.82*wet)
        yield dict(dateTime=stamp, interval=10, outTemp=temp, appTemp=temp-speed*.5,
                   outHumidity=humidity, dewpoint=temp-(100-humidity)/5,
                   barometer=1013+5*sin(i/55)+.006*i, windSpeed=speed,
                   windDir=(234+45*sin(i/21)+rng.uniform(-14,14))%360 if speed else None,
                   windGustDir=(242+45*sin(i/21)+23*sin(i/5))%360 if speed else None,
                   windGust=speed*1.6+rng.random(), rain=rain, rainRate=rain*6, sunshineDur=round(600*sun) if not wet else 0,
                   radiation=solar, UV=solar/170, soilTemp1=12+wave*1.2,
                   soilMoist1=28+6*sin(i/60), pondTemp=14+sin(i/70)+wave*.6,
                   pm2_5=None if 972<i<979 else 8+3*sin(i/12)+rng.random(),
                   txBatteryStatus=0, rxCheckPercent=99-rng.random(), consBatteryVoltage=4.4-i*.0002,
                   maxSolarRad=sun*640, inTemp=21.4, privateReading=999)
