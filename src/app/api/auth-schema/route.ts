import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

export async function GET() {
  const schema = await auth.api.generateOpenAPISchema();
  return NextResponse.json(schema);
}
