#!/usr/bin/env bash
# Installs Blender (official build), FreeCAD, OpenSCAD, Godot and compilers.
set -euo pipefail
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
  curl xz-utils unzip build-essential python3-numpy python3-pip freecad openscad \
  libgl1-mesa-dri libegl1 libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 libxext6 libvulkan1 mesa-vulkan-drivers libxcursor1 libxinerama1 libxrandr2

BASE=https://download.blender.org/release/Blender4.5
FILE=$(curl -fsSL "$BASE/" | grep -oE 'blender-4\.5\.[0-9]+-linux-x64\.tar\.xz' | sort -uV | tail -1)
curl -fSL "$BASE/$FILE" -o /tmp/blender.tar.xz
sudo mkdir -p /opt/blender
sudo tar -xJf /tmp/blender.tar.xz -C /opt/blender --strip-components=1
sudo ln -sf /opt/blender/blender /usr/local/bin/blender
rm /tmp/blender.tar.xz

G=4.4.1-stable
curl -fSL "https://github.com/godotengine/godot/releases/download/$G/Godot_v${G}_linux.x86_64.zip" -o /tmp/godot.zip
sudo unzip -oq /tmp/godot.zip -d /opt/godot
sudo ln -sf "/opt/godot/Godot_v${G}_linux.x86_64" /usr/local/bin/godot
rm /tmp/godot.zip
echo "Ready. Open port 6080, then run: blender"
