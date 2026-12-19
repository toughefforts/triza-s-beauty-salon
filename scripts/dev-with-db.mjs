import { spawn } from "child_process";
import fs from "fs";
import net from "net";
import path from "path";

const rootDir = process.cwd();
const envPath = path.join(rootDir, ".env");

function getDatabaseTarget() {
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    const match = content.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match) {
      try {
        const url = new URL(match[1]);
        return {
          host: url.hostname || "127.0.0.1",
          port: Number(url.port || 5432),
        };
      } catch {
        // Fallback to default local target
      }
    }
  }
  return { host: "127.0.0.1", port: 5432 };
}

function isPortListening(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.setTimeout(800);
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

async function waitForPort(port, host, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await isPortListening(port, host)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function main() {
  const { host, port } = getDatabaseTarget();
  let dbProcess = null;
  let nextProcess = null;
  let shuttingDown = false;

  const cleanup = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (nextProcess && !nextProcess.killed) {
      nextProcess.kill("SIGTERM");
    }
    if (dbProcess && !dbProcess.killed) {
      dbProcess.kill("SIGTERM");
    }
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  const alreadyRunning = await isPortListening(port, host);
  if (alreadyRunning) {
    console.log(`[dev] PostgreSQL is already running on ${host}:${port}.`);
  } else {
    console.log(`[dev] Starting local PostgreSQL on ${host}:${port}...`);
    dbProcess = spawn(process.execPath, [path.join(rootDir, "scripts", "local-postgres.mjs")], {
      cwd: rootDir,
      stdio: ["ignore", "pipe", "pipe"],
    });

    dbProcess.stdout.on("data", (chunk) => {
      const text = chunk.toString().trim();
      if (text) console.log(`[db] ${text}`);
    });
    dbProcess.stderr.on("data", (chunk) => {
      const text = chunk.toString().trim();
      if (text) console.error(`[db] ${text}`);
    });
    dbProcess.on("exit", (code) => {
      if (!shuttingDown && code !== 0) {
        console.error(`[dev] PostgreSQL exited unexpectedly with code ${code}.`);
        cleanup();
        process.exit(code ?? 1);
      }
    });

    const ready = await waitForPort(port, host, 30000);
    if (!ready) {
      console.error(`[dev] Timed out waiting for PostgreSQL on ${host}:${port}.`);
      cleanup();
      process.exit(1);
    }
    console.log(`[dev] PostgreSQL is ready on ${host}:${port}. Starting Next.js dev server...`);
  }

  const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");
  const extraArgs = process.argv.slice(2);
  nextProcess = spawn(process.execPath, [nextBin, "dev", ...extraArgs], {
    cwd: rootDir,
    stdio: "inherit",
  });

  nextProcess.on("exit", (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[dev] Startup failed:", err);
  process.exit(1);
});
