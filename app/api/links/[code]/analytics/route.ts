import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

interface Params {
  params: { code: string };
}

export async function GET(req: NextRequest, { params }: Params) {
  const { code } = params;
  const { searchParams } = new URL(req.url);
  const rangeParam = searchParams.get("range");
  const days = rangeParam === "30" ? 30 : 7;

  const link = await prisma.link.findUnique({ where: { code } });
  if (!link) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Short code not found." },
      { status: 404 }
    );
  }

  const now = new Date();
  const from = new Date(now);
  from.setDate(from.getDate() - (days - 1));
  from.setHours(0, 0, 0, 0);

  const events = await prisma.clickEvent.findMany({
    where: {
      linkId: link.id,
      createdAt: {
        gte: from,
        lte: now,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const buckets: Record<string, number> = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets[key] = 0;
  }

  events.forEach((ev) => {
    const key = ev.createdAt.toISOString().slice(0, 10);
    if (buckets[key] !== undefined) {
      buckets[key] += 1;
    }
  });

  const data = Object.entries(buckets).map(([date, count]) => ({
    date,
    count,
  }));

  return NextResponse.json({ range: days, data }, { status: 200 });
}
