import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

interface Params {
  params: { code: string };
}

export async function GET(req: NextRequest, { params }: Params) {
  const { code } = params;

  if (!code || code === "api" || code === "code" || code === "healthz") {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Not a redirect code." },
      { status: 404 }
    );
  }

  const link = await prisma.link.findUnique({ where: { code } });

  if (!link) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Short code not found." },
      { status: 404 }
    );
  }

  const now = new Date();
  const timeExpired =
    link.expiresAt && now > new Date(link.expiresAt);
  const clicksExpired =
    link.maxClicks != null && link.totalClicks >= link.maxClicks;

  if (timeExpired || clicksExpired) {
    return NextResponse.json(
      { error: "EXPIRED", message: "This link has expired." },
      { status: 404 }
    );
  }

  if (link.passwordHash) {
    const url = new URL(req.url);
    const pwd = url.searchParams.get("pwd") || "";
    const ok = await bcrypt.compare(pwd, link.passwordHash);
    if (!ok) {
      return NextResponse.json(
        {
          error: "PASSWORD_REQUIRED",
          message:
            "This link is password-protected. Provide ?pwd=your-password in the URL.",
        },
        { status: 401 }
      );
    }
  }

  await prisma.link.update({
    where: { code },
    data: {
      totalClicks: { increment: 1 },
      lastClickedAt: now,
      clickEvents: {
        create: {
          createdAt: now,
        },
      },
    },
  });

  return NextResponse.redirect(link.targetUrl, 302);
}
