const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

// Permite que o Metro veja e resolva pacotes irmãos do monorepo (packages/core,
// packages/ui). Mantemos a busca hierárquica padrão do Metro ligada — o pnpm
// usa node_modules simbólicos por pacote (via .pnpm store), e desligá-la
// quebra a resolução de dependências transitivas dentro desse store.
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// expo-sqlite no Web usa wa-sqlite (WebAssembly) — o Metro precisa tratar
// .wasm como asset (não como módulo JS) para resolver esse import.
config.resolver.assetExts.push("wasm");

module.exports = withNativeWind(config, { input: "./src/global.css" });
