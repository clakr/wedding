import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { IDENTITY_HEADER } from "../access";

const getSignedInEmail = createServerFn().handler(() => getRequestHeader(IDENTITY_HEADER) ?? null);

export const Route = createFileRoute("/")({
  loader: () => getSignedInEmail(),
  component: Home,
});

function Home() {
  const email = Route.useLoaderData();
  return (
    <main>
      <h1>Wedding admin</h1>
      <p>Signed in as {email}.</p>
    </main>
  );
}
