#!/usr/bin/env bash
# Run both suites for diagnostics, but never hide either failure.
npm run unit-tests
UT=$?
npm run e2e
E2E=$?
if [ "$UT" -ne 0 ] || [ "$E2E" -ne 0 ]; then
  exit 1
fi
