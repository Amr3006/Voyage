import tokens from "../../../docs/05-design/design-tokens.json";
const palette = Object.fromEntries(
  Object.entries(tokens.color.light)
    .filter(([, v]) => typeof v === "string")
    .map(([k, v]) => ["--" + k, v]),
) as React.CSSProperties;
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
export const metadata = {
  title: "Voyage · Your travel journal",
  referrer: "no-referrer",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={palette}>
      <body>{children}</body>
    </html>
  );
}
