const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

const appRoot = __dirname;

// On EAS Build, shared/ is copied to ./shared-src by the pre-install hook.
// Locally, it lives at ../shared.
const sharedPath = fs.existsSync(path.resolve(appRoot, 'shared-src'))
  ? path.resolve(appRoot, 'shared-src')
  : path.resolve(appRoot, '../shared');

const config = getDefaultConfig(appRoot);

config.watchFolders = [sharedPath];

config.resolver.alias = {
  '@shared': sharedPath
};

config.resolver.sourceExts = ['js', 'jsx', 'ts', 'tsx', 'json'];
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

config.resolver.nodeModulesPaths = [
  path.resolve(appRoot, 'node_modules'),
];

module.exports = config;
