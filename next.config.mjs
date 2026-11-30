/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow data: URLs and client-side canvas work; images handled client-side in tools.
  images: {
    unoptimized: true,
  },
  // Make sure dynamically-generated tool modules don't break the build if they import nothing exotic.
  experimental: {
    // nothing exotic required
  },
};

export default nextConfig;
