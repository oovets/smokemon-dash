import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Pin the file-tracing root to this directory. Without it, Next infers the
// workspace root from the nearest lockfile and may pick a parent directory's
// lockfile, emitting a "multiple lockfiles" warning. This only affects output
// file tracing during build; it does not change runtime behavior.
const nextConfig: NextConfig = {
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
};

export default nextConfig;
