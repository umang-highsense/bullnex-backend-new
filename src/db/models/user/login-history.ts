import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// Device / network details, one row per register or login (kept off the users table).
@Table({
    tableName: "login_history",
    ...TIMESTAMPS,
    indexes: [{ fields: ["user_id", "created_at"] }],
})
export class LoginHistory extends Model<LoginHistory> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare user_id: number;

    @Column({ type: DataType.ENUM("register", "login"), allowNull: false })
    declare type: "register" | "login";

    @Column({ type: DataType.STRING(45), allowNull: true })
    declare ip_address: string | null;

    @Column({ type: DataType.STRING(100), allowNull: true })
    declare country: string | null;

    @Column({ type: DataType.STRING(255), allowNull: true })
    declare device: string | null;

    @Column({ type: DataType.STRING(100), allowNull: true })
    declare os: string | null;

    @Column({ type: DataType.STRING(100), allowNull: true })
    declare browser: string | null;

    @Column({ type: DataType.STRING(50), allowNull: true })
    declare app_version: string | null;

    @Column({ type: DataType.ENUM("web", "app"), allowNull: true })
    declare platform: "web" | "app" | null;

    @Column({ type: DataType.ENUM("android", "ios", "other"), allowNull: true })
    declare app_type: "android" | "ios" | "other" | null;
}
