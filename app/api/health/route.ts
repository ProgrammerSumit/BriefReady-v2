import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";

  return NextResponse.json({
    configured: apiKey.length > 0,
    model,
  });
}
