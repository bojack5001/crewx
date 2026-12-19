import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@crewx/shared-types',
    '@crewx/shared-validation',
    '@crewx/business-logic',
    '@crewx/shared-ui',
  ],
};

export default nextConfig;
