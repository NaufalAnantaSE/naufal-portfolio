import { ImageResponse } from "next/og";

export const alt =
  "Naufal Ananta, S.Kom. — Backend & Full-Stack Systems Engineer (NestJS, TypeScript, PostgreSQL, gRPC)";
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
              fontSize: 88,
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
              fontWeight: 600,
              color: "#f5f5f7",
              marginTop: 18,
              lineHeight: 1.25,
            }}
          >
            Backend &amp; Full-Stack Systems Engineer
          </div>
          <div
            style={{
              fontSize: 22,
              color: "#a1a1aa",
              marginTop: 10,
              lineHeight: 1.45,
              maxWidth: 920,
            }}
          >
            NestJS, TypeScript, PostgreSQL, and gRPC — shipping 3-app transactional POS ledgers,
            stateless EMVCo QRIS gateways, and +45.9% peak gRPC research.
          </div>
          <div
            style={{
              width: 240,
              height: 3,
              marginTop: 28,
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
            color: "#82828c",
            letterSpacing: 2,
          }}
        >
          <div>NESTJS · TYPESCRIPT · POSTGRESQL · GRPC · NEXT.JS · DOCKER</div>
          <div style={{ color: "#a1a1aa" }}>PURWOKERTO, ID</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
