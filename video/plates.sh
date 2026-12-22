#!/bin/sh
# Draw all four plates into public/plates, a quarter in each of four processes.
cd "$(dirname "$0")"; py=${PY:-python3}
for n in ${@:-act reason hook perceive}; do for q in 0 1 2 3; do $py plates.py $n $q & done; wait; echo "$n done"; done
