import jwt from "jsonwebtoken";
import { config } from "../../config";

export class JWTHandler {
    private static readonly secret = config.security.jwtSecret;

    static generate(payload: object, options: jwt.SignOptions = { expiresIn: "7d" }): string {
        return jwt.sign(payload, this.secret, options);
    }

    static verify(token: string): any {
        try {
            return jwt.verify(token, this.secret);
        } catch (err) {
            throw new Error("Invalid or expired token");
        }
    }

    static decode(token: string): any {
        return jwt.decode(token);
    }
}
