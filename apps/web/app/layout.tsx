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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
