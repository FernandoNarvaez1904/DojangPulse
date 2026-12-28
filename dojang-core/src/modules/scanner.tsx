import { Button } from "@/components/ui/button";
import { Delayed } from "../components/ui/loading";
import { Skeleton } from "../components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Modal } from "../components/ui/common";
import { useView } from "../lib/navigation";
type ScannerProps = {
  close: () => void;
  onScan: (value: string, barcode: boolean) => Promise<boolean>;
};
export default function Scanner(props: ScannerProps) {
  const video = useRef<HTMLVideoElement>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [playing, setPlaying] = useState(false),
    [attempt, setAttempt] = useState(0);
  const { online } = useView();
  const callback = useRef(props.onScan);
  useEffect(() => {
    callback.current = props.onScan;
  });
  useEffect(() => {
    if (!online) return;
    let stopped = false,
      lock = false,
      stop: (() => void) | undefined;
    const target = video.current;
    async function start() {
      if (!target || !navigator.mediaDevices?.getUserMedia) throw Error();
      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] =
        await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
      if (stopped) return;
      const reader = new BrowserMultiFormatReader(
        new Map([
          [
            DecodeHintType.POSSIBLE_FORMATS,
            [BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128],
          ],
        ]),
      );
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        target,
        async (result) => {
          if (!result || lock || stopped) return;
          lock = true;
          setBusy(true);
          const ok = await callback.current(
            result.getText(),
            result.getBarcodeFormat() === BarcodeFormat.CODE_128,
          );
          if (!stopped) {
            setBusy(false);
            if (!ok)
              setError("Código no válido o no disponible. Comprueba la clase.");
          }
        },
      );
      stop = () => controls.stop();
      if (stopped) stop();
    }
    start().catch(() => {
      if (!stopped)
        setError(
          "No se pudo abrir la cámara. Revisa los permisos o usa la lista de asistencia.",
        );
    });
    return () => {
      stopped = true;
      stop?.();
      if (target?.srcObject instanceof MediaStream)
        target.srcObject.getTracks().forEach((t) => t.stop());
    };
  }, [attempt, online]);
  return (
    <Modal title="Escanear carné" busy={busy} close={props.close}>
      <div className="relative scan-frame">
        <video
          className="video block"
          muted
          playsInline
          ref={video}
          onPlaying={() => setPlaying(true)}
          onEmptied={() => setPlaying(false)}
        />
        {!playing && !error && online && (
          <Delayed>
            <Skeleton
              role="status"
              aria-label="Iniciando cámara"
              className="absolute inset-0 rounded-xl"
            />
          </Delayed>
        )}
      </div>
      <p>Centra el código QR o de barras del estudiante.</p>
      <form
        className="edit"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!online || busy) return;
          const input = e.currentTarget.querySelector("input")!;
          setBusy(true);
          try {
            if (
              !(await callback.current(input.value.trim().toUpperCase(), true))
            ) {
              input.select();
              setError("Código no válido o no disponible. Comprueba la clase.");
            }
          } finally {
            setBusy(false);
          }
        }}
      >
        <Label>
          Lector USB de código de barras
          <Input
            name="barcode"
            autoComplete="off"
            maxLength={12}
            placeholder="JDK-XXXXXXXX"
            required
          />
        </Label>
        <Button variant="outline" type="submit" disabled={busy || !online}>
          Registrar código
        </Button>
      </form>
      {!online && <Alert variant="destructive">Sin conexión</Alert>}
      {error && (
        <>
          <Alert variant="destructive">{error}</Alert>
          <Button
            variant="outline"
            onClick={() => {
              setError("");
              setAttempt((n) => n + 1);
            }}
          >
            <Camera />
            Reintentar
          </Button>
        </>
      )}
    </Modal>
  );
}
