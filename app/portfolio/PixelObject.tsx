import type { CSSProperties } from "react";
import styles from "./PixelObject.module.css";

type Point = readonly [number, number];
const ghostOutline = [
  [3, 0], [8, 0], [8, 1], [9, 1], [9, 2], [10, 2], [10, 4], [11, 4],
  [11, 10], [10, 10], [10, 11], [8, 11], [8, 10], [7, 10], [7, 11],
  [4, 11], [4, 10], [3, 10], [3, 11], [1, 11], [1, 10], [0, 10],
  [0, 4], [1, 4], [1, 2], [2, 2], [2, 1], [3, 1],
] as const;

// Each clockwise pixel outline defines both faces and their connecting walls.
function mesh(outline: readonly Point[], grid: number, depth: number) {
  const percent = (value: number) => `${value / grid * 100}%`;
  return {
    style: {
      "--outline": `polygon(${outline.map(([x, y]) => `${percent(x)} ${percent(y)}`).join(", ")})`,
      "--depth": `calc(var(--model-size) * ${depth / grid})`,
    } as CSSProperties,
    walls: outline.map(([x, y], index) => {
      const [endX, endY] = outline[(index + 1) % outline.length];
      const horizontal = y === endY;
      return {
        side: horizontal ? (endX > x ? "top" : "bottom") : (endY > y ? "right" : "left"),
        style: {
          "--wall-x": percent(Math.min(x, endX)),
          "--wall-y": percent(Math.min(y, endY)),
          "--wall-length": percent(horizontal ? Math.abs(endX - x) : Math.abs(endY - y)),
        } as CSSProperties,
      };
    }),
  };
}

const ghost = mesh(ghostOutline, 11, 4);
const shapes = {
  cyanGhost: ghost,
  pinkGhost: ghost,
  orangeGhost: ghost,
  greenGhost: ghost,
  redGhost: ghost,
  coin: mesh([[4, 0], [8, 0], [8, 1], [10, 1], [10, 3], [11, 3], [11, 9], [10, 9], [10, 11], [8, 11], [8, 12], [4, 12], [4, 11], [2, 11], [2, 9], [1, 9], [1, 3], [2, 3], [2, 1], [4, 1]], 12, 2.5),
  cartridge: mesh([[1, 1], [5, 1], [5, 2], [7, 2], [7, 1], [11, 1], [11, 10], [10, 10], [10, 12], [2, 12], [2, 10], [1, 10]], 12, 3),
  star: mesh([[5, 0], [7, 0], [7, 2], [8, 2], [8, 4], [12, 4], [12, 6], [11, 6], [11, 7], [9, 7], [9, 9], [10, 9], [10, 12], [8, 12], [8, 11], [7, 11], [7, 10], [5, 10], [5, 11], [4, 11], [4, 12], [2, 12], [2, 9], [3, 9], [3, 7], [1, 7], [1, 6], [0, 6], [0, 4], [4, 4], [4, 2], [5, 2]], 12, 3),
};

export function PixelObject({ kind }: { kind: keyof typeof shapes }) {
  const { style, walls } = shapes[kind];
  return (
    <span className={styles.view} data-pixel-object={kind} data-ghost={shapes[kind] === ghost || undefined} aria-hidden="true" style={style}>
      <span className={styles.mesh}>
        <span className={styles.face} />
        <span className={styles.face} data-back />
        {walls.map(({ side, style }, index) => (
          <span className={styles.wall} data-wall={side} style={style} key={index} />
        ))}
      </span>
    </span>
  );
}
