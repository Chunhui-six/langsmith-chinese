const state = document.querySelector("#state");
const toggle = document.querySelector("#toggle");
const copy = document.querySelector("#copy");
const missing = document.querySelector("#missing");

function render(enabled, items) {
  state.textContent = enabled ? "当前：简体中文" : "当前：英文";
  toggle.textContent = enabled ? "切回英文" : "切换为中文";
  const count = items.length;
  missing.textContent = count
    ? "本机暂存了 " + count + " 条尚未收录的短按钮文案，只保存在这台电脑上。"
    : "还没有发现未收录的短按钮文案。";
}

function load() {
  chrome.storage.local.get({ enabled: true, missing: [] }).then(function (stored) {
    render(stored.enabled !== false, stored.missing || []);
  });
}

toggle.addEventListener("click", function () {
  chrome.storage.local.get({ enabled: true }).then(function (stored) {
    const next = stored.enabled === false;
    chrome.runtime.sendMessage({ type: "set-enabled", enabled: next });
    chrome.storage.local.set({ enabled: next });
    load();
  });
});

copy.addEventListener("click", function () {
  chrome.storage.local.get({ missing: [] }).then(function (stored) {
    const text = (stored.missing || []).join("\n");
    navigator.clipboard.writeText(text || "");
    copy.textContent = text ? "已复制" : "没有可复制的文案";
  });
});

load();
