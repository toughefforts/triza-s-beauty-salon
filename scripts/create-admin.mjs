import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function loadEnvIfNeeded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2];
    }
  }
}

loadEnvIfNeeded();

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const name = (await rl.question("Admin Full Name: ")).trim();
    const email = (await rl.question("Admin Email: ")).trim().toLowerCase();
    const password = (await rl.question("Admin Password (min 12 chars): ")).trim();

    if (!name || !email || password.length < 12) {
      throw new Error("Name, valid email, and a password of at least 12 characters are required.");
    }

    const user = await prisma.user.upsert({
      where: { email },
      update: { name, passwordHash: hashPassword(password), role: "OWNER", isActive: true },
      create: {
        name,
        email,
        passwordHash: hashPassword(password),
        role: "OWNER",
        isActive: true,
      },
    });

    console.log(`Owner account ready: ${user.email} (${user.role})`);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
