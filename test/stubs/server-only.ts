// The `server-only` package is a build-time guard that throws if a server
// module is bundled into a client component. Under Vitest (jsdom) there is no
// React Server Components boundary, so the directive is a no-op. This empty
// stub is aliased in for `server-only` so server modules can be unit tested.
export {};
