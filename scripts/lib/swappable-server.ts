import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

/** The caching GitHub Pages gives every file: a browser may reuse a response for ten minutes without asking. */
const PAGES_CACHE_CONTROL = "max-age=600";

const NOT_FOUND = 404;
const OK = 200;
const BASE = "/ai/";

/** A static server over a built site whose root can be exchanged for another build while it runs. */
export interface SwappableServer {
  /** The address of the site, ending with its base path. */
  readonly url: string;
  /** Makes the server answer from another built site. */
  readonly swapRoot: (root: string) => void;
  readonly close: () => Promise<void>;
}

/**
 * Serves a built site under `/ai/` with the caching headers GitHub Pages sends, so that a test can deploy a new version by
 * swapping the root while a page stays open.
 * @param initialRoot - The built site to serve first.
 * @returns The running server.
 */
export async function serveSwappable(initialRoot: string): Promise<SwappableServer> {
  let root = initialRoot;
  const server = createServer((request, response) => {
    const path = normalize(new URL(request.url ?? "/", "http://localhost").pathname);
    if (!path.startsWith(BASE)) {
      response.writeHead(NOT_FOUND).end();

      return;
    }
    const relative = path.slice(BASE.length);
    const file = join(root, relative === "" ? "index.html" : relative);
    readFile(file).then(
      (body) => {
        response.writeHead(OK, { "content-type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream", "cache-control": PAGES_CACHE_CONTROL });
        response.end(body);
      },
      () => {
        response.writeHead(NOT_FOUND).end();
      },
    );
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("The server has no port");
  const { port } = address;

  return {
    url: `http://127.0.0.1:${String(port)}${BASE}`,
    swapRoot: (next) => {
      root = next;
    },
    close: async () => new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error === undefined) resolve();
        else reject(error);
      });
    }),
  };
}
