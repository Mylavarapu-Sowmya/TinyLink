import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import QRCode from "qrcode";

interface Params {
  params: { code: string };
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { code } = params;

  const link = await prisma.link.findUnique({ where: { code } });
  if (!link) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Short code not found." },
      { status: 404 }
    );
  }

  const base =
    process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const url = `${base}/${code}`;

  const qr = await QRCode.toDataURL(url);

  return NextResponse.json({ qr });
}
