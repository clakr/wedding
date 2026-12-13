import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { InvitationAlreadyExists } from "@wedding/domain/invitation/create-invitation.command";
import { InvitationGuestsInput } from "@wedding/domain/invitation/guest";
import { InvitationLabelInput } from "@wedding/domain/invitation/invitation-label";
import { Button } from "@wedding/ui/components/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import { SheetFooter } from "@wedding/ui/components/sheet";
import { toast } from "@wedding/ui/components/toast";
import * as Schema from "effect/Schema";
import { useId, useRef } from "react";
import {
  createInvitation,
  newCommandId,
  newInvitationIdentity,
  type NewInvitationIdentity,
} from "../admin-api";
import { GuestNamesField } from "./guest-names-field";

/** What the form holds, decoded with the domain's own input rules. */
const NewInvitationFormValues = Schema.Struct({
  label: InvitationLabelInput,
  guests: Schema.mutable(InvitationGuestsInput),
});

const decodeForm = Schema.decodeUnknownSync(NewInvitationFormValues);

const isIssue = Schema.is(Schema.Struct({ message: Schema.String }));

/** A field's validation issues, for `FieldError`. */
const issuesOf = (errors: ReadonlyArray<unknown>) => errors.filter(isIssue);

const invalid = (errors: ReadonlyArray<unknown>) => errors.length > 0 || undefined;

export function NewInvitationForm({
  onCreated,
  onCancel,
}: {
  onCreated: (result: { listed: boolean }) => Promise<void>;
  onCancel: () => void;
}) {
  const labelId = useId();
  const navigate = useNavigate();
  const identity = useRef<Promise<NewInvitationIdentity> | undefined>(undefined);
  const attempt = useRef<{ commandId: string; details: string } | undefined>(undefined);

  const identityOnce = () => {
    identity.current ??= newInvitationIdentity().catch((error: unknown) => {
      identity.current = undefined;
      throw error;
    });
    return identity.current;
  };

  const commandIdFor = async (details: string) => {
    const previous = attempt.current;
    if (previous !== undefined && previous.details === details) return previous.commandId;
    const commandId = await newCommandId();
    attempt.current = { commandId, details };
    return commandId;
  };

  const form = useForm({
    defaultValues: { label: "", guests: [] as Array<string> },
    validators: { onSubmit: Schema.toStandardSchemaV1(NewInvitationFormValues) },
    onSubmit: async ({ value }) => {
      const { label, guests } = decodeForm(value);
      try {
        const [{ invitationId, code }, commandId] = await Promise.all([
          identityOnce(),
          commandIdFor(JSON.stringify({ label, guests })),
        ]);
        const { listed } = await createInvitation({ commandId, invitationId, code, label, guests });
        await onCreated({ listed });
      } catch (error) {
        if (Schema.is(InvitationAlreadyExists)(error)) {
          toast.info("This Invitation was already created with the earlier details.", {
            action: {
              label: "See the Invitations",
              onAction: () => navigate({ to: "/", search: (prev) => ({ ...prev, new: undefined }), replace: true }),
            },
          });
          return;
        }
        toast.error("Couldn't create the Invitation. Try again.");
      }
    },
  });

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <FieldGroup>
          <form.Field name="label">
            {(field) => (
              <Field data-invalid={invalid(field.state.meta.errors)}>
                <FieldLabel htmlFor={labelId}>Label</FieldLabel>
                <FieldDescription>Only you see this.</FieldDescription>
                <Input
                  id={labelId}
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
          <form.Field name="guests">
            {(field) => (
              <GuestNamesField
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={issuesOf(field.state.meta.errors)}
              />
            )}
          </form.Field>
        </FieldGroup>
      </div>
      <SheetFooter>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create Invitation"}
            </Button>
          )}
        </form.Subscribe>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </SheetFooter>
    </form>
  );
}
