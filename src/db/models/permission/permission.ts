import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

@Table({ tableName: "permissions", ...TIMESTAMPS })
export class Permission extends Model<Permission> {
    @Column({ type: DataType.BIGINT, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare module_id: number;

    @Column({ type: DataType.STRING(150), allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING(150), allowNull: false, unique: true })
    declare slug: string;

    @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
    declare sort_order: number;

    // Which actions this screen supports (from default.json). A user can only be given these.
    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
    declare has_view: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare has_create: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare has_edit: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare has_delete: boolean;
}
