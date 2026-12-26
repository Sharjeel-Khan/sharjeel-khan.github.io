"use strict";
const fs = require("fs");
const upath = require("upath");
const sh = require("shelljs");

module.exports = function renderAssets() {
  const sourcePath = upath.resolve(upath.dirname(__filename), "../src/assets");
  const destPath = upath.resolve(upath.dirname(__filename), "../.");

  sh.cp("-R", sourcePath, destPath);
  sh.find(upath.resolve(destPath, "assets"))
    .filter((file) => file.endsWith(".DS_Store"))
    .forEach((file) => sh.rm("-f", file));
};
