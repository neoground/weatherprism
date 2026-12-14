#!/bin/bash
set -euo pipefail
export BROWSER=${BROWSER:-chromium}
for suite in browser lens locale media pwa refresh; do
    node "tests/$suite.cjs"
done
