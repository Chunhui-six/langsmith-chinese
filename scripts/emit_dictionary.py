import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "shared"))
from dictionary import payload

target = ROOT / "extension" / "locales" / "zh-CN.json"
target.parent.mkdir(parents=True, exist_ok=True)
data = payload()
empty = [key for key, value in data["strings"].items() if not str(value).strip()]
if empty:
    raise SystemExit("empty translations: " + ", ".join(empty))
target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"wrote {target} strings={len(data['strings'])} rules={len(data['rules'])}")
