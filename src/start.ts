import { createStart, createMiddleware, createCsrfMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { LIMITS } from "./lib/validation";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Block other websites from calling our server functions through a visitor's browser.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// Reject oversized request bodies before they are parsed.
const sizeLimitMiddleware = createMiddleware().server(async ({ next, request }) => {
  if (request.method === "POST") {
    const declared = request.headers.get("content-length");
    const size = declared ? Number(declared) : (await request.clone().arrayBuffer()).byteLength;
    if (size > LIMITS.maxRequestBytes) {
      return new Response("Request too large", { status: 413 });
    }

    // A broken JSON body would otherwise return the parser's own error text.
    if (request.headers.get("content-type")?.includes("application/json")) {
      try {
        await request.clone().json();
      } catch {
        return new Response("Invalid request", { status: 400 });
      }
    }
  }
  return next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware, sizeLimitMiddleware],
}));
