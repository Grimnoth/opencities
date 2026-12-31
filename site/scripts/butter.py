"""One poll from a trusted installation. Never import or execute the downloaded tree."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
import zipfile

REPO = "william-wei-zhu/opencities"
API = f"https://api.github.com/repos/{REPO}"
WORKFLOW = "frames.yml"
MB = 1024 * 1024
ROOT = Path(__file__).resolve().parents[2]
PLACES = ("fr/paris", "gb/london", "gb/fareham")
ASSET = re.compile(
    r"site/public/(?:opencities\.js|viewer/[\w-]+\.(?:js|woff2)|drive/[\w-]+\.(?:bin|webp)|"
    r"places/surfaces\.webp|places/(?:fr/paris|gb/london|gb/fareham)/(?:[\w-]+/){0,3}[\w-]+\.(?:json|webp|jpg|bin))",
    re.ASCII)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def unpack(archive, root, identity):
    with zipfile.ZipFile(archive) as z:
        entries = z.infolist()
        require(1 < len(entries) <= 12000, "bad entry count")
        names = set()
        for item in entries:
            name = item.filename
            require(name == item.orig_filename and len(name) <= 180 and name not in names
                    and (name == "manifest.json" or ASSET.fullmatch(name)), "unexpected path")
            require(stat.S_IFMT(item.external_attr >> 16) in (0, stat.S_IFREG)
                    and not item.external_attr & 0x10 and not item.flag_bits & 1
                    and item.compress_type in (0, 8), "not a plain file")
            require(item.file_size <= (3 if name == "manifest.json" else 64) * MB, "large file")
            names.add(name)
        require(sum(i.file_size for i in entries) <= 320 * MB, "large build")
        manifest = json.loads(z.read("manifest.json"))
        files = manifest.pop("files")
        require(manifest == identity and type(files) is list and len(files) == len(names) - 1,
                "wrong run or file count")
        names.remove("manifest.json")
        require("site/public/opencities.js" in names and all(
            f"site/public/places/{p}/place.json" in names for p in PLACES), "incomplete build")
        for entry in files:
            name = entry["path"]
            require(name in names and z.getinfo(name).file_size == entry["size"], "wrong file")
            names.remove(name)
            dst = root / name
            dst.parent.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256()
            with z.open(name) as src, dst.open("xb") as out:
                while chunk := src.read(MB):
                    digest.update(chunk)
                    out.write(chunk)
            require(dst.stat().st_size == entry["size"] and digest.hexdigest() == entry["sha256"],
                    "wrong contents")


class Download(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        host = urllib.parse.urlsplit(newurl)
        require(host.scheme == "https" and host.hostname and host.hostname.endswith(
            (".blob.core.windows.net", ".actions.githubusercontent.com", ".githubusercontent.com")),
            "unexpected artifact host")
        return urllib.request.Request(newurl)  # Never forward the API credential.


def get(path, limit=4 * MB):
    req = urllib.request.Request(API + path)
    if token := os.getenv("GH_TOKEN"):
        req.add_unredirected_header("Authorization", "Bearer " + token)
    with urllib.request.build_opener(Download).open(req, timeout=45) as response:
        data = response.read(limit + 1)
    require(len(data) <= limit, "large response")
    return data if path.endswith("/zip") else json.loads(data)


def pending(done):
    workflow = get(f"/actions/workflows/{WORKFLOW}")
    require(workflow["path"] == f".github/workflows/{WORKFLOW}" and workflow["state"] == "active",
            "wrong workflow")
    runs = get(f"/actions/workflows/{WORKFLOW}/runs?event=pull_request&per_page=100", 8 * MB)
    seen = set()
    for run in runs["workflow_runs"]:
        head = run["head_sha"]
        if not run["head_repository"]:
            continue
        source = (run["head_repository"]["id"], run["head_branch"], head)
        if source in seen:
            continue
        seen.add(source)
        key = f'{run["id"]}-{run["run_attempt"]}'
        if done.count(key) >= 2 or not (run["workflow_id"] == workflow["id"] and run["path"] == workflow["path"]
                              and run["event"] == "pull_request" and run["conclusion"] == "success"
                              and run["repository"]["full_name"] == REPO):
            continue
        if not run.get("head_branch"):
            continue
        artifacts = get(f'/actions/runs/{run["id"]}/artifacts')["artifacts"]
        builds = {}
        for side in ("base", "head"):
            matches = [a for a in artifacts if a["name"] == f'frames-{side}-{run["run_attempt"]}'
                       and not a["expired"] and a["size_in_bytes"] <= 128 * MB]
            if len(matches) == 1:
                builds[side] = matches[0]
        if len(builds) != 2:
            continue
        # Fork runs usually have an empty pull_requests array. Resolve the live pair independently.
        owner = run["head_repository"]["owner"]["login"]
        query = urllib.parse.urlencode({"state": "open", "base": "main", "head": owner + ":" + run["head_branch"]})
        for pr in get("/pulls?" + query):
            if (pr["head"]["sha"] == head and pr["head"]["repo"] and pr["head"]["repo"]["id"] == run["head_repository"]["id"]
                    and pr["base"]["repo"]["full_name"] == REPO and pr["base"]["ref"] == "main"):
                # Compare to the branch point, not unrelated changes made since then on main.
                comparison = get(f'/compare/{pr["base"]["sha"]}...{head}?page=2&per_page=1')
                yield key, pr["number"], dict(run=run["id"], attempt=run["run_attempt"],
                                              head=head, base=comparison["merge_base_commit"]["sha"]), builds


class Busy(RuntimeError):
    pass


def quiet():
    mem = {row.split(":")[0]: int(row.split()[1]) for row in Path("/proc/meminfo").read_text().splitlines()}
    if mem["SwapFree"] != mem["SwapTotal"] or mem["MemAvailable"] < 4 * 1024 * 1024:
        raise Busy("swap in use or less than 4 GiB available")
    for comm in Path("/proc").glob("[0-9]*/comm"):
        try:
            name = comm.read_text().strip()
        except (FileNotFoundError, ProcessLookupError):
            continue
        if re.match(r"chrom(e|ium)|node$|next-server|snapper|mutagen-agent", name):
            raise Busy("busy: " + name)
    return [Path(f"/sys/devices/system/cpu/cpu{i}/cpufreq/scaling_governor").read_text().strip()
            for i in (0, 4)]


def sandbox(folder, probe=False):
    # Only the trusted program and dependencies, read-only inputs and one render node.
    gpu = "/sys/devices/platform/soc/206400000.gpu"
    args = ["taskset", "-c", "4-7", "bwrap", "--unshare-all", "--die-with-parent", "--new-session",
            "--clearenv", "--setenv", "HOME", "/tmp/home", "--setenv", "PATH", "/usr/bin",
            "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin", "--symlink", "usr/lib", "/lib",
            "--ro-bind", "/etc/fonts", "/etc/fonts", "--dev", "/dev", "--proc", "/proc",
            "--dev-bind", "/dev/dri/renderD128", "/dev/dri/renderD128",
            "--ro-bind", gpu, gpu, "--symlink", gpu + "/drm/renderD128", "/sys/dev/char/226:128",
            "--symlink", gpu + "/drm/renderD128", "/sys/class/drm/renderD128",
            "--dir", "/sys/bus/platform/drivers/asahi",
            "--ro-bind", "/sys/firmware/devicetree/base/soc/gpu@206400000",
            "/sys/firmware/devicetree/base/soc/gpu@206400000",
            "--size", str(512 * MB), "--tmpfs", "/tmp", "--dir", "/tmp/home",
            "--size", str(256 * MB), "--tmpfs", "/dev/shm", "--dir", "/home",
            "--ro-bind", str(ROOT / "site/scripts"), "/app/site/scripts",
            "--ro-bind", str(ROOT / "node_modules"), "/app/node_modules",
            "--ro-bind", str(folder), "/input", "--chdir", "/app",
            "--ro-bind", str(Path(shutil.which("node")).resolve()) if probe else "/usr/bin/node", "/runtime/node",
            "--", "/runtime/node", "site/scripts/butter-probe.mjs" if probe else "site/scripts/butter.mjs"]
    with tempfile.TemporaryFile() as out:
        subprocess.run(args, check=True, timeout=180 if probe else 14400, stdin=subprocess.DEVNULL,
                       env={"PATH": "/usr/bin"}, stdout=out)
        require(0 < out.tell() <= 416 * 1024, "invalid report size")
        out.seek(0)
        return json.load(out)


def measure(state, key, number, identity, builds):
    with tempfile.TemporaryDirectory(dir=state, prefix="job-") as tmp:
        folder = Path(tmp)
        require(shutil.disk_usage(folder).free > 1024 * MB, "low disk")
        for side, artifact in builds.items():
            archive = folder / "input.zip"
            archive.write_bytes(get(f'/actions/artifacts/{artifact["id"]}/zip', 128 * MB))
            with archive.open("rb") as stream:
                require("sha256:" + hashlib.file_digest(stream, "sha256").hexdigest()
                        == artifact["digest"], "wrong artifact")
            unpack(archive, folder / side, dict(identity, side=side))
            archive.unlink()
        governors = quiet()
        measured = sandbox(folder)
        if quiet() != governors:
            raise Busy("governor changed")
        report = dict(identity, pr=number, cores="4-7", governors=governors,
                      result=measured["result"], picture=measured["picture"])
        data = json.dumps(report, separators=(",", ":"), allow_nan=False)
        require(len(data) <= 416 * 1024, "large report")
        output = folder / "report"
        output.write_text(data)
        output.chmod(0o640)
        output.replace(state / "outbox" / (key + ".json"))


def poll(state):
    ledger = state / "seen"
    done = ledger.read_text().splitlines() if ledger.exists() else []
    queue = state / "outbox"
    for stale in state.glob("job-*"):
        if stale.is_dir() and not stale.is_symlink():
            shutil.rmtree(stale)
    require(len(list(queue.iterdir())) < 100, "publisher backlog")
    for key, number, identity, builds in pending(done):
        # Reserve before opening untrusted bytes. Even a killed process gets just one retry.
        def record(entries):
            scratch = state / "next"
            scratch.write_text("\n".join(entries[-400:]))
            scratch.replace(ledger)
        record([*done, key])
        measure(state, key, number, identity, builds)
        record([*done, key, key])
        return


if __name__ == "__main__":
    if sys.argv[1:] == ["--probe"]:
        with tempfile.TemporaryDirectory() as tmp:
            print(sandbox(tmp, True))
    else:
        import pwd
        require(pwd.getpwuid(os.getuid()).pw_name == "oc-timing", "dedicated user required")
        state = Path("/var/lib/oc-timing")
        with (state / "lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            quiet()
            poll(state)
