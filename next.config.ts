import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local test builds can use their own folder (NEXT_DIST_DIR) so they never clash
  // with a running dev server. Unset everywhere else, including Vercel.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // the setup route reads the schema file at runtime
  outputFileTracingIncludes: { "/api/admin/setup": ["./supabase/schema.sql"] },
};

export default nextConfig;
