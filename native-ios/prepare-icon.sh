#!/bin/bash
# Use the same opaque three-cube BoxLab icon shipped by the web app.
set -euo pipefail
cd "$(dirname "$0")"
catalog=GeneratedAssets.xcassets
mkdir -p "$catalog/AppIcon.appiconset"
printf '%s\n' '{"info":{"author":"xcode","version":1}}' > "$catalog/Contents.json"
printf '%s\n' '{"images":[{"filename":"BoxLab.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > "$catalog/AppIcon.appiconset/Contents.json"
sips -z 1024 1024 ../icons/boxlab-1069-512.png --out "$catalog/AppIcon.appiconset/BoxLab.png"
sips -g pixelWidth -g pixelHeight -g hasAlpha "$catalog/AppIcon.appiconset/BoxLab.png"
