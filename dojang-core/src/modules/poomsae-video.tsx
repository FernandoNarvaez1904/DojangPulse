import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { chapters, chapterNames } from "./lessons";
export function PoomsaeVideo({
  form,
  clip,
  title,
  poster,
  source = "Kukkiwon",
}: {
  form: string;
  clip?: string;
  title: string;
  poster: string;
  source?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [current, setCurrent] = useState(-1);
  const times = clip ? undefined : chapters[form];
  const file = clip ?? (times ? form + "full" : form);
  function jump(time: number) {
    const video = ref.current;
    if (!video) return;
    video.currentTime = time;
    void video.play().catch(() => video.focus());
  }
  const audio = form.startsWith("taegeuk-")
    ? "Doblaje de Taekwondo DCM"
    : ["koryo", "hansu", "taebaek"].includes(form)
      ? "Doblaje automático de YouTube"
      : "Narración sintética de Ji Do Kwan";
  return (
    <figure>
      <video
        ref={ref}
        onTimeUpdate={
          times
            ? (e) => {
                const elapsed = e.currentTarget.currentTime;
                setCurrent(times.filter((t) => t <= elapsed).length - 1);
              }
            : undefined
        }
        className={
          form === "golpes"
            ? "aspect-[auto_16/9] max-h-[60svh] w-full rounded-xl bg-black"
            : "aspect-video w-full rounded-xl bg-black"
        }
        controls
        playsInline
        preload="none"
        poster={poster}
        aria-label={title + " en español"}
        src={"/files/poomsae/v1/" + file + ".mp4"}
        onPlay={(e) => {
          for (const other of document.querySelectorAll("video"))
            if (other !== e.currentTarget && !other.paused) other.pause();
        }}
      />
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {source} · {audio} en español
      </figcaption>
      {times && (
        <div
          role="group"
          aria-label="Capítulos de la clase"
          className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
        >
          {[0, ...times].map((t, i) => (
            <Button
              key={t}
              variant="outline"
              aria-pressed={current === i - 1}
              className="flex-col items-start gap-1 px-3 text-left aria-pressed:border-primary aria-pressed:text-primary"
              onClick={() => jump(t)}
            >
              <span className="text-xs tabular-nums text-muted-foreground">
                {Math.floor(t / 60)}:{String(t % 60).padStart(2, "0")}
              </span>
              {i === 0 ? "Introducción" : chapterNames[i - 1]}
            </Button>
          ))}
        </div>
      )}
    </figure>
  );
}
