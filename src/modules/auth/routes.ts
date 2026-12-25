import type { FastifyPluginAsync } from "fastify";
import { RegisterDto, LoginDto } from "./dto";
import { register, login, logout } from "./service";
import { authenticate } from "../../shared/security/auth.middleware";
import { validate } from "../../shared/http/validate";
import { handle } from "../../shared/http/handle";

export const authRoutes: FastifyPluginAsync = async (app) => {
    app.post("/register", { preHandler: validate(RegisterDto) }, handle(register));
    app.post("/login", { preHandler: validate(LoginDto) }, handle(login));
    app.post("/logout", { preHandler: authenticate }, handle(logout));
};
