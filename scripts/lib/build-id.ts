import { execFileSync } from "node:child_process";
import type { Plugin } from "vite";

/** The name of the meta tag that holds the version a page was built from. */
export const BUILD_ID_META = "build-id";

/**
 * Works out which version is being built.
 * @param env - The build's environment: BUILD_ID names a version explicitly (tests build two), GITHUB_SHA is the commit CI builds.
 * @param gitHead - Reads the commit of the working tree, for a build on a developer's machine.
 * @returns A non-empty identifier of the version.
 */
export function resolveBuildId(env: Readonly<Record<string, string | undefined>>, gitHead: () => string): string {
  const named = env.BUILD_ID;
  if (named !== undefined && named !== "") return named;
  const commit = env.GITHUB_SHA;
  if (commit !== undefined && commit !== "") return commit;

  return gitHead();
}

function readGitHead(): string {
  return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
}

/**
 * Puts the version the page was built from in its head, so that every deployment changes index.html and with it the service
 * worker's precache, and so that a test or a person can read which version a page is running.
 * @returns A Vite plugin.
 */
export function buildId(): Plugin {
  return {
    name: "build-id",
    transformIndexHtml: () => [
      { tag: "meta", attrs: { name: BUILD_ID_META, content: resolveBuildId(process.env, readGitHead) }, injectTo: "head" },
    ],
  };
}
