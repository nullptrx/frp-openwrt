# Copyright (C) 2008-2014 The LuCI Team <luci@lists.subsignal.org>
# Copyright (C) 2024-2026 frp-openwrt contributors

include $(TOPDIR)/rules.mk

PKG_NAME:=frpc
PKG_VERSION:=0.72.1
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=frp-openwrt contributors
PKG_BUILD_DIR:=$(BUILD_DIR)/$(PKG_NAME)-$(PKG_VERSION)

FRP_URL:=https://github.com/fatedier/frp

FRP_ARCH:=
ifneq (,$(findstring x86_64,$(ARCH)))
	FRP_ARCH:=amd64
endif
ifneq (,$(findstring aarch64,$(ARCH)))
	FRP_ARCH:=arm64
endif
ifneq (,$(findstring armv8,$(ARCH)$(BOARD)$(TARGET)))
	FRP_ARCH:=arm64
endif
ifneq (,$(findstring cortexa53,$(ARCH)$(BOARD)$(TARGET)))
	FRP_ARCH:=arm64
endif
ifneq (,$(findstring cortexa72,$(ARCH)$(BOARD)$(TARGET)))
	FRP_ARCH:=arm64
endif
ifneq (,$(findstring arm,$(ARCH)))
	ifeq ($(BOARD),kirkwood)
		FRP_ARCH:=arm
	else
		FRP_ARCH:=arm_hf
	endif
endif
ifneq (,$(findstring mipsel,$(ARCH)))
	FRP_ARCH:=mipsle
endif
ifneq (,$(findstring mips64el,$(ARCH)))
	FRP_ARCH:=mips64le
endif
ifneq (,$(findstring mips64,$(ARCH)))
	FRP_ARCH:=mips64
endif
ifneq (,$(findstring mips,$(ARCH)))
	FRP_ARCH:=mips
endif
ifneq (,$(findstring loongarch64,$(ARCH)))
	FRP_ARCH:=loong64
endif
ifneq (,$(findstring riscv64,$(ARCH)))
	FRP_ARCH:=riscv64
endif

ifneq ($(strip $(ARCH)$(BOARD)$(TARGET)),)
ifeq ($(strip $(FRP_ARCH)),)
$(error Unsupported architecture for frp prebuilt package: ARCH=$(ARCH) BOARD=$(BOARD) TARGET=$(TARGET))
endif
endif

PKG_SOURCE:=frp_$(PKG_VERSION)_linux_$(FRP_ARCH).tar.gz
PKG_SOURCE_URL:=$(FRP_URL)/releases/download/v$(PKG_VERSION)/

# === FRPC_HASH_TABLE_START ===
FRPC_HASHES:= \
  amd64=2cd1ea94ad059d457d52a74a5346fa7807ed196187405e834f5547df20ee4394 \
  arm64=3e871c34999cc25a20078fe3ccd3e58c6bdd339abe7a07320c5431cb08f0ce2d \
  arm_hf=27ba350d20911d9280dd84c6bbca98169e432f5f0bfc5d5ba53af7997bf0598d \
  arm=a94b9b2d1fb7e585b02fac06de99c576b54547c3cac0a1494b212fb1f87f17c7 \
  loong64=8eff081278388a32ca9bad1413770fb0a318af7d4eb7377e8e8cc8bac1a74de9 \
  mips=69acbaf4d234e0a9878016a29c85437bcf27e09d97f494d96db7a33d04ac0266 \
  mips64=c80101f8ac0a7956b6d6083d64d00faa28b8b4f0b5ba382a03ef77e7eb6009fc \
  mips64le=b42c6a377c036a1c39ca342556df710cd927b7f4882ea7013f5d8126437bbe9f \
  mipsle=9633b3d3ba19b3af62315d722ffbd27d0b8284e6fc83c7c5b19676784379d716 \
  riscv64=d6c742973095e28888fa7b3cf6090e1df7cfa8072fe836e84531133bf4ca1b22
# === FRPC_HASH_TABLE_END ===

PKG_HASH:=$(strip $(foreach pair,$(FRPC_HASHES), $(if $(filter $(FRP_ARCH)=%,$(pair)),$(word 2, $(subst =, ,$(pair))))))

include $(INCLUDE_DIR)/package.mk

define Package/$(PKG_NAME)
	SECTION:=net
	CATEGORY:=Network
	TITLE:=frp client (precompiled for $(FRP_ARCH))
	URL:=$(FRP_URL)
endef

define Package/$(PKG_NAME)/conffiles
/etc/config/frpc
endef

define Package/$(PKG_NAME)/description
frpc is the frp client used to expose local services through NAT/firewall.
This package installs the precompiled frpc binary for the $(FRP_ARCH) architecture.
endef

define Build/Compile
	mkdir -p $(PKG_BUILD_DIR)
	tar -xzf $(DL_DIR)/$(PKG_SOURCE) -C $(PKG_BUILD_DIR)
endef

define Package/$(PKG_NAME)/install
	$(INSTALL_DIR) $(1)/usr/bin
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/frp_$(PKG_VERSION)_linux_$(FRP_ARCH)/frpc $(1)/usr/bin/frpc

	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) ./root/etc/config/frpc $(1)/etc/config/frpc

	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) ./root/etc/init.d/frpc $(1)/etc/init.d/frpc

	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./root/etc/uci-defaults/40_luci-frpc $(1)/etc/uci-defaults/40_luci-frpc
endef

$(eval $(call BuildPackage,$(PKG_NAME)))
