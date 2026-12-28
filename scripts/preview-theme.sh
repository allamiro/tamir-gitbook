#!/bin/sh
# Build the sample book (docs/theme-sample) with one theme, using the published
# image, so no local GitBook install is needed.
#
#   scripts/preview-theme.sh themes/handbook.css <out-dir>
#
# Then open the result through any static server, for example:
#   npx serve <out-dir>
#
# TAMIR_GITBOOK_IMAGE picks another image
# (default allamiro1/tamir-gitbook-wiki:latest).
set -eu

if [ "$#" -ne 2 ] || [ ! -f "$1" ]; then
    echo "usage: $0 <theme.css> <out-dir>" >&2
    exit 2
fi

repo=$(cd "$(dirname "$0")/.." && pwd)
theme=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
mkdir -p "$2"
out=$(cd "$2" && pwd)

# The site is copied over what is there, so only write to an empty folder or to
# an earlier preview.
if [ -n "$(ls -A "$out")" ] && [ ! -f "$out/.theme-preview" ]; then
    echo "refusing to build into $out: it is not empty" >&2
    exit 2
fi

# The book is assembled in a new folder inside the container, using the image's
# own node_modules, and disappears with it. The site is built there too and then
# copied out: GitBook sometimes fails when it writes straight to a shared folder.
docker run --rm \
    -v "$repo/docs/theme-sample:/sample:ro" \
    -v "$theme:/theme.css:ro" \
    -v "$out:/out" \
    "${TAMIR_GITBOOK_IMAGE:-allamiro1/tamir-gitbook-wiki:latest}" \
    sh -c 'mkdir /tmp/book && cd /tmp/book &&
        cp -r /sample/. . && cp /theme.css theme.css &&
        ln -s /gitbook/node_modules node_modules &&
        gitbook build . /tmp/site &&
        cp -r /tmp/site/. /out && touch /out/.theme-preview'
