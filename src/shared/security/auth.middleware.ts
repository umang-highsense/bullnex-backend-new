import { FastifyRequest } from "fastify";
import { JWTHandler } from "./jwt";
import { HttpStatus } from "../http/status";
import { AppError } from "../errors/appError";
import { User } from "../../db/models/list";
import { isSessionActive } from "./session";

// preHandler for protected routes: verifies the Bearer token and sets req.userId.
export async function authenticate(req: FastifyRequest) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        throw new AppError(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    let payload: { userId?: number; sessionId?: string } | undefined;
    try {
        payload = JWTHandler.verify(authHeader.slice(7));
    } catch {
        throw new AppError(HttpStatus.UNAUTHORIZED, "Invalid or expired token");
    }
    if (!payload?.userId) throw new AppError(HttpStatus.UNAUTHORIZED, "Invalid token");
    // The sign-in this token belongs to must still exist, not be signed out and not be expired.
    if (!payload.sessionId || !(await isSessionActive(payload.sessionId, payload.userId))) {
        throw new AppError(HttpStatus.UNAUTHORIZED, "Session expired, please sign in again");
    }

    const user = await User.findOne({ where: { id: payload.userId }, raw: true });
    if (!user) throw new AppError(HttpStatus.UNAUTHORIZED, "User not found");
    if (!user.is_active) throw new AppError(HttpStatus.UNAUTHORIZED, "User is not active");

    req.userId = user.id;
    req.roleId = user.role_id;
    req.sessionId = payload.sessionId;
}
