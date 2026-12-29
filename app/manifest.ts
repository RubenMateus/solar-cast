import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Solar Cast",
    short_name: "Solar Cast",
    start_url: "/",
    display: "standalone",
    background_color: "#10161d",
    theme_color: "#10161d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
