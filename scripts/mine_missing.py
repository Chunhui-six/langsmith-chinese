"""Download the public LangSmith frontend and list UI strings missing from the dictionary."""

import collections
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "shared"))
from dictionary import payload

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
BASES = (
    "https://smith.langchain.com",
    "https://aws.smith.langchain.com",
)
CACHE = ROOT / ".mine-cache"
CACHE.mkdir(exist_ok=True)


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": BASES[0] + "/"})
    with urllib.request.urlopen(request, timeout=40) as response:
        return response.read()


def main():
    html = fetch(BASES[0] + "/").decode("utf-8", "replace")
    (CACHE / "index.html").write_text(html, encoding="utf-8")
    names = set(re.findall(r"/assets/([A-Za-z0-9_.-]+\.js)", html))
    known_files = list(CACHE.glob("*.js"))
    pending = [name for name in names if not (CACHE / name).exists()]
    print("entry", len(names), "cached", len(known_files), "download", len(pending))

    def save(name):
        target = CACHE / name
        if target.exists() and target.stat().st_size > 0:
            return name
        for base in BASES:
            try:
                target.write_bytes(fetch(base + "/assets/" + name))
                return name
            except Exception:
                continue
        return None

    with ThreadPoolExecutor(max_workers=12) as pool:
        for result in as_completed([pool.submit(save, name) for name in pending]):
            result.result()

    code = "\n".join(path.read_text(encoding="utf-8", errors="replace") for path in CACHE.glob("*.js"))
    more = set(re.findall(r"\./([A-Za-z0-9_.-]+\.js)", code))
    extra = [name for name in more if not (CACHE / name).exists()]
    print("chunks", len(more), "extra", len(extra))
    with ThreadPoolExecutor(max_workers=12) as pool:
        done = 0
        futures = [pool.submit(save, name) for name in extra]
        for item in as_completed(futures):
            item.result()
            done += 1
            if done % 200 == 0:
                print("progress", done, "/", len(extra))

    known = {re.sub(r"\s+", " ", key).strip().lower() for key in payload()["strings"]}
    skip = (
        "flex", "grid", "px-", "py-", "gap-", "text-", "bg-", "border", "rounded",
        "hover:", "w-", "h-", "space-", "items-", "justify-", "font-", "shadow",
        "overflow", "absolute", "relative", "inline", "cursor-", "opacity",
        "transition", "animate", "dark:", "sm:", "md:", "lg:", "function", "return ",
        "const ", "node_modules", "application/", "=>", "</", "http", "www.",
        ".js", ".css", ".svg", "data-", "aria-",
    )
    found = collections.Counter()
    for path in CACHE.glob("*.js"):
        text = path.read_text(encoding="utf-8", errors="replace")
        for match in re.finditer(r"`([^`\\]{2,140})`", text):
            item = re.sub(r"\s+", " ", match.group(1)).strip()
            if "${" in item or not re.search(r"[A-Za-z]", item):
                continue
            if re.search(r"[\u0080-\uffff]", item) or "::" in item:
                continue
            low = item.lower()
            if any(token in low for token in skip) or re.search(r"[\[\]{}();=<>\\]", item):
                continue
            if re.fullmatch(r"[a-z0-9_.:/#?-]+", item):
                continue
            if low in known:
                continue
            words = item.split()
            if len(words) > 16 or (len(words) == 1 and not item[:1].isupper()):
                continue
            found[item] += 1
    ranked = sorted(found, key=lambda item: (-found[item], item.lower()))
    out = ROOT / ".mine-cache" / "missing.txt"
    out.write_text("\n".join(f"{found[item]:4} {item}" for item in ranked[:1200]), encoding="utf-8")
    print("missing", len(found), "wrote", out)


if __name__ == "__main__":
    main()
