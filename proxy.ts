import { NextResponse, type NextRequest } from "next/server";
import { config as firebase, cloud } from "./lib/config";

// Next applies the nonce to its bootstrap and hydration scripts from the
// request CSP. Never accept a nonce or policy supplied by a client.
export function proxy(request: NextRequest) {
  const dev = process.env.NODE_ENV === "development";
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const frames: string[] = [];
  const connections = ["'self'"];
  const scripts = ["'self'", "'nonce-" + nonce + "'", "'strict-dynamic'"];
  if (dev) {
    scripts.push("'unsafe-eval'");
    connections.push("ws:", "wss:");
  }
  if (cloud) {
    const domain = firebase.authDomain!;
    if (!/^[a-z0-9.-]+$/i.test(domain))
      throw Error("Invalid Firebase Auth domain");
    frames.push("https://" + domain, "https://accounts.google.com");
    scripts.push("https://apis.google.com");
    connections.push(
      "https://identitytoolkit.googleapis.com",
      "https://securetoken.googleapis.com",
      "https://www.googleapis.com",
      "https://" + domain,
    );
    if (dev && process.env.NEXT_PUBLIC_AUTH_EMULATOR) {
      const origin = new URL(process.env.NEXT_PUBLIC_AUTH_EMULATOR).origin;
      connections.push(origin);
      frames.push(origin);
    }
  }
  const policy = [
    "default-src 'none'",
    "script-src " + scripts.join(" "),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "connect-src " + connections.join(" "),
    "font-src 'self'",
    "worker-src 'self'",
    "media-src 'self'",
    "manifest-src 'self'",
    "frame-src " + (frames.join(" ") || "'none'"),
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  headers.set("x-nonce", nonce);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", policy);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = { matcher: ["/", "/games/:path*", "/privacy"] };
