export default {
  output: process.env.NEXT_PUBLIC_STATIC ? "export" : "standalone",
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
};
