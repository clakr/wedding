import { useForm } from "@tanstack/react-form";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { GuestName, guestCount } from "@wedding/domain/invitation/guest";
import { InvitationLabel } from "@wedding/domain/invitation/invitation-label";
import { Button } from "@wedding/ui/components/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";
import { useId, useState } from "react";
import { createInvitation } from "../admin-api";

export const Route = createFileRoute("/invitations/new")({
  component: NewInvitation,
});

const trimmedTo = <S extends Schema.Codec<string, string>>(schema: S) =>
  Schema.String.pipe(Schema.decodeTo(schema, SchemaTransformation.trim()));

/** What the form holds, decoded with the domain's own rules after trimming. */
const NewInvitationForm = Schema.Struct({
  label: trimmedTo(InvitationLabel),
  guests: Schema.mutable(Schema.Array(trimmedTo(GuestName))).check(...guestCount),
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

  const form = useForm({
    defaultValues: { label: "", guests: [""] },
    validators: { onSubmit: Schema.toStandardSchemaV1(NewInvitationForm) },
    onSubmit: async ({ value }) => {
      setFailed(false);
      const { label, guests } = decodeForm(value);
      try {
        await createInvitation({ label, guests });
        await navigate({ to: "/" });
      } catch {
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
