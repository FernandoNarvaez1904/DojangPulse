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
import { Fragment, useId, type ReactNode } from "react";
import { DialogClose } from "./dialog";
import { Check, LoaderCircle } from "lucide-react";
import { Modal, useAction, State, type QueryState } from "./common";
import { useView } from "../../lib/navigation";

export type Field = {
  name: string;
  label: string;
  section?: string;
  half?: boolean;
  type?: "date" | "time" | "number" | "email" | "tel" | "text" | "textarea";
  decimal?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  optional?: boolean;
  showFor?: { name: string; values: string[] };
  initial?: string;
  onSelect?: (value: string) => void;
  source?: QueryState;
  options?: [string, string][];
  multiple?: boolean;
};
type FormProps = {
  title: ReactNode;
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
  const { online } = useView(),
    act = useAction();
  const formId = useId();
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
                      ? (f.decimal
                          ? Number.isFinite(Number(value))
                          : Number.isSafeInteger(Number(value))) &&
                        Number(value) >= (f.min ?? 0) &&
                        Number(value) <= (f.max ?? 1e12)
                      : f.options
                        ? (f.multiple ? value.split(",") : [value]).every((v) =>
                            f.options!.some((o) => o[0] === v),
                          )
                        : true,
              f.type === "email"
                ? "Escribe un correo válido."
                : f.type === "number"
                  ? f.decimal
                    ? "Escribe un número positivo."
                    : "Escribe un número entero dentro del rango permitido."
                  : f.options
                    ? "Selecciona una opción."
                    : "Completa este campo.",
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
    setValue,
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
        <div className="field-grid">
          {props.fields.map((f) => {
            if (
              f.showFor &&
              !f.showFor.values.includes(values[f.showFor.name] ?? "")
            )
              return null;
            const fieldLabel = (
              <span className="field-label">
                {f.label}
                {f.optional && !f.showFor && <span>Opcional</span>}
              </span>
            );
            const errorId = formId + "-" + f.name;
            const input = {
              ...register(f.name, {
                onChange: (event) => f.onSelect?.(event.target.value),
              }),
              required: !f.optional || !!f.showFor,
              "aria-describedby": errors[f.name] ? errorId : undefined,

              placeholder: f.placeholder,
              "aria-invalid": !!errors[f.name],
            };
            return (
              <Fragment key={f.name}>
                {f.section && <h3 className="field-heading">{f.section}</h3>}
                <div className={f.half ? "form-field half" : "form-field"}>
                  {f.source && (f.source.isPending || f.source.error) ? (
                    <div className="grid gap-1.5">
                      {fieldLabel}
                      <State query={f.source} shape="select" />
                    </div>
                  ) : f.multiple && f.options ? (
                    <fieldset
                      aria-describedby={input["aria-describedby"]}
                      className="min-w-0"
                    >
                      <legend className="field-label mb-2">{f.label}</legend>
                      <div className="grid grid-cols-4 gap-2">
                        {f.options.map(([value, name]) => {
                          const chosen =
                            values[f.name]?.split(",").filter(Boolean) ?? [];
                          return (
                            <Button
                              key={value}
                              type="button"
                              variant="outline"
                              className="aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                              aria-label={name}
                              aria-pressed={chosen.includes(value)}
                              onClick={() =>
                                setValue(
                                  f.name,
                                  (chosen.includes(value)
                                    ? chosen.filter((v) => v !== value)
                                    : [...chosen, value]
                                  ).join(","),
                                  { shouldDirty: true, shouldValidate: true },
                                )
                              }
                            >
                              {name.slice(0, 3)}
                            </Button>
                          );
                        })}
                      </div>
                    </fieldset>
                  ) : (
                    <Label>
                      {fieldLabel}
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
                          type={f.type ?? "text"}
                          step={f.decimal ? "any" : undefined}
                          min={f.min}
                          max={f.max}
                          maxLength={200}
                        />
                      )}
                    </Label>
                  )}
                  {errors[f.name] && (
                    <small id={errorId} role="alert">
                      {String(errors[f.name]?.message)}
                    </small>
                  )}
                </div>
              </Fragment>
            );
          })}
        </div>
        {act.error && <Alert variant="destructive">{act.error}</Alert>}
        <div className="form-actions">
          <DialogClose
            disabled={act.busy}
            render={<Button variant="outline" />}
          >
            Cancelar
          </DialogClose>
          <Button
            type="submit"
            variant="action"
            disabled={
              !online ||
              props.fields.some((f) => f.source?.isPending || !!f.source?.error)
            }
            busy={act.busy}
          >
            {act.busy ? (
              <LoaderCircle
                size={16}
                className="motion-safe:animate-spin"
                aria-hidden
              />
            ) : (
              <Check size={16} aria-hidden />
            )}
            {props.button ?? "Guardar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
