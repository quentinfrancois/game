#!/bin/bash
# un navigateur qui reste ouvert ; $1 = port
D=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | head -1)
exec "$D" --headless=new --no-sandbox --remote-debugging-port=$1 --user-data-dir=/tmp/nav$1 --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --window-size=1000,640 about:blank
