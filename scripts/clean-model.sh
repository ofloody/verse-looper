#!/bin/bash
# Removes the Demucs model cache to free ~1GB of disk space
CACHE_DIR="${TORCH_HOME:-$HOME/.cache/verse-looper/torch}"
echo "Removing model cache at $CACHE_DIR..."
rm -rf "$CACHE_DIR"
echo "Done. Run ./scripts/setup-model.sh to re-download."
