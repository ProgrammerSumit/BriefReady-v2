import { NextResponse } from "next/server";
import { getGroqModelName, getModelName } from "@/lib/gemini-json";

export async function GET() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const groqKey = process.env.GROQ_API_KEY?.trim() || "";
  const model = getModelName();
  const groqModel = getGroqModelName();

  return NextResponse.json({
    configured: geminiKey.length > 0 || groqKey.length > 0,
    model: geminiKey.length > 0 ? model : groqModel,
    geminiConfigured: geminiKey.length > 0,
    groqConfigured: groqKey.length > 0,
    groqModel,
  });
}
