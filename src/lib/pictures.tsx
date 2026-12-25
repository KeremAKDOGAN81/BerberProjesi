import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { renderSVG } from "uqr";
import { fitTitle } from "./fit-title";
import { formatPhone } from "./format";

// Drawn on the server, for places where a page cannot be shown: a link in
// WhatsApp and the poster in the window. Colours as in globals.css.

const BLUE = "#2b3bff";
const PALE = "#dfe2ff";

const onest = await readFile(join(process.cwd(), "assets/Onest-Bold.ttf"));
const fonts = [{ name: "Onest", data: onest, weight: 700 as const }];
const letterSpacing = "-0.045em";

export const linkPictureSize = { width: 1200, height: 630 };

/** What a shared link looks like. */
export function linkPicture(title: string, text: string, maxAge: number) {
  const padding = 80;
  const width = linkPictureSize.width - 2 * padding;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding,
        background: BLUE,
        color: "white",
        fontFamily: "Onest",
      }}
    >
      <div
        style={{
          fontSize: fitTitle(title, { width, max: 168, lines: 2 }),
          lineHeight: 1,
          letterSpacing,
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          alignSelf: "flex-start",
          padding: "26px 52px",
          borderRadius: 100,
          background: "white",
          color: BLUE,
          fontSize: 52,
        }}
      >
        {text}
      </div>
    </div>,
    {
      ...linkPictureSize,
      fonts,
      headers: { "Cache-Control": `public, max-age=${maxAge}` },
    },
  );
}

/** A4 at 200 dots per inch. */
const poster = { width: 1654, height: 2339 };

/** For the window of the shop: the code opens the salon's page. */
export function posterPicture({
  name,
  phone,
  site,
  slug,
}: {
  name: string;
  phone: string | null;
  site: string;
  slug: string;
}) {
  const padding = 130;
  const width = poster.width - 2 * padding;
  const url = `${site}/${slug}`;
  // Still readable with a reflection or a scratch over part of it.
  const code = renderSVG(url, { ecc: "Q", border: 2, blackColor: "#0e1330" });
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding,
        background: BLUE,
        color: "white",
        fontFamily: "Onest",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: fitTitle(name, { width, max: 260, lines: 2 }),
            lineHeight: 0.98,
            letterSpacing,
          }}
        >
          {name}
        </div>
        <div style={{ marginTop: 44, fontSize: 76, lineHeight: 1.15 }}>
          Sıra beklemeyin. Randevunuzu telefonunuzdan alın.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignSelf: "center",
          padding: 40,
          borderRadius: 90,
          background: "white",
        }}
      >
        {/* Not a page: nothing here loads or needs a description. */}
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img
          src={`data:image/svg+xml;base64,${Buffer.from(code).toString("base64")}`}
          width={900}
          height={900}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ fontSize: 64, lineHeight: 1.15 }}>
          Telefonunuzun kamerasını koda tutun.
        </div>
        <div style={{ fontSize: 46, color: PALE }}>
          {url.replace(/^https?:\/\//, "")}
        </div>
        {phone && (
          <div style={{ fontSize: 46, color: PALE }}>
            {`Telefon: ${formatPhone(phone)}`}
          </div>
        )}
      </div>
    </div>,
    { ...poster, fonts, headers: { "Cache-Control": "private, no-store" } },
  );
}
