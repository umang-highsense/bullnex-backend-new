import { z } from "zod";

export const RegisterDto = z.object({
    account_code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Use 3-20 letters or digits"),
    username: z.string().trim().min(3),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(6),
});

export const LoginDto = z.object({
    account_code: z.string().trim().toUpperCase().min(3).max(20),
    password: z.string().min(6),
});

export type RegisterInput = z.infer<typeof RegisterDto>;
export type LoginInput = z.infer<typeof LoginDto>;
