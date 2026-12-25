import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

@Table({ tableName: "users", ...TIMESTAMPS, indexes: [{ fields: ["role_id"] }] })
export class User extends Model<User> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.STRING(100), allowNull: false, unique: true })
    declare username: string | undefined;

    // Login id (uppercase letters/digits), e.g. ADMIN001.
    @Column({ type: DataType.STRING(20), allowNull: false, unique: true })
    declare account_code: string;

    @Column({ type: DataType.STRING(255), allowNull: false, unique: true })
    declare email: string | undefined;

    @Column({ type: DataType.TEXT, allowNull: false })
    declare password_hash: string | undefined;

    // Fixed role id from default.json (1 Super Admin ... 7 Client).
    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: 7 })
    declare role_id: number;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
    declare is_active: boolean | undefined;
}
