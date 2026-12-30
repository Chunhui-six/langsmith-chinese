import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { compile, translateString, normalize } = require("../extension/engine.js");
const dictionary = JSON.parse(
  readFileSync(new URL("../extension/locales/zh-CN.json", import.meta.url), "utf8")
);
const pack = compile(dictionary.strings, dictionary.rules, dictionary.verbs);

test("normalizes whitespace before matching", () => {
  assert.equal(normalize("  Log   in \n"), "Log in");
  assert.equal(translateString("  Log   in ", pack, true), "登录");
});

test("translates exact labels and leaves user content", () => {
  assert.equal(translateString("Annotation Queues", pack, true), "标注队列");
  assert.equal(translateString("Create workspace", pack, true), "创建工作区");
  assert.equal(
    translateString("customer said the model failed on invoice 1042", pack, true),
    null
  );
});

test("applies whole-string time rules only", () => {
  assert.equal(translateString("Last 7 days", pack, true), "最近 7 天");
  assert.equal(translateString("3 hours ago", pack, true), "3 小时前");
  assert.equal(translateString("Page 2 of 9", pack, true), "第 2 页，共 9 页");
  assert.equal(translateString("seen Last 7 days inside a note", pack, true), null);
});

test("composes a known verb with a known noun", () => {
  assert.equal(translateString("Delete API Key", pack, true), "删除 API 密钥");
});

test("switches a translated label back to English", () => {
  assert.equal(translateString("退出登录", pack, false), "Log out");
});

test("translates the product pages shown in the app", () => {
  assert.equal(translateString("Overview", pack, true), "概览");
  assert.equal(translateString("ENGINE", pack, true), "引擎");
  assert.equal(translateString("INSIGHTS", pack, true), "洞察");
  assert.equal(
    translateString("Catch recurring failures before your users do", pack, true),
    "在用户发现之前抓住反复出现的故障"
  );
  assert.equal(translateString("✓ Automatically detects repeated failures", pack, true), "✓ 自动发现重复出现的故障");
  assert.equal(translateString("工作台 (Studio)", pack, true), "工作台");
  assert.equal(translateString("ENGINE SCANNING 12,300 TRACES", pack, true), "引擎正在扫描 12,300 条追踪");
  assert.equal(translateString("PR #482 ready for review", pack, true), "拉取请求 #482 待审阅");
  assert.equal(translateString("$39/seat/mo", pack, true), "$39/席位/月");
  assert.equal(translateString("Unlock Insights", pack, true), "解锁洞察");
  assert.equal(translateString("customer said the model failed on invoice 1042", pack, true), null);
});

test("covers a button sentence made of known words and leaves names alone", () => {
  assert.equal(translateString("View all projects", pack, true), "查看全部项目");
  assert.equal(translateString("Test Project", pack, true), null);
});

test("does not translate bare JSON tokens", () => {
  for (const token of ["true", "false", "null", "undefined", "string", "of", "is"]) {
    assert.equal(translateString(token, pack, true), null);
  }
});
