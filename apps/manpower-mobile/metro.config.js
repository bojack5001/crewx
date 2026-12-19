const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');
const localReact = path.resolve(projectRoot, 'node_modules/react');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [
  path.resolve(monorepoRoot, 'packages'),
  path.resolve(monorepoRoot, 'node_modules'),
];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Force ALL hoisted packages (react-native, expo-router, etc.) to resolve
// the mobile app's React 18.3.1 instead of the monorepo root's React 19.x.
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  react: localReact,
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react' || moduleName.startsWith('react/')) {
    const target =
      moduleName === 'react'
        ? localReact
        : path.join(localReact, moduleName.slice('react/'.length));
    return context.resolveRequest(
      { ...context, originModulePath: path.join(projectRoot, 'index.js') },
      target,
      platform
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
