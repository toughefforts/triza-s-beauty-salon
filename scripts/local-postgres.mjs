import crypto from "crypto";
import fs from "fs";
import net from "net";
import path from "path";
import EmbeddedPostgres from "embedded-postgres";

const rootDir = process.cwd();
const envPath = path.join(rootDir, ".env");
const dataDir = path.join(rootDir, ".pgdata");

function isPortListening(port: number, host = "127.0.0.1"): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.setTimeout(1000);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function ensureEnvFile() {
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    const match = content.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match) {
      const url = new URL(match[1]);
      return {
        user: decodeURIComponent(url.username || "trizas_admin"),
        password: decodeURIComponent(url.password || ""),
        port: Number(url.port || 5432),
        dbName: url.pathname.replace(/^\//, "") || "trizas_salon",
      };
    }
  }

  const dbPassword = crypto.randomBytes(18).toString("hex");
  const sessionSecret = crypto.randomBytes(32).toString("hex");
  const dbUser = "trizas_admin";
  const dbName = "trizas_salon";
  const port = 5432;
  const databaseUrl = `postgresql://${dbUser}:${dbPassword}@127.0.0.1:${port}/${dbName}?schema=public`;

  const envContents = [
    `DATABASE_URL="${databaseUrl}"`,
    `SESSION_SECRET="${sessionSecret}"`,
    `NEXT_PUBLIC_SITE_URL="http://localhost:3000"`,
    `NODE_ENV="development"`,
    "",
  ].join("\n");

  fs.writeFileSync(envPath, envContents, { encoding: "utf8", mode: 0o600 });
  console.log("Generated .env with cryptographically random DATABASE_URL and SESSION_SECRET.");

  return { user: dbUser, password: dbPassword, port, dbName };
}

async function main() {
  const cfg = ensureEnvFile();

  if (await isPortListening(cfg.port)) {
    console.log(`PostgreSQL is already running on 127.0.0.1:${cfg.port}. Skipping duplicate start.`);
    process.exit(0);
  }

  const isFresh = !fs.existsSync(path.join(dataDir, "PG_VERSION"));

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: cfg.user,
    password: cfg.password,
    port: cfg.port,
    persistent: true,
    onLog: (msg) => {
      if (String(msg).toLowerCase().includes("error")) {
        console.error("[pg]", msg);
      }
    },
  });

  if (isFresh) {
    console.log("Initializing persistent PostgreSQL cluster in .pgdata/ ...");
    await pg.initialise();
  }

  console.log(`Starting PostgreSQL on 127.0.0.1:${cfg.port} ...`);
  await pg.start();

  try {
    await pg.createDatabase(cfg.dbName);
    console.log(`Created database '${cfg.dbName}'.`);
  } catch {
    // Database already exists
  }

  console.log(`PostgreSQL ready at 127.0.0.1:${cfg.port}/${cfg.dbName}`);

  const shutdown = async () => {
    console.log("Stopping local PostgreSQL...");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start local PostgreSQL:", err);
  process.exit(1);
});
