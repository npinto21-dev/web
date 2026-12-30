#!/bin/sh
ROOT=$(cd "$(dirname "$0")/.." && pwd); P21C=${P21C:-p21c}
W=$(mktemp -d "${TMPDIR:-/tmp}/p21web.XXXXXX"); trap 'rm -rf "$W"' EXIT
touch "$W/p21.mod" && ln -s "$ROOT" "$W/web" && cp "$ROOT/tests/web_test.p21" "$W/" && cd "$W" || exit 1
P21_DEBUG_MEM=1; export P21_DEBUG_MEM
"$P21C" build web_test.p21 -o native || exit 1
"$P21C" run web_test.p21 >vm.out 2>&1
./native >native.out 2>&1
fail=0
for m in vm native; do
    if cmp -s $m.out "$ROOT/tests/expected.txt"; then echo "ok   web [$m]"
    else echo "FAIL web [$m]"; diff "$ROOT/tests/expected.txt" $m.out; fail=1; fi
done
exit $fail
