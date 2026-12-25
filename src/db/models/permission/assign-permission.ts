import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// What one user may do on one screen. One row per user + screen.
@Table({
    tableName: "assign_permissions",
    ...TIMESTAMPS,
    indexes: [{ unique: true, fields: ["user_id", "permission_id"] }],
})
export class AssignPermission extends Model<AssignPermission> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare user_id: number;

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

    @Column({ type: DataType.BIGINT, allowNull: true })
    declare created_by: number | null;
}
