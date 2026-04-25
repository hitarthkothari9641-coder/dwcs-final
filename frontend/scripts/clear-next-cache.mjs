import { rm } from "node:fs/promises";
import { resolve } from "node:path";

const cacheDir = resolve(process.cwd(), ".next");

try {
  await rm(cacheDir, {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 200,
  });
  console.log(`[dwcs] Cleared Next cache: ${cacheDir}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.warn(`[dwcs] Could not clear Next cache (${cacheDir}): ${message}`);
}
