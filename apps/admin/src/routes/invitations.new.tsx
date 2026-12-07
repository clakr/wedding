import { useForm } from "@tanstack/react-form";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { InvitationAlreadyExists } from "@wedding/domain/invitation/create-invitation.command";
import { InvitationGuestsInput } from "@wedding/domain/invitation/guest";
import { InvitationLabelInput } from "@wedding/domain/invitation/invitation-label";
import { Button } from "@wedding/ui/components/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import * as Schema from "effect/Schema";
import { useId, useRef, useState } from "react";
import {
  createInvitation,
  newCommandId,
  newInvitationIdentity,
  type NewInvitationIdentity,
} from "../admin-api";

export const Route = createFileRoute("/invitations/new")({
  component: NewInvitation,
});

/** What the form holds, decoded with the domain's own input rules. */
const NewInvitationForm = Schema.Struct({
  label: InvitationLabelInput,
  guests: Schema.mutable(InvitationGuestsInput),
});

const decodeForm = Schema.decodeUnknownSync(NewInvitationForm);

const isIssue = Schema.is(Schema.Struct({ message: Schema.String }));

/** A field's validation issues, for `FieldError`. */
const issuesOf = (errors: ReadonlyArray<unknown>) => errors.filter(isIssue);

const invalid = (errors: ReadonlyArray<unknown>) => errors.length > 0 || undefined;

function NewInvitation() {
  const navigate = useNavigate();
  const labelId = useId();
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
    validators: { onSubmit: Schema.toStandardSchemaV1(NewInvitationForm) },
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
        await navigate(listed ? { to: "/" } : { to: "/", search: { created: true } });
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
    <main className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">New Invitation</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup>
          <form.Field name="label">
            {(field) => (
              <Field data-invalid={invalid(field.state.meta.errors)}>
                <FieldLabel htmlFor={labelId}>Label (only you see this)</FieldLabel>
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
          <form.Field name="guests" mode="array">
            {(guests) => (
              <FieldSet>
                <FieldLegend>Guests</FieldLegend>
                {guests.state.value.map((_, index) => (
                  <form.Field key={index} name={`guests[${index}]`}>
                    {(field) => (
                      <Field data-invalid={invalid(field.state.meta.errors)}>
                        <div className="flex gap-2">
                          <Input
                            aria-label={`Guest ${index + 1} name`}
                            value={field.state.value}
                            onValueChange={field.handleChange}
                            onBlur={field.handleBlur}
                            aria-invalid={invalid(field.state.meta.errors)}
                          />
                          {guests.state.value.length > 1 && (
                            <Button variant="outline" onClick={() => guests.removeValue(index)}>
                              Remove
                            </Button>
                          )}
                        </div>
                        <FieldError errors={issuesOf(field.state.meta.errors)} />
                      </Field>
                    )}
                  </form.Field>
                ))}
                <Button variant="outline" className="self-start" onClick={() => guests.pushValue("")}>
                  Add Guest
                </Button>
                <FieldError errors={issuesOf(guests.state.meta.errors)} />
              </FieldSet>
            )}
          </form.Field>
          {reused && (
            <p className="text-xs/relaxed text-muted-foreground">
              This Invitation was already created with the earlier details.{" "}
              <Link to="/" className="underline underline-offset-4">
                See the Invitations
              </Link>
              .
            </p>
          )}
          {failed && <FieldError>Couldn't create the Invitation. Try again.</FieldError>}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button type="submit" className="self-start" disabled={isSubmitting}>
                {isSubmitting ? "Creating…" : "Create Invitation"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
      </form>
    </main>
  );
}
