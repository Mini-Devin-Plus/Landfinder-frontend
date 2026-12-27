const path = require('path');
const fs = require('fs');

const appRoot = __dirname;
const sharedPath = fs.existsSync(path.resolve(appRoot, 'shared-src'))
  ? './shared-src'
  : '../shared';

module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      '@babel/plugin-proposal-class-static-block',
      ['module-resolver', {
        alias: {
          '@shared': sharedPath
        },
        extensions: ['.js', '.jsx', '.ts', '.tsx', '.json']
      }]
    ],
  };
};
