// The fixed roles. Ids never change: every role condition in the backend uses ROLE.<NAME> (never a name or slug).
export const ROLE = {
  SUPER_ADMIN: 1,
  SUB_ADMIN: 2,
  SUPER_MASTER: 3,
  MASTER: 4,
  DEALER: 5,
  BROKER: 6,
  CLIENT: 7,
} as const;

export type RoleId = (typeof ROLE)[keyof typeof ROLE];

// Rows created by the roles sync when missing. Existing rows are never changed (the admin may rename a role).
export const ROLES: { id: RoleId; name: string; slug: string; level: number }[] = [
  { id: ROLE.SUPER_ADMIN, name: "Super Admin", slug: "super_admin", level: 1 },
  { id: ROLE.SUB_ADMIN, name: "Sub Admin", slug: "sub_admin", level: 2 },
  { id: ROLE.SUPER_MASTER, name: "Super Master", slug: "super_master", level: 3 },
  { id: ROLE.MASTER, name: "Master", slug: "master", level: 4 },
  { id: ROLE.DEALER, name: "Dealer", slug: "dealer", level: 5 },
  { id: ROLE.BROKER, name: "Broker", slug: "broker", level: 6 },
  { id: ROLE.CLIENT, name: "Client", slug: "client", level: 7 },
];
