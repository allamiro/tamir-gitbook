#!/bin/sh
# Smoke-test a built image: serve the sample book, check HTTP caching,
# LiveReload, the static build, the plugin installer and the global npm.
# Used by CI and by the weekly security refresh, so an automatic patch has to
# pass exactly what a pull request does.
#
# Usage:  smoke-test-image.sh <image>
set -eu

IMAGE="${1:?usage: smoke-test-image.sh <image>}"
ENGINE="${CONTAINER_ENGINE:-docker}"
NAME="gitbook-smoke-$$"
PORT="${PORT:-4000}"
LIVERELOAD_PORT="${LIVERELOAD_PORT:-35729}"
URL="http://localhost:$PORT"

fail() {
    echo "::error::$*"
    "$ENGINE" logs "$NAME" 2>&1 | tail -40
    exit 1
}
trap '"$ENGINE" rm -f "$NAME" >/dev/null 2>&1 || true' EXIT

"$ENGINE" run -d --name "$NAME" -p "$PORT:4000" -p "$LIVERELOAD_PORT:35729" "$IMAGE" >/dev/null

# gitbook serve rebuilds the book on startup; poll until it answers
i=0
until curl -fsS "$URL/" >/dev/null 2>&1; do
    i=$((i + 1))
    [ "$i" -lt 30 ] || fail "GitBook never came up"
    sleep 5
done
echo "OK: GitBook is serving"

curl -fsS "$URL/" | grep -qi "Tamir GitBook Wiki" || fail "index page is missing its title"

# The sample book uses the bundled theme: its stylesheet is linked and served,
# and the variant reaches the page
home=$(curl -fsS "$URL/")
echo "$home" | grep -q 'gitbook-plugin-modern-gradient/css/components.css' || fail "the theme's stylesheet is not linked"
echo "$home" | grep -q 'mg-v-premium' || fail "the theme's variant class is missing"
echo "$home" | grep -q 'mg-hero' || fail "the home layout is missing"
curl -fsS "$URL/gitbook/gitbook-plugin-modern-gradient/css/components.css" >/dev/null || fail "the theme's stylesheet is not served"
curl -fsS "$URL/modern-gradient/search.json" | grep -q '"u":"index.html"' || fail "the search index misses the first page"
echo "OK: theme"

# Browser-style conditional requests crashed the server before the
# send/_headers patch: check real caching semantics and that it survives
etag=$(curl -fsSI "$URL/" | awk -F': ' 'tolower($1)=="etag"{print $2}' | tr -d '\r')
code=$(curl -s -o /dev/null -w '%{http_code}' -H "If-None-Match: $etag" "$URL/")
[ "$code" = "304" ] || fail "expected 304 on matching etag, got $code"
curl -fsS -H 'If-Modified-Since: Mon, 01 Jan 2024 00:00:00 GMT' "$URL/" >/dev/null \
    || fail "If-Modified-Since request failed"
echo "OK: conditional requests"

# LiveReload runs on tiny-lr, body-parser and websocket-driver, all of which
# are patched. Post a change and expect it on an open WebSocket.
"$ENGINE" exec "$NAME" node -e '
    const ws = new WebSocket("ws://localhost:35729/livereload");
    const die = (m) => { console.error(m); process.exit(1); };
    setTimeout(() => die("LiveReload: timed out"), 15000);
    ws.onerror = () => die("LiveReload: WebSocket error");
    ws.onopen = () => ws.send(JSON.stringify({ command: "hello",
        protocols: ["http://livereload.com/protocols/official-7"] }));
    ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.command === "hello") {
            fetch("http://localhost:35729/changed", { method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ files: ["smoke.css"] }) })
                .then((r) => { if (!r.ok) die("LiveReload: HTTP " + r.status); });
        } else if (msg.command === "reload" && msg.path === "smoke.css") process.exit(0);
    };
' || fail "LiveReload round trip failed"
echo "OK: LiveReload"

# Exercise the patched engine paths: static build and the plugin installer
"$ENGINE" exec "$NAME" sh -c "cd /gitbook && gitbook build >/dev/null" || fail "gitbook build failed"
"$ENGINE" exec "$NAME" sh -c "cd /gitbook && gitbook install >/dev/null" || fail "gitbook install failed"
echo "OK: build and plugin install"

# The global npm has patched dependencies too (tar): pack and extract
"$ENGINE" exec "$NAME" sh -c '
    set -e
    d=$(mktemp -d); mkdir "$d/src" "$d/dst"; cd "$d/src"
    echo "{\"name\":\"smoke-pkg\",\"version\":\"1.0.0\"}" > package.json
    echo "module.exports = 42" > index.js
    tgz=$(npm pack --loglevel=error | tail -1)
    cd "$d/dst"; echo "{}" > package.json
    npm install --no-audit --no-fund --loglevel=error "$d/src/$tgz" >/dev/null
    [ "$(node -p "require(\"smoke-pkg\")")" = 42 ]
    rm -rf "$d"
' || fail "npm pack/install round trip failed"
echo "OK: npm pack and install"

curl -fsS "$URL/" >/dev/null || fail "server died during the checks"
echo "All smoke tests passed"
