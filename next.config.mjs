/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // face-api.js expects Node's fs/encoding in some code paths that aren't used
    // in the browser bundle we ship — stub them out instead of failing the build.
    config.resolve.fallback = { ...config.resolve.fallback, fs: false, encoding: false };
    return config;
  }
};

export default nextConfig;
