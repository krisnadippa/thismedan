import { ImageResponse } from "next/og";

export const alt = "KOSTMEDAN — Hunian Kost Kota Medan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#FFF4F1",
          padding: "60px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            backgroundColor: "#FFBD12",
            border: "6px solid #18191F",
            borderRadius: "32px",
            padding: "48px 64px",
            boxShadow: "0 12px 0 #18191F",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "96px",
              height: "96px",
              backgroundColor: "#FFFFFF",
              border: "5px solid #18191F",
              borderRadius: "24px",
              marginBottom: "24px",
              fontSize: "44px",
              fontWeight: 900,
              color: "#18191F",
            }}
          >
            KM
          </div>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 900,
              color: "#18191F",
              letterSpacing: "-0.02em",
            }}
          >
            KOSTMEDAN
          </div>
          <div
            style={{
              fontSize: "26px",
              fontWeight: 700,
              color: "#18191F",
              marginTop: "12px",
            }}
          >
            Hunian Kost Nyaman &amp; Terkelola Rapi di Kota Medan
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
