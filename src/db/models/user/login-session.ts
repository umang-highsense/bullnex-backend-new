import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// One row per sign-in (multi-login: a user can have many active sessions, one per device / browser).
@Table({ tableName: "login_sessions", ...TIMESTAMPS, indexes: [{ unique: true, fields: ["session_id"] }, { fields: ["user_id"] }] })
export class LoginSession extends Model<LoginSession> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.STRING(36), allowNull: false })
    declare session_id: string;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare user_id: number;

    @Column({ type: DataType.STRING(45), allowNull: true })
    declare ip_address: string | null;

    @Column({ type: DataType.STRING(255), allowNull: true })
    declare device: string | null;

    @Column({ type: DataType.STRING(100), allowNull: true })
    declare os: string | null;

    @Column({ type: DataType.STRING(100), allowNull: true })
    declare browser: string | null;

    @Column({ type: DataType.DATE, allowNull: false })
    declare expires_at: Date;

    // Set on sign out; a revoked session is never accepted again.
    @Column({ type: DataType.DATE, allowNull: true })
    declare revoked_at: Date | null;
}
