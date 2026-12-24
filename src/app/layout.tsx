import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoDraft — AI & ML Club, DPCOE",
  description:
    "Official document generator and zero-API-key MCP server for AI & ML Club, Dhole Patil College of Engineering.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs Guide (llms.txt)"
          href="/llms.txt"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
