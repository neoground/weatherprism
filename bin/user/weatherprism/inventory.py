"""Local read-only SQLite observation inventory. Never called by the report."""
import argparse
import math
from pathlib import Path
import sqlite3

if __package__:
    from .registry import definition
else:
    from registry import definition


def inventory(db, table="archive"):
    name = '"' + table.replace('"', '""') + '"'
    end = db.execute(f'SELECT MAX(dateTime) FROM {name}').fetchone()[0]
    if end is None:
        return
    cursor = db.execute(f'SELECT * FROM {name} WHERE dateTime > ?', (end - 604800,))
    keys = [col[0] for col in cursor.description]
    counts = [0] * len(keys)
    for row in cursor:
        for i, value in enumerate(row):
            if isinstance(value, (float, int)) and math.isfinite(value):
                counts[i] += 1
    for key, count in sorted(zip(keys, counts)):
        if key in {"dateTime", "usUnits", "interval"}:
            continue
        try:
            sensor = definition(key, {})
            info = f"{sensor['label']} ({sensor['unit']})"
        except ValueError:
            info = "Check custom ID and unit"
        yield key, count, info


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("--table", default="archive")
    args = parser.parse_args()
    db = sqlite3.connect(args.database.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        db.execute("PRAGMA query_only=ON")
        print("Observation                 Samples in last 7 archive days   WeatherPrism display")
        for key, count, info in inventory(db, args.table):
            print(f"{key:28}{count:7}                          {info}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
