module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      '@babel/plugin-proposal-class-static-block',
      ['module-resolver', {
        alias: {
          '@shared': '../shared'
        },
        extensions: ['.js', '.jsx', '.ts', '.tsx', '.json']
      }]
    ],
  };
};