// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only), VITE_* env injection, @ path alias, React/TanStack dedupe, error logger plugins,
//     and sandbox detection (port/host/strictPort).
// Pin Nitro to Vercel's deployment preset in Vercel builds. The wrapper otherwise defaults to
// a Cloudflare-oriented output, which can build successfully but is not served as Vercel Functions.
// Outside Vercel, retain the wrapper's normal Lovable/local behavior.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isVercel = process.env["VERCEL"] === "1" || process.env["VERCEL"] === "true";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
  },
  nitro: isVercel ? { preset: "vercel" } : true,
});
