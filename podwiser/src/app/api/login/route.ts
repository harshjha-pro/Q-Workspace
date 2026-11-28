import { scryptSync, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// Preview logins (until Supabase Auth in M2). Accounts live in the DEMO_LOGINS environment
// variable as {"username": {"name", "salt", "hash"}} with scrypt hashes, so no usernames or
// passwords are in the repository or the client bundle.

type Account = { name: string; salt: string; hash: string };

function accounts(): Record<string, Account> {
  try {
    return JSON.parse(process.env.DEMO_LOGINS ?? "{}");
  } catch {
    return {};
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: Request) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const account = accounts()[username];

  if (account && password) {
    const expected = Buffer.from(account.hash, "hex");
    const actual = scryptSync(password, account.salt, expected.length);
    if (timingSafeEqual(actual, expected)) {
      return NextResponse.json({ ok: true, user: { username, name: account.name } });
    }
  }
  // Same response and a small delay for unknown users and wrong passwords.
  await wait(600);
  return NextResponse.json({ ok: false, error: "Incorrect username or password" }, { status: 401 });
}
