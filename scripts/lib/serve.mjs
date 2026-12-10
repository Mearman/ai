import { preview } from "vite";

/** Serves the built site (`dist`) and returns its URL and a function that stops the server. */
export async function serveBuild() {
  const server = await preview({ preview: { port: 0, strictPort: false, open: false } });
  const url = server.resolvedUrls?.local[0];
  if (url === undefined) throw new Error("The preview server has no local URL");
  return { url, close: () => server.close() };
}
