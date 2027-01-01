#!/bin/bash
# Lets this Mac run OpenCities speed tests by itself, with pull request code kept in an account of its own.
#   sudo bash site/scripts/mini/setup.sh rh-agent      `rh-agent` is the account that is signed in to GitHub
# remove.sh beside it undoes all of this. Running it again installs a newer version.
#
# It makes:
#   the account `ocspeed`           hidden, no password, no login, in no group but its own
#   /Library/OpenCitiesSpeed        the programs, which only an administrator can change
#   /etc/sudoers.d/opencities-speed lets the GitHub account start four fixed commands as `ocspeed`, and nothing as an administrator
#   a timer                         every ten minutes, one look at whether a test waits, or the daily round of main. Only if every check passes
# It reads nothing in the rabbithole folder and registers no GitHub runner.
set -euo pipefail

AGENT="${1:?Say which account is signed in to GitHub, such as rh-agent}"
BOX=/Library/OpenCitiesSpeed; T=ocspeed; LABEL=dev.opencities.speed; PLIST=/Library/LaunchDaemons/$LABEL.plist
FROM="$(cd "$(dirname "$0")/.." && pwd)"
[ "$(id -u)" = 0 ] || { echo "Start it with sudo."; exit 1; }
[ "$(uname)" = Darwin ] || { echo "This is for a Mac."; exit 1; }
[ "$AGENT" != "$T" ] && id "$AGENT" >/dev/null || { echo "No account $AGENT."; exit 1; }
AGENT_HOME="$(dscl . -read "/Users/$AGENT" NFSHomeDirectory | sed 's/^NFSHomeDirectory: //')"
TOOLS="$AGENT_HOME/opencities/tools"; MAIN="$AGENT_HOME/opencities/main"
NODE=/opt/homebrew/bin/node
for need in "$NODE" /opt/homebrew/bin/gh "$TOOLS/browsers" "$TOOLS/quiet.sh" "$MAIN/node_modules/playwright-core" "$MAIN/site/public/avatars/a.glb"; do
  [ -e "$need" ] || { echo "Missing: $need"; exit 1; }
done

launchctl bootout "system/$LABEL" 2>/dev/null || true

echo "1. The account $T"
if ! id "$T" >/dev/null 2>&1; then
  free=""
  for n in $(seq 480 -1 420); do
    if ! dscl . -list /Users UniqueID | awk '{print $2}' | grep -qx "$n" && ! dscl . -list /Groups PrimaryGroupID | awk '{print $2}' | grep -qx "$n"; then free=$n; break; fi
  done
  [ -n "$free" ] || { echo "No free number for the account."; exit 1; }
  dscl . -create "/Groups/$T"
  dscl . -create "/Groups/$T" PrimaryGroupID "$free"
  dscl . -create "/Users/$T"
  dscl . -create "/Users/$T" UniqueID "$free"
  dscl . -create "/Users/$T" PrimaryGroupID "$free" # Not `staff`, which may read other people's home folders
  dscl . -create "/Users/$T" UserShell /usr/bin/false
  dscl . -create "/Users/$T" RealName "OpenCities speed tests"
  dscl . -create "/Users/$T" NFSHomeDirectory "$BOX/home"
  dscl . -create "/Users/$T" Password "*"
  dscl . -create "/Users/$T" IsHidden 1
fi

echo "2. The programs in $BOX"
# A test that still runs, because its files go, and its alarm, which would otherwise stop a later one
pkill -KILL -U "$T" 2>/dev/null || true
pkill -KILL -f "exec /usr/bin/sudo -n -u $T $BOX/start stop" 2>/dev/null || true
rm -rf "$BOX"
mkdir -p "$BOX/fetch/mini" "$BOX/node_modules"
install -m 0644 "$FROM/mini/fetch.mjs" "$FROM/mini/line.mjs" "$BOX/fetch/mini/"
install -m 0644 "$FROM/speed-result.mjs" "$FROM/frame-stats.mjs" "$BOX/fetch/"
install -m 0644 "$FROM/mini/check.mjs" "$BOX/"
cp -R "$MAIN/node_modules/playwright-core" "$BOX/node_modules/"
cp -R "$TOOLS/browsers" "$BOX/browsers"
cp -R "$MAIN/site/public/avatars" "$BOX/avatars"
cat > "$BOX/start" <<EOF
#!/bin/sh
# The only commands that $AGENT may start as $T.
clean() { cd $BOX/home && exec /usr/bin/env -i PATH=/opt/homebrew/bin:/usr/bin:/bin HOME=$BOX/home TMPDIR=$BOX/home/tmp PLAYWRIGHT_BROWSERS_PATH=$BOX/browsers $NODE "\$@"; }
case "\$1" in
  run) clean $BOX/in/site/scripts/mini/run.mjs ;;
  round) clean $BOX/in/site/scripts/mini/run.mjs round ;;
  check) clean $BOX/check.mjs ;;
  stop) exec /usr/bin/pkill -KILL -U $T ;;
  *) exit 2 ;;
esac
EOF
chown -R root:wheel "$BOX"
chmod -R go-w,a+rX "$BOX"
chmod 0755 "$BOX/start"
install -d -m 0755 -o "$AGENT" -g wheel "$BOX/in"
install -d -m 0700 -o "$AGENT" -g wheel "$BOX/state"
install -d -m 0700 -o "$T" -g "$T" "$BOX/home" "$BOX/home/tmp"

echo "3. What $AGENT may start"
rule="$(mktemp)"
echo "$AGENT ALL=($T) NOPASSWD: $BOX/start run, $BOX/start round, $BOX/start check, $BOX/start stop" > "$rule"
visudo -cqf "$rule"
install -m 0440 -o root -g wheel "$rule" /etc/sudoers.d/opencities-speed
rm "$rule"

# The sign-in is in a keychain that is only open in the account's own session. `UserName` starts a program outside of it, and `asuser` inside.
# An administrator opens the log that way, so it isn't in a folder that the account can change.
timer() { # The argument for fetch.mjs or nothing, whether it starts at once, and the seconds between two starts
  cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>/bin/launchctl</string><string>asuser</string><string>$(id -u "$AGENT")</string>
    <string>/usr/bin/sudo</string><string>-H</string><string>-u</string><string>$AGENT</string>
    <string>/usr/bin/env</string><string>PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <string>$NODE</string><string>$BOX/fetch/mini/fetch.mjs</string>${1:+<string>$1</string>}
  </array>
  <key>StandardOutPath</key><string>$BOX/log.txt</string>
  <key>StandardErrorPath</key><string>$BOX/log.txt</string>
  <key>RunAtLoad</key><$2/>
  <key>StartInterval</key><integer>$3</integer>
</dict></plist>
EOF
}
echo "4. Checks, started the way the timer will start it"
timer --check true 86400
chmod 0644 "$PLIST"
launchctl bootstrap system "$PLIST"
for _ in $(seq 60); do
  sleep 2
  grep -q "lock and quiet check" "$BOX/log.txt" 2>/dev/null && break
done
launchctl bootout "system/$LABEL" 2>/dev/null || true
cat "$BOX/log.txt" 2>/dev/null || true
if grep -q FAIL "$BOX/log.txt" || ! grep -q "ok   the other tests' lock and quiet check" "$BOX/log.txt"; then
  rm "$PLIST"
  echo; echo "Something above failed, so the timer stays off. Nothing will run by itself."
  exit 1
fi

echo "5. The timer"
timer "" false 600
for _ in $(seq 20); do launchctl print "system/$LABEL" >/dev/null 2>&1 || break; sleep 0.5; done # It refuses a second one until the first is gone
launchctl bootstrap system "$PLIST"
echo; echo "Done. It looks every ten minutes. Its log is $BOX/log.txt, and remove.sh takes everything away again."
