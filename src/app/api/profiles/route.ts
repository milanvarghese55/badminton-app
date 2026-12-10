import { NextResponse } from "next/server";
import { parsePublishBody } from "@/lib/publish";
import { savePublished } from "@/lib/profile-store";

export async function POST(request: Request) {
  let text: string;
  try {
    text = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Send your profile and matches to publish." },
      { status: 400 },
    );
  }
  if (text.length > 400_000) {
    return NextResponse.json(
      { error: "That scorebook is too large to publish." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { error: "Send your profile and matches to publish." },
      { status: 400 },
    );
  }

  const parsed = parsePublishBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const saved = await savePublished(
      parsed.profile,
      parsed.matches,
      parsed.previousHandle,
    );
    return NextResponse.json({
      url: `/p/${saved.profile.handle}`,
      publishedAt: saved.publishedAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Couldn't save the public profile." },
      { status: 500 },
    );
  }
}
