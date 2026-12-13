import { Link, useMatches } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@wedding/ui/components/breadcrumb";
import { Fragment } from "react";
import { TruncatedText } from "./truncated-text";

interface Crumb {
  readonly text: string;
  readonly link?: Pick<LinkProps, "to" | "params" | "search">;
  readonly truncate?: boolean;
}

const invitations: Crumb = { text: "Invitations", link: { to: "/" } };
const rsvps: Crumb = { text: "RSVPs", link: { to: "/rsvps", search: true } };

export function AppBreadcrumbs({ only }: { only?: string }) {
  const matched = useMatches({
    select: (matches): ReadonlyArray<Crumb> => {
      const leaf = matches.at(-1);
      if (leaf?.routeId === "/$" || matches.some((match) => match.status === "notFound")) {
        return [{ text: "Page not found" }];
      }
      switch (leaf?.routeId) {
        case "/":
          return [{ text: invitations.text }];
        case "/invitations/$invitationId": {
          const label = leaf.loaderData?.label;
          return [
            invitations,
            ...(label === undefined
              ? []
              : [{ text: label, link: { to: "/", search: { q: label } }, truncate: true } satisfies Crumb]),
            { text: "Edit Guests" },
          ];
        }
        case "/rsvps":
          return [{ text: rsvps.text }];
        case "/rsvps/$invitationId": {
          const label = leaf.loaderData?.label;
          return label === undefined ? [{ text: rsvps.text }] : [rsvps, { text: label, truncate: true }];
        }
        default:
          return [];
      }
    },
  });

  const crumbs: ReadonlyArray<Crumb> = only === undefined ? matched : [{ text: only }];

  if (crumbs.length === 0) return null;

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          const linked = !last && crumb.link !== undefined;
          const text = crumb.truncate ? (
            <TruncatedText className="max-w-40 md:max-w-64" focusable={!linked}>
              {crumb.text}
            </TruncatedText>
          ) : (
            crumb.text
          );
          return (
            <Fragment key={`${crumb.link?.to}:${crumb.text}`}>
              <BreadcrumbItem className={last ? "min-w-0" : "hidden min-w-0 md:inline-flex"}>
                {!linked ? (
                  <BreadcrumbPage className="min-w-0">{text}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link {...crumb.link} />}>{text}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator className="hidden md:block" />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
