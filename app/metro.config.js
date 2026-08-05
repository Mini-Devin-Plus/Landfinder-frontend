const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add shared directory to watchFolders
config.watchFolders = [
  path.resolve(__dirname, '../shared')
];

// Configure resolver for shared imports
config.resolver.alias = {
  '@shared': path.resolve(__dirname, '../shared')
};

// Ensure TypeScript files are transpiled
config.resolver.sourceExts = ['js', 'jsx', 'ts', 'tsx', 'json'];
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Ensure shared directory is included in transformation
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(__dirname, '../node_modules')
];

module.exports = config;