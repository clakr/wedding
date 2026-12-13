import { createFileRoute } from "@tanstack/react-router";
import { RouteNotFound } from "../components/route-failures";

export const Route = createFileRoute("/$")({
  component: RouteNotFound,
});
