import { clamp, lerp } from "@/shared/kernel/interpolation";

const COLUMNS = 70;
const ROWS = 80;
/** La cara dentro de la foto, como fracción de su tamaño. */
const CROP = { x: 0.125, y: 0.055, width: 0.755, height: 0.69 };
const BONE = [245, 242, 234];
/** Los discos de la pared van a media luz: así el pelo y la barba, oscuros, se distinguen de ella. */
const WALL_LIGHT = 0.3;

async function sample(source: string): Promise<readonly number[]> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const { width, height } = image;
  const context = new OffscreenCanvas(COLUMNS, ROWS).getContext("2d");
  if (!context) throw new Error("Este navegador no puede leer la foto");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    CROP.x * width,
    CROP.y * height,
    CROP.width * width,
    CROP.height * height,
    0,
    0,
    COLUMNS,
    ROWS,
  );
  const { data } = context.getImageData(0, 0, COLUMNS, ROWS);
  return Array.from({ length: COLUMNS * ROWS }, (_, i) => (data[i * 4] ?? 0) / 255);
}

/** Dibuja la foto con discos, como el retrato de la página: entre más claro el punto, más grande el disco. */
export async function drawPortrait(
  svg: SVGSVGElement,
  images: { photo: string; relief: string },
): Promise<void> {
  const [photo, relief] = await Promise.all([sample(images.photo), sample(images.relief)]);
  photo.forEach((tone, i) => {
    const person = clamp((relief[i] ?? 0) * 5 - 0.4);
    const light = lerp(WALL_LIGHT, clamp((tone - 0.09) / 0.68), person);
    const disc = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    disc.setAttribute("cx", String((i % COLUMNS) + 0.5));
    disc.setAttribute("cy", String(Math.floor(i / COLUMNS) + 0.5));
    disc.setAttribute("r", lerp(0.12, 0.47, light ** 0.8).toFixed(3));
    const color = BONE.map((channel) => Math.round(channel * lerp(0.2, 1, light)));
    disc.setAttribute("fill", `rgb(${color.join(" ")})`);
    svg.append(disc);
  });
}
