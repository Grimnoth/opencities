#!/bin/bash
# Takes away everything that setup.sh made on this Mac:  sudo bash site/scripts/mini/remove.sh
set -uo pipefail
[ "$(id -u)" = 0 ] || { echo "Start it with sudo."; exit 1; }
launchctl bootout system/dev.opencities.speed 2>/dev/null
rm -f /Library/LaunchDaemons/dev.opencities.speed.plist /etc/sudoers.d/opencities-speed
pkill -KILL -U ocspeed 2>/dev/null
rm -rf /Library/OpenCitiesSpeed
dscl . -delete /Users/ocspeed 2>/dev/null
dscl . -delete /Groups/ocspeed 2>/dev/null
if id ocspeed >/dev/null 2>&1; then echo "The account ocspeed is still there."; exit 1; fi
echo "Everything is gone."
