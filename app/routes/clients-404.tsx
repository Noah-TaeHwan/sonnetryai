import type { Route } from "./+types/clients-404";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Not Found" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  // Return 404 for all clients requests (DevTools, etc.)
  throw new Response("Not Found", { status: 404 });
}

export default function Clients404Page() {
  return null;
}