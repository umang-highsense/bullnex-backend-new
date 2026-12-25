import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// System-wide admin settings: a single row (id 1), created by the defaults sync and edited from the Settings page.
@Table({ tableName: "admin_settings", ...TIMESTAMPS })
export class AdminSetting extends Model<AdminSetting> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    // Plain text on purpose: the Super Admin sees it on the Settings page and gives it to users.
    @Column({ type: DataType.STRING(50), allowNull: false })
    declare default_password: string;

    // bcrypt of default_password: copied as-is into users.password_hash when an account gets the default password.
    @Column({ type: DataType.STRING(255), allowNull: false })
    declare default_password_hash: string;
}
