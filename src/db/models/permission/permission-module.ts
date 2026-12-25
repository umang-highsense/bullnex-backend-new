import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

@Table({ tableName: "permission_modules", ...TIMESTAMPS })
export class PermissionModule extends Model<PermissionModule> {
    @Column({ type: DataType.BIGINT, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.STRING(100), allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING(100), allowNull: false, unique: true })
    declare slug: string;

    @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
    declare sort_order: number;
}
