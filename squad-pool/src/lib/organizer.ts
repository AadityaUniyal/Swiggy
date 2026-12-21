import "server-only";
import { cookies } from "next/headers";

// The organiser's secret token lives in an httpOnly cookie per pool. The
// database stores only its SHA-256 hash and checks it on every privileged call.
const name = (slug: string) => `sp_org_${slug}`;

export async function setOrganizerToken(slug: string, token: string) {
  (await cookies()).set(name(slug), token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getOrganizerToken(slug: string) {
  return (await cookies()).get(name(slug))?.value ?? null;
}
