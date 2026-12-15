import { ImageResponse } from "next/og";

export const alt = "Naufal Ananta, S.Kom. — Backend & Full-Stack Software Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#050506",
          color: "#f5f5f7",
          fontFamily: "sans-serif",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
            paddingBottom: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 40,
                height: 40,
                border: "1px solid #ea580c",
                background: "#0b0b0e",
                color: "#facc15",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              NA
            </div>
            <div style={{ fontSize: 18, color: "#a1a1aa", letterSpacing: 3 }}>
              NAUFALANANTA.SOFTWARE
            </div>
          </div>
          <div style={{ fontSize: 16, color: "#facc15", letterSpacing: 2 }}>
            IEEE XPLORE · #11804203
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 92,
              fontWeight: 700,
              letterSpacing: -3,
              lineHeight: 1.0,
              color: "#f5f5f7",
            }}
          >
            Naufal Ananta
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#a1a1aa",
              marginTop: 22,
              lineHeight: 1.4,
              maxWidth: 880,
            }}
          >
            Backend &amp; Full-Stack Software Engineer — transactional systems, EMVCo payment
            gateways, and benchmarked NestJS microservices.
          </div>
          <div
            style={{
              width: 240,
              height: 3,
              marginTop: 32,
              background: "linear-gradient(90deg, #7c3aed 0%, #ea580c 55%, #facc15 100%)",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: 22,
            fontSize: 16,
            color: "#71717a",
            letterSpacing: 2,
          }}
        >
          <div>NESTJS · EXPRESS · NEXT.JS · POSTGRESQL · DOCKER</div>
          <div style={{ color: "#a1a1aa" }}>PURWOKERTO, ID</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
