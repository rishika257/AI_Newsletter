"use client";

import { useEffect, useState } from "react";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function UnsubscribePage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const token = query.get("token");

    if (!token) {
      return;
    }

    async function unsubscribeFromToken() {
      setStatus("submitting");
      setMessage("Processing unsubscribe link...");

      try {
        const res = await fetch("/api/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json();

        if (!res.ok) {
          setStatus("error");
          setMessage(data.error || "Unable to unsubscribe with this link.");
          return;
        }

        setStatus("success");
        setMessage(data.message || "You are unsubscribed.");
      } catch (err: any) {
        setStatus("error");
        setMessage(err?.message || "Unable to complete unsubscribe request.");
      }
    }

    unsubscribeFromToken();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isValidEmail(email)) {
      setStatus("error");
      setMessage("Enter a valid email address to unsubscribe.");
      return;
    }

    setStatus("submitting");
    setMessage("Unsubscribing...");

    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Unable to unsubscribe.");
        return;
      }

      setStatus("success");
      setMessage(data.message || "You are unsubscribed.");
    } catch (err: any) {
      setStatus("error");
      setMessage(err?.message || "Unable to complete unsubscribe request.");
    }
  };

  return (
    <main style={{ padding: "56px 16px", minHeight: "100vh" }}>
      <div
        style={{
          maxWidth: 640,
          margin: "0 auto",
          background: "#ffffff",
          borderRadius: 20,
          padding: 32,
          boxShadow: "0 18px 60px rgba(15, 23, 42, 0.08)",
        }}
      >
        <h1 style={{ fontSize: 34, marginBottom: 16, color: "#111827" }}>
          Unsubscribe from Meridian
        </h1>
        <p style={{ marginBottom: 24, color: "#4b5563", lineHeight: 1.7 }}>
          Stop receiving future newsletters. Enter your email below, or click the
          unsubscribe link that was included in your newsletter.
        </p>

        <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
          <label
            htmlFor="unsubscribe-email"
            style={{ display: "block", marginBottom: 8, color: "#374151" }}
          >
            Email address
          </label>
          <input
            id="unsubscribe-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setStatus("idle");
              setMessage("");
            }}
            placeholder="you@example.com"
            autoComplete="email"
            style={{
              width: "100%",
              padding: "14px 16px",
              borderRadius: 12,
              border: "1px solid #d1d5db",
              marginBottom: 16,
              fontSize: 16,
            }}
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: "14px 20px",
              borderRadius: 12,
              background: "#7c3aed",
              color: "#ffffff",
              border: "none",
              cursor: status === "submitting" ? "not-allowed" : "pointer",
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {status === "submitting" ? "Unsubscribing..." : "Unsubscribe"}
          </button>
        </form>

        {message ? (
          <div
            style={{
              borderRadius: 14,
              padding: 18,
              background:
                status === "success" ? "#ecfdf5" : "#fef3c7",
              color: status === "success" ? "#065f46" : "#92400e",
            }}
          >
            {message}
          </div>
        ) : null}

        <div style={{ marginTop: 32, color: "#6b7280", lineHeight: 1.75 }}>
          <p style={{ margin: 0, marginBottom: 8 }}>
            We keep minimal records and never delete the subscription document so
            you can resubscribe later.
          </p>
          <p style={{ margin: 0 }}>
            If you clicked an email link, your unsubscribe request is handled
            automatically and confirmed here.
          </p>
        </div>
      </div>
    </main>
  );
}
