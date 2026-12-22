import { ImageResponse } from "next/og";

export const alt = "CareerLift — Fix your CV and write cover letters for real jobs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
        width: "100%",
        height: "100%",
        backgroundColor: "black",
        color: "white",
        padding: "80px",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "96px",
          height: "96px",
          border: "4px solid white",
          borderRadius: "16px",
          fontSize: "40px",
          fontWeight: 700,
          marginBottom: "40px",
        }}
      >
        CL
      </div>
      <div style={{ fontSize: "72px", fontWeight: 700, letterSpacing: "-2px" }}>CareerLift</div>
      <div style={{ fontSize: "32px", marginTop: "20px", maxWidth: "900px" }}>
        Fix your CV and write cover letters for real jobs.
      </div>
    </div>,
    { ...size },
  );
}
