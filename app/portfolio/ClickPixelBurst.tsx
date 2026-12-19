"use client";

import { useEffect, useRef } from "react";
import styles from "./ClickPixelBurst.module.css";

const colors = ["var(--cyan)", "var(--pink)", "var(--yellow)"];
const pixelCount = 8;
const maxBursts = 6;
const lifetime = 550;
const dragThreshold = 8;

export function ClickPixelBurst() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const root = layer?.parentElement;
    if (!layer || !root) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const activeBursts = new Map<HTMLDivElement, number>();
    let press: { id: number; x: number; y: number } | null = null;

    const removeBurst = (burst: HTMLDivElement) => {
      window.clearTimeout(activeBursts.get(burst));
      activeBursts.delete(burst);
      burst.remove();
    };

    const clearBursts = () => {
      for (const burst of activeBursts.keys()) removeBurst(burst);
    };

    const burstAt = (x: number, y: number) => {
      if (reducedMotion.matches) return;

      // A bounded number of brief, independent bursts even during rapid clicking.
      if (activeBursts.size >= maxBursts) {
        const oldest = activeBursts.keys().next().value;
        if (oldest) removeBurst(oldest);
      }

      const burst = document.createElement("div");
      burst.className = styles.burst;
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      const rotation = Math.random() * Math.PI * 2;

      for (let index = 0; index < pixelCount; index++) {
        const pixel = document.createElement("span");
        const angle = rotation + index * Math.PI * 2 / pixelCount;
        const distance = 22 + Math.random() * 18;
        pixel.className = styles.pixel;
        pixel.style.setProperty("--pixel-x", `${Math.cos(angle) * distance}px`);
        pixel.style.setProperty("--pixel-y", `${Math.sin(angle) * distance - 8}px`);
        pixel.style.setProperty("--pixel-size", `${3 + Math.floor(Math.random() * 4)}px`);
        pixel.style.setProperty("--pixel-color", colors[index % colors.length]);
        pixel.style.setProperty("--pixel-duration", `${400 + Math.random() * 110}ms`);
        burst.appendChild(pixel);
      }

      layer.appendChild(burst);
      activeBursts.set(burst, window.setTimeout(() => removeBurst(burst), lifetime));
    };

    const onDown = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || reducedMotion.matches) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onMove = (event: PointerEvent) => {
      if (press?.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > dragThreshold) press = null;
    };
    const onUp = (event: PointerEvent) => {
      if (press?.id !== event.pointerId) return;
      const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      press = null;
      if (distance <= dragThreshold && event.target instanceof Node && root.contains(event.target)) {
        burstAt(event.clientX, event.clientY);
      }
    };
    const onCancel = () => { press = null; };
    const onPreference = () => {
      if (reducedMotion.matches) { onCancel(); clearBursts(); }
    };
    const options = { capture: true, passive: true };

    root.addEventListener("pointerdown", onDown, options);
    window.addEventListener("pointermove", onMove, options);
    window.addEventListener("pointerup", onUp, options);
    window.addEventListener("pointercancel", onCancel, options);
    window.addEventListener("blur", onCancel);
    reducedMotion.addEventListener("change", onPreference);

    return () => {
      root.removeEventListener("pointerdown", onDown, options);
      window.removeEventListener("pointermove", onMove, options);
      window.removeEventListener("pointerup", onUp, options);
      window.removeEventListener("pointercancel", onCancel, options);
      window.removeEventListener("blur", onCancel);
      reducedMotion.removeEventListener("change", onPreference);
      clearBursts();
    };
  }, []);

  return <div ref={layerRef} className={styles.layer} aria-hidden="true" />;
}
