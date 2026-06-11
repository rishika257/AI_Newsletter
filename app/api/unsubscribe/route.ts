import { MongoClient } from "mongodb";
import { verifyUnsubscribeToken } from "@/app/lib/mailer";

const client = new MongoClient(process.env.MONGODB_URI!);
export const runtime = "nodejs";

async function markUnsubscribed(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  await client.connect();
  const collection = client.db("ai_newsletter").collection("subscribers");

  await collection.updateOne(
    { email: normalizedEmail },
    {
      $set: {
        active: false,
        unsubscribedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );
}

export async function POST(req: Request) {
  try {
    const { email, token } = await req.json();

    if (!email && !token) {
      return Response.json(
        { error: "Email or token is required to unsubscribe." },
        { status: 400 }
      );
    }

    let resolvedEmail = email;

    if (token) {
      const verifiedEmail = verifyUnsubscribeToken(String(token));
      if (!verifiedEmail) {
        return Response.json(
          { error: "Invalid or expired unsubscribe link." },
          { status: 400 }
        );
      }
      resolvedEmail = verifiedEmail;
    }

    if (!resolvedEmail || !resolvedEmail.includes("@")) {
      return Response.json({ error: "Invalid email." }, { status: 400 });
    }

    await markUnsubscribed(resolvedEmail);

    return Response.json({
      message:
        "You have been unsubscribed. Future newsletters will no longer be sent to this address.",
    });
  } catch (err: any) {
    console.error("[Unsubscribe] Error:", err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return Response.json({ error: "Missing unsubscribe token." }, { status: 400 });
    }

    const verifiedEmail = verifyUnsubscribeToken(token);

    if (!verifiedEmail) {
      return Response.json(
        { error: "Invalid or expired unsubscribe link." },
        { status: 400 }
      );
    }

    await markUnsubscribed(verifiedEmail);

    return Response.json({
      message:
        "You have been unsubscribed. Future newsletters will no longer be sent to this address.",
    });
  } catch (err: any) {
    console.error("[Unsubscribe GET] Error:", err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
