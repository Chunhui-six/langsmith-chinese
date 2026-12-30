chrome.runtime.onInstalled.addListener(function () {
  chrome.storage.local.set({ enabled: true });
});

chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (!message || message.type !== "set-enabled") return;
  chrome.storage.local.set({ enabled: !!message.enabled });
  chrome.tabs.query(
    {
      url: ["https://smith.langchain.com/*", "https://*.smith.langchain.com/*"],
    },
    function (tabs) {
      for (const tab of tabs) {
        chrome.tabs.sendMessage(tab.id, { type: "apply", enabled: !!message.enabled });
      }
    }
  );
  sendResponse({ ok: true });
});
