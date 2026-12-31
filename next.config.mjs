/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await import("./src/env.js");

/** @type {import('next').NextConfig} */
const config = {
  // Indigo WASM (answer canonicalization) reads its .wasm binary relative to
  // its own module file — keep it unbundled on the server so the path resolves.
  serverExternalPackages: ["indigo-ketcher"],
  async redirects() {
    return [
      { source: "/home", destination: "/practice", permanent: true },
      { source: "/practiceQuestion", destination: "/practice", permanent: true },
      { source: "/chempuzz", destination: "/app/home", permanent: true },
      {
        source: "/chempuzz/user/profile",
        destination: "/app/profile",
        permanent: true,
      },
      { source: "/chempuzz/:path*", destination: "/app/:path*", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
        port: "",
        pathname: "/f/**",
      },
    ],
  },
};

export default config;
