import { IconPlus, IconX } from "@tabler/icons-react";
import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { InvitationAlreadyExists } from "@wedding/domain/invitation/create-invitation.command";
import { InvitationGuestsInput } from "@wedding/domain/invitation/guest";
import { InvitationLabelInput } from "@wedding/domain/invitation/invitation-label";
import { Button } from "@wedding/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldTitle,
} from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@wedding/ui/components/input-group";
import { SheetFooter } from "@wedding/ui/components/sheet";
import * as Schema from "effect/Schema";
import { useId, useRef, useState } from "react";
import {
  createInvitation,
  newCommandId,
  newInvitationIdentity,
  type NewInvitationIdentity,
} from "../admin-api";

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
  const guestsId = useId();
  const [failed, setFailed] = useState(false);
  const [reused, setReused] = useState(false);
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
    defaultValues: { label: "", guests: [""] },
    validators: { onSubmit: Schema.toStandardSchemaV1(NewInvitationFormValues) },
    onSubmit: async ({ value }) => {
      setFailed(false);
      setReused(false);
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
          setReused(true);
          return;
        }
        setFailed(true);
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
                <Input
                  id={labelId}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  onBlur={field.handleBlur}
                  aria-invalid={invalid(field.state.meta.errors)}
                  autoFocus
                />
                <FieldDescription>Only you see this.</FieldDescription>
                <FieldError errors={issuesOf(field.state.meta.errors)} />
              </Field>
            )}
          </form.Field>
          <form.Field name="guests" mode="array">
            {(guests) => (
              <FieldSet aria-labelledby={guestsId}>
                <div className="flex items-center justify-between gap-2">
                  <FieldTitle id={guestsId}>Guests</FieldTitle>
                  <Button variant="ghost" size="xs" onClick={() => guests.pushValue("")}>
                    <IconPlus data-icon="inline-start" />
                    Add Guest
                  </Button>
                </div>
                {guests.state.value.map((_, index) => (
                  <form.Field key={index} name={`guests[${index}]`}>
                    {(field) => (
                      <Field data-invalid={invalid(field.state.meta.errors)}>
                        <InputGroup>
                          <InputGroupInput
                            aria-label={`Guest ${index + 1} name`}
                            value={field.state.value}
                            onValueChange={field.handleChange}
                            onBlur={field.handleBlur}
                            aria-invalid={invalid(field.state.meta.errors)}
                          />
                          {guests.state.value.length > 1 && (
                            <InputGroupAddon align="inline-end">
                              <InputGroupButton
                                size="icon-xs"
                                aria-label={`Remove Guest ${index + 1}`}
                                onClick={() => guests.removeValue(index)}
                              >
                                <IconX />
                              </InputGroupButton>
                            </InputGroupAddon>
                          )}
                        </InputGroup>
                        <FieldError errors={issuesOf(field.state.meta.errors)} />
                      </Field>
                    )}
                  </form.Field>
                ))}
                <FieldError errors={issuesOf(guests.state.meta.errors)} />
              </FieldSet>
            )}
          </form.Field>
          {reused && (
            <p className="text-xs/relaxed text-muted-foreground">
              This Invitation was already created with the earlier details.{" "}
              <Link
                to="/"
                search={(prev) => ({ ...prev, new: undefined })}
                replace
                className="underline underline-offset-4"
              >
                See the Invitations
              </Link>
              .
            </p>
          )}
          {failed && <FieldError>Couldn't create the Invitation. Try again.</FieldError>}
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
