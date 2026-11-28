// Project images are served by the C# API (backend/PortfolioApi, wwwroot/images).
const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5080");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: apiUrl.protocol.replace(":", ""),
        hostname: apiUrl.hostname,
        port: apiUrl.port,
        pathname: "/images/**",
      },
    ],
  },
};

export default nextConfig;
