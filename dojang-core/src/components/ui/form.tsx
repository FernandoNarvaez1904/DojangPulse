import { Belt } from "./belt";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { ReactNode } from "react";
import { Modal, useAction, State, type QueryState } from "./common";
import { toMinor } from "../../lib/format";
import { useView } from "../../lib/navigation";

export type Field = {
  name: string;
  label: string;
  type?:
    | "date"
    | "time"
    | "number"
    | "email"
    | "tel"
    | "text"
    | "month"
    | "textarea"
    | "money";
  min?: number;
  max?: number;
  placeholder?: string;
  optional?: boolean;
  showFor?: { name: string; values: string[] };
  initial?: string;
  source?: QueryState;
  options?: [string, string][];
};
type FormProps = {
  title: string;
  fields: Field[];
  submit: (values: Record<string, string>) => Promise<unknown>;
  close: () => void;
  children?: ReactNode;
  button?: string;
  success?: string;
};
export const reason: Field = {
  name: "reason",
  label: "Motivo",
  type: "textarea",
};
export function EditForm(props: FormProps) {
  const { online, school } = useView(),
    act = useAction();
  const schema = z
    .object(
      Object.fromEntries(
        props.fields.map((f) => [
          f.name,
          z
            .string()
            .trim()
            .refine(
              (value) =>
                !value
                  ? !!f.optional
                  : f.type === "email"
                    ? z.email().safeParse(value).success
                    : f.type === "number"
                      ? Number.isSafeInteger(Number(value)) &&
                        Number(value) >= (f.min ?? 0) &&
                        Number(value) <= (f.max ?? 1e12)
                      : f.type === "money"
                        ? Number.isSafeInteger(toMinor(value, school.precision))
                        : f.options
                          ? f.options.some((o) => o[0] === value)
                          : true,
              "Verifica este campo.",
            ),
        ]),
      ),
    )
    .superRefine((data, ctx) => {
      for (const f of props.fields) {
        if (
          f.showFor?.values.includes(data[f.showFor.name] ?? "") &&
          !data[f.name]
        ) {
          ctx.addIssue({
            code: "custom",
            path: [f.name],
            message: "Completa este campo.",
          });
        }
      }
    });
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<Record<string, string>>({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(
      props.fields.map((f) => [f.name, f.initial ?? ""]),
    ),
  });
  const values = useWatch({ control });
  return (
    <Modal
      title={props.title}
      busy={act.busy}
      dirty={isDirty}
      close={props.close}
    >
      <form
        className="edit"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          if (
            await act.run(async () => {
              await props.submit(values);
            }, props.success)
          )
            props.close();
        })}
      >
        {props.children}
        {props.fields.map((f) => {
          if (
            f.showFor &&
            !f.showFor.values.includes(values[f.showFor.name] ?? "")
          )
            return null;
          if (f.source && (f.source.isPending || f.source.error))
            return (
              <div key={f.name} className="grid gap-1.5">
                <span className="text-sm font-bold">{f.label}</span>
                <State query={f.source} shape="select" />
              </div>
            );
          const input = {
            ...register(f.name),
            required: !f.optional,
            placeholder: f.placeholder,
            "aria-invalid": !!errors[f.name],
          };
          return (
            <Label key={f.name}>
              {f.label}
              {f.optional && !f.showFor ? " (opcional)" : ""}
              {f.options ? (
                <>
                  <NativeSelect {...input}>
                    <NativeSelectOption value="">
                      Seleccionar…
                    </NativeSelectOption>
                    {f.options.map(([value, name]) => (
                      <NativeSelectOption key={value} value={value}>
                        {name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <Belt code={values[f.name]} iconOnly />{" "}
                </>
              ) : f.type === "textarea" ? (
                <Textarea {...input} maxLength={200} />
              ) : (
                <Input
                  {...input}
                  type={f.type === "money" ? "text" : (f.type ?? "text")}
                  inputMode={f.type === "money" ? "decimal" : undefined}
                  min={f.min}
                  max={f.max}
                  maxLength={200}
                />
              )}
              {errors[f.name] && (
                <small role="alert">{String(errors[f.name]?.message)}</small>
              )}
            </Label>
          );
        })}
        {act.error && <Alert variant="destructive">{act.error}</Alert>}
        <Button
          type="submit"
          variant="action"
          disabled={
            !online ||
            props.fields.some((f) => f.source?.isPending || !!f.source?.error)
          }
          busy={act.busy}
        >
          {props.button ?? "Guardar"}
        </Button>
      </form>
    </Modal>
  );
}
