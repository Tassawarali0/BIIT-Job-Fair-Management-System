import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}

export const DATABASE_ENV_VARS = ["DATABASE_URL", "DIRECT_URL"] as const;

export function getMissingDatabaseEnvVars(): string[] {
  return DATABASE_ENV_VARS.filter((name) => !process.env[name]);
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function databaseNotConfiguredMessage(): string {
  const missing = getMissingDatabaseEnvVars();
  const list = missing.length > 0 ? missing.join(", ") : "DATABASE_URL";
  return `Nothing was saved because the database is not configured. Set ${list} in .env to your Neon PostgreSQL connection strings, then run "npx prisma migrate deploy" to create the tables.`;
}

export function describeDatabaseError(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return "That record already exists in the database.";
    }
    if (error.code === "P2025") {
      return "The record could not be found in the database.";
    }
    return `The database rejected the request (${error.code}).`;
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return "The database could not be reached. Check the DATABASE_URL and DIRECT_URL values.";
  }
  return "The database request failed. Please try again.";
}
