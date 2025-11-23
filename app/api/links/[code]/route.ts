import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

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

  return NextResponse.json(link, { status: 200 });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { code } = params;

  const existing = await prisma.link.findUnique({ where: { code } });
  if (!existing) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Short code not found." },
      { status: 404 }
    );
  }

  await prisma.link.delete({ where: { code } });
  return new NextResponse(null, { status: 204 });
}
