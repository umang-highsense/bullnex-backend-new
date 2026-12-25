import "fastify";
import type { ClientInfo } from "../plugins/client-info.plugin";

type UploadedFile = {
  // Store this (file_key) in the DB, never url.
  key: string;
  url: string;
  filename: string;
  original_name: string;
  mimetype: string;
  size: number;
};

declare module "fastify" {
  interface FastifyRequest {
    clientInfo: ClientInfo;
    userId: number;
    // Logged-in user's role id (1 Super Admin ... 7 Client). Set by authenticate.
    roleId: number;
    // Current login session (from the token). Set by authenticate.
    sessionId: string;
    file?: UploadedFile;
    files?: UploadedFile[];
  }
}

export {};
