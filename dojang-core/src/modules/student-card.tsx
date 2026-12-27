import { Belt } from "../components/ui/belt";
import { ButtonLink } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useView } from "../lib/navigation";
import { ConfirmButton } from "../components/ui/confirmation";
import { useAction } from "../components/ui/common";
import { rpc, api } from "../client/client";
import { useState } from "react";
import { State } from "../components/ui/common";
import { full } from "../lib/format";
export default function StudentCard(props: { studentId: string }) {
  const { role, can } = useView(),
    action = useAction();
  const [format, set] = useState("letter");
  const query = useQuery(
    api.identification.getStudentCard.queryOptions({ input: props }),
  );
  const card = query.data;
  return (
    <div className="stack digital-pass">
      <State query={query} shape="card" />
      {card && (
        <>
          <div className="pass">
            <div className="pass-title">
              <img width={68} src="/ji-do-kwan.png" alt="Ji Do Kwan" />
              <div>
                <h2>{full(card)}</h2>
                <Belt name={card.rankName} />
              </div>
            </div>
            {(
              [
                ["QR", card.qr],
                ["Código de barras", card.barcode],
              ] as const
            ).map(([alt, svg]) => (
              <img
                key={alt}
                className="symbol"
                src={
                  "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
                }
                alt={alt}
              />
            ))}
            <code>{props.studentId}</code>
          </div>
          <ButtonLink
            variant="outline"
            href={card.url}
            target="_blank"
            rel="noreferrer"
          >
            Abrir carné público
          </ButtonLink>
          <small>
            El QR muestra el primer nombre, la inicial del apellido, el grado y
            las últimas cuatro letras o cifras del código.
          </small>
          {role === "admin" && (
            <>
              <Label>
                Formato de impresión
                <NativeSelect
                  value={format}
                  onChange={(e) => set(e.target.value)}
                >
                  <NativeSelectOption value="letter">
                    Carta · Marcas de corte
                  </NativeSelectOption>
                  <NativeSelectOption value="a4">
                    A4 · Marcas de corte
                  </NativeSelectOption>
                  <NativeSelectOption value="card">
                    Carné · 85,60 × 53,98 mm
                  </NativeSelectOption>
                  <NativeSelectOption value="bleed">
                    Imprenta · 3 mm de sangrado
                  </NativeSelectOption>
                </NativeSelect>
              </Label>
              <ButtonLink
                variant="default"
                href={"/files/card/" + props.studentId + "?format=" + format}
                download
              >
                <Download size={18} />
                Descargar carné
              </ButtonLink>
              {["letter", "a4"].includes(format) && (
                <small>
                  Imprime al 100 % a doble cara y voltea por el borde largo.
                </small>
              )}
              {can("identification.rotateCard") && (
                <ConfirmButton
                  title="¿Renovar el enlace público?"
                  description="El QR anterior dejará de funcionar. Vuelve a imprimir el carné si es necesario."
                  action="Renovar enlace"
                  disabled={action.busy}
                  onConfirm={() =>
                    void action.run(async () => {
                      await rpc.identification.rotateCard({
                        studentId: props.studentId,
                        url: card.url,
                      });
                    }, "Enlace renovado")
                  }
                >
                  Renovar enlace público
                </ConfirmButton>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
