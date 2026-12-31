#!/bin/sh
set -u
cd "$(dirname "$0")/.." || exit 1
P21C=${P21C:-p21c}
PORT=${PORT:-18217}
base="http://127.0.0.1:$PORT"
tmp=$(mktemp -d)
failed=0
pid=

cleanup() {
    [ -n "$pid" ] && kill "$pid" 2>/dev/null
    rm -rf "$tmp"
}
trap cleanup EXIT

same() {
    if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected [$2], got [$3]"; failed=1; fi
}
status() { curl -s --path-as-is -o /dev/null -w '%{http_code}' "$@"; }
holds() { if curl -s "$base$2" | grep -qF -- "$3"; then echo "ok   $1"; else echo "FAIL $1: [$3] not in $2"; failed=1; fi; }

"$P21C" build main.p21 -o "$tmp/reference" || exit 1

printf '{"schema": 9, "parts": []}' > "$tmp/bad.json"
REFERENCE="$tmp/bad.json" "$tmp/reference" > /dev/null 2> "$tmp/bad.txt"
same "another schema stops the program" 1 $?
same "and says why" 1 "$(grep -c 'reads schema 1, the file has 9' "$tmp/bad.txt")"

P21_DEBUG_MEM=1 PORT=$PORT "$tmp/reference" > "$tmp/log" 2> "$tmp/err" &
pid=$!
for _ in 1 2 3 4 5 6 7 8 9 10; do curl -s -o /dev/null "$base/healthz" && break; sleep 0.2; done

for path in / /language /language/types /language/errors /stdlib /stdlib/io /search /healthz; do
    same "$path" 200 "$(status "$base$path")"
done
same "unknown page" 404 "$(status "$base/language/nothing")"
same "outside the public folder" 404 "$(status "$base/public/../main.p21")"
same "final slash" 308 "$(status "$base/language/")"
same "HEAD" 200 "$(status -I "$base/language")"
same "POST" 405 "$(status -X POST "$base/language")"
tag=$(curl -sI "$base/language/types" | tr -d '\r' | sed -n 's/^etag: //p')
same "page already in the browser" 304 "$(status -H "If-None-Match: $tag" "$base/language/types")"

holds "code is highlighted" /language/errors '<span class="k">func</span>'
holds "results under the examples" /language/errors 'failed: division by zero'
holds "links between chapters" /stdlib/io 'href="/language/errors"'
holds "signatures" /stdlib/io '<span class="f">ReadFile</span>'
holds "search finds a function first" '/search.json?q=readfile' '[{"name":"ReadFile"'
holds "search page" '/search?q=READFILE' '/stdlib/io#readfile'
holds "search without results" '/search?q=zzzz' 'Nothing found'
holds "text of the visitor is escaped" '/search?q=%3Cscript%3E' '&lt;script&gt;'
same "and never raw" 0 "$(curl -s "$base/search?q=%3Cscript%3E" | grep -c '<script>')"
holds "a long search" "/search?q=$(printf '%03000d' 0)" 'Nothing found'
same "policy header" 1 "$(curl -sI "$base/" | grep -ci "^content-security-policy: default-src 'none'")"

seq 1 400 | xargs -P 16 -I{} curl -s -o /dev/null -w '%{http_code}\n' "$base/search?q=file" > "$tmp/many"
same "400 searches, 16 at a time" 400 "$(grep -c '^200$' "$tmp/many")"

kill -INT "$pid"
wait "$pid"
same "stops cleanly" 0 $?
pid=
same "no memory left in use" "p21: live strings at exit: 0, live arrays: 0, live objects: 0" "$(grep '^p21: live' "$tmp/err")"
[ "$failed" = 0 ] && echo "all ok"
exit "$failed"
