#!/bin/bash
# Downloads the Demucs htdemucs model (~1GB)
export TORCH_HOME="${TORCH_HOME:-$HOME/.cache/verse-looper/torch}"
echo "Downloading Demucs model to $TORCH_HOME..."
python -c "import demucs.pretrained; demucs.pretrained.get_model('htdemucs')"
echo "Done."
