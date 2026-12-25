import { DataType } from "sequelize-typescript";
import { Sequelize, type ModelAttributeColumnOptions, type ProjectionAlias } from "sequelize";
import { config } from "../../config";

export function toFileUrl(fileKey?: string | null): string | null {
  if (!fileKey) return null;
  if (/^https?:\/\//i.test(fileKey)) return fileKey;
  return `${config.file.access_url}${fileKey.replace(/^\/+/, "")}`;
}

export function toFileKey(value?: string | null): string | null {
  if (!value) return null;
  const base = config.file.access_url;
  const key = value.startsWith(base) ? value.slice(base.length) : value;
  return key.replace(/^\/+/, "") || null;
}

// DB stores only the file_key; reading the model returns FILE_ACCESS_URL + key. Not applied with raw: true, use fileUrlAttribute() there.
export function fileColumn(attribute: string, options: Partial<ModelAttributeColumnOptions> = {}): ModelAttributeColumnOptions {
  return {
    type: DataType.STRING(500),
    allowNull: true,
    ...options,
    get(this: any) {
      return toFileUrl(this.getDataValue(attribute));
    },
    set(this: any, value: string | null | undefined) {
      this.setDataValue(attribute, toFileKey(value));
    },
  };
}

// For raw: true queries: SQL FILE_ACCESS_URL || column.
export function fileUrlAttribute(column: string, alias: string = column.split(".").pop()!): ProjectionAlias {
  const quoted = column.split(".").map((part) => `"${part.replace(/"/g, "")}"`).join(".");
  const base = `'${config.file.access_url.replace(/'/g, "''")}'`;
  return [Sequelize.literal(`(${base} || NULLIF(${quoted}, ''))`), alias];
}
