import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET || "fallback_secret_for_vercel_edge_bug_12345",
});

export const config = {
  matcher: ["/chat/:path*", "/dashboard/:path*", "/upgrade/:path*"],
};
