// Shared @Table options for every model: timestamp columns are always created_at / updated_at.
export const TIMESTAMPS = { timestamps: true, createdAt: "created_at", updatedAt: "updated_at" } as const;
