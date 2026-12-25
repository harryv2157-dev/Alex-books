import NextAuth from "next-auth";
import { signInOptions } from "@/lib/auth";

type Ctx = { params: Promise<{ nextauth: string[] }> };

async function handler(req: Request, ctx: Ctx) {
  return NextAuth(req as never, ctx as never, await signInOptions());
}

export { handler as GET, handler as POST };
