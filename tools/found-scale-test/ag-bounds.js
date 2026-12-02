#!/usr/bin/env node
/* Every Antigravity print stays inside the viewport while it is held,
   floating, shuffled, and hovered. Also checks the lightbox flip label
   and cursor: the hover "click to flip" stays, the plain hint does not,
   and a print with no back does not use the flip cursor.
   node ag-bounds.js
*/
"use strict";

var http = require("http");
var fs = require("fs");
var path = require("path");
var { spawn } = require("child_process");

var root = path.resolve(__dirname, "../..");
var jpeg = Buffer.from(
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhISEhIVFhUVFRUVFRUVFRUVFRUWFxUVFRUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lICUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAQABAAMBIgACEQEDEQH/xAAbAAABBQEBAAAAAAAAAAAAAAADAAIEBQYBB//EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8A/9k=",
  "base64"
);
var mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml"
};
var widths = [1440, 1280, 1024, 768, 414, 390, 375];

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

var WATCH = `(function (ms) {
  return new Promise(function (resolve) {
    var t0 = performance.now();
    var worst = 0;
    var worstId = null;
    var swMax = 0;
    var frames = 0;
    var seen = {};
    function step() {
      frames++;
      var vw = window.innerWidth;
      var sw = document.documentElement.scrollWidth;
      if (sw > swMax) swMax = sw;
      document.querySelectorAll(".fp-tile").forEach(function (t) {
        var r = t.getBoundingClientRect();
        var over = Math.max(r.right - vw, -r.left);
        if (over > worst) {
          worst = over;
          worstId = t.getAttribute("data-order");
        }
        if (over > 0.5) seen[t.getAttribute("data-order")] = Math.round(over * 10) / 10;
      });
      if (performance.now() - t0 < ms) requestAnimationFrame(step);
      else resolve({
        frames: frames,
        worst: Math.round(worst * 10) / 10,
        worstId: worstId,
        swMax: swMax,
        vw: window.innerWidth,
        n: document.querySelectorAll(".fp-tile").length,
        layout: (document.querySelector(".fp-grid") || {}).getAttribute ? document.querySelector(".fp-grid").getAttribute("data-fp-layout") : "",
        ids: Object.keys(seen).slice(0, 12)
      });
    }
    requestAnimationFrame(step);
  });
})`;

(async function () {
  await new Promise(function (resolve) { server.listen(8775, "127.0.0.1", resolve); });
  var port = 9413;
  var profile = "/tmp/fp-ag-bounds-" + process.pid;
  var chrome = spawn("google-chrome", [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--window-size=1440,900",
    "--remote-debugging-port=" + port,
    "--user-data-dir=" + profile,
    "about:blank"
  ], { stdio: "ignore" });
  function get(p) {
    return new Promise(function (resolve, reject) {
      http.get({ host: "127.0.0.1", port: port, path: p }, function (res) {
        var body = "";
        res.on("data", function (c) { body += c; });
        res.on("end", function () { resolve(body); });
      }).on("error", reject);
    });
  }
  var browser;
  for (var i = 0; i < 50; i++) {
    try { browser = JSON.parse(await get("/json/version")); break; } catch (e) { await sleep(100); }
  }
  if (!browser) throw new Error("chrome");
  var ws = new WebSocket(browser.webSocketDebuggerUrl);
  await new Promise(function (resolve, reject) {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  var seq = 0;
  var pending = new Map();
  function take(msg) {
    if (!msg.id || !pending.has(msg.id)) return false;
    var item = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) item.reject(new Error(JSON.stringify(msg.error)));
    else item.resolve(msg.result);
    return true;
  }
  ws.addEventListener("message", function (ev) {
    var msg = JSON.parse(ev.data);
    if (!msg.sessionId) take(msg);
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
  function call(method, params) { return send(method, params, session); }
  var errors = [];
  ws.addEventListener("message", function (ev) {
    var msg = JSON.parse(ev.data);
    if (msg.sessionId !== session) return;
    if (take(msg)) return;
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
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      errors.push(msg.params.args.map(function (a) { return a.value || a.description || ""; }).join(" "));
    }
  });
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");
  await call("Fetch.enable", { patterns: [{ urlPattern: "*cloudinary.com*", requestStage: "Request" }] });
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: "try{localStorage.removeItem('fpLayout');localStorage.removeItem('fpZoomCols');localStorage.removeItem('fpTablePosV2');}catch(e){}"
  });
  async function evalJs(expression) {
    var result = await call("Runtime.evaluate", { expression: expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  var fail = [];
  function check(name, report) {
    console.log(name, JSON.stringify(report));
    if (!report || report.n !== 622) fail.push(name + " tiles " + (report && report.n));
    if (!report || report.layout !== "antigravity") fail.push(name + " layout " + (report && report.layout));
    if (!report || Math.abs(report.vw - report.want) > 2) fail.push(name + " width " + (report && report.vw));
    if (!report || report.worst > 0.5) fail.push(name + " overflow " + (report && report.worst) + " id " + (report && report.worstId));
    if (!report || report.swMax > report.vw + 1) fail.push(name + " scrollWidth " + (report && report.swMax) + ">" + (report && report.vw));
    if (report && report.ids && report.ids.length) fail.push(name + " ids " + report.ids.join(","));
  }
  for (var w = 0; w < widths.length; w++) {
    var width = widths[w];
    var height = width >= 1024 ? 900 : 800;
    await call("Emulation.setDeviceMetricsOverride", {
      width: width,
      height: height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await call("Page.navigate", { url: "http://127.0.0.1:8775/found-photographs/?w=" + width + "&t=" + Date.now() });
    var opened = 0;
    for (var k = 0; k < 80; k++) {
      await sleep(100);
      opened = await evalJs("document.querySelector('.fp-grid') && !document.querySelector('.fp-grid').classList.contains('fp-hold') ? document.querySelectorAll('.fp-tile').length : 0");
      if (opened > 0) break;
    }
    if (!(opened > 0)) {
      fail.push(width + " did not open");
      continue;
    }
    await evalJs("if(document.querySelector('.fp-grid').getAttribute('data-fp-layout')!=='antigravity') document.querySelector('.fp-ag').click()");
    await sleep(60);
    var hold = await evalJs(WATCH + "(500)");
    hold.want = width;
    check(width + " hold", hold);
    var floated = await evalJs(WATCH + "(2000)");
    floated.want = width;
    check(width + " float", floated);
    var hover = await evalJs("(async function () {" +
      "var tiles=[].slice.call(document.querySelectorAll('.fp-tile'));" +
      "var pick=tiles[0]; tiles.forEach(function(t){var r=t.getBoundingClientRect(); var p=pick.getBoundingClientRect(); if(r.right>p.right) pick=t;});" +
      "var r=pick.getBoundingClientRect();" +
      "return {x:r.left+Math.min(r.width/2, 40), y:Math.min(Math.max(r.top+20, 8), innerHeight-8), id:pick.getAttribute('data-order')};" +
      "})()");
    if (hover && hover.y > 0 && hover.y < height) {
      await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.max(1, hover.x), y: hover.y });
    }
    var hovered = await evalJs(WATCH + "(400)");
    hovered.want = width;
    check(width + " hover", hovered);
    await evalJs("document.querySelector('.fp-shuffle').click()");
    var shuffled = await evalJs(WATCH + "(1400)");
    shuffled.want = width;
    check(width + " shuffle", shuffled);
    if (width === 1440 || width === 390) {
      await evalJs("document.querySelector('.fp-laybtn[data-fp-lay=row]').click()");
      await sleep(300);
      var flip = await evalJs("(function(){" +
        "var row=document.querySelector('.fp-grid[data-fp-layout=row] .fp-tile')||document.querySelector('.fp-tile');" +
        "var gridCursor=row?getComputedStyle(row).cursor:'';" +
        "var tiles=[].slice.call(document.querySelectorAll('.fp-tile'));" +
        "var withBack=tiles.filter(function(t){return (t.getAttribute('data-back')||'').trim();})[0];" +
        "if(withBack) withBack.click();" +
        "var lb=document.getElementById('fp-lb');" +
        "var img=lb&&lb.querySelector('img');" +
        "var cue=lb&&lb.querySelector('.fp-flip-cue');" +
        "var hint=lb&&lb.querySelector('.fp-hint');" +
        "var font=getComputedStyle(document.body).fontFamily;" +
        "var count=(document.querySelector('.fp-count')||{}).textContent||'';" +
        "return {gridCursor:gridCursor, cursor:img?getComputedStyle(img).cursor:'', cue:cue?cue.textContent:'', hint:hint&&hint.classList.contains('fp-hint-on')?hint.textContent:'', font:font, count:count, open:!!lb};" +
        "})()");
      console.log(width + " flip", JSON.stringify(flip));
      if (!flip || !flip.open) fail.push(width + " lightbox closed");
      if (!flip || flip.cue !== "click to flip") fail.push(width + " cue " + (flip && flip.cue));
      if (flip && (flip.hint === "click to flip" || flip.hint === "front" || flip.hint === "back")) fail.push(width + " plain hint " + flip.hint);
      if (!flip || flip.cursor !== "pointer") fail.push(width + " flip cursor " + (flip && flip.cursor));
      if (!flip || flip.gridCursor !== "pointer") fail.push(width + " grid cursor " + (flip && flip.gridCursor));
      if (!flip || flip.font.indexOf("Courier") < 0) fail.push(width + " font " + (flip && flip.font));
      if (!flip || flip.count.indexOf("622") < 0) fail.push(width + " count " + (flip && flip.count));
      await evalJs("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
      await sleep(400);
      var closed = await evalJs("!document.getElementById('fp-lb')");
      if (!closed) fail.push(width + " escape did not close");
      await evalJs("document.querySelector('.fp-laybtn[data-fp-lay=table]').click()");
      await sleep(500);
      var plain = await evalJs("(function(){" +
        "var tiles=[].slice.call(document.querySelectorAll('.fp-tile'));" +
        "var hit=tiles.filter(function(t){return !(t.getAttribute('data-back')||'').trim();})[0];" +
        "if(!hit) return {missing:true};" +
        "hit.click();" +
        "var lb=document.getElementById('fp-lb');" +
        "var img=lb&&lb.querySelector('img');" +
        "var cue=lb&&lb.querySelector('.fp-flip-cue');" +
        "var hint=lb&&lb.querySelector('.fp-hint');" +
        "return {cursor:img?getComputedStyle(img).cursor:'', cue:cue?cue.textContent:'', hint:hint&&hint.classList.contains('fp-hint-on')?hint.textContent:'', open:!!lb};" +
        "})()");
      console.log(width + " plain", JSON.stringify(plain));
      if (!plain || !plain.open) fail.push(width + " plain lightbox");
      if (plain && plain.cue) fail.push(width + " plain cue " + plain.cue);
      if (!plain || plain.hint !== "esc to close") fail.push(width + " esc hint " + (plain && plain.hint));
      if (!plain || plain.cursor !== "default") fail.push(width + " plain cursor " + (plain && plain.cursor));
      await evalJs("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
      await sleep(200);
    }
  }
  if (errors.length) fail.push("console " + errors.slice(0, 4).join(" | "));
  try { ws.close(); } catch (e) {}
  try { chrome.kill(); } catch (e) {}
  server.close();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  if (fail.length) {
    console.error("FAIL " + fail.join("; "));
    process.exit(1);
  }
  console.log("PASS ag-bounds");
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
