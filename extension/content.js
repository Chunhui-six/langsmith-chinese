(function () {
  const MISSING_KEY = "missing";

  function loadPack() {
    return fetch(chrome.runtime.getURL("locales/zh-CN.json"))
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        return LangSmithZh.compile(data.strings, data.rules, data.verbs);
      });
  }

  function readEnabled() {
    return chrome.storage.local.get({ enabled: true }).then(function (stored) {
      return stored.enabled !== false;
    });
  }

  Promise.all([loadPack(), readEnabled()]).then(function (result) {
    const pack = result[0];
    const enabled = result[1];
    let persistTimer = 0;
    const ui = LangSmithZh.start(pack, {
      enabled: enabled,
      setEnabled: function (value) {
        chrome.storage.local.set({ enabled: value });
      },
      onChange: function () {
        scheduleMissing();
      },
    });

    function scheduleMissing() {
      clearTimeout(persistTimer);
      persistTimer = setTimeout(function () {
        const found = ui.missing();
        if (!found.length) return;
        chrome.storage.local.get({ missing: [] }).then(function (stored) {
          const merged = Array.from(new Set(stored.missing.concat(found))).slice(-300);
          chrome.storage.local.set({ [MISSING_KEY]: merged });
        });
      }, 1200);
    }

    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== "local" || !changes.enabled) return;
      ui.setEnabled(changes.enabled.newValue !== false);
    });

    chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
      if (!message || message.type !== "apply") return;
      ui.setEnabled(message.enabled !== false);
      sendResponse({ ok: true });
    });

    setInterval(scheduleMissing, 5000);
  });
})();
