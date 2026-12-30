// A closed container for code from a pull request. It has no network, none of our keys or settings, and sees only the folders it is given.
// Only deep-reader.mjs uses it. Its other half, which holds the key, stays outside and never runs a file from those folders.
import { spawn } from "node:child_process";

export const IMAGE = "node:22-bookworm";
/** What a command may print, in characters. The rest is cut from the middle. */
export const PRINTS = 12_000;
/** Seconds that one command may take. */
export const SECONDS = 120;

/** The arguments of `docker run`. `folders` is a list of [outside, inside, writable]. */
export function closed(name, folders, { image = IMAGE, user = `${process.getuid()}:${process.getgid()}` } = {}) {
  for (const [outside, inside] of folders) for (const f of [outside, inside]) if (!/^\/[\w./-]+$/.test(f) || f.includes("..")) throw new Error(`Not a folder for the container: ${f}`);
  return [
    "run", "--detach", "--rm", "--name", name, "--network", "none", "--user", user,
    "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--pids-limit", "512", "--memory", "6g", "--cpus", "2",
    "--read-only", "--tmpfs", "/tmp:rw,size=1g", "--env", "HOME=/tmp",
    ...folders.flatMap(([outside, inside, writable]) => ["--volume", `${outside}:${inside}${writable ? "" : ":ro"}`]),
    "--workdir", "/work/new", "--entrypoint", "sleep", image, "3600",
  ];
}
export const cut = (s, most = PRINTS) => (s.length <= most ? s : `${s.slice(0, most / 2)}\n[${s.length - most} characters left out]\n${s.slice(-most / 2)}`);

/** Runs Docker with nothing from our own environment but the path, so a key can't slip along. Keeps the first and last megabyte at most. */
function docker(args, seconds) {
  return new Promise((done) => {
    const p = spawn("docker", args, { env: { PATH: process.env.PATH, HOME: process.env.HOME }, stdio: ["ignore", "pipe", "pipe"] });
    let said = "";
    const hear = (d) => { said += d; if (said.length > 2_000_000) said = said.slice(0, 1_000_000) + said.slice(-1_000_000); };
    p.stdout.setEncoding("utf8").on("data", hear); p.stderr.setEncoding("utf8").on("data", hear);
    const late = setTimeout(() => p.kill("SIGKILL"), seconds * 1000);
    const end = (code) => { clearTimeout(late); done({ code, said }); };
    p.on("error", (e) => { said += e.message; end(-1); }).on("close", end);
  });
}
/** Starts the container. `run` gives a command to it, and `stop` ends it with everything that still runs inside. */
export async function open(name, folders, options) {
  const started = await docker(closed(name, folders, options), 300);
  if (started.code !== 0) throw new Error(`The container didn't start: ${cut(started.said, 500)}`);
  return {
    async run(command, seconds = SECONDS) {
      const { code, said } = await docker(["exec", name, "timeout", "--kill-after=5", String(seconds), "bash", "-c", command], seconds + 20);
      return `${cut(said)}\n[${code === 124 || code === 137 ? `Stopped after ${seconds} seconds or out of memory` : `Exit code ${code ?? "none"}`}]`;
    },
    stop: () => docker(["rm", "--force", name], 60),
  };
}
