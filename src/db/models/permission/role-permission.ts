import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// A role's default permissions. Copied to each new user of the role (assign_permissions).
@Table({ tableName: "role_permissions", ...TIMESTAMPS, indexes: [{ unique: true, fields: ["role_id", "permission_id"] }] })
export class RolePermission extends Model<RolePermission> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare role_id: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare permission_id: number;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare can_view: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare can_create: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare can_edit: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare can_delete: boolean;
}
