#!/bin/sh
# Aufruf: tools/blender/run.sh room1 preview|bake|past [cpu]
"/i/Tools/Blender/blender.exe" --background --factory-startup --python "tools/blender/$1.py" -- $2 $3 2>&1 | grep -E "^\[ *[0-9.]+s\]|Error|error|File \"I|^    " | grep -v "INFO"
