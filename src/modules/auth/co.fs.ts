import { JWTHandler } from "../../shared/security/jwt";
import type { FastifyRequest } from "fastify";
import type { Transaction } from "sequelize";
import { LoginHistory, Role } from "../../db/models/list";
import { getClientFields, getUserSettings, toPublicUser } from "../../shared/co.fs";
import { SESSION_DAYS } from "../../shared/security/session";

// Response body after register / login: the public user (with their role's current name), their theme settings, and a JWT tied to the session.
export async function buildAuthResponse(user: { id: number; role_id: number; password_hash?: unknown }, sessionId: string) {
    const [role, settings] = await Promise.all([Role.findByPk(user.role_id, { attributes: ["name"], raw: true }), getUserSettings(user.id)]);
    const token = JWTHandler.generate({ userId: user.id, sessionId }, { expiresIn: `${SESSION_DAYS}d` });
    return { user: { ...toPublicUser(user), role_name: role?.name ?? null }, settings, token };
}

// Saves the caller's device / network details for a register or login.
export async function recordLogin(req: FastifyRequest, user_id: number, type: "register" | "login", transaction?: Transaction) {
    await LoginHistory.create({ user_id, type, platform: "web", ...getClientFields(req) } as any, transaction ? { transaction } : {});
}
