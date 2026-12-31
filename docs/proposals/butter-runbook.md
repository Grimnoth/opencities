# Butter: advisory opening and frame measurements

**Andy, leave the timers off until these steps pass.** Never register butter as a GitHub runner.
GitHub-hosted jobs build both commits. Only static files cross the boundary. Never run a checkout,
package installer or command supplied by a pull request on butter. Install reviewed **upstream main**
only, including when updating. A changed workflow can forge both artifacts; hashes detect mix-ups,
not dishonest builds. A page can fabricate its own measurements. Never count a result as approval.

## Fence the machine first (Andy, admin access)

In Tailscale's policy editor add `"tag:oc-butter": ["autogroup:admin"]` to `tagOwners`.
Give butter only that tag. Replace broad `*` sources (including the default allow-all rule)
with explicit users or tags that **exclude** butter. Give the tag no outgoing grants, ACLs,
SSH rules, subnet routes or exit node. For administration allow just
`{"src":["autogroup:admin"],"dst":["tag:oc-butter"],"ip":["tcp:22"]}` in `grants` for normal SSH.
Preview the policy before applying; verify the tag has no access to the mini or LAN.
Tailscale permissions are additive: adding a narrow rule doesn't cancel an existing broad one.
Keep console access while changing this. No other workload during measurements.

On butter, as admin, use the distribution's current Chromium, Node 22 or newer, Python 3.12+,
bubblewrap, taskset and Squid. These commands assume Asahi Arch, renderD128 and systemd with BPF.
Use a separate proxy instance. Only it resolves DNS; the worker and publisher UIDs may only
connect to its local port. The browser has a **different loopback** without that proxy.

```sh
sudo pacman -S --needed chromium nodejs npm python bubblewrap util-linux squid nftables
sudo useradd -r -U -M -d /nonexistent -s /usr/bin/nologin oc-timing
sudo useradd -r -U -M -d /nonexistent -s /usr/bin/nologin oc-publish
sudo install -d -m 0710 -o oc-timing -g oc-publish /var/lib/oc-timing
sudo install -d -m 0770 -o oc-timing -g oc-publish /var/lib/oc-timing/outbox
sudo tee /etc/oc-squid.conf >/dev/null <<'EOF'
http_port 127.0.0.1:3129
acl tls method CONNECT
acl https port 443
acl github dstdomain -n api.github.com .blob.core.windows.net .githubusercontent.com
http_access allow localhost tls https github
http_access deny all
cache deny all
access_log none
pid_filename /run/oc-squid/squid.pid
cache_log /dev/stderr
EOF
sudo tee /etc/systemd/system/oc-squid.service >/dev/null <<'EOF'
[Service]
User=proxy
RuntimeDirectory=oc-squid
ExecStart=/usr/bin/squid -N -f /etc/oc-squid.conf
Restart=on-failure
EOF
sudo tee /etc/oc-timing.nft >/dev/null <<'EOF'
table inet oc_timing {
  chain output {
    type filter hook output priority 0; policy accept;
    meta skuid { "oc-timing", "oc-publish" } ip daddr 127.0.0.1 tcp dport 3129 accept
    meta skuid { "oc-timing", "oc-publish" } reject
  }
}
EOF
sudo nft -c -f /etc/oc-timing.nft
sudo tee /etc/systemd/system/oc-fence.service >/dev/null <<'EOF'
[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/bin/nft -f /etc/oc-timing.nft
EOF
```

Check `getent passwd proxy` first; use the packaged Squid account in the unit if different.
Do not flush the host ruleset. Reapply this table if the firewall is reloaded.

## Install and prove isolation

From a clean, verified upstream `main` checkout, copy only the trusted programs. Install
the two pinned tooling dependencies separately, outside any artifact directory. Verify their
versions against the reviewed lockfile first. Keep `/opt/oc` root-owned and read-only to both services.

```sh
sudo install -d /opt/oc/site/scripts
sudo install -m 0644 site/scripts/{butter.py,butter.mjs,butter-probe.mjs,butter-result.mjs,gpu-state.mjs,publish-butter.py,frames.mjs,frame-{sandbox,stats,proof}.mjs} /opt/oc/site/scripts/
sudo npm install --prefix /opt/oc --ignore-scripts --no-audit --no-fund --no-save playwright-core@1.65.1 sharp@0.35.6
sudo systemctl daemon-reload
sudo squid -k parse -f /etc/oc-squid.conf
sudo systemctl start oc-fence oc-squid
sudo nft list table inet oc_timing
free -m; uptime
! pgrep -x chromium && sudo -u oc-timing env PATH=/usr/bin python3 -I /opt/oc/site/scripts/butter.py --probe
```

Require PID and network namespaces, seccomp, **Apple M2 Vulkan**, localhost true and every
other test false. The test uses a real file canary, an empty `/home`, a private `/proc` and
loopback as the only interface. Never relax the sandbox if the GPU falls back to SwiftShader.
Repeat after browser, driver, kernel or harness updates.

Review `~rh-worker/quiet-butter.sh` before running it as root. From the Mutagen controller,
`mutagen sync list` and `mutagen sync pause SESSION_ID` for each session on butter; stop any
remaining clients normally. On butter, when idle, with enough available memory to hold used swap:

```sh
sudo bash ~rh-worker/quiet-butter.sh
sudo systemctl stop snapper-cleanup.timer
free -m
sudo swapoff -a && sudo swapon -a
free -m; uptime
pgrep -a -x 'chromium|node|next-server|mutagen-agent|snapper' || true
```

Check zram is back with `swapon --show` (restart its systemd swap unit if not in fstab).
Do not clear swap under load. The worker refuses used swap or less than 4 GiB available.
CPUs 4–7 are one homogeneous cluster: pin the server and browser together to avoid migrating
between the two core types. Record both governors. Compare repeated identical builds before
trusting any threshold; `schedutil` still varies with load. Compare to main, never the Mac's
absolute limits. Re-enable `snapper-cleanup.timer` and resume sync outside the timing window.

## Hand back only numbers

Every picture page uses the same fixed UTC instant (`proof.pictureTime`) before
loading the viewer, so opening hours cannot change between captures. Animation
starts at zero so the clouds use the same time whether the sky loads before
or after the first draw. Before the first pose, 150 steps of 50 ms let photos
and trees fade in. This does not affect timed visits. Update the reporter before the worker;
the reporter also accepts older reports without the field.

The public **results-only** repository is `andyszy/opencities-timings`. Initialize `main` with
a README if empty. In that repo's Settings → Actions → General, disable Actions. Give no one
else write access. In GitHub Settings → Developer settings → Personal access tokens →
Fine-grained tokens → Generate new token, select **andyszy** as resource owner, set a short
expiration, choose **Only select repositories → opencities-timings**, then **Repository
permissions → Contents → Read and write**. Keep only the automatic metadata read permission
besides that. Generate it and store it only in the publisher's root-owned file. Rotate before
expiry. After transfer use the new owner, issue a new token and update both settings.

For artifact downloads use a **different** fine-grained token. Select your own account as
resource owner, **Public repositories (read-only)** and no additional permissions. This works
for public upstream artifacts even when you don't own the repository. Verify the download
below. Set an expiry and rotate before it. Do not use an hour-long installation token
in a static file. Set upstream Settings → Secrets and variables → Actions → Variables →
`BUTTER_RESULTS` to `andyszy/opencities-timings` only after validation. No upstream credential goes to the publisher. Use
`sudoedit /etc/oc-read.env /etc/oc-publish.env` after creating the files below. Put `GH_TOKEN=...`
(the upstream read credential; artifact downloads usually require authentication) in
the first file. Put `BUTTER_RESULTS=owner/name` and `RESULTS_TOKEN=...` (fine-grained Contents
write **only on the results repo**) in the second. No secrets in shell history or the browser.

```sh
sudo touch /etc/oc-read.env /etc/oc-publish.env
sudo chown root:root /etc/oc-read.env /etc/oc-publish.env
sudo chmod 0600 /etc/oc-read.env /etc/oc-publish.env
sudoedit /etc/oc-read.env /etc/oc-publish.env
for job in timing publish; do
  script=butter; envfile=read
  if [ "$job" = publish ]; then script=publish-butter; envfile=publish; fi
  sudo tee "/etc/systemd/system/oc-$job.service" >/dev/null <<EOF
[Unit]
Requires=oc-fence.service oc-squid.service
After=oc-fence.service oc-squid.service
[Service]
Type=oneshot
User=oc-$job
Group=oc-publish
EnvironmentFile=/etc/oc-$envfile.env
Environment=HTTPS_PROXY=http://127.0.0.1:3129
ExecStartPre=+/usr/bin/nft list table inet oc_timing
ExecStart=/usr/bin/python3 -I /opt/oc/site/scripts/$script.py
TimeoutStartSec=260min
MemoryMax=5G
MemorySwapMax=0
TasksMax=512
LimitCORE=0
UMask=0027
PrivateTmp=yes
ProtectHome=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/oc-timing
NoNewPrivileges=yes
IPAddressDeny=any
IPAddressAllow=localhost
EOF
  sudo tee "/etc/systemd/system/oc-$job.timer" >/dev/null <<EOF
[Timer]
OnActiveSec=1min
OnUnitInactiveSec=10min
[Install]
WantedBy=timers.target
EOF
done
sudo sed 's|butter.py$|butter.py --probe|' /etc/systemd/system/oc-timing.service | sudo tee /etc/systemd/system/oc-probe.service >/dev/null
sudo systemctl daemon-reload
sudo systemctl start oc-probe
sudo journalctl -u oc-probe -n 12
```

Before enabling timers, require the same results under the service restrictions. As each UID
check direct HTTPS is blocked, proxied GitHub works and other proxied sites fail. Confirm
the read credential can download an unexpired Frames artifact (replace `ARTIFACT_ID` with
its numeric GitHub ID); the check reads one byte without exposing the token.

```sh
for user in oc-timing oc-publish; do
  sudo -u "$user" curl -fsS --max-time 10 --noproxy '*' https://api.github.com/ -o /dev/null && exit 1
  sudo -u "$user" curl -fsS --max-time 10 --noproxy '' -x http://127.0.0.1:3129 https://api.github.com/ -o /dev/null || exit 1
  sudo -u "$user" curl -fsS --max-time 10 --noproxy '' -x http://127.0.0.1:3129 https://example.org/ -o /dev/null && exit 1
done
sudo systemd-run --wait --pipe -p User=oc-timing -p EnvironmentFile=/etc/oc-read.env \
  -E HTTPS_PROXY=http://127.0.0.1:3129 /usr/bin/python3 -I -c \
  'import runpy,urllib.request as u,os; b=runpy.run_path("/opt/oc/site/scripts/butter.py"); r=u.Request(b["API"]+"/actions/artifacts/ARTIFACT_ID/zip"); r.add_unredirected_header("Authorization","Bearer "+os.environ["GH_TOKEN"]); assert u.build_opener(b["Download"]).open(r,timeout=30).read(1)==b"P"'
```

With the timers off, validate an open pull request end to end in a dry run. Check an
identical pair, a planted slowdown, a stall, low GPU state in a flight and an interrupted upload.
Quarantine old outbox entries without GPU samples before switching versions. Only after
all checks pass:

```sh
sudo systemctl enable --now oc-timing.timer oc-publish.timer
```

The publisher creates `RUN-ATTEMPT.webp` (opening views, at most 256 KiB) before
`RUN-ATTEMPT.json` (at most 64 KiB). The JSON signals that both are ready. Upstream's
main-only reporter resolves the revision through GitHub's API, downloads the pinned
files without credentials, rechecks the open PR,
workflow, commits, measurements and bounds, then updates one advisory comment. It never
writes a commit status. Offline or stale means no new comment.

Butter rests ten seconds before each timing visit, including warm-ups. Each visit opens
one place on one side in a fresh sandboxed browser. The two static servers keep their
compressed files.

The graphics chip is low when it is busy but slow: `util1 >= 95` and `pstate <= 3`. A
reading counts only if `busy_ns` or `jobs` rose since the one before, because at rest
`agx_stats` keeps its last values, which can look busy and slow. Flights are stricter, as
described below.

A low chip only spoils a visit in a flight of the route. The opening is timed too, but there
low time is only logged. The chip is read about every 10 ms through the whole visit. The page
says when each clock started and stopped, by its own clock, so it matters little when that
message arrives. Its clock is compared with ours five times at the start of the visit, and the
quickest answer counts. A part is taken as that much longer, half a millisecond on a test
machine, so a low reading that close to a flight can spoil it too. If no answer takes less
than 20 ms, the measurement stops.

- **One low reading spoils a flight.** One slower frame can move its p50 or p95, and one
  visit can turn a verdict that needs every pair to agree.
- **A low chip never spoils the opening.** The chip wakes from its rest there and takes longer
  than a third of a second to speed up. This rule is provisional. It rests on one run on
  Butter, on December 30, 2026, which stopped after 4 min 52 s, with two warm-ups and three
  tries of one side. The chip was low for about half of every opening or more, such as 197 of
  343 ms.
- **Verdicts on `opens` are provisional until an identical pair has been compared.** Compare
  how long the openings of both sides took, and how long they were low. The log says how long
  each opening was low or unseen, and how many of its readings were low.
- **A warm-up is never spoiled,** because nobody keeps its numbers.

The time between two readings counts as low when either of them was low during that part. It
also counts as low when 25 ms or more of it, about one frame, falls in that part, because
nobody saw the chip then. So a visit can be spoiled without a low reading. The log then says
`0 of` its readings were low and how far apart they were: look at what kept the processor
busy, not at the graphics chip. A dip shorter than that can be missed.

The chip may rest in the opening, but in a flight it draws every frame. So there a reading
that looks low without new work counts as well, until a new `util1` arrives. The
[driver](https://github.com/omacom/linux-aurora/blob/bed544bdf93a496ebf70ba180923bab12b6e01cf/drivers/gpu/drm/asahi/channel.rs#L650-L702)
sets `util1` and then adds to `busy_ns`, or adds nothing when no queue was busy. Both are
about the time since it last did, not about one moment. If that `util1` is 95 or more, we
count every reading in between with `pstate <= 3` as low. If it is less, we don't count the
ones without new work. It can also arrive after the flight, so every flight is judged again
at each later start and stop, and at the end of the visit. If none arrives, the readings
count as they look, and the log says how many slow ones that left open. This is from the
source of a kernel for these chips. Nobody has checked yet that Butter runs the same one.

The totals must also keep rising in a flight. If both stand still for a second, or for a
whole shorter flight, nobody can tell work from rest, and the measurement stops. From 100 ms
on, the log says so.

"Without new work" means that no total rose, not that the chip surely rested. So an opening
can have been low for longer than was counted. The log says how many readings only looked low.

A spoiled visit stops at the end of that part, or at the next start or stop that shows it.
Close the browser, rest and repeat the same side in the same pair, at most twice. A third
spoiled visit in a row, or missing readings, stop the measurement without a report. Readings
are missing after 100 ms of a timed part without one, also in the opening, or 2 seconds
elsewhere and in warm-ups. A problem on the page, or a start or stop that is missing, out of
order or at an impossible time, stops the measurement too, also when the chip was low. Only a
visit that was already discarded isn't checked any further. Never retry for a slow time: a
visit over twice its seven-visit median on any measure still invalidates the comparison.

The log says what was seen in every visit with a low reading, with time that counts as low,
or with a reading in a timed part that only looked low or was left open, kept or not. It
lists every low time in a timed part, and the first eight elsewhere. The numbers in this
example are made up, and `low` is also the name of the second flight:

```
GPU in fr/paris a 7: discarded, low or unseen for about 641.2 of the 3310.4 ms of turn
  loading: 812 of 5790 readings low, util1 96 to 99, pstate 2 to 3; 1204 looked low without new work, util1 100, pstate 1; the others util1 0 to 88, pstate 1 to 9; new work in 3310, 38211 ms and 9120 jobs; low at 12.004 to 19.96, 31.27 to 31.42 s
  turn: 63 of 330 readings low (2 without new work yet), util1 97 to 100, pstate 3; the others util1 97 to 100, pstate 4 to 7; new work in 324, 3240 ms and 780 jobs; low at 61.203 to 61.834 s
```

See `journalctl -u oc-timing -u oc-publish`; after a bad build,
rerun **all** Frames jobs for a new attempt. After an uncertain PUT compare the remote and
queued bytes before removing the matching local file. Stop with
`sudo systemctl disable --now oc-timing.timer oc-publish.timer` and
`sudo systemctl stop oc-timing oc-publish`; unset `BUTTER_RESULTS` upstream.
