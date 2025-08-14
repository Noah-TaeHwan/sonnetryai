import type { Route } from "./+types/well-known-404";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Not Found" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  // Return 404 for all .well-known requests (DevTools, etc.)
  throw new Response("Not Found", { status: 404 });
}

export default function WellKnown404Page() {
  return null;
}