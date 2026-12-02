#!/usr/bin/env node
/* Regression: selecting a tag and clearing it must not leave an empty
   band in the row grid, and every tile in the viewport must have a
   loaded image.
   node tag-gap.js
*/
"use strict";

var http = require("http");
var fs = require("fs");
var path = require("path");
var { spawn } = require("child_process");

var root = path.resolve(__dirname, "../..");
var jpeg = Buffer.from(
  "/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgGBgcGBwgICAgICAkJCQoKCgkJCQkKCgoKCgoMDAwKCgoKCgoKDAwMDA0ODQ0NDA0ODg8PDxISEREVFRUZGR//xABKAAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAAAEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgACAAIAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AAA//2Q==",
  "base64"
);

var mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml"
};

var server = http.createServer(function (req, res) {
  var url = decodeURIComponent(req.url.split("?")[0]);
  var rel = url.replace(/^\/+/, "");
  if (rel.endsWith("/")) rel += "index.html";
  var file = path.resolve(root, rel);
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(file, function (err, body) {
    if (err) {
      res.writeHead(404);
      res.end("missing");
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(body);
  });
});

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

var AUDIT = `(function () {
  var g = document.querySelector(".fp-grid");
  var vh = window.innerHeight;
  var vw = window.innerWidth;
  var tiles = g ? Array.prototype.slice.call(g.querySelectorAll(".fp-tile")) : [];
  var cover = [];
  var inView = 0;
  var unloaded = 0;
  var scaled = 0;
  tiles.forEach(function (t) {
    var r = t.getBoundingClientRect();
    var cs = getComputedStyle(t);
    var scale = parseFloat(cs.scale);
    if (!(scale > 0)) scale = 1;
    if (t.offsetHeight > 20 && r.height < 2 && r.top > -40 && r.top < vh + 40 && r.left > -40 && r.left < vw + 40) scaled++;
    if (!(r.height > 8) || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) return;
    if (cs.position === "fixed") return;
    inView++;
    cover.push({ top: r.top, bottom: r.bottom });
    var img = t.querySelector("img");
    if (!img || !img.getAttribute("src") || !(img.naturalWidth > 0) || cs.opacity === "0") unloaded++;
  });
  var grid = g ? g.getBoundingClientRect() : { top: 0, bottom: 0 };
  var gaps = [];
  var run = null;
  var y0 = Math.max(0, grid.top + 2);
  var y1 = Math.min(vh, grid.bottom - 2);
  var y;
  for (y = y0; y < y1; y += 4) {
    var hit = false;
    var i;
    for (i = 0; i < cover.length; i++) {
      if (cover[i].top <= y && cover[i].bottom > y) { hit = true; break; }
    }
    if (!hit) {
      if (!run) run = { y0: y, y1: y };
      run.y1 = y + 4;
    } else if (run) {
      if (run.y1 - run.y0 >= 40) gaps.push(run);
      run = null;
    }
  }
  if (run && run.y1 - run.y0 >= 40) gaps.push(run);
  return {
    count: (document.querySelector(".fp-count") || {}).textContent || "",
    filter: document.documentElement.getAttribute("data-fp-filter") || "",
    scroll: Math.round(window.scrollY),
    inView: inView,
    unloaded: unloaded,
    scaled: scaled,
    gaps: gaps,
    errors: window.__fpErr || []
  };
})()`;

(async function () {
  var port = 8776;
  await new Promise(function (resolve) { server.listen(port, "127.0.0.1", resolve); });
  var dbg = 9455;
  var profile = "/tmp/fp-tag-gap-" + process.pid;
  var chrome = spawn("google-chrome", [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--window-size=1440,900",
    "--remote-debugging-port=" + dbg,
    "--user-data-dir=" + profile,
    "about:blank"
  ], { stdio: "ignore" });
  var browser = await new Promise(function (resolve, reject) {
    var tries = 0;
    (function poll() {
      http.get({ host: "127.0.0.1", port: dbg, path: "/json/version" }, function (res) {
        var body = "";
        res.on("data", function (c) { body += c; });
        res.on("end", function () { resolve(JSON.parse(body)); });
      }).on("error", function () {
        if (++tries > 50) reject(new Error("chrome"));
        else setTimeout(poll, 100);
      });
    })();
  });
  var ws = new WebSocket(browser.webSocketDebuggerUrl);
  await new Promise(function (resolve, reject) {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  var seq = 0;
  var pending = new Map();
  ws.addEventListener("message", function (ev) {
    var msg = JSON.parse(ev.data);
    if (!msg.id || !pending.has(msg.id)) return;
    var item = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) item.reject(new Error(JSON.stringify(msg.error)));
    else item.resolve(msg.result);
  });
  function send(method, params, sessionId) {
    var id = ++seq;
    return new Promise(function (resolve, reject) {
      pending.set(id, { resolve: resolve, reject: reject });
      var payload = { id: id, method: method, params: params || {} };
      if (sessionId) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
    });
  }
  var target = await send("Target.createTarget", { url: "about:blank" });
  var attached = await send("Target.attachToTarget", { targetId: target.targetId, flatten: true });
  var session = attached.sessionId;
  var errors = [];
  ws.addEventListener("message", function (ev) {
    var msg = JSON.parse(ev.data);
    if (msg.sessionId !== session) return;
    if (msg.id && pending.has(msg.id)) {
      var item = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) item.reject(new Error(JSON.stringify(msg.error)));
      else item.resolve(msg.result);
    }
    if (msg.method === "Fetch.requestPaused") {
      var params = msg.params;
      if (params.request.url.indexOf("cloudinary.com") >= 0) {
        send("Fetch.fulfillRequest", {
          requestId: params.requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "image/jpeg" }],
          body: jpeg.toString("base64")
        }, session).catch(function () {});
      } else {
        send("Fetch.continueRequest", { requestId: params.requestId }, session).catch(function () {});
      }
    }
    if (msg.method === "Runtime.exceptionThrown") {
      var detail = msg.params.exceptionDetails;
      errors.push((detail.exception && detail.exception.description) || detail.text);
    }
  });
  function call(method, params) { return send(method, params, session); }
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Fetch.enable", { patterns: [{ urlPattern: "*cloudinary.com*", requestStage: "Request" }] });
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: "window.__fpErr=[];window.addEventListener('error',function(e){window.__fpErr.push(String(e.message));});"
  });
  async function val(expression) {
    var result = await call("Runtime.evaluate", { expression: expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async function setSize(w, h) {
    await call("Emulation.setDeviceMetricsOverride", {
      width: w, height: h, deviceScaleFactor: 1, mobile: w < 700
    });
  }
  async function open() {
    await call("Page.navigate", { url: "http://127.0.0.1:" + port + "/found-photographs/" });
    for (var i = 0; i < 80; i++) {
      var ready = await val("(function(){var g=document.querySelector('.fp-grid');return !!(g&&!g.classList.contains('fp-hold')&&document.querySelectorAll('.fp-tag[data-fp-filter]').length>5);})()");
      if (ready) return;
      await sleep(100);
    }
    throw new Error("page did not open");
  }
  async function clickTag(name) {
    var result = await val(`(function(){
      var btn = Array.prototype.find.call(document.querySelectorAll(".fp-tag[data-fp-filter]"), function (el) {
        return el.getAttribute("data-fp-filter") === ${JSON.stringify(name)} && !el.hidden;
      });
      if (!btn) return "missing";
      btn.click();
      return "ok";
    })()`);
    if (result !== "ok") throw new Error("tag " + name + " " + result);
  }
  async function clickClear() {
    var result = await val(`(function(){
      var btn = document.querySelector(".fp-tag[data-fp-clear]");
      if (!btn || btn.hidden) return "missing";
      btn.click();
      return "ok";
    })()`);
    if (result !== "ok") throw new Error("clear " + result);
  }
  function judge(label, audit, minView) {
    var fail = [];
    if (audit.filter) fail.push("still filtered");
    if (audit.count !== "622 of 622") fail.push("count " + audit.count);
    if (audit.inView < minView) fail.push("inView " + audit.inView);
    if (audit.unloaded) fail.push("unloaded " + audit.unloaded);
    if (audit.scaled) fail.push("scaled0 " + audit.scaled);
    if (audit.gaps.length) fail.push("gaps " + JSON.stringify(audit.gaps));
    if (audit.errors && audit.errors.length) fail.push("errors");
    if (errors.length) fail.push("console");
    return { label: label, ok: !fail.length, fail: fail, audit: audit };
  }

  var reports = [];
  async function settle() {
    await sleep(900);
    return JSON.parse(await val("JSON.stringify(" + AUDIT + ")"));
  }

  await setSize(1440, 900);
  await open();
  await val("document.documentElement.classList.add('fp-tags-open')");
  await sleep(200);
  await clickTag("tree");
  await sleep(500);
  await clickTag("tree");
  reports.push(judge("1440-top-deselect", await settle(), 6));

  await clickTag("tree");
  await sleep(400);
  await clickTag("house");
  await sleep(400);
  await clickClear();
  reports.push(judge("1440-top-clear", await settle(), 6));

  await val("window.scrollTo(0, 8000)");
  await sleep(400);
  await clickTag("tree");
  await sleep(500);
  await clickTag("tree");
  reports.push(judge("1440-scrolled-deselect", await settle(), 6));

  await setSize(390, 844);
  await open();
  await val("document.documentElement.classList.add('fp-tags-open')");
  await sleep(200);
  await clickTag("tree");
  await sleep(500);
  await clickTag("tree");
  reports.push(judge("390-top-deselect", await settle(), 3));

  await val("window.scrollTo(0, 5000)");
  await sleep(400);
  await clickTag("tree");
  await sleep(500);
  await clickTag("tree");
  reports.push(judge("390-scrolled-deselect", await settle(), 3));

  console.log(JSON.stringify(reports, null, 2));
  var bad = reports.filter(function (r) { return !r.ok; });
  try { ws.close(); } catch (e) {}
  try { chrome.kill(); } catch (e) {}
  server.close();
  if (bad.length || errors.length) {
    console.error("FAIL " + bad.map(function (r) { return r.label + " " + r.fail.join(","); }).join(" | "));
    if (errors.length) console.error(errors.slice(0, 5));
    process.exitCode = 1;
  } else {
    console.log("PASS tag-gap");
  }
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
