import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

// GET — last 50 messages (any authenticated user)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const count = await prisma.message.count();
  const messages = await prisma.message.findMany({
    orderBy: { createdAt: "asc" },
    take: 50,
    skip: Math.max(0, count - 50),
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json(messages);
}

// POST — send message (Pro users only, rate-limited)
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sub = await prisma.subscription.findUnique({
    where: { userId: session.user.id },
  });

  if (sub?.plan !== "pro" || sub?.status !== "active") {
    return NextResponse.json(
      { error: "Pro subscription required to send messages" },
      { status: 403 }
    );
  }

  if (!rateLimit(session.user.id, 20)) {
    return NextResponse.json(
      { error: "Too many messages. Slow down." },
      { status: 429 }
    );
  }

  const { content } = await req.json();
  if (!content?.trim()) {
    return NextResponse.json({ error: "Message cannot be empty" }, { status: 400 });
  }

  const message = await prisma.message.create({
    data: { content: content.trim(), userId: session.user.id },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json(message, { status: 201 });
}
