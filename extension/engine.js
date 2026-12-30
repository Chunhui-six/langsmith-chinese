(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.LangSmithZh = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const ATTRS = ["placeholder", "aria-label", "title", "alt", "label"];
  const SKIP =
    "script, style, noscript, code, pre, textarea, kbd, samp, svg, canvas, " +
    "#langsmith-zh-root, #langsmith-zh-root *, " +
    ".monaco-editor, .monaco-editor *, .cm-editor, .cm-editor *, .cm-content, " +
    "[data-zh-skip], [data-zh-skip] *";

  function normalize(value) {
    return String(value).replace(/\s+/g, " ").trim();
  }

  function compile(strings, rules, verbs) {
    const map = new Map();
    const lower = new Map();
    for (const [key, value] of Object.entries(strings || {})) {
      const from = normalize(key);
      const to = normalize(value);
      if (!from || !to || from === to) continue;
      map.set(from, to);
      if (!lower.has(from.toLowerCase())) lower.set(from.toLowerCase(), to);
    }
    const rev = new Map();
    for (const [from, to] of map) {
      if (!rev.has(to)) rev.set(to, from);
    }
    const compiledRules = [];
    for (const rule of rules || []) {
      if (!rule || !rule.pattern || rule.replace == null) continue;
      compiledRules.push({
        re: new RegExp(rule.pattern, rule.flags || ""),
        replace: rule.replace,
      });
    }
    const verbMap = new Map();
    for (const [key, value] of Object.entries(verbs || {})) {
      const from = normalize(key);
      const to = normalize(value);
      if (from && to) verbMap.set(from.toLowerCase(), to);
    }
    const phrases = [];
    for (const [from, to] of map) {
      if (from.length < 3) continue;
      phrases.push({ lower: from.toLowerCase(), zh: to });
    }
    phrases.sort(function (a, b) {
      return b.lower.length - a.lower.length;
    });
    return { map, lower, rev, rules: compiledRules, verbs: verbMap, phrases: phrases };
  }

  function lookupExact(pack, text) {
    if (pack.map.has(text)) return pack.map.get(text);
    const folded = text.toLowerCase();
    if (pack.lower.has(folded)) return pack.lower.get(folded);
    return null;
  }

  function applyRules(pack, text) {
    for (const rule of pack.rules) {
      rule.re.lastIndex = 0;
      if (!rule.re.test(text)) continue;
      rule.re.lastIndex = 0;
      return text.replace(rule.re, rule.replace);
    }
    return null;
  }

  function compose(pack, text) {
    const parts = text.split(" ");
    if (parts.length < 2 || parts.length > 8) return null;
    const verb = pack.verbs.get(parts[0].toLowerCase());
    if (!verb) return null;
    const rest = parts.slice(1).join(" ");
    const noun = lookupExact(pack, rest);
    if (!noun) return null;
    if (/^[A-Za-z0-9]/.test(noun)) return verb + " " + noun;
    return verb + noun;
  }

  const GLUE = {
    the: "",
    a: "",
    an: "",
    to: "",
    for: "",
    of: "的",
    with: "",
    your: "你的",
    and: "和",
    or: "或",
    in: "",
    on: "",
    from: "从",
    before: "在",
    after: "之后",
    per: "每",
    until: "直到",
    into: "",
    over: "",
    by: "按",
    when: "当",
    if: "如果",
    not: "不",
    no: "没有",
    all: "全部",
    this: "此",
    that: "该",
  };

  function segmentTranslate(text, pack) {
    if (!pack.phrases || text.length < 8 || text.length > 180) return null;
    if (!/\b(a|an|the|to|for|of|with|your|and|or|in|on|from|before|after|per|until|into|over|by|when|if|not|no|all|this|that)\b/i.test(text)) {
      return null;
    }
    if (/[{}<>`$]|https?:|trace_|[a-f0-9]{8}-/i.test(text)) return null;
    const lower = text.toLowerCase();
    let index = 0;
    let output = "";
    while (index < text.length) {
      const current = text[index];
      if (/[\s]/.test(current)) {
        index += 1;
        continue;
      }
      if (/[,.;:!?，。！？、()[\]/+&~#·-]/.test(current)) {
        if (current === ",") output += "，";
        else if (current === "?") output += "？";
        else if (current === "!") output += "！";
        else if (current === "." && index === text.length - 1) output += "。";
        else if (current !== ".") output += current;
        index += 1;
        continue;
      }
      const number = text.slice(index).match(/^[0-9$][0-9,.:$%+-]*/);
      if (number) {
        output += number[0];
        index += number[0].length;
        continue;
      }
      const word = lower.slice(index).match(/^[a-z]+/);
      if (word && Object.prototype.hasOwnProperty.call(GLUE, word[0])) {
        const end = index + word[0].length;
        if (end >= text.length || /[^A-Za-z0-9]/.test(text[end])) {
          output += GLUE[word[0]];
          index = end;
          continue;
        }
      }
      let matched = null;
      for (let i = 0; i < pack.phrases.length; i += 1) {
        const phrase = pack.phrases[i];
        if (!lower.startsWith(phrase.lower, index)) continue;
        const end = index + phrase.lower.length;
        const boundary = end >= text.length || /[^A-Za-z0-9]/.test(text[end]);
        if (boundary) {
          matched = phrase;
          break;
        }
      }
      if (!matched) return null;
      output += matched.zh;
      index += matched.lower.length;
    }
    if (!output || /[A-Za-z]{3,}/.test(output)) return null;
    return output;
  }

  function translateCore(text, pack) {
    return lookupExact(pack, text) || applyRules(pack, text) || compose(pack, text) || segmentTranslate(text, pack);
  }

  function translateString(raw, pack, toZh) {
    const text = normalize(raw);
    if (!text) return null;
    if (!toZh) return pack.rev.get(text) || null;
    const direct = translateCore(text, pack);
    if (direct) return direct;
    const peeled = text.replace(/^(?:[✓✔☑•·]\s*)+/, "").trim();
    if (peeled && peeled !== text) {
      const mark = text.slice(0, text.length - peeled.length);
      const inner = translateCore(peeled, pack);
      if (inner) return mark + inner;
    }
    const gloss = text.match(/^(.*[\u3400-\u9fff].*?)\s*\([A-Za-z][^)]{0,48}\)$/);
    if (gloss) return gloss[1].trim();
    return null;
  }

  function isSkippable(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.isContentEditable) return true;
    try {
      return el.matches(SKIP) || !!el.closest(SKIP);
    } catch (err) {
      return false;
    }
  }

  function replaceText(node, next) {
    const raw = node.nodeValue;
    const lead = (raw.match(/^\s*/) || [""])[0];
    const tail = (raw.match(/\s*$/) || [""])[0];
    const merged = lead + next + tail;
    if (merged !== raw) node.nodeValue = merged;
  }

  function applyToTree(node, pack, toZh, stats) {
    if (!node || !pack) return stats || { text: 0, attr: 0 };
    const info = stats || { text: 0, attr: 0 };
    const root = node.nodeType === 1 || node.nodeType === 9 || node.nodeType === 11 ? node : null;
    if (!root) return info;
    const start = root.nodeType === 9 ? root.documentElement : root;
    if (!start) return info;
    walk(start, pack, toZh, info);
    return info;
  }

  function walk(el, pack, toZh, stats) {
    if (!el || el.nodeType !== 1) return;
    if (isSkippable(el)) return;
    if (el.shadowRoot) {
      for (const child of el.shadowRoot.childNodes) {
        if (child.nodeType === 1) walk(child, pack, toZh, stats);
      }
    }

    for (const attr of ATTRS) {
      if (!el.hasAttribute(attr)) continue;
      const current = el.getAttribute(attr);
      const memory = "data-zh-" + attr;
      const source = !toZh && el.hasAttribute(memory) ? el.getAttribute(memory) : current;
      const next = translateString(source, pack, toZh);
      if (toZh && next && next !== current) {
        if (!el.hasAttribute(memory)) el.setAttribute(memory, current);
        el.setAttribute(attr, next);
        stats.attr += 1;
      } else if (!toZh && el.hasAttribute(memory)) {
        el.setAttribute(attr, el.getAttribute(memory));
        el.removeAttribute(memory);
        stats.attr += 1;
      }
    }

    for (const child of el.childNodes) {
      if (child.nodeType === 1) walk(child, pack, toZh, stats);
      else if (child.nodeType === 3) translateText(el, child, pack, toZh, stats);
    }
  }

  const originalText = new WeakMap();

  function translateText(parent, node, pack, toZh, stats) {
    if (parent.closest && parent.closest("textarea, input, code, pre")) return;
    if (!toZh && originalText.has(node)) {
      node.nodeValue = originalText.get(node);
      originalText.delete(node);
      stats.text += 1;
      return;
    }
    if (!node.nodeValue || !normalize(node.nodeValue)) return;
    const current = node.nodeValue;
    const next = translateString(current, pack, toZh);
    if (!next || normalize(next) === normalize(current)) return;
    if (toZh) originalText.set(node, current);
    replaceText(node, next);
    stats.text += 1;
  }

  function collectMissing(rootNode, pack, bucket) {
    if (!rootNode || !rootNode.querySelectorAll) return;
    const selector = 'button, a, label, th, summary, [role="tab"], [role="menuitem"], [role="button"]';
    for (const el of rootNode.querySelectorAll(selector)) {
      if (isSkippable(el)) continue;
      const text = normalize(el.innerText || el.textContent || "");
      if (text.length < 2 || text.length > 48) continue;
      if (!/^[A-Za-z][A-Za-z0-9 &'.,:+/()?-]*$/.test(text)) continue;
      if (translateString(text, pack, true)) continue;
      bucket.add(text);
    }
  }

  function start(pack, options) {
    const opts = options || {};
    let enabled = opts.enabled !== false;
    let timer = 0;
    const missing = new Set();
    const doc = opts.document || document;

    function flush() {
      const target = doc.body || doc.documentElement;
      if (!target) return;
      applyToTree(target, pack, enabled);
      if (doc.title) {
        const next = translateString(doc.title, pack, enabled);
        if (next) doc.title = next;
      }
      if (enabled) collectMissing(target, pack, missing);
      if (opts.onStats) opts.onStats({ missing: missing.size });
    }

    function schedule() {
      if (timer) return;
      timer = setTimeout(function () {
        timer = 0;
        flush();
      }, 60);
    }

    function setEnabled(value) {
      enabled = !!value;
      flush();
      renderToggle();
      if (opts.onChange) opts.onChange(enabled);
    }

    function renderToggle() {
      let host = doc.getElementById("langsmith-zh-root");
      if (!host) {
        host = doc.createElement("div");
        host.id = "langsmith-zh-root";
        host.setAttribute("data-zh-skip", "1");
        (doc.body || doc.documentElement).appendChild(host);
        const button = doc.createElement("button");
        button.type = "button";
        button.id = "langsmith-zh-toggle";
        button.addEventListener("click", function () {
          const next = !enabled;
          setEnabled(next);
          if (opts.setEnabled) opts.setEnabled(next);
        });
        host.appendChild(button);
      }
      const button = host.querySelector("#langsmith-zh-toggle");
      button.textContent = enabled ? "中" : "EN";
      button.title = enabled ? "当前为中文，点击切回英文" : "当前为英文，点击切换为中文";
      button.setAttribute("aria-label", button.title);
    }

    const observer = new MutationObserver(schedule);
    function arm() {
      renderToggle();
      flush();
      const target = doc.documentElement || doc;
      observer.observe(target, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS.concat(["class"]),
      });
    }

    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", arm, { once: true });
    else arm();

    return {
      setEnabled: setEnabled,
      isEnabled: function () {
        return enabled;
      },
      flush: flush,
      missing: function () {
        return Array.from(missing).sort();
      },
      stop: function () {
        observer.disconnect();
      },
    };
  }

  return {
    normalize: normalize,
    compile: compile,
    translateString: translateString,
    applyToTree: applyToTree,
    collectMissing: collectMissing,
    start: start,
  };
});
