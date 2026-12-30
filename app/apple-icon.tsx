import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 14, paddingBottom: 40, background: "#15110d" }}>
        {[40, 96, 65].map((height) => (
          <div key={height} style={{ width: 28, height, borderRadius: 6, background: "#ffc65c" }} />
        ))}
      </div>
    ),
    size,
  );
}
