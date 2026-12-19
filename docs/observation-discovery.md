# Which measurements can I show?

Start with the station's **archive**. The console shows live packets. Some values only appear occasionally, some are calculated by WeeWX, and some never reach the archive. WeatherPrism reads the archive selected by the report. The Station page and Station data link only show what you already publish.

## Find the archive

In weewx.conf follow the report's data_binding (usually wx_binding) into [DataBindings]. Note its table_name and database. Look up that database in [Databases]. For SQLite, resolve a relative database_name under the SQLite root in [DatabaseTypes]. Use the same configuration file as the running instance. See [WeeWX archive options](https://www.weewx.com/docs/5.6/reference/weewx-options/stdarchive/).

## List recent observations locally

WeatherPrism includes an optional read-only SQLite helper. On a standard Debian or RPM installation, replace the example database path with yours and run as a user with read access.

```sh
python3 /etc/weewx/bin/user/weatherprism/inventory.py /var/lib/weewx/weewx.sdb
```

For a ZIP installation find inventory.py beside report.py in the installed user/weatherprism directory. Add `--table my_archive` for a different table. The helper uses standard Python, opens SQLite read-only and prints names, numeric sample counts and standard WeatherPrism labels and units. It never writes the configuration or publishes a field.

- The window ends at the newest archived timestamp and extends back seven days. A stopped station can therefore have many samples. An empty table has no readings to list.
- A zero sample count means no numeric values in this window. A recorded zero counts, including dry intervals. Counts are a discovery aid before report validation, aggregation and conversion.
- The display unit comes from the built-in registry. It can differ from raw database units, custom overrides and visitor preferences. Check custom IDs and units against the driver or extension.
- For MariaDB use a read-only database client. Run `SHOW COLUMNS FROM archive` and inspect recent rows with `SELECT * FROM archive ORDER BY dateTime DESC LIMIT 10`, substituting the configured table. The SQLite helper does not connect to MariaDB.

## Find calculated observations

Look under [StdWXCalculate] and its [[Calculations]] section in weewx.conf. The [WeeWX calculation reference](https://www.weewx.com/docs/5.6/reference/weewx-options/stdwxcalculate/) explains hardware, software and prefer_hardware. Check the installed configuration and sensor inputs. For example, look for outTemp and outHumidity for dewpoint, and windSpeed as well for appTemp. maxSolarRad provides a modeled reference for measured radiation. A configured calculation still needs the required inputs and a destination in the archive. Template-only calculations are not automatically available as columns.

## Choose what becomes public

1. Match the exact, case-sensitive names against the [observation reference](sensors.md). For numbered channels replace N with the actual number. Follow [custom sensor configuration](configuration.md#adding-an-observation) for unknown fields.
2. Add only the desired names to your existing publish list. For example, add dewpoint and appTemp for additional temperature context. Include eligible measurements in archive_fields as well if you want historical summaries. See [station settings](station-settings.md) before changing historical fields. The optional telemetry setting can discover supported station-health channels.
3. Generate the next report. Check Station for the latest readings. For a missing channel check the binding, exact spelling, the helper's counts and the WeeWX log. If an observation only appears in live packets, investigate the driver, calculation and archive configuration first.

Keep database files, configuration and inventory output outside the public directory. Never publish every column just to find out what it contains.
