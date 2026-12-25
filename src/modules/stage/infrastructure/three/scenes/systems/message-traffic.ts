import type { Vector3 } from "three";

import { clamp, lerp } from "@/shared/kernel/interpolation";
import type { Random } from "@/shared/kernel/random";

import { shortestTurn, type SystemsLayout } from "./systems-layout";

const SPEED = 1.6;
const TUBE_LENGTH = 0.9;
/** Separación entre los mensajes que esperan a un servicio caído. */
const QUEUE_SPACING = 0.088;
const ARRIVED = 0.012;

interface Message {
  from: number;
  to: number;
  stage: "leaving" | "circling" | "arriving";
  travelled: number;
  angle: number;
  turn: number;
  wait: number;
  readonly pace: number;
}

export interface MessageTraffic {
  readonly size: number;
  /** Empieza un cuadro nuevo: se vuelven a contar las filas de espera. */
  begin(broken: ReadonlySet<number>): void;
  /** Mueve un mensaje y deja su lugar en `position`. Devuelve si está a la vista. */
  move(message: number, elapsed: number, position: Vector3): boolean;
}

/**
 * Mensajes que salen de un servicio, dan la vuelta por el anillo y entran a otro. Si el destino está
 * caído, esperan en fila a que vuelva.
 */
export function createMessageTraffic(
  layout: SystemsLayout,
  options: { parts: number; size: number; random: Random },
): MessageTraffic {
  const { parts, size, random } = options;
  const anyPart = () => Math.floor(random() * parts);
  let broken: ReadonlySet<number> = new Set();
  let queues = new Map<number, number>();

  function destinationFrom(origin: number): number {
    const waiting = [...broken].filter((part) => part !== origin);
    if (waiting.length && random() < 0.4)
      return waiting[Math.floor(random() * waiting.length)] ?? origin;
    let part = anyPart();
    while (part === origin) part = anyPart();
    return part;
  }

  const messages: Message[] = Array.from({ length: size }, () => {
    const from = anyPart();
    return {
      from,
      to: destinationFrom(from),
      stage: "leaving",
      travelled: random() * 0.9,
      angle: 0,
      turn: 0,
      wait: random() * 5,
      pace: 0.8 + random() * 0.35,
    };
  });

  function leave(message: Message, stride: number, position: Vector3): void {
    message.travelled += stride / TUBE_LENGTH;
    const mouth = layout.mouth(message.from);
    layout.onRing(mouth, position);
    position.lerp(layout.door(message.from), 1 - clamp(message.travelled));
    if (message.travelled < 1) return;
    message.stage = "circling";
    message.angle = mouth;
    message.turn = Math.sign(shortestTurn(layout.mouth(message.to) - mouth)) || 1;
  }

  function circle(message: Message, stride: number, position: Vector3): void {
    const mouth = layout.mouth(message.to);
    const isDown = broken.has(message.to);
    const place = queues.get(message.to) ?? 0;
    if (isDown) queues.set(message.to, place + 1);
    const stopBefore = isDown ? place * QUEUE_SPACING + 0.02 : 0;
    const remaining = Math.abs(shortestTurn(mouth - message.angle)) - stopBefore;
    if (remaining > 0)
      message.angle += message.turn * Math.min(remaining, stride / layout.meanRadius);
    if (!isDown && Math.abs(shortestTurn(mouth - message.angle)) < ARRIVED) {
      message.stage = "arriving";
      message.travelled = 0;
    }
    layout.onRing(message.angle, position);
  }

  function arrive(message: Message, stride: number, position: Vector3): void {
    message.travelled += stride / TUBE_LENGTH;
    layout.onRing(layout.mouth(message.to), position);
    position.lerp(layout.door(message.to), clamp(message.travelled));
    if (message.travelled < 1) return;
    message.from = message.to;
    message.to = destinationFrom(message.from);
    message.stage = "leaving";
    message.travelled = 0;
    message.wait = 0.2 + random() * 1.6;
  }

  const stages = { leaving: leave, circling: circle, arriving: arrive };

  return {
    size,
    begin(next) {
      broken = next;
      queues = new Map();
    },
    move(index, elapsed, position) {
      const message = messages[index];
      if (!message) return false;
      message.wait -= elapsed;
      if (message.wait > 0) {
        position.copy(layout.door(message.from));
        return false;
      }
      stages[message.stage](message, elapsed * message.pace * SPEED, position);
      return true;
    },
  };
}

/** En el monolito los mensajes corren por el canal que queda entre los cuatro módulos. */
export function insideMonolith(message: number, seconds: number, position: Vector3): void {
  const route = [
    [0, 1.9],
    [0, 0.1],
    [message % 2 ? 1.5 : -1.5, 0],
    [0, 0],
    [0, message % 3 ? -1.5 : 1.5],
  ] as const;
  const at = ((seconds * 0.32 + message / 14) % 1) * route.length;
  const leg = Math.floor(at);
  const [fromX, fromZ] = route[leg % route.length] ?? route[0];
  const [toX, toZ] = route[(leg + 1) % route.length] ?? route[0];
  position.set(lerp(fromX, toX, at - leg), 0.4, lerp(fromZ, toZ, at - leg));
}
