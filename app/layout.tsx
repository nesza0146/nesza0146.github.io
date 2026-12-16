import "@fontsource-variable/inter/index.css";
import "./style.css";
import { profile as p } from "../config";
const { title, description, url, icon } = p.meta;
export const metadata = {
  title,
  description,
  metadataBase: new URL(url),
  icons: { icon },
  openGraph: { title, description, url, images: [p.poster] },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
