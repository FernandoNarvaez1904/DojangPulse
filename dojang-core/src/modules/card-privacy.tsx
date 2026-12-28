import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Modal, State, useAction } from "../components/ui/common";
import { rpc } from "../client/client";
import { cardFields, cardLabels, type CardField } from "../lib/card-visibility";

const title = "Privacidad del carné público";
export function CardPrivacy({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {title}
      </Button>
      {open && <Settings studentId={studentId} close={() => setOpen(false)} />}
    </>
  );
}
function Settings({
  studentId,
  close,
}: {
  studentId: string;
  close: () => void;
}) {
  const q = useQuery({
    queryKey: ["card-visibility", studentId],
    queryFn: () => rpc.me.getCardVisibility({ studentId }),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [draft, setDraft] = useState<{
    previous: CardField[];
    fields: CardField[];
  }>();
  const action = useAction();
  const fields = draft?.fields ?? q.data?.fields;
  const dirty =
    draft &&
    cardFields.some(
      (k) => draft.previous.includes(k) !== draft.fields.includes(k),
    );
  return (
    <Modal title={title} close={close} dirty={dirty} busy={action.busy}>
      <State query={q} shape="fields" />
      {fields && (
        <>
          <div className="overflow-y-auto max-h-[55dvh]">
            <p className="text-sm">
              Marca lo que verá cualquier persona con el enlace o el QR de este
              estudiante. Los cambios también se aplican a los códigos ya
              impresos.
            </p>
            {cardFields.map((key) => (
              <Label
                key={key}
                className="flex flex-row min-h-11 items-center gap-3 border-b py-2 cursor-pointer"
              >
                <Checkbox
                  aria-label={cardLabels[key]}
                  className="size-5 accent-blue-700"
                  disabled={action.busy}
                  checked={fields.includes(key)}
                  onCheckedChange={(checked) =>
                    setDraft({
                      previous: draft?.previous ?? fields,
                      fields: checked
                        ? [...fields, key]
                        : fields.filter((k) => k !== key),
                    })
                  }
                />
                {cardLabels[key]}
              </Label>
            ))}
          </div>
          <Button
            disabled={!dirty || action.busy}
            onClick={async () => {
              if (
                draft &&
                (await action.run(async () => {
                  await rpc.me.updateCardVisibility({ studentId, ...draft });
                }))
              )
                close();
            }}
          >
            Guardar
          </Button>
        </>
      )}
    </Modal>
  );
}
