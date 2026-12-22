import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default async function loadNextConfig(phase: string): Promise<NextConfig> {
  // Only spin up the local Cloudflare dev bindings during `next dev`, not production builds.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    await initOpenNextCloudflareForDev();
  }
  return nextConfig;
}
