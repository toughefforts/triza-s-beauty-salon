import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/booking/auth";
import { bookingEventBus } from "@/lib/booking/events";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      sendEvent("connected", { ok: true, userId: user.id, timestamp: new Date().toISOString() });

      const onNotify = (payload: unknown) => {
        try {
          sendEvent("notification", payload);
        } catch {
          // Stream closed
        }
      };

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat\n\n`));
        } catch {
          // Stream closed
        }
      }, 25_000);

      bookingEventBus.on("admin-notification", onNotify);

      cleanup = () => {
        clearInterval(heartbeat);
        bookingEventBus.off("admin-notification", onNotify);
      };
    },
    cancel() {
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
