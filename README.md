# frp-openwrt

OpenWrt packages for [frp](https://github.com/fatedier/frp).

This repository follows the same feed-style layout used by `nps-openwrt`:

- `frpc/` and `frps/` provide prebuilt daemon packages.
- `luci-app-frpc/` and `luci-app-frps/` provide LuCI configuration pages.
- `frp.ver` stores the current upstream release version.

Runtime configuration is generated as TOML:

- `frpc` writes `/var/etc/frpc/frpc.toml`
- `frps` writes `/var/etc/frps/frps.toml`
- `frpc` proxies are emitted as `[[proxies]]` entries
- `stcp`, `sudp` and `xtcp` entries with the visitor role are emitted as `[[visitors]]`
- LuCI syncs common settings and proxies by TOML field name
- "Additional settings" are written as is, so use TOML syntax, for example `transport.poolCount = 5`

## Compatibility

frp supports each minor release until nine newer minor releases are out, so upgrade `frps` before `frpc`.
The wire protocol `v2` needs frps 0.69.0 or later. frps no longer has a UDP bind port; `bind_udp_port` is ignored.

## Commands

```bash
/etc/init.d/frpc refresh   # apply proxy, visitor and certificate changes without a restart
/etc/init.d/frpc pull      # import the runtime TOML into UCI and restart
/etc/init.d/frpc push      # regenerate the runtime TOML from UCI and restart
```

`refresh` needs `admin_port`. Use it as the renewal hook for certificates of the `https2http` and `https2https` plugins.

## Packages

- `frpc`
- `frps`
- `luci-app-frpc`
- `luci-app-frps`

## Build

Add this repository as an OpenWrt feed:

```bash
# Local checkout
echo "src-link frp /path/to/frp-openwrt" >> feeds.conf

# Remote repository
echo "src-git frp https://github.com/<your-org>/frp-openwrt.git" >> feeds.conf

./scripts/feeds update -a
./scripts/feeds install -d n luci-app-frpc
./scripts/feeds install -d n luci-app-frps
./scripts/feeds install -d n luci-i18n-frpc-zh-cn
./scripts/feeds install -d n luci-i18n-frps-zh-cn
```

Then select the packages in `make menuconfig`, and build them with:

```bash
make package/luci-app-frpc/{clean,compile} V=s
make package/luci-app-frps/{clean,compile} V=s
```

The generated packages are written under `bin/packages/*/frp/`.

## Install & Update

### A. Install From Feed (Recommended)

#### 1. Add Feed

```bash
# only needs to be run once
wget -O - https://cdn.jsdelivr.net/gh/nullptrx/frp-openwrt@main/feed.sh | ash
# fallback
wget -O - https://raw.githubusercontent.com/nullptrx/frp-openwrt/refs/heads/main/feed.sh | ash
```

#### 2. Install

```bash
# you can install from shell or `Software` menu in LuCI
# for opkg
opkg install frpc
opkg install frps
opkg install luci-app-frpc
opkg install luci-app-frps
opkg install luci-i18n-frpc-zh-cn
opkg install luci-i18n-frps-zh-cn

# for apk
apk add frpc@frp luci-app-frpc@frp luci-i18n-frpc-zh-cn@frp
apk add frps@frp luci-app-frps@frp luci-i18n-frps-zh-cn@frp
```

With apk, always add the `@frp` tag. OpenWrt has its own packages with the same names, and
without the tag apk installs those. `apk upgrade` keeps using the tagged packages.

## GitHub Pages feed

- `ipk`: `https://nullptrx.github.io/frp-openwrt/openwrt-24.10/<target>/frp`
- `apk`: `https://nullptrx.github.io/frp-openwrt/openwrt-25.12/<target>/frp/packages.adb`

Published helper files:

- `https://nullptrx.github.io/frp-openwrt/feed.sh`
- `https://nullptrx.github.io/frp-openwrt/frp.pub` (opkg key)
- `https://nullptrx.github.io/frp-openwrt/frp.pem` (apk key)

For Pages publishing, configure these repository secrets:

- `USIGN_PUBLIC_KEY`
- `USIGN_PRIVATE_KEY` (optional, only required for `Packages.sig`)
- `APK_PRIVATE_KEY` (EC private key in PEM format that signs `packages.adb`; keep a copy, because devices that
  added the feed only trust this key)
