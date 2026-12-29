import type { CanvasTexture } from "three";

import { progressIn } from "@/shared/kernel/interpolation";

import type { SalesLabels } from "../../../../application/ports";
import { canvasTexture } from "../../textures";
import { currentHour, ordersSoFar } from "./orders-by-hour";
import { drawBox, drawIcon, HEIGHT, LINES, WIDTH, write } from "./screen-canvas";

/** Colores de la gráfica real del panel. */
const BLUE = "#21a2db";
const GRID = "#d8dadd";
const GREY = "#6d7175";
const GREEN = "#7ab55c";

const EDGE = 24;
const INSIDE = EDGE + 32;
/** Dónde va la gráfica en el lienzo. Arriba queda aire para el punto más alto, como en la real. */
const CHART = { left: 104, right: WIDTH - 60, top: 560, bottom: 920, most: 30 } as const;
const HOURS_IN_DAY = 24;
const TICKS = [0, 10, 20];
const MARKED_HOURS = [0, 10, 20];
const BUSIEST = 3;

const hourX = (hourOfDay: number) =>
  CHART.left + (hourOfDay / (HOURS_IN_DAY - 1)) * (CHART.right - CHART.left);
const ordersY = (orders: number) =>
  CHART.bottom - (orders / CHART.most) * (CHART.bottom - CHART.top);

/** La hora que queda bajo un punto de la pantalla, contado de 0 a 1 desde arriba a la izquierda. */
export function hourOnChart(u: number, v: number, hours: number): number | null {
  const y = v * HEIGHT;
  if (y < CHART.top - 40 || y > CHART.bottom + 80) return null;
  const x = progressIn(u * WIDTH, CHART.left, CHART.right) * (HOURS_IN_DAY - 1);
  const hour = Math.round(x) - (HOURS_IN_DAY - hours);
  return hour < 0 ? null : hour;
}

export interface SellerApp {
  readonly texture: CanvasTexture;
  /** `hour` es la hora señalada; sin ella, se muestra el día completo. */
  draw(arrived: number, hour: number | null): void;
}

/** La app de Shopify de quien vende: los pedidos del día, la curva por hora y las mejores horas. */
export function sellerApp(labels: SalesLabels): SellerApp {
  const { ordersPerHour, hours, seller } = labels;
  const texture = canvasTexture(WIDTH, HEIGHT, () => {});
  const canvas = texture.image.getContext("2d");
  if (!canvas) throw new Error("Este navegador no puede dibujar la app");
  const firstHour = HOURS_IN_DAY - ordersPerHour.length;
  const mostOrders = Math.max(...ordersPerHour);

  function drawHeader(pen: CanvasRenderingContext2D, clock: string): void {
    write(pen, clock, INSIDE, 56, { size: 32, weight: 600 });
    drawBox(pen, [WIDTH - INSIDE - 52, 42, 46, 26], 8, { line: "#1a1a1a" });
    drawBox(pen, [WIDTH - INSIDE - 47, 47, 30, 16], 4, { fill: "#1a1a1a" });
    drawIcon(pen, labels.shopifyIcon, INSIDE + 26, 136, 60, { color: GREEN, filled: true });
    write(pen, labels.store, INSIDE + 76, 139, { size: 42, weight: 650 });
    drawIcon(pen, LINES.bell, WIDTH - INSIDE - 24, 137, 48);
  }

  function drawChart(pen: CanvasRenderingContext2D, soFar: readonly number[], now: number): void {
    pen.lineWidth = 2;
    pen.strokeStyle = GRID;
    for (const tick of TICKS) {
      const y = ordersY(tick);
      write(pen, String(tick), CHART.left - 22, y, { size: 30, color: GREY, align: "right" });
      pen.beginPath();
      pen.moveTo(CHART.left, y);
      pen.lineTo(CHART.right, y);
      pen.stroke();
    }
    seller.axis.forEach((mark, i) => {
      const align = i === 0 ? "left" : "center";
      const x = i === 0 ? CHART.left - 40 : hourX(MARKED_HOURS[i] ?? 0);
      write(pen, mark, x, CHART.bottom + 48, { size: 30, color: GREY, align });
    });

    // La curva llega plana a cada hora, igual que en el panel.
    const curve = new Path2D();
    curve.moveTo(hourX(0), ordersY(0));
    curve.lineTo(hourX(firstHour - 1), ordersY(0));
    let [lastX, lastY] = [hourX(firstHour - 1), ordersY(0)];
    soFar.slice(0, now + 1).forEach((orders, i) => {
      const [x, y] = [hourX(firstHour + i), ordersY(orders)];
      const middle = (lastX + x) / 2;
      curve.bezierCurveTo(middle, lastY, middle, y, x, y);
      [lastX, lastY] = [x, y];
    });
    const area = new Path2D(curve);
    area.lineTo(lastX, CHART.bottom);
    area.closePath();
    const shade = pen.createLinearGradient(0, CHART.top, 0, CHART.bottom);
    shade.addColorStop(0, "rgb(33 162 219 / 0.22)");
    shade.addColorStop(1, "rgb(33 162 219 / 0.02)");
    pen.fillStyle = shade;
    pen.fill(area);
    pen.strokeStyle = BLUE;
    pen.lineWidth = 7;
    pen.lineCap = pen.lineJoin = "round";
    pen.stroke(curve);
  }

  function drawPoint(pen: CanvasRenderingContext2D, hour: number, orders: number): void {
    const [x, y] = [hourX(firstHour + hour), ordersY(orders)];
    pen.strokeStyle = "#8a8f94";
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(x, CHART.top - 24);
    pen.lineTo(x, CHART.bottom);
    pen.stroke();
    pen.beginPath();
    pen.arc(x, y, 15, 0, Math.PI * 2);
    pen.fillStyle = BLUE;
    pen.fill();
    pen.strokeStyle = "#ffffff";
    pen.lineWidth = 6;
    pen.stroke();
  }

  function drawOrders(
    pen: CanvasRenderingContext2D,
    arrived: number,
    soFar: readonly number[],
    hour: number | null,
  ): void {
    drawBox(pen, [EDGE, 196, WIDTH - EDGE * 2, 820], 32, { fill: "#ffffff", line: "#e6e6e6" });
    write(pen, seller.orders, INSIDE, 254, { size: 38, weight: 600, color: "#303030" });
    // Shopify subraya con puntos el nombre de cada dato.
    pen.setLineDash([3, 7]);
    pen.strokeStyle = "#a5a9ad";
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(INSIDE, 284);
    pen.lineTo(INSIDE + pen.measureText(seller.orders).width, 284);
    pen.stroke();
    pen.setLineDash([]);

    const orders = hour === null ? arrived : (soFar[hour] ?? 0);
    write(pen, String(orders), INSIDE - 6, 376, { size: 156, weight: 700 });
    write(pen, (hour !== null && hours[hour]) || seller.wholeDay, INSIDE, 482, {
      size: 38,
      weight: hour === null ? 450 : 650,
      color: hour === null ? GREY : "#0b7db0",
    });
    if (hour === null) {
      const right = WIDTH - INSIDE;
      write(pen, seller.pickHour, right, 482, { size: 32, color: "#6d7175", align: "right" });
    }
    drawChart(pen, soFar, currentHour(soFar));
    if (hour !== null) drawPoint(pen, hour, orders);
  }

  function drawBusiest(
    pen: CanvasRenderingContext2D,
    soFar: readonly number[],
    hour: number | null,
  ): void {
    drawBox(pen, [EDGE, 1040, WIDTH - EDGE * 2, 356], 32, { fill: "#ffffff", line: "#e6e6e6" });
    write(pen, seller.busiest, INSIDE, 1096, { size: 36, weight: 600, color: "#303030" });
    soFar
      .map((orders, i) => ({ orders, i }))
      .filter(({ orders }) => orders > 0)
      .sort((a, b) => b.orders - a.orders)
      .slice(0, BUSIEST)
      .forEach(({ orders, i }, row) => {
        const y = 1174 + row * 78;
        const chosen = hour === i;
        const weight = chosen ? 650 : 450;
        write(pen, hours[i] ?? "", INSIDE, y, { size: 34, weight, color: "#303030" });
        const width = (orders / mostOrders) * 330;
        const fill = hour === null || chosen ? BLUE : "#b9dcec";
        drawBox(pen, [INSIDE + 164, y - 14, width, 28], 10, { fill });
        write(pen, String(orders), WIDTH - INSIDE, y, { size: 36, weight: 650, align: "right" });
      });
  }

  function drawTabs(pen: CanvasRenderingContext2D): void {
    pen.fillStyle = "#ffffff";
    pen.fillRect(0, 1424, WIDTH, HEIGHT - 1424);
    [LINES.home, LINES.orders, LINES.product, LINES.chart].forEach((tab, i) =>
      drawIcon(pen, tab, 108 + i * 168, 1478, 52, { color: i === 0 ? "#1a1a1a" : "#8a8f94" }),
    );
  }

  return {
    texture,
    draw(arrived, hour) {
      const soFar = ordersSoFar(ordersPerHour, arrived);
      canvas.fillStyle = "#f1f1f1";
      canvas.fillRect(0, 0, WIDTH, HEIGHT);
      drawHeader(canvas, hours[currentHour(soFar)] ?? "");
      drawOrders(canvas, arrived, soFar, hour);
      drawBusiest(canvas, soFar, hour);
      drawTabs(canvas);
      texture.needsUpdate = true;
    },
  };
}
