import { type Context, lesson, fail } from "../services/core";
import { publicId } from "../services/identity";
import { rosterRows } from "../services/roster";
import { publicRows } from "./project";
import { authorize } from "./policy";
import { rosterEvent } from "./dto";

export async function attendanceStream(
  request: Request,
  session: () => Promise<Context>,
) {
  const id = publicId.safeParse(
    new URL(request.url).searchParams.get("classId"),
  );
  if (!id.success) return fail("BAD_REQUEST");
  const classId = id.data;
  async function check() {
    const c = await session();
    await authorize(c, "attendance.getRoster");
    const s = await lesson(c, classId);
    const revision = Number(s.feed_revision);
    return { c, s, revision };
  }
  let current = await check();
  let previous = -1,
    closed = false;
  const deadline = Date.now() + 20000;
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    cancel() {
      closed = true;
    },
    async pull(controller) {
      try {
        if (previous !== -1) {
          await new Promise((r) => setTimeout(r, 3000));
          if (closed) return;
          if (request.signal.aborted || Date.now() >= deadline) {
            controller.close();
            return;
          }
          current = await check();
        }
        const { c, s, revision } = current;
        let message = ": keep-alive\n\n";
        if (previous !== revision) {
          const items = await publicRows(
            c,
            await rosterRows(c, Number(s.id)),
            "attendance.getRoster",
          );
          const event = rosterEvent.parse({
            items,
            nextCursor: null,
            state: s.state,
            windowOpen: !!s.window_id,
            revision,
          });
          message =
            "id: " +
            revision +
            "\nevent: roster\ndata: " +
            JSON.stringify(event) +
            "\n\n";
          previous = revision;
        }
        if (!closed) controller.enqueue(encoder.encode(message));
      } catch {
        // Session expiry, permission changes and removed assignments end the stream.
        if (!closed) controller.close();
      }
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store",
    },
  });
}
