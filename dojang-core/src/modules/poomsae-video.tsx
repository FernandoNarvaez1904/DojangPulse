export function PoomsaeVideo({
  form,
  start,
  title,
  poster,
}: {
  form: string;
  start?: number;
  title: string;
  poster: string;
}) {
  const audio = form.startsWith("taegeuk-")
    ? "Doblaje de Taekwondo DCM"
    : ["koryo", "hansu", "taebaek"].includes(form)
      ? "Doblaje automático de YouTube"
      : "Narración sintética de Ji Do Kwan";
  return (
    <figure>
      <video
        className="aspect-video w-full rounded-xl bg-black"
        controls
        playsInline
        preload="none"
        poster={poster}
        aria-label={title + " en español"}
        src={"/files/poomsae/v1/" + form + (start ? "-" + start : "") + ".mp4"}
        onPlay={(e) => {
          for (const other of document.querySelectorAll("video"))
            if (other !== e.currentTarget && !other.paused) other.pause();
        }}
      />
      <figcaption className="mt-2 text-xs text-muted-foreground">
        Kukkiwon · {audio} en español
      </figcaption>
    </figure>
  );
}
