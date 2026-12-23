import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingIncludes: { "/api/ask": ["./kb/**"] },
};

export default config;
