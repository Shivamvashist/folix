/**
 * Runs in the browser before anything else, on every page, so it must stay tiny.
 *
 * Zod tries out `eval` once to see if it may use it. Our security policy refuses, Zod carries on
 * without, and the browser logs an error each time. This is Zod's own `jitless` setting, written
 * where Zod looks for it: calling `z.config()` would send Zod to visitors (decision 185).
 */
Object.assign(globalThis, { __zod_globalConfig: { jitless: true } });
