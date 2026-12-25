import { cookies } from "next/headers";
import { hashSessionToken, SESSION_COOKIE_NAME } from "@/server/auth/auth";
import { getDb } from "@/server/data/db";

export interface ActiveSession {
  id: string;
  userId: string;
  expiresAt: Date;
}

/**
 * Validates the current request's session cookie against PostgreSQL.
 * Returns null if the cookie is missing, invalid, or expired.
 */
export async function getServerSession(): Promise<ActiveSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  try {
    const session = await getDb().session.findUnique({
      where: { token: hashSessionToken(rawToken) },
    });
    if (!session || session.expiresAt <= new Date()) return null;
    return { id: session.id, userId: session.userId, expiresAt: session.expiresAt };
  } catch {
    return null;
  }
}
