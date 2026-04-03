import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import type { Patient } from "@/lib/types";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a healthcare data extraction specialist. Given raw, unstructured referral data, extract and map patient demographics into a structured JSON format.

Return ONLY valid JSON matching this exact schema:
{
  "patient": {
    "first_name": string,
    "last_name": string,
    "dob": string | null (format: YYYY-MM-DD),
    "medicare_id": string | null,
    "medicaid_id": string | null,
    "address": string | null,
    "phone": string | null,
    "emergency_contact": { "name": string | null, "phone": string | null, "relationship": string | null } | null,
    "primary_diagnosis": string | null,
    "secondary_diagnoses": string[] | null,
    "medications": [{ "name": string, "dosage": string | null, "frequency": string | null }] | null,
    "allergies": string[] | null,
    "physician": string | null,
    "payer": string | null
  },
  "referral_source": string | null
}

Rules:
- Missing fields must be null, never omitted
- Parse dates to YYYY-MM-DD format
- Split multiple diagnoses into an array
- Parse medications into structured objects with name, dosage, and frequency
- Extract emergency contact relationship from context clues (e.g., "wife" = "spouse")
- For phone numbers, preserve the original format
- Extract referral source from the referring physician or facility
- Do not invent or hallucinate data — only extract what is present`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawReferral = body.raw_referral;

    if (!rawReferral || typeof rawReferral !== "string") {
      return NextResponse.json(
        { error: "raw_referral is required and must be a string" },
        { status: 400 }
      );
    }

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Extract patient data from this referral:\n\n${rawReferral}`,
        },
      ],
    });

    const textBlock = response.content.find(
      (b): b is Anthropic.TextBlock => b.type === "text"
    );

    if (!textBlock) {
      return NextResponse.json(
        { error: "No response from AI model" },
        { status: 500 }
      );
    }

    let parsed: { patient: Patient; referral_source: string | null };
    try {
      const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found in response");
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse AI response", raw: textBlock.text },
        { status: 500 }
      );
    }

    return NextResponse.json(parsed);
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Claude API error: ${error.message}` },
        { status: error.status || 500 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
