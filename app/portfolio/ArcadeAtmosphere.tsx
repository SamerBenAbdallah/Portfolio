"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { PixelObject } from "./PixelObject";
import pixelStyles from "./PixelObject.module.css";
import { RoamingGhost } from "./RoamingGhost";
import type { PieceSfx } from "./pieceSfx";
import styles from "./ArcadeAtmosphere.module.css";

type PropArt = Exclude<PieceSfx, "cyanGhost">;
type Decoration = {
  art: PropArt;
  message: string;
  side: "left" | "right";
  at: number;
  turn: number;
  period: number;
  phase: number;
  reverse?: boolean;
};

const decorations: Record<string, Decoration[]> = {
  about: [
    { art: "coin", message: "+1 curiosity point!", side: "left", at: .22, turn: -16, period: 5.9, phase: .13 },
  ],
  work: [
    { art: "cartridge", message: "Creative save file unlocked.", side: "left", at: .30, turn: -20, period: 9.7, phase: .72 },
    { art: "coin", message: "Bonus credit! Keep exploring.", side: "right", at: .17, turn: 16, period: 7.1, phase: .33, reverse: true },
  ],
  motion: [
    { art: "pinkGhost", message: "Psst… pixels have feelings too!", side: "left", at: .76, turn: -12, period: 6.8, phase: .57, reverse: true },
  ],
  contact: [
    { art: "star", message: "Achievement unlocked: Good taste.", side: "right", at: .4, turn: 9, period: 5.3, phase: .88 },
  ],
};

const floatingLabels: Record<PropArt, string> = {
  coin: "Collect arcade coin",
  pinkGhost: "Catch pink ghost",
  cartridge: "Insert arcade cartridge",
  star: "Collect power-up star",
};

function getFloatingButton(event: Event) {
  return event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>("button[data-floating]")
    : null;
}

export function ArcadeAtmosphere({ inactive, onPieceSfx, onDiscover }: { inactive: boolean; onPieceSfx: (kind: PieceSfx) => void; onDiscover: (message: string, source: HTMLElement) => void }) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const portfolio = layer?.parentElement;
    if (!layer || !portfolio || inactive) return;

    const scenes = Array.from(layer.querySelectorAll<HTMLElement>("[data-scene]")).flatMap((element) => {
      const id = element.dataset.scene;
      const section = id && portfolio.querySelector<HTMLElement>(`#${id === "motion" ? "work" : id}`);
      if (!section) return [];

      return [{ element, section }];
    });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let held: {
      button: HTMLButtonElement;
      pointerId: number;
      startX: number;
      startY: number;
      x: number;
      y: number;
      grabX: number;
      grabY: number;
      offsetX: number;
      offsetY: number;
      moved: boolean;
    } | null = null;
    let ignoreClickOn: HTMLButtonElement | null = null;
    let frame = 0;
    let needsMeasurement = true;

    function followPointer() {
      if (!held) return;

      // Rebase against the painted position, including ordinary page scroll.
      const bounds = held.button.getBoundingClientRect();
      const deltaX = held.x - bounds.left - held.grabX;
      const deltaY = held.y - bounds.top - held.grabY;
      if (Math.abs(deltaX) < .15 && Math.abs(deltaY) < .15) return;

      held.offsetX += deltaX;
      held.offsetY += deltaY;
      held.button.style.setProperty("--grab-x", `${held.offsetX}px`);
      held.button.style.setProperty("--grab-y", `${held.offsetY}px`);
    }

    function release() {
      if (!held) return;
      const { button, pointerId, moved } = held;
      held = null;
      if (moved) ignoreClickOn = button;
      delete button.dataset.dragging;
      button.style.removeProperty("--grab-x");
      button.style.removeProperty("--grab-y");
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    }

    function grab(event: PointerEvent) {
      const button = getFloatingButton(event);
      if (!button || held || !event.isPrimary || event.button !== 0) return;

      ignoreClickOn = null;
      const bounds = button.getBoundingClientRect();
      // Another grab can happen mid-return. Start at the painted offset.
      const [x, y] = getComputedStyle(button).translate.split(" ");
      const offsetX = Number.parseFloat(x) || 0;
      const offsetY = Number.parseFloat(y) || 0;
      held = {
        button,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        grabX: event.clientX - bounds.left,
        grabY: event.clientY - bounds.top,
        offsetX,
        offsetY,
        moved: false,
      };
      button.dataset.dragging = "";
      button.style.setProperty("--grab-x", `${offsetX}px`);
      button.style.setProperty("--grab-y", `${offsetY}px`);
      button.setPointerCapture(event.pointerId);
      schedule();
    }

    function move(event: PointerEvent) {
      if (!held || held.pointerId !== event.pointerId) return;
      held.x = event.clientX;
      held.y = event.clientY;
      held.moved ||= Math.hypot(held.x - held.startX, held.y - held.startY) > 4;
    }

    function finishPointer(event: PointerEvent) {
      if (held?.pointerId !== event.pointerId) return;
      if (event.type === "pointerup") {
        move(event);
        followPointer();
        if (held.moved) playButtonSound(held.button);
      }
      release();
    }

    function cancelOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") release();
    }

    function playButtonSound(button: HTMLButtonElement) {
      const kind = button.dataset.pieceSfx as PropArt;
      onPieceSfx(kind);
      if (button.dataset.egg) onDiscover(button.dataset.egg, button);
    }

    function bounce(event: MouseEvent) {
      const button = getFloatingButton(event);
      if (!button || (event.detail > 0 && ignoreClickOn === button)) return;

      const art = button.firstElementChild;
      if (!art) return;
      playButtonSound(button);
      if (reducedMotion.matches) {
        art.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 160 });
      } else {
        art.animate(
          [
            { scale: "1", transform: "translateY(0)" },
            { scale: "1.16 .9", transform: "translateY(2px)", offset: .18 },
            { scale: ".96 1.08", transform: "translateY(-11px)", offset: .48 },
            { scale: "1", transform: "translateY(0)" },
          ],
          { duration: 420, easing: "ease-out" },
        );
      }
    }

    const render = () => {
      frame = 0;

      if (needsMeasurement) {
        const layerTop = layer.getBoundingClientRect().top;
        for (const { element, section } of scenes) {
          const bounds = section.getBoundingClientRect();
          element.toggleAttribute("data-positioned", bounds.height > 0);
          element.style.setProperty("--scene-top", `${bounds.top - layerTop}px`);
          element.style.setProperty("--scene-height", `${bounds.height}px`);
        }

        needsMeasurement = false;
      }

      if (held) {
        followPointer();
        schedule();
      }
    };

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(render);
    }

    function measure() {
      needsMeasurement = true;
      schedule();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(portfolio);
    for (const { section } of scenes) observer.observe(section);

    // Stop compositing the 3D objects for sections far outside the viewport.
    const visibilityObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        for (const { section, element } of scenes) {
          if (section === entry.target) element.toggleAttribute("data-offscreen", !entry.isIntersecting);
        }
      }
    }, { rootMargin: "180px 0px" });
    for (const { section } of scenes) visibilityObserver.observe(section);

    window.addEventListener("resize", measure);
    window.addEventListener("hashchange", measure);
    window.addEventListener("pageshow", measure);
    window.addEventListener("blur", release);
    window.addEventListener("keydown", cancelOnEscape);
    layer.addEventListener("pointerdown", grab);
    layer.addEventListener("pointermove", move);
    layer.addEventListener("pointerup", finishPointer);
    layer.addEventListener("pointercancel", finishPointer);
    layer.addEventListener("lostpointercapture", finishPointer);
    layer.addEventListener("click", bounce);
    measure();

    return () => {
      release();
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("hashchange", measure);
      window.removeEventListener("pageshow", measure);
      window.removeEventListener("blur", release);
      window.removeEventListener("keydown", cancelOnEscape);
      layer.removeEventListener("pointerdown", grab);
      layer.removeEventListener("pointermove", move);
      layer.removeEventListener("pointerup", finishPointer);
      layer.removeEventListener("pointercancel", finishPointer);
      layer.removeEventListener("lostpointercapture", finishPointer);
      layer.removeEventListener("click", bounce);
    };
  }, [inactive, onPieceSfx, onDiscover]);

  return (
    <div className={styles.atmosphere} ref={layerRef} inert={inactive}>
      {Object.entries(decorations).map(([scene, pieces]) => (
        <div className={styles.scene} data-scene={scene} key={scene}>
          {pieces.map(({ art, message, side, at, turn, period, phase, reverse }) => {
            const sprite = (
              <span className={styles.art} aria-hidden="true">
                <PixelObject kind={art} />
              </span>
            );
            return (
              <div
                key={`${art}-${side}`}
                className={`${styles.piece} ${styles[art]} ${styles[side]}`}
                style={{
                  "--position": `${at * 100}%`,
                  "--turn": `${turn}deg`,
                  "--float-period": `${period}s`,
                  "--float-delay": `${(-period * phase).toFixed(2)}s`,
                  "--float-direction": reverse ? "reverse" : "normal",
                } as CSSProperties}
              >
                <div className={pixelStyles.orbit}>
                  <button className={styles.grab} type="button" data-floating data-piece-sfx={art} data-egg={message} aria-label={floatingLabels[art]} title={`${floatingLabels[art]} · click or drag and release`}>
                    {sprite}
                  </button>
                </div>
              </div>
            );
          })}
          {scene === "about" && <RoamingGhost inactive={inactive} onSound={onPieceSfx} onDiscover={onDiscover} />}
        </div>
      ))}
    </div>
  );
}
