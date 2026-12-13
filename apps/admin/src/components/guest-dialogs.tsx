import { useForm } from "@tanstack/react-form";
import { GuestNameInput, INVITATION_CAPACITY } from "@wedding/domain/invitation/guest";
import { GuestNotFound } from "@wedding/domain/invitation/guest-not-found.rejection";
import { InvitationFull } from "@wedding/domain/invitation/invitation-full.rejection";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import * as Schema from "effect/Schema";
import { useId, useRef, useState, type ReactNode } from "react";
import { newCommandId } from "../admin-api";

const GuestNameFormValues = Schema.Struct({ name: GuestNameInput });

const decodeForm = Schema.decodeUnknownSync(GuestNameFormValues);

const isIssue = Schema.is(Schema.Struct({ message: Schema.String }));

const issuesOf = (errors: ReadonlyArray<unknown>) => errors.filter(isIssue);

const invalid = (errors: ReadonlyArray<unknown>) => errors.length > 0 || undefined;

const failureOf = (error: unknown, fallback: string) => {
  if (Schema.is(InvitationFull)(error)) {
    return `The Invitation already holds ${INVITATION_CAPACITY} people, counting open Plus-one slots.`;
  }
  if (Schema.is(GuestNotFound)(error)) return "This Guest is no longer on the Invitation. Reload the page.";
  return fallback;
};

interface GuestNameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  initialName: string;
  hint: string;
  submit: string;
  pending: string;
  failure: string;
  save: (input: { name: string; commandId: string }) => Promise<void>;
}

export function GuestNameDialog(props: GuestNameDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription>{props.description}</DialogDescription>
        </DialogHeader>
        {props.open && <GuestNameForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function GuestNameForm({ initialName, hint, submit, pending, failure, save, onOpenChange }: GuestNameDialogProps) {
  const nameId = useId();
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const attempt = useRef<{ commandId: string; name: string } | undefined>(undefined);

  const commandIdFor = async (name: string) => {
    if (attempt.current?.name === name) return attempt.current.commandId;
    const commandId = await newCommandId();
    attempt.current = { commandId, name };
    return commandId;
  };

  const form = useForm({
    defaultValues: { name: initialName },
    validators: { onSubmit: Schema.toStandardSchemaV1(GuestNameFormValues) },
    onSubmit: async ({ value }) => {
      setFailed(undefined);
      const { name } = decodeForm(value);
      try {
        await save({ name, commandId: await commandIdFor(name) });
        onOpenChange(false);
      } catch (error) {
        setFailed(failureOf(error, failure));
      }
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => (
            <Field data-invalid={invalid(field.state.meta.errors)}>
              <FieldLabel htmlFor={nameId}>Name</FieldLabel>
              <FieldDescription>{hint}</FieldDescription>
              <Input
                id={nameId}
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                aria-invalid={invalid(field.state.meta.errors)}
                autoFocus
              />
              <FieldError errors={issuesOf(field.state.meta.errors)} />
            </Field>
          )}
        </form.Field>
        {failed !== undefined && <FieldError>{failed}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? pending : submit}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
