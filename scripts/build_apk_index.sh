#!/bin/sh
# Generate a signed packages.adb in every apk feed directory.
#
# Usage: build_apk_index.sh <private key> <feed directory>...
#
# Needs apk-tools 3. The publish workflow runs it in an Alpine container.
set -eu

key="$1"
shift

for dir in "$@"; do
	(
		cd "$dir"
		rm -f packages.adb
		apk mkndx --allow-untrusted --sign-key "$key" --output packages.adb ./*.apk

		# apk downloads "<name>-<version>.apk", so every indexed package needs that file name.
		apk adbdump packages.adb | awk '
			/^  - name: / { name = $3 }
			/^    version: / { print name "-" $2 ".apk" }
		' > /tmp/expected
		count=0
		while read -r file; do
			[ -f "$file" ] || { echo "$dir: $file is indexed but missing" >&2; exit 1; }
			count=$((count + 1))
		done < /tmp/expected
		[ "$count" -eq "$(ls ./*.apk | wc -l)" ] || { echo "$dir: indexed $count packages, found $(ls ./*.apk | wc -l)" >&2; exit 1; }
	)
done
