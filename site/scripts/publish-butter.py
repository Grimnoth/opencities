"""A separate UID publishes only completed, bounded reports, never artifacts or logs."""
import base64
import json
import os
from pathlib import Path
import pwd
import re
import stat
import sys
import urllib.error
import urllib.request


def publish(path, repo, token):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or not 0 < info.st_size <= 65536:
            raise ValueError("Not a plain report")
        raw = stream.read(65537)
    report = json.loads(raw)
    if len(raw) > 65536 or path.name != f'{report["run"]}-{report["attempt"]}.json':
        raise ValueError("Wrong run")
    url = f"https://api.github.com/repos/{repo}/contents/{path.name}"
    payload = {"message": "Record " + path.name, "content": base64.b64encode(raw).decode(), "branch": "main"}
    req = urllib.request.Request(url, method="PUT", data=json.dumps(payload).encode())
    req.add_unredirected_header("Authorization", "Bearer " + token)
    req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            if response.status != 201:
                raise ValueError("Report not created")
    except urllib.error.HTTPError as error:
        if error.code not in (409, 422):
            raise
        read = urllib.request.Request(url + "?ref=main", headers={"Accept": "application/vnd.github.raw+json"})
        read.add_unredirected_header("Authorization", "Bearer " + token)
        with urllib.request.urlopen(read, timeout=30) as response:
            if response.read(65537) != raw:
                raise ValueError("Different remote result")
    path.unlink()


if __name__ == "__main__":
    repo = os.environ["BUTTER_RESULTS"]
    if (pwd.getpwuid(os.getuid()).pw_name != "oc-publish" or not re.fullmatch(r"[\w-]+/[\w-]+", repo)
            or repo.lower() == "william-wei-zhu/opencities"):
        raise ValueError("Use a dedicated publisher and results repository")
    failed = False
    for path in Path("/var/lib/oc-timing/outbox").iterdir():
        if re.fullmatch(r"[1-9][0-9]{0,19}-[1-9][0-9]{0,8}\.json", path.name):
            try:
                publish(path, repo, os.environ["RESULTS_TOKEN"])
            except (OSError, ValueError, KeyError, TypeError, RecursionError) as error:
                print(f"{path.name}: {type(error).__name__}", file=sys.stderr)
                failed = True
    sys.exit(int(failed))
