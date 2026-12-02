#!/usr/bin/env node
/* Acceptance measurements for the Found Photographs window.
   node measure.js 622
   node measure.js 19904
   node measure.js shots
*/
"use strict";

var http = require("http");
var fs = require("fs");
var path = require("path");
var { spawn } = require("child_process");

var root = path.resolve(__dirname, "../..");
var mode = process.argv[2] || "622";
var shots = mode === "shots";
var count = shots ? 622 : parseInt(mode, 10);
var realIndex = JSON.parse(fs.readFileSync(path.join(root, "found-photographs/data/index.v1.json"), "utf8"));

function scaleIndex(index, times) {
  if (times <= 1) return index;
  var out = JSON.parse(JSON.stringify(index));
  out.key = [];
  out.bk = [];
  out.ar = [];
  out.tg = [];
  out.sv = {};
  var copy;
  var i;
  for (copy = 0; copy < times; copy++) {
    var suffix = copy === 0 ? "" : ("~" + copy);
    for (i = 0; i < index.n; i++) {
      out.key.push(index.key[i] + suffix);
      out.bk.push(index.bk[i] ? index.bk[i] + suffix : "");
      out.ar.push(index.ar[i]);
      out.tg.push(index.tg[i]);
    }
  }
  out.n = out.key.length;
  out.sv = index.sv || {};
  return out;
}

var times = Math.max(1, Math.round(count / realIndex.n));
var index = scaleIndex(realIndex, times);
var indexBody = Buffer.from(JSON.stringify(index));
var jpeg = Buffer.alloc(8192, 0);
Buffer.from(
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhISEhIVFhUVFRUVFRUVFRUVFRUWFxUVFRUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lICUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAQABAAMBIgACEQEDEQH/xAAbAAABBQEBAAAAAAAAAAAAAAADAAIEBQYBB//EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8A/9k=",
  "base64"
).copy(jpeg);

var mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml"
};

var server = http.createServer(function (req, res) {
  var url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/found-photographs/data/index.v1.json") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(indexBody);
    return;
  }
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
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  });
});

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

var BOOT = `
try { localStorage.removeItem("fpLayout"); localStorage.removeItem("fpZoomCols"); localStorage.removeItem("fpTablePosV2"); } catch (e) {}
window.__fpLong = 0;
try {
  new PerformanceObserver(function (list) {
    list.getEntries().forEach(function (entry) { window.__fpLong += entry.duration; });
  }).observe({ type: "longtask", buffered: true });
} catch (e) {}
window.__fpOpen = 0;
var watch = setInterval(function () {
  var g = document.querySelector(".fp-grid");
  if (g && !g.classList.contains("fp-hold")) {
    window.__fpOpen = performance.now();
    clearInterval(watch);
  }
}, 16);
`;

(async function () {
  await new Promise(function (resolve) { server.listen(8771, "127.0.0.1", resolve); });
  var port = 9400 + Math.floor(Math.random() * 500);
  var profile = "/tmp/fp-measure-" + process.pid + "-" + count;
  var chrome = spawn("google-chrome", [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-precise-memory-info",
    "--window-size=1440,900",
    "--remote-debugging-port=" + port,
    "--user-data-dir=" + profile,
    "about:blank"
  ], { stdio: "ignore" });
  var browser = await new Promise(function (resolve, reject) {
    var tries = 0;
    (function poll() {
      http.get({ host: "127.0.0.1", port: port, path: "/json/version" }, function (res) {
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
  var paused = [];
  ws.addEventListener("message", function (ev) {
    var msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      var item = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) item.reject(new Error(JSON.stringify(msg.error)));
      else item.resolve(msg.result);
      return;
    }
    if (msg.method === "Target.attachedToTarget") {
      paused.push(msg);
    }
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
  var imageBytes = 0;
  var imageCount = 0;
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
        imageCount++;
        imageBytes += jpeg.length;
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
  await call("Network.enable");
  await call("Network.setCacheDisabled", { cacheDisabled: true });
  if (!shots) await call("Fetch.enable", { patterns: [{ urlPattern: "*cloudinary.com*", requestStage: "Request" }] });
  await call("Page.addScriptToEvaluateOnNewDocument", { source: BOOT });
  await call("Page.navigate", { url: "http://127.0.0.1:8771/found-photographs/" });
  var opened = null;
  var firstImages = 0;
  var firstImageBytes = 0;
  for (var i = 0; i < 80; i++) {
    await sleep(100);
    try {
      var probe = await call("Runtime.evaluate", { expression: "window.__fpOpen || 0", returnByValue: true });
      if (probe.result && probe.result.value > 0) {
        opened = probe.result.value;
        firstImages = imageCount;
        firstImageBytes = imageBytes;
        break;
      }
    } catch (e) {}
  }
  var snap = await call("Runtime.evaluate", {
    expression: "JSON.stringify({tiles:document.querySelectorAll('.fp-tile').length,cols:(document.querySelector('.fp-grid')||{}).getAttribute&&document.querySelector('.fp-grid').getAttribute('data-columns'),layout:(document.querySelector('.fp-grid')||{}).getAttribute&&document.querySelector('.fp-grid').getAttribute('data-fp-layout'),vh:window.innerHeight,vw:window.innerWidth,pad:document.querySelector('.fp-grid')&&document.querySelector('.fp-grid').style.paddingBottom,tw:document.querySelector('.fp-grid')&&document.querySelector('.fp-grid').style.getPropertyValue('--fp-tile-w'),count:(document.querySelector('.fp-count')||{}).textContent})",
    returnByValue: true
  });
  console.error("SNAP", snap.result && snap.result.value);
  await sleep(400);
  if (!opened) {
    try {
      var dbg = await call("Runtime.evaluate", { expression: "location.href + ' | ' + document.body.innerText.slice(0,300)", returnByValue: true });
      console.error("page did not open", dbg.result && dbg.result.value, errors);
    } catch (e) { console.error("debug failed", e); }
  }
  async function val(expression) {
    var result = await call("Runtime.evaluate", { expression: expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + " " + (result.exceptionDetails.exception && result.exceptionDetails.exception.description));
    return result.result.value;
  }
  if (shots) {
    fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
    async function shot(name) {
      var pic = await call("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync("/opt/cursor/artifacts/" + name, Buffer.from(pic.data, "base64"));
    }
    await sleep(2500);
    await shot("found-row-6.png");
    await val('var s=document.querySelector(".fp-zslider"); s.value="20"; s.dispatchEvent(new Event("input",{bubbles:true})); s.dispatchEvent(new Event("change",{bubbles:true})); new Promise(function(r){setTimeout(r,700)})');
    await shot("found-row-20.png");
    await val('document.querySelector(".fp-laybtn[data-fp-lay=table]").click(); new Promise(function(r){setTimeout(r,900)})');
    await shot("found-table.png");
    await val('document.querySelector(".fp-ag").click(); new Promise(function(r){setTimeout(r,900)})');
    await shot("found-antigravity.png");
    console.log(JSON.stringify({ shots: true, errors: errors }, null, 2));
  } else {
    var stats = await val(`(async function () {
      var g = document.querySelector(".fp-grid");
      var dom = document.getElementsByTagName("*").length;
      var longTask = window.__fpLong || 0;
      var open = window.__fpOpen || 0;
      var count = document.querySelector(".fp-count").textContent;
      var tiles = document.querySelectorAll(".fp-tile").length;
      var srcs = 0;
      document.querySelectorAll(".fp-tile img").forEach(function (img) { if (img.getAttribute("src")) srcs++; });
      var t0 = performance.now();
      var frames = 0;
      await new Promise(function (resolve) {
        function step() {
          frames++;
          window.scrollBy(0, 40);
          if (performance.now() - t0 < 3000) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });
      var scrollFps = frames / 3;
      window.scrollTo(0, 0);
      var shuffleT = performance.now();
      document.querySelector(".fp-shuffle").click();
      var shuffleMs = performance.now() - shuffleT;
      var agT = performance.now();
      document.querySelector(".fp-ag").click();
      var agMs = performance.now() - agT;
      var agTiles = document.querySelectorAll(".fp-tile").length;
      var agLayout = document.querySelector(".fp-grid").getAttribute("data-fp-layout");
      var agFrames = 0;
      await new Promise(function (resolve) {
        var start = performance.now();
        function step() {
          agFrames++;
          if (performance.now() - start < 3000) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });
      var tags = document.querySelectorAll(".fp-tag[data-fp-filter]");
      var filterMs = null;
      if (tags.length >= 2) {
        tags[0].click();
        await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
        var f0 = performance.now();
        tags[1].click();
        await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
        filterMs = performance.now() - f0;
      }
      return {
        openMs: Math.round(open),
        dom: dom,
        longTaskMs: Math.round(longTask),
        tiles: tiles,
        firstSrc: srcs,
        count: count,
        scrollFps: Math.round(scrollFps * 10) / 10,
        shuffleMs: Math.round(shuffleMs * 10) / 10,
        agMs: Math.round(agMs),
        agTiles: agTiles,
        agLayout: agLayout,
        agFps: Math.round((agFrames / 3) * 10) / 10,
        filterMs: filterMs == null ? null : Math.round(filterMs),
        heap: performance.memory ? performance.memory.usedJSHeapSize : null,
        layout: g.getAttribute("data-fp-layout")
      };
    })()`);
    stats.imagesStubbed = firstImages;
    stats.imageBytes = firstImageBytes;
    stats.errors = errors;
    stats.n = index.n;
    console.log(JSON.stringify(stats, null, 2));
    var fail = [];
    if (!(stats.openMs > 0 && stats.openMs <= 1500)) fail.push("open " + stats.openMs);
    if (index.n >= 19000) {
      if (stats.dom > 3000) fail.push("dom " + stats.dom);
      if (stats.longTaskMs > 600) fail.push("long " + stats.longTaskMs);
      if (stats.scrollFps < 50) fail.push("scroll " + stats.scrollFps);
      if (stats.shuffleMs > 150) fail.push("shuffle " + stats.shuffleMs);
      if (stats.agFps < 30) fail.push("ag " + stats.agFps);
      if (!(stats.filterMs != null && stats.filterMs <= 200)) fail.push("filter " + stats.filterMs);
    }
    if (index.n === 622) {
      if (stats.firstSrc > 24) fail.push("images " + stats.firstSrc);
      if (firstImageBytes > 400 * 1024) fail.push("image bytes " + firstImageBytes);
    }
    if (errors.length) fail.push("errors");
    if (fail.length) {
      console.error("FAIL " + fail.join("; "));
      process.exitCode = 1;
    } else {
      console.log("PASS n=" + index.n);
    }
  }
  try { ws.close(); } catch (e) {}
  try { chrome.kill(); } catch (e) {}
  server.close();
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 40 }); } catch (e) {}
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
