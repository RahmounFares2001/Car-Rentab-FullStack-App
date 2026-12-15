import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/public/**",
      },
      {
        protocol: "https",
        hostname: "rentacar.dz",
        pathname: "/public/**",
      },
    ],
  },
};

export default nextConfig;
