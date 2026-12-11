import * as THREE from "three";
import { colors } from "./world-data";

/** The page's own font families (next/font names them), so words in the world match the panel. */
function fontFamilies() {
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-instrument-sans").trim() || "system-ui";
  const serif = css.getPropertyValue("--font-instrument-serif").trim() || "Georgia";
  return { sans: `${sans}, system-ui, sans-serif`, serif: `${serif}, Georgia, serif` };
}

export type BoardTone = "paper" | "affected" | "suggested";

/** `title` can be several lines (the settle-up board lists two payments). */
export type BoardText = { tag?: string; title: string | readonly string[]; note?: string; tone?: BoardTone };

const tones: Record<BoardTone, { bg: string; tag: string; title: string }> = {
  paper: { bg: "#ffffff", tag: colors.tea, title: colors.ink },
  affected: { bg: "#f6e9c8", tag: "#7a4b0c", title: colors.ink },
  suggested: { bg: "#ffffff", tag: colors.tea, title: colors.ink },
};

/** Canvas size in px per world unit of a board. Boards are drawn at 2x for crisp text. */
const PX = 96;

function roundedRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.fill();
}

/**
 * A small card like the app's itinerary cards: a coloured tag line, a title and an optional note.
 * Returns the texture and the board's aspect, so the mesh can be sized to fit.
 */
export function boardTexture({ tag, title, note, tone = "paper" }: BoardText, width = 5.2) {
  const { sans } = fontFamilies();
  const palette = tones[tone];
  const titles = typeof title === "string" ? [title] : title;
  const lines = [tag, note].filter(Boolean).length + titles.length;
  const height = 0.55 + lines * 0.62;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PX);
  canvas.height = Math.round(height * PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { texture: new THREE.CanvasTexture(canvas), aspect: height / width };

  ctx.fillStyle = palette.bg;
  roundedRect(ctx, canvas.width, canvas.height, 0.18 * PX);
  const pad = 0.3 * PX;
  let y = 0.3 * PX;
  ctx.textBaseline = "top";
  if (tag) {
    ctx.fillStyle = palette.tag;
    ctx.font = `500 ${0.36 * PX}px ${sans}`;
    ctx.fillText(tag, pad, y, canvas.width - pad * 2);
    y += 0.58 * PX;
  }
  ctx.fillStyle = palette.title;
  ctx.font = `500 ${0.48 * PX}px ${sans}`;
  for (const line of titles) {
    ctx.fillText(line, pad, y, canvas.width - pad * 2);
    y += 0.66 * PX;
  }
  if (note) {
    ctx.fillStyle = colors.tea;
    ctx.font = `500 ${0.34 * PX}px ${sans}`;
    ctx.fillText(note, pad, y, canvas.width - pad * 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: height / width };
}

/** A paper slip with one line of text: the taka notes in the channel and the stall price tags. */
export function slipTexture(text: string, width = 3) {
  const { sans } = fontFamilies();
  const height = 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PX);
  canvas.height = Math.round(height * PX);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fffaf0";
    roundedRect(ctx, canvas.width, canvas.height, 0.08 * PX);
    ctx.fillStyle = colors.ink;
    ctx.font = `500 ${0.46 * PX}px ${sans}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 0.3 * PX);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: height / width };
}
