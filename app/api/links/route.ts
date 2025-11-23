import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return !!u.protocol && !!u.host;
  } catch {
    return false;
  }
}

function generateCode(length = 6) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function GET() {
  const links = await prisma.link.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(links, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { url, code: customCode, expiresAt, maxClicks, password } = body;

  if (!url || typeof url !== "string") {
    return NextResponse.json(
      { error: "URL_REQUIRED", message: "Please provide a URL." },
      { status: 400 }
    );
  }

  if (!isValidUrl(url)) {
    return NextResponse.json(
      { error: "URL_INVALID", message: "Please enter a valid URL (http/https)." },
      { status: 400 }
    );
  }

  let expireDate: Date | null = null;
  if (expiresAt) {
    const d = new Date(expiresAt);
    if (isNaN(d.getTime())) {
      return NextResponse.json(
        { error: "INVALID_EXPIRY", message: "Invalid expiration date." },
        { status: 400 }
      );
    }
    expireDate = d;
  }

  let maxClicksNumber: number | null = null;
  if (maxClicks !== undefined && maxClicks !== null && maxClicks !== "") {
    const n = Number(maxClicks);
    if (!Number.isFinite(n) || n <= 0) {
      return NextResponse.json(
        { error: "INVALID_MAXCLICKS", message: "maxClicks must be > 0." },
        { status: 400 }
      );
    }
    maxClicksNumber = n;
  }

  let code = (customCode || "").trim();

  if (code) {
    // Enforce assignment rule: codes must match [A-Za-z0-9]{6,8}
    if (!/^[A-Za-z0-9]{6,8}$/.test(code)) {
      return NextResponse.json(
        {
          error: "CODE_INVALID",
          message:
            "Code must be 6-8 characters long and contain only letters and digits (A-Z, a-z, 0-9).",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.link.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json(
        { error: "CODE_EXISTS", message: "This short code is already taken." },
        { status: 409 }
      );
    }
  } else {
    // Generate a random 6-character code that also matches [A-Za-z0-9]{6,8}
    let unique = false;
    while (!unique) {
      code = generateCode(6);
      const existing = await prisma.link.findUnique({ where: { code } });
      if (!existing) unique = true;
    }
  }

  let passwordHash: string | null = null;
  if (password && typeof password === "string" && password.trim().length > 0) {
    passwordHash = await bcrypt.hash(password.trim(), 10);
  }

  const link = await prisma.link.create({
    data: {
      code,
      targetUrl: url,
      expiresAt: expireDate,
      maxClicks: maxClicksNumber,
      passwordHash,
    },
  });

  return NextResponse.json(link, { status: 201 });
}
