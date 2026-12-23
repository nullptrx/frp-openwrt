#!/bin/sh
set -eu

REPOSITORY_URL="https://nullptrx.github.io/frp-openwrt"
PUBKEY_URL="$REPOSITORY_URL/frp.pub"
APK_PUBKEY_URL="$REPOSITORY_URL/frp.pem"

detect_arch() {
	if [ -f /etc/openwrt_release ]; then
		# shellcheck disable=SC1091
		. /etc/openwrt_release
		if [ -n "${DISTRIB_ARCH:-}" ]; then
			printf '%s\n' "$DISTRIB_ARCH"
			return 0
		fi
	fi

	if command -v apk >/dev/null 2>&1; then
		apk --print-arch
		return 0
	fi

	echo "Unable to determine OpenWrt architecture" >&2
	exit 1
}

# Feed directories that are not named after the OpenWrt architecture.
feed_arch() {
	case "$1" in
		x86_64) echo amd64 ;;
		riscv64_*) echo riscv64 ;;
		loongarch64_*) echo loongarch64 ;;
		*) echo "$1" ;;
	esac
}

install_opkg_feed() {
	arch="$(feed_arch "$(detect_arch)")"
	feed_url="$REPOSITORY_URL/openwrt-24.10/$arch/frp"
	tmp_key="/tmp/frp.pub"

	wget -O "$tmp_key" "$PUBKEY_URL"
	opkg-key add "$tmp_key"
	rm -f "$tmp_key"

	[ -f /etc/opkg/customfeeds.conf ] || touch /etc/opkg/customfeeds.conf
	sed -i '\|^src/gz frp |d' /etc/opkg/customfeeds.conf
	echo "src/gz frp $feed_url" >> /etc/opkg/customfeeds.conf

	opkg update
}

install_apk_feed() {
	arch="$(feed_arch "$(detect_arch)")"
	repo_url="$REPOSITORY_URL/openwrt-25.12/$arch/frp/packages.adb"
	keys_dir="/etc/apk/keys"
	tmp_key="/tmp/frp.pem"

	mkdir -p "$keys_dir"
	wget -O "$tmp_key" "$APK_PUBKEY_URL"
	mv "$tmp_key" "$keys_dir/frp.pem"
	chmod 644 "$keys_dir/frp.pem"
	# Older versions of this script installed the opkg key here.
	rm -f "$keys_dir/frp.pub"

	repositories_file="/etc/apk/repositories.d/frp.list"
	mkdir -p "$(dirname "$repositories_file")"
	# The tag keeps the official packages with the same names from replacing these.
	printf '@frp %s\n' "$repo_url" > "$repositories_file"

	apk update
	echo "Feed added. Install packages with the @frp tag, for example: apk add luci-app-frpc@frp frpc@frp"
}

if command -v opkg >/dev/null 2>&1; then
	install_opkg_feed
elif command -v apk >/dev/null 2>&1; then
	install_apk_feed
else
	echo "Neither opkg nor apk was found on this system." >&2
	exit 1
fi
