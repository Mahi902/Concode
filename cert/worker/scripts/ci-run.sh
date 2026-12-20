#!/usr/bin/env bash
# Runs a command. If it fails, the last lines of its output are copied into a red error annotation,
# so the reason shows on the run summary page without opening the log.
out=$(mktemp)
"$@" 2>&1 | tee "$out"
code=${PIPESTATUS[0]}
if [ "$code" -ne 0 ]; then
  msg=$(tail -n 25 "$out" | sed 's/\x1b\[[0-9;]*[A-Za-z]//g' | awk 'BEGIN{ORS=" | "} {print}' | cut -c1-1800)
  echo "::error title=Command failed ($1 $2 $3)::${msg}"
fi
exit "$code"
