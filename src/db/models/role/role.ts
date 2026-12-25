import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// Fixed roles: rows come only from defaults/default.json. Only is_active changes at runtime.
@Table({ tableName: "roles", ...TIMESTAMPS })
export class Role extends Model<Role> {
    @Column({ type: DataType.BIGINT, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.STRING(100), allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING(100), allowNull: false, unique: true })
    declare slug: string;

    @Column({ type: DataType.INTEGER, allowNull: false })
    declare level: number;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
    declare is_active: boolean;
}
