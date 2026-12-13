import { IconCheck, IconPencil, IconPlus, IconX } from "@tabler/icons-react";
import { useForm } from "@tanstack/react-form";
import { GuestNameInput, InvitationGuestsInput } from "@wedding/domain/invitation/guest";
import { Button } from "@wedding/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@wedding/ui/components/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { useId, useState, type KeyboardEvent } from "react";
import { ConfirmChange } from "./confirm-change";
import { TruncatedText } from "./truncated-text";

const decodeName = Schema.decodeUnknownResult(GuestNameInput);
const decodeGuests = Schema.decodeUnknownResult(InvitationGuestsInput);

type Checked = { readonly name: string } | { readonly message: string };

const checkName = (raw: string): Checked => {
  const result = decodeName(raw);
  return Result.isFailure(result) ? { message: result.failure.message } : { name: result.success };
};

const checkNewName = (raw: string, others: ReadonlyArray<string>): Checked => {
  const checked = checkName(raw);
  if ("message" in checked) return checked;
  const all = decodeGuests([...others, checked.name]);
  return Result.isFailure(all) ? { message: all.failure.message } : checked;
};

const keyed = (names: ReadonlyArray<string>) => {
  const seen = new Map<string, number>();
  return names.map((name, index) => {
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return { name, index, key: `${name}:${count}` };
  });
};

const EditGuestFormValues = Schema.Struct({ name: GuestNameInput });

const decodeEditGuestForm = Schema.decodeUnknownSync(EditGuestFormValues);

const isIssue = Schema.is(Schema.Struct({ message: Schema.String }));

const onEnter = (action: () => void) => (event: KeyboardEvent) => {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  event.preventDefault();
  action();
};

export function GuestNamesField({
  value,
  onChange,
  onBlur,
  errors,
}: {
  value: ReadonlyArray<string>;
  onChange: (next: Array<string>) => void;
  onBlur: () => void;
  errors: ReadonlyArray<{ readonly message: string }>;
}) {
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState<number | undefined>(undefined);
  const [removing, setRemoving] = useState<number | undefined>(undefined);

  const message = draftError ?? errors[0]?.message;

  const add = () => {
    const checked = checkNewName(draft, value);
    if ("message" in checked) {
      setDraftError(checked.message);
      return;
    }
    onChange([...value, checked.name]);
    setDraft("");
    setDraftError(undefined);
  };

  const editedName = editing === undefined ? undefined : value[editing];
  const removedName = removing === undefined ? undefined : value[removing];

  return (
    <Field data-invalid={message === undefined ? undefined : true}>
      <FieldLabel htmlFor={inputId}>Guest name</FieldLabel>
      <FieldDescription>
        Press Enter or Add to put them on the Invitation. Up to 80 characters each, and up to 20 Guests.
      </FieldDescription>
      <div className="flex gap-2">
        <Input
          id={inputId}
          value={draft}
          onValueChange={(next) => {
            setDraft(next);
            setDraftError(undefined);
          }}
          onKeyDown={onEnter(add)}
          onBlur={onBlur}
          aria-invalid={message === undefined ? undefined : true}
        />
        <Button variant="outline" onClick={add}>
          <IconPlus data-icon="inline-start" />
          Add
        </Button>
      </div>
      <FieldError>{message}</FieldError>
      {value.length > 0 && (
        <ul aria-label="Guests on this Invitation" className="flex flex-wrap gap-1">
          {keyed(value).map(({ name, index, key }) => (
            <li
              key={key}
              className="flex h-[calc(--spacing(4.75))] w-fit max-w-full items-center justify-center gap-1 rounded-[calc(var(--radius-sm)-2px)] bg-muted-foreground/10 pl-1.5 text-xs/relaxed font-medium whitespace-nowrap text-foreground"
            >
              <TruncatedText className="max-w-48">{name}</TruncatedText>
              <Button
                variant="ghost"
                size="icon-xs"
                className="-ml-1 opacity-50 hover:opacity-100"
                aria-label={`Edit ${name}`}
                onClick={() => setEditing(index)}
              >
                <IconPencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                className="-ml-1 opacity-50 hover:opacity-100"
                aria-label={`Remove ${name}`}
                onClick={() => setRemoving(index)}
              >
                <IconX />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <EditGuestDialog
        name={editedName}
        onClose={() => setEditing(undefined)}
        onSave={(next) => {
          if (editing === undefined) return;
          onChange(value.map((current, index) => (index === editing ? next : current)));
          setEditing(undefined);
        }}
      />
      <ConfirmChange
        container={document.body}
        open={removedName !== undefined}
        onOpenChange={(open) => {
          if (!open) setRemoving(undefined);
        }}
        title={`Remove ${removedName ?? ""}?`}
        description="They leave the list. Nothing is saved until you create the Invitation."
        dismiss="Cancel"
        confirm="Remove"
        pending="Removing…"
        failure="Couldn't remove the Guest."
        run={() => {
          if (removing !== undefined) onChange(value.filter((_, index) => index !== removing));
          setRemoving(undefined);
          return Promise.resolve();
        }}
      />
    </Field>
  );
}

function EditGuestDialog({
  name,
  onClose,
  onSave,
}: {
  name: string | undefined;
  onClose: () => void;
  onSave: (name: string) => void;
}) {
  return (
    <Dialog
      container={document.body}
      open={name !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Guest</DialogTitle>
          <DialogDescription>Change how this Guest's name appears on the Invitation.</DialogDescription>
        </DialogHeader>
        {name !== undefined && <EditGuestForm initial={name} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

function EditGuestForm({ initial, onSave }: { initial: string; onSave: (name: string) => void }) {
  const inputId = useId();
  const form = useForm({
    defaultValues: { name: initial },
    validators: { onSubmit: Schema.toStandardSchemaV1(EditGuestFormValues) },
    onSubmit: ({ value }) => onSave(decodeEditGuestForm(value).name),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => {
          const issues = field.state.meta.errors.filter(isIssue);
          const invalid = issues.length > 0 || undefined;
          return (
            <Field data-invalid={invalid}>
              <FieldLabel htmlFor={inputId}>Guest name</FieldLabel>
              <FieldDescription>Up to 80 characters. Spaces around it are trimmed.</FieldDescription>
              <Input
                id={inputId}
                value={field.state.value}
                onValueChange={field.handleChange}
                aria-invalid={invalid}
                autoFocus
              />
              <FieldError errors={issues} />
            </Field>
          );
        }}
      </form.Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">
          <IconCheck data-icon="inline-start" />
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
