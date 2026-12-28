import type { NextConfig } from 'next';
import { execSync } from 'child_process';

// Fecha del último commit; sin git, la fecha del build
function lastUpdate() {
  try {
    return execSync('git log -1 --format=%cI').toString().trim();
  } catch {
    return new Date().toISOString();
  }
}

const nextConfig: NextConfig = {
  env: { LAST_UPDATE: lastUpdate() },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'oldschool.runescape.wiki',
        pathname: '/images/**',
      },
    ],
  },
};

export default nextConfig;
