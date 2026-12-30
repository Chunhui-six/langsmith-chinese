import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "shared"))
from dictionary import payload

engine = (ROOT / "extension" / "engine.js").read_text(encoding="utf-8")
data = json.dumps(payload(), ensure_ascii=False, separators=(",", ":"))
header = """// ==UserScript==
// @name         LangSmith 简体中文
// @namespace    https://smith.langchain.com/
// @version      1.2.0
// @description  把 LangSmith 界面切换为简体中文，不改追踪内容和代码
// @match        https://smith.langchain.com/*
// @match        https://*.smith.langchain.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
"""
boot = """
const pack = LangSmithZh.compile(__DATA__.strings, __DATA__.rules, __DATA__.verbs);
const storageKey = "langsmith-zh-enabled";
LangSmithZh.start(pack, {
  enabled: localStorage.getItem(storageKey) !== "0",
  setEnabled: function (value) {
    localStorage.setItem(storageKey, value ? "1" : "0");
  },
});
""".replace("__DATA__", data)
target = ROOT / "userscript" / "langsmith-zh.user.js"
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(header + engine + boot, encoding="utf-8")
print(target, target.stat().st_size)
