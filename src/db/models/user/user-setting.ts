import { Table, Column, Model, DataType } from "sequelize-typescript";
import { TIMESTAMPS } from "../common";

// One row per user: their theme / layout choices. Created on the first save; until then the defaults apply.
@Table({ tableName: "user_settings", ...TIMESTAMPS, indexes: [{ unique: true, fields: ["user_id"] }] })
export class UserSetting extends Model<UserSetting> {
    @Column({ type: DataType.BIGINT, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.BIGINT, allowNull: false })
    declare user_id: number;

    @Column({ type: DataType.STRING(10), allowNull: false, defaultValue: "dark" })
    declare theme_mode: string;

    @Column({ type: DataType.STRING(12), allowNull: false, defaultValue: "vertical" })
    declare layout: string;

    @Column({ type: DataType.STRING(20), allowNull: false, defaultValue: "blue" })
    declare theme_color: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare sidebar_collapsed: boolean;

    @Column({ type: DataType.STRING(4), allowNull: false, defaultValue: "md" })
    declare font_size: string;

    @Column({ type: DataType.STRING(8), allowNull: false, defaultValue: "boxed" })
    declare content_width: string;
}
