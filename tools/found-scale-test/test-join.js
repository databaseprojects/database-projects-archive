#!/usr/bin/env node
/* Step 1 acceptance: the tag join stays equivalent and finishes under 100 ms at 622. */
"use strict";

var fs = require("fs");
var path = require("path");

var root = path.resolve(__dirname, "../..");
var foundSrc = fs.readFileSync(path.join(root, "js/found.js"), "utf8");
var tags = JSON.parse(fs.readFileSync(path.join(root, "found-photographs/photo-tags.json"), "utf8"));

function extractFunction(src, name) {
  var needle = "function " + name + "(";
  var at = src.indexOf(needle);
  if (at < 0) throw new Error("missing " + name);
  var i = src.indexOf("{", at);
  var depth = 0;
  for (; i < src.length; i++) {
    var ch = src[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(at, i + 1);
    }
  }
  throw new Error("unclosed " + name);
}

var prelude = [
  extractFunction(foundSrc, "addId"),
  extractFunction(foundSrc, "idSet"),
  extractFunction(foundSrc, "entryMatches"),
  extractFunction(foundSrc, "tilesById"),
  extractFunction(foundSrc, "tagTiles")
].join("\n");

var api = new Function(prelude + "\nreturn { addId: addId, idSet: idSet, entryMatches: entryMatches, tilesById: tilesById, tagTiles: tagTiles };")();

function tilesFromPhotos(photos) {
  return photos.map(function (entry, i) {
    var file = entry.file || "photo";
    var back = entry.back && (entry.back.publicId || entry.back.file) || "";
    var backName = String(back).split("/").pop();
    return {
      order: i + 1,
      front: "https://res.cloudinary.com/vtyvhdpv/image/upload/f_auto,q_auto,c_limit,w_800,h_800/found-photographs/found-photographs/" + file + ".jpg",
      back: backName ? "https://res.cloudinary.com/vtyvhdpv/image/upload/f_auto,q_auto,c_limit,w_800,h_800/found-photographs/found-photographs/" + backName + ".jpg" : "",
      src: ""
    };
  });
}

function makeTile(rec) {
  return {
    _fpTags: undefined,
    getAttribute: function (name) {
      if (name === "data-front") return rec.front || "";
      if (name === "data-back") return rec.back || "";
      if (name === "data-order") return String(rec.order);
      return "";
    },
    querySelector: function () {
      return { getAttribute: function () { return rec.src || ""; } };
    }
  };
}

function tagsKey(tile) {
  var list = tile._fpTags;
  if (!list) return "";
  return list.join("\u001f");
}

function assignOld(tiles, photos) {
  var i;
  var j;
  for (i = 0; i < tiles.length; i++) tiles[i]._fpTags = undefined;
  for (i = 0; i < photos.length; i++) {
    for (j = 0; j < tiles.length; j++) {
      if (!api.entryMatches(photos[i], tiles[j])) continue;
      var tags = Array.isArray(photos[i].tags) ? photos[i].tags : [];
      tiles[j]._fpTags = tags.slice();
    }
  }
}

function assignNew(tiles, photos) {
  var i;
  for (i = 0; i < tiles.length; i++) tiles[i]._fpTags = undefined;
  var byId = api.tilesById(tiles);
  for (i = 0; i < photos.length; i++) api.tagTiles(photos[i], byId);
}

function repeat(photos, times) {
  var recs = [];
  var ents = [];
  var r;
  var i;
  for (r = 0; r < times; r++) {
    var suffix = r === 0 ? "" : ("~" + r);
    for (i = 0; i < photos.length; i++) {
      var entry = photos[i];
      var file = (entry.file || "photo") + suffix;
      recs.push({
        order: recs.length + 1,
        front: "https://res.cloudinary.com/vtyvhdpv/image/upload/f_auto,q_auto,c_limit,w_800,h_800/found-photographs/found-photographs/" + file + ".jpg",
        back: "",
        src: ""
      });
      ents.push({
        file: file,
        publicId: (entry.publicId || "") + suffix,
        tags: entry.tags
      });
    }
  }
  return { records: recs, photos: ents };
}

var mountSrc = extractFunction(foundSrc, "mount");
if (/entryMatches\(/.test(mountSrc)) {
  console.error("FAIL mount() still calls entryMatches");
  process.exit(1);
}
if (!/tilesById\(allTiles\(\)\)/.test(mountSrc)) {
  console.error("FAIL mount() does not build one tile lookup");
  process.exit(1);
}

var photos = tags.photos;
var records = tilesFromPhotos(photos);
if (records.length !== 622 || photos.length !== 622) {
  console.error("FAIL unexpected counts", records.length, photos.length);
  process.exit(1);
}

var tilesA = records.map(makeTile);
var tilesB = records.map(makeTile);
var t0 = process.hrtime.bigint();
assignOld(tilesA, photos);
var oldMs = Number(process.hrtime.bigint() - t0) / 1e6;
var t1 = process.hrtime.bigint();
assignNew(tilesB, photos);
var newMs = Number(process.hrtime.bigint() - t1) / 1e6;

var mismatches = 0;
var labelled = 0;
var i;
for (i = 0; i < tilesA.length; i++) {
  if (tagsKey(tilesA[i]) !== tagsKey(tilesB[i])) mismatches++;
  if (tilesB[i]._fpTags && tilesB[i]._fpTags.length) labelled++;
}
if (mismatches) {
  console.error("FAIL tag assignments differ on " + mismatches + " tiles");
  process.exit(1);
}
if (labelled < 600) {
  console.error("FAIL only " + labelled + " tiles received tags");
  process.exit(1);
}

var scaled = repeat(photos, 32);
var tilesC = scaled.records.map(makeTile);
var t2 = process.hrtime.bigint();
assignNew(tilesC, scaled.photos);
var scaledMs = Number(process.hrtime.bigint() - t2) / 1e6;
var scaledLabelled = 0;
for (i = 0; i < tilesC.length; i++) {
  if (tilesC[i]._fpTags && tilesC[i]._fpTags.length) scaledLabelled++;
}
if (scaledLabelled !== tilesC.length) {
  console.error("FAIL scaled join labelled " + scaledLabelled + " of " + tilesC.length);
  process.exit(1);
}

console.log(JSON.stringify({
  photos: photos.length,
  oldJoinMs: Math.round(oldMs * 10) / 10,
  newJoinMs: Math.round(newMs * 10) / 10,
  labelled: labelled,
  mismatches: mismatches,
  scaledPhotos: scaled.photos.length,
  scaledJoinMs: Math.round(scaledMs * 10) / 10
}, null, 2));

if (!(newMs < 100)) {
  console.error("FAIL new join at 622 was " + newMs.toFixed(1) + " ms (target under 100 ms)");
  process.exit(1);
}
console.log("PASS step 1 join");
