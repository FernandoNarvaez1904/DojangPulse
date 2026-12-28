import { Belt } from "../components/ui/belt";
import { ButtonLink } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import { Download, ArrowUpRight } from "lucide-react";
import { useView } from "../lib/navigation";
import { ConfirmButton } from "../components/ui/confirmation";
import { Avatar, useAction } from "../components/ui/common";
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
          <div className="pass-title">
            <Avatar
              name={full(card)}
              image={
                can("students.get") ? "/files/photo/" + props.studentId : null
              }
            />
            <div>
              <h2>
                {card.firstName}
                <br />
                {card.lastName}
              </h2>
              <Belt name={card.rankName} />
            </div>
          </div>
          <figure className="pass-attendance">
            <figcaption>Registro de asistencia</figcaption>
            <img
              src={
                "data:image/svg+xml;charset=utf-8," +
                encodeURIComponent(card.barcode)
              }
              alt="Código de barras"
            />
            <code>{props.studentId}</code>
          </figure>
          <div className="pass-verification">
            <img
              src={
                "data:image/svg+xml;charset=utf-8," +
                encodeURIComponent(card.qr)
              }
              alt="QR"
            />
            <div>
              <h3>Verificación</h3>
              <p>
                Cualquier persona con el QR puede ver tu foto, nombre, fecha de
                nacimiento, grado, datos médicos y contactos de emergencia.
              </p>
              <a href={card.url} target="_blank" rel="noreferrer">
                Abrir carné público <ArrowUpRight size={16} aria-hidden />
              </a>
            </div>
          </div>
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
