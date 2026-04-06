import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import ChatRoom from "@/components/chat/ChatRoom";
import Sidebar from "@/components/layout/Sidebar";

export const dynamic = "force-dynamic";

export default async function ChatPage() {

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const sub = await prisma.subscription.findUnique({
    where: { userId: session.user.id },
  });

  const isPro = sub?.plan === "pro" && sub?.status === "active";

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        userName={session.user.name ?? "User"}
        userEmail={session.user.email ?? ""}
        isPro={isPro}
      />
      <main className="flex-1 overflow-hidden bg-[#0a0a0f]">
        <ChatRoom
          isPro={isPro}
          userId={session.user.id}
          userName={session.user.name ?? "Anonymous"}
        />
      </main>
    </div>
  );
}
