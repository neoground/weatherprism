# Language, numbers and units

## Station setup

Set defaults inside the existing [WeatherPrism] section of skin.conf. In weewx.conf the corresponding section is [StdReport] → [[WeatherPrism]] → [[[WeatherPrism]]]. Regenerate the report after a change. The following example gives a German interface with decimal commas, a 24-hour clock, Celsius, kilometres per hour, hPa, millimetres and metric distances.

```ini
[WeatherPrism]
    language = de
    region = de-DE
    clock = 24
    preset = european
    downloads = canonical
```

These settings do not change the station timezone, archive, sensor publication list or skin identity. Keep the existing public_name, time_zone and publish entries. The shipping defaults are en, language, 24, metric and canonical. Available interface languages are English (`en`), German (`de`), French (`fr`), Spanish (`es`), Portuguese (`pt`) and Italian (`it`). Set `language` in the station configuration or select a language in Preferences. For a multilingual station set language = auto and region = browser. The browser's primary language selects a supported pack with English fallback. The clock setting is 12, 24 or auto. The auto clock follows the selected region.

- region = language uses the pack's locale, en-GB, de-DE, fr-FR, es-ES, pt-PT or it-IT. The browser option uses its regional conventions even if that UI language is unavailable. Specific choices include en-US, en-GB, de-DE, de-AT, de-CH, fr-FR, es-ES, es-MX, pt-PT, pt-BR, it-IT and nl-NL. Region changes number and date formatting, not the interface language.
- An explicit unit overrides the station preset. Visitor changes take precedence by individual field. Choosing a preset changes all six groups at once. The UI shows a custom combination when no preset matches. Restore station defaults removes the path-specific browser overrides including appearance. Settings apply to this browser and publication path.
- Selecting German does not switch a US station to Celsius. For English text with Swiss formatting and knots use language = en, region = de-CH and preset = marine.

| preset | temperature | speed | pressure | rain | height | distance |
|---|---|---|---|---|---|---|
| metric | °C | m/s | hPa | mm | m | km |
| european | °C | km/h | hPa | mm | m | km |
| us | °F | mph | inHg | in | ft | mi |
| british | °C | mph | hPa | mm | m | mi |
| marine | °C | kn | hPa | mm | m | nmi |

Additional temperature and pressure choices include K, mbar, kPa and mmHg. To change only the pressure display add `pressure = kPa`. Select `rain = in` for amounts, depth and hourly rates. Heights and distances use distinct groups. Cloud base is a height and lightning distance is a distance. An option is visible even if the corresponding sensor is not published.

## Custom labels

Keep local branding and custom sensor labels in station configuration. Set a default label and optional translations for published sensor IDs. Keys use two or three lowercase letters. Only add labels intended to be public.

```ini
    [[Sensors]]
        [[[soilTemp1]]]
            label = Orchard soil
            label_de = Boden im Obstgarten
            label_fr = Sol du verger
            digits = 1
        [[[pondTemp]]]
            label = Pond temperature
            label_de = Teichtemperatur
            unit = °C
            kind = temperature
            digits = 1
```

The example assumes pondTemp already contains Celsius. If conversion is needed, configure the registered WeeWX group and target as described in [configuration](configuration.md). A specific language label wins, then the operator's default. Without either, the frontend translates the built-in label including numbered channels. Neither the station name nor a raw observation ID is translated.

## Numerical policy

[locale.ts](../frontend/locale.ts) owns the conversion rules. Display uses canonical value × factor + offset. Differences omit the offset. Thus 10 °C is 50 °F or 283.15 K, while an increase of 10 °C is an increase of 18 °F or 10 K. A change from 70% to 73% humidity is three percentage points. Values used for color, thresholds, bin assignment, comparisons and aggregation remain canonical. Never average pre-rounded display values.

| Quantity | Conversion from canonical |
|---|---|
| Wind in m/s | Multiply by 3.6 for km/h, 3600/1609.344 for mph or 3600/1852 for knots |
| Pressure in hPa | mbar is identical, divide by 10 for kPa, multiply by 100 and divide by 3386.389 for conventional inHg or 133.322387415 for conventional mmHg |
| Amount in mm or rate in mm/h | Divide by 25.4 for in or in/h |
| Height in m | Divide by 0.3048 for feet |
| Distance in km | Divide by 1.609344 for miles or 1.852 for nautical miles |

Reference: [NIST Handbook 44, Appendix C](https://www.nist.gov/system/files/documents/2025/12/30/appc-26-HB44-20251222.pdf). Display conversions start from the canonical data published by WeeWX. Very small differences from reversing a station driver's rounded coefficients are possible.

The sensor's digits control is a starting point. The target unit can require extra precision, such as three decimal places for inches and inHg. Trace amounts use a less-than sign when display rounding would erase a positive reading. A dash denotes missing data. Locale formatting uses Intl with cached formatters, explicit Gregorian calendar and station time zone. Full observation table times include a UTC offset to distinguish repeated local times. Compact clocks omit the offset.

The API always stays canonical. Chart CSV, chart JSON and archive JSON use canonical values by default. Choose downloads = display for converted numeric values at full calculation precision. File headers or metadata identify the actual units. JSON remains numeric. CSV retains commas as delimiters and dots as decimal separators for machine interchange. UTC timestamps, channel IDs and archive period keys stay stable.

## Add a language

With Node 26 and dependencies installed, run the following from the repository root.

```sh
npm run language -- nl-NL Nederlands
```

1. Translate the values in frontend/locales/nl.ts. Keep the English keys, named placeholders and directional order. The 16 compass labels start at north and advance clockwise. Use plain text. Review units, plurals and short labels on phones. The language code must be unique. For another regional number format with the same translations, extend regions instead.
2. Vite discovers language packs at build time. English source keys supply fallback text. The German pack is the reference list for the generator. When adding a UI string, add its German translation and update every existing pack. For ambiguous terms use a contextual key such as UV::Low, whose English fallback is Low.
3. Run npm test and python scripts/build.py. Inspect the new language via Preferences, then set language = nl if desired. The generator provides untranslated starter values. It never replaces an existing pack.

## Add a unit preset

Add one property to profiles in frontend/locale.ts, using exactly the six group keys and symbols in the table. For example:

```ts
research: {temperature:'K', speed:'m/s', pressure:'kPa', rain:'mm', height:'m', distance:'km'}
```

Add the preset name to the translation catalogues. The preference list and station preset resolver read the same registry. Rebuild and select preset = research. No Python change is needed for a new combination of existing groups. For a new physical dimension also declare the canonical kind and symbol in groups, conversion rules, settings label and station allowlist, and test its conversions and exports. A scalar that happens to carry a familiar unit stays untouched.
