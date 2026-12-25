const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

// A few small files are shared with the website and live one folder up.
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, "../lib")];
module.exports = config;
