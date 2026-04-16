import type { Express } from "express";
import type { Server } from "http";

export async function registerRoutes(httpServer: Server, app: Express) {
  // No backend routes needed — all data is client-side static pricing data
  return httpServer;
}
