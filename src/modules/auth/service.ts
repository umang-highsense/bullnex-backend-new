import { FastifyRequest } from "fastify";
import { sequelize } from "../../db/initiate";
import { User } from "../../db/models/list";
import { success } from "../../shared/http/response";
import { HttpStatus } from "../../shared/http/status";
import { AppError } from "../../shared/errors/appError";
import { hashPassword, verifyPassword } from "../../shared/security/password";
import { copyRolePermissionsToUsers } from "../../shared/co.fs";
import { ROLE } from "../../shared/constants/roles";
import { createSession, revokeSession } from "../../shared/security/session";
import { buildAuthResponse, recordLogin } from "./co.fs";
import type { LoginInput, RegisterInput } from "./dto";

export async function register(req: FastifyRequest) {
    const { account_code, username, email, password } = req.body as RegisterInput;

    if (await User.findOne({ where: { account_code }, raw: true })) {
        throw new AppError(HttpStatus.BAD_REQUEST, "Account code already exists", "account_code");
    }
    if (await User.findOne({ where: { email }, raw: true })) {
        throw new AppError(HttpStatus.BAD_REQUEST, "Email already exists", "email");
    }
    if (await User.findOne({ where: { username }, raw: true })) {
        throw new AppError(HttpStatus.BAD_REQUEST, "Username already exists", "username");
    }

    const password_hash = await hashPassword(password);
    const user = await sequelize.transaction(async (transaction) => {
        const created = await User.create({ account_code, username, email, password_hash, role_id: ROLE.CLIENT, email_verified: true, is_active: true } as any, { transaction });
        await copyRolePermissionsToUsers(ROLE.CLIENT, [created.id], null, transaction);
        await recordLogin(req, created.id, "register", transaction);
        const sessionId = await createSession(req, created.id, transaction);
        return { user: created.get({ plain: true }), sessionId };
    });

    return success("Registration successful", await buildAuthResponse(user.user, user.sessionId), HttpStatus.CREATED);
}

export async function login(req: FastifyRequest) {
    const { account_code, password } = req.body as LoginInput;

    const user = await User.findOne({ where: { account_code }, raw: true });
    if (!user || !(await verifyPassword(password, user.password_hash!))) {
        throw new AppError(HttpStatus.UNAUTHORIZED, "Invalid credentials");
    }
    if (!user.is_active) {
        throw new AppError(HttpStatus.FORBIDDEN, "User is not active");
    }

    await recordLogin(req, user.id, "login");
    const sessionId = await createSession(req, user.id);
    return success("Login successful", await buildAuthResponse(user, sessionId));
}

// Signs out only this session; the user's other devices stay signed in.
export async function logout(req: FastifyRequest) {
    await revokeSession(req.sessionId);
    return success("Signed out");
}
