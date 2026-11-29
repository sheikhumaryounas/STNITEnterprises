// Runs at the start of `npm run build`: applies any new database migrations from ./drizzle
// before the new code is built, so a deploy never serves code that needs a column the
// database doesn't have yet. Already-applied migrations are skipped, so running it again
// (e.g. on Vercel, whose build command also runs `npm run db:migrate`) is harmless.
//
// Uses drizzle-orm's migrator (a runtime dependency), not drizzle-kit (a dev dependency that a
// production install may leave out). Without DATABASE_URL it does nothing.
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
const migrationsFolder = "./drizzle";

if (!url) {
  console.log("[migrate] DATABASE_URL not set, skipping migrations.");
  process.exit(0);
}

if (url.startsWith("pglite:")) {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const { migrate: migratePglite } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite(url.slice("pglite:".length));
  try {
    await migratePglite(drizzlePglite(client), { migrationsFolder });
    console.log("[migrate] Local PGlite database is up to date.");
  } finally {
    await client.close();
  }
} else {
  const client = postgres(url, { max: 1, connect_timeout: 15, prepare: false, onnotice: () => {} });
  try {
    await migratePostgres(drizzle(client), { migrationsFolder });
    console.log("[migrate] Database is up to date.");
  } finally {
    await client.end();
  }
}
