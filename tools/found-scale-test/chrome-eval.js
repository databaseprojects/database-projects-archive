#!/usr/bin/env node
/* Headless Chrome eval. Usage: node chrome-eval.js <url> <expression> [waitMs] */
"use strict";

var http = require("http");
var { spawn } = require("child_process");
var fs = require("fs");

var url = process.argv[2];
var expr = process.argv[3];
var waitMs = +(process.argv[4] || 8000);
var port = 9333;
var profile = "/tmp/fp-chrome-" + process.pid;

function get(path) {
  return new Promise(function (resolve, reject) {
    var req = http.get({ host: "127.0.0.1", port: port, path: path }, function (res) {
      var body = "";
      res.on("data", function (c) { body += c; });
      res.on("end", function () { resolve(body); });
    });
    req.on("error", reject);
  });
}

function sleep(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

var chrome = spawn("google-chrome", [
  "--headless=new",
  "--disable-gpu",
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--remote-debugging-port=" + port,
  "--user-data-dir=" + profile,
  url
], { stdio: "ignore" });

(async function () {
  var list = "";
  for (var i = 0; i < 50; i++) {
    try {
      list = await get("/json/list");
      if (list.indexOf("webSocketDebuggerUrl") >= 0) break;
    } catch (e) {}
    await sleep(100);
  }
  var pages = JSON.parse(list).filter(function (p) { return p.type === "page"; });
  if (!pages.length) throw new Error("no page");
  await sleep(waitMs);
  list = await get("/json/list");
  pages = JSON.parse(list).filter(function (p) { return p.type === "page"; });
  var ws = new WebSocket(pages[0].webSocketDebuggerUrl);
  await new Promise(function (resolve, reject) {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  var result = await new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { reject(new Error("eval timeout")); }, 10000);
    ws.addEventListener("message", function (ev) {
      var msg = JSON.parse(ev.data);
      if (msg.id !== 1) return;
      clearTimeout(timer);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    });
    ws.send(JSON.stringify({
      id: 1,
      method: "Runtime.evaluate",
      params: { expression: expr, returnByValue: true }
    }));
  });
  console.log(JSON.stringify(result.result && result.result.value, null, 2));
  ws.close();
  chrome.kill();
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 }); } catch (e) {}
})().catch(function (err) {
  console.error(err);
  try { chrome.kill(); } catch (e) {}
  process.exit(1);
});
