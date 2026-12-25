import { randomUUID } from "crypto";
import type { FastifyRequest } from "fastify";
import { Op, type Transaction } from "sequelize";
import { LoginSession } from "../../db/models/list";
import { getClientFields } from "../co.fs";

export const SESSION_DAYS = 7;

// New session for a sign-in. Other sessions of the same user stay active (multi-login).
export async function createSession(req: FastifyRequest, user_id: number, transaction?: Transaction) {
    const session_id = randomUUID();
    const expires_at = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await LoginSession.create({ session_id, user_id, expires_at, ...getClientFields(req) } as any, transaction ? { transaction } : {});
    return session_id;
}

// True when the session exists in the DB, belongs to the user, is not signed out and not expired.
// Checked in the DB on every request (indexed lookup), so deleting sessions or wiping the DB signs people out at once.
export async function isSessionActive(session_id: string, user_id: number) {
    const session = await LoginSession.findOne({
        where: { session_id, user_id, revoked_at: null, expires_at: { [Op.gt]: new Date() } },
        attributes: ["id"],
        raw: true,
    });
    return !!session;
}

// Sign out this one session (other devices stay signed in).
export async function revokeSession(session_id: string) {
    await LoginSession.update({ revoked_at: new Date() }, { where: { session_id, revoked_at: null } });
}
