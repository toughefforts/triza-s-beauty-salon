import { bookingEventBus, type AvailabilityChangeEvent } from "@/lib/booking/events";

export const dynamic = "force-dynamic";

export async function GET() {
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      sendEvent("connected", { ok: true, timestamp: new Date().toISOString() });

      const onChanged = (payload: AvailabilityChangeEvent) => {
        try {
          sendEvent("availability", payload);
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

      bookingEventBus.on("availability-changed", onChanged);

      cleanup = () => {
        clearInterval(heartbeat);
        bookingEventBus.off("availability-changed", onChanged);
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
