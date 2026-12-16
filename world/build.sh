#!/bin/bash
# Compile world/**/*.ts (strict) and write each .js beside its .ts. shared/ is type-checked via import but nothing is emitted there.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; org="$(dirname "$here")"
tsc="${TSC:-tsc}" # TypeScript compiler: on PATH, or set TSC=/path/to/tsc
out="$(mktemp -d)"; trap 'rm -rf "$out"' EXIT
files="$(find "$here" -name '*.ts' -not -path '*/vendor/*' | sort)"
# shellcheck disable=SC2086
"$tsc" --strict --skipLibCheck --target es2022 --module es2022 --moduleResolution bundler --lib es2022,dom,dom.iterable \
  --rootDir "$org" --outDir "$out" $files "$org/shared/content.ts"
rsync -a --include='*/' --include='*.js' --exclude='*' "$out/world/" "$here/"
echo "world build ok"
