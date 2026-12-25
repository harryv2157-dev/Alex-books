import { PRACTICE_NAME } from "@/lib/brand";

export function GET() {
  return Response.json(
    {
      id: "/practice",
      name: PRACTICE_NAME,
      short_name: PRACTICE_NAME,
      description: "Turn the books you've read into things you can do.",
      start_url: "/practice",
      scope: "/practice",
      display: "standalone",
      background_color: "#f2f5ea",
      theme_color: "#f2f5ea",
      icons: [{ src: "/practice-icon.svg", sizes: "any", type: "image/svg+xml" }],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
