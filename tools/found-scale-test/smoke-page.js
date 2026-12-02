#!/usr/bin/env node
"use strict";

var http = require("http");
var { spawn } = require("child_process");
var fs = require("fs");

var port = 9344;
var profile = "/tmp/fp-smoke-" + process.pid;
var chrome = spawn("google-chrome", [
  "--headless=new",
  "--disable-gpu",
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--window-size=1440,900",
  "--remote-debugging-port=" + port,
  "--user-data-dir=" + profile,
  "http://127.0.0.1:8765/found-photographs/?smoke=1"
], { stdio: "ignore" });

function get(path) {
  return new Promise(function (resolve, reject) {
    http.get({ host: "127.0.0.1", port: port, path: path }, function (res) {
      var body = "";
      res.on("data", function (c) { body += c; });
      res.on("end", function () { resolve(body); });
    }).on("error", reject);
  });
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

(async function () {
  var list = "";
  for (var i = 0; i < 50; i++) {
    try {
      list = await get("/json/list");
      if (list.indexOf("webSocketDebuggerUrl") >= 0) break;
    } catch (e) {}
    await sleep(100);
  }
  var page = JSON.parse(list).filter(function (p) { return p.type === "page"; })[0];
  var ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(function (resolve, reject) {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  var seq = 0;
  var pending = new Map();
  var errors = [];
  ws.addEventListener("message", function (ev) {
    var msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      var p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
      else p.resolve(msg.result);
    }
    if (msg.method === "Runtime.exceptionThrown") {
      errors.push(msg.params.exceptionDetails.exception && msg.params.exceptionDetails.exception.description || msg.params.exceptionDetails.text);
    }
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      errors.push(msg.params.args.map(function (a) { return a.value || a.description; }).join(" "));
    }
  });
  function send(method, params) {
    var id = ++seq;
    return new Promise(function (resolve, reject) {
      pending.set(id, { resolve: resolve, reject: reject });
      ws.send(JSON.stringify({ id: id, method: method, params: params || {} }));
    });
  }
  await send("Runtime.enable");
  await sleep(4000);
  async function evalJs(expression) {
    var result = await send("Runtime.evaluate", { expression: expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  var report = {};
  report.open = await evalJs('({hold:document.querySelector(".fp-grid").classList.contains("fp-hold"),tiles:document.querySelectorAll(".fp-tile").length,count:document.querySelector(".fp-count").textContent,tags:document.querySelectorAll(".fp-tag").length})');
  report.scrolled = await evalJs('window.scrollTo(0, 9000); new Promise(function (r) { setTimeout(function () { var g = document.querySelector(".fp-grid"); r({tiles:document.querySelectorAll(".fp-tile").length, padTop:g.style.paddingTop, y:window.pageYOffset}); }, 250); })');
  report.filter = await evalJs('document.querySelector(".fp-tag[data-fp-filter]").click(); new Promise(function (r) { setTimeout(function () { r({count:document.querySelector(".fp-count").textContent, tiles:document.querySelectorAll(".fp-tile").length, on:document.querySelector(".fp-tag.active") && document.querySelector(".fp-tag.active").textContent}); }, 500); })');
  report.clear = await evalJs('document.querySelector(".fp-tag[data-fp-clear]").click(); new Promise(function (r) { setTimeout(function () { r(document.querySelector(".fp-count").textContent); }, 300); })');
  report.table = await evalJs('document.querySelector(".fp-laybtn[data-fp-lay=table]").click(); new Promise(function (r) { setTimeout(function () { var t = document.querySelector(".fp-tile"); r({layout:document.querySelector(".fp-grid").getAttribute("data-fp-layout"), tiles:document.querySelectorAll(".fp-tile").length, nx:t && t.style.getPropertyValue("--fp-nx"), count:document.querySelector(".fp-count").textContent}); }, 800); })');
  report.ag = await evalJs('document.querySelector(".fp-ag").click(); new Promise(function (r) { setTimeout(function () { r({layout:document.querySelector(".fp-grid").getAttribute("data-fp-layout"), tiles:document.querySelectorAll(".fp-tile").length}); }, 800); })');
  report.row = await evalJs('document.querySelector(".fp-laybtn[data-fp-lay=row]").click(); new Promise(function (r) { setTimeout(function () { r({layout:document.querySelector(".fp-grid").getAttribute("data-fp-layout"), tiles:document.querySelectorAll(".fp-tile").length, pad:document.querySelector(".fp-grid").style.paddingBottom}); }, 600); })');
  report.shuffle = await evalJs('var t0 = performance.now(); document.querySelector(".fp-shuffle").click(); ({ms: Math.round(performance.now()-t0), tiles:document.querySelectorAll(".fp-tile").length})');
  report.sv = await evalJs('var tiles = document.querySelectorAll(".fp-tile"); var hit = null; tiles = null; ({note:"dom-only"})');
  report.errors = errors;
  console.log(JSON.stringify(report, null, 2));
  ws.close();
  chrome.kill();
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 40 }); } catch (e) {}
  if (errors.length) process.exit(1);
})().catch(function (err) {
  console.error(err);
  try { chrome.kill(); } catch (e) {}
  process.exit(1);
});
