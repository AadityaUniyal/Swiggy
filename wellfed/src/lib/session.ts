import "server-only";
import { cookies } from "next/headers";

// Each family has two secrets: one for the student, one for the parent. They
// live in httpOnly cookies; the database only stores SHA-256 hashes.
export type Role = "student" | "parent";
const name = (role: Role, slug: string) => `wf_${role === "student" ? "s" : "p"}_${slug}`;

export async function setToken(role: Role, slug: string, token: string) {
  (await cookies()).set(name(role, slug), token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180,
  });
}

export async function getToken(role: Role, slug: string) {
  return (await cookies()).get(name(role, slug))?.value ?? null;
}

export const fail = (error: string, status = 400) => Response.json({ error }, { status });
