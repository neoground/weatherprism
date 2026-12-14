#!/bin/bash
set -euo pipefail
python tests/bench.py 10 1 10
python tests/bench.py 1 1 150
python tests/bench.py 5 10 50
python tests/bench.py 10 25 10
