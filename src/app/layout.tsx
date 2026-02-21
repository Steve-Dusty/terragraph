import type { Metadata } from "next";
import "./globals.css";
import "mapbox-gl/dist/mapbox-gl.css";
import "@copilotkit/react-ui/styles.css";
import CopilotKitWrapper from "./components/CopilotKitWrapper";

export const metadata: Metadata = {
  title: "TerraGraph — Environmental Intelligence Platform",
  description: "Real-time environmental threat monitoring and multi-agent analysis",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <CopilotKitWrapper>
          {children}
        </CopilotKitWrapper>
        <div className="scanline-overlay" />
      </body>
    </html>
  );
}
