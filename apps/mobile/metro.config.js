const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

const config = getDefaultConfig(__dirname);

// withUniwindConfig precisa ser o wrapper mais externo.
module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  // Gerado pelo Metro; versionado para o typecheck funcionar sem o Metro rodando.
  dtsFile: "./src/uniwind-types.d.ts",
});
