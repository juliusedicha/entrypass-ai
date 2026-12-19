import Shell from "./discovery";
import "@tensorpass/aiconnect-react/styles.css";
import "./globals.css";
export const metadata = {
  title: "EntryPass AI · Discover events in Nigeria",
  description: "Explore a fictional Nigerian event guide with your own AI.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG">
      <head>
        <link
          rel="preload"
          href="/font.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
