"use client";

import { useEffect, useRef, useState } from "react";
import { PixelObject } from "./PixelObject";
import pixelStyles from "./PixelObject.module.css";
import styles from "./RoamingGhost.module.css";

const ghostLines = ["Boo! Found my favorite spot.", "I’d wave, but I’m all pixels."] as const;

export function RoamingGhost({ inactive, onSound, onDiscover }: { inactive: boolean; onSound: (kind: "cyanGhost") => void; onDiscover: (message: string, source: HTMLElement) => void }) {
  const ghostRef = useRef<HTMLDivElement>(null);
  const catchCount = useRef(0);
  const hideMessageTimer = useRef<number>(0);
  const [reaction, setReaction] = useState<{ id: number; text: string } | null>(null);
  const [caught, setCaught] = useState(false);

  useEffect(() => {
    const ghost = ghostRef.current;
    const button = ghost?.querySelector("button");
    if (!ghost || !button || inactive) return;

    let frame = 0;
    let held: {
      id: number;
      startX: number;
      startY: number;
      x: number;
      y: number;
      grabX: number;
      grabY: number;
      offsetX: number;
      offsetY: number;
      dragged: boolean;
    } | null = null;
    let skipPointerClick = false;

    const followPointer = () => {
      if (!held) return;
      const box = button.getBoundingClientRect();
      const left = Math.max(0, Math.min(document.documentElement.clientWidth - box.width, held.x - held.grabX));
      const top = Math.max(0, Math.min(window.innerHeight - box.height, held.y - held.grabY));
      const dx = left - box.left;
      const dy = top - box.top;
      if (Math.abs(dx) < .1 && Math.abs(dy) < .1) return;

      // Keep the grab under the pointer even if the page is scrolled.
      held.offsetX += dx;
      held.offsetY += dy;
      ghost.style.setProperty("--ghost-drag-x", `${held.offsetX}px`);
      ghost.style.setProperty("--ghost-drag-y", `${held.offsetY}px`);
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (held) {
          followPointer();
          schedule();
        }
      });
    };

    const grab = (event: PointerEvent) => {
      if (held || !event.isPrimary || event.button !== 0) return;
      const box = button.getBoundingClientRect();
      // Picking the ghost up mid-return starts from its painted position.
      const [x, y] = getComputedStyle(ghost).translate.split(" ");
      const offsetX = Number.parseFloat(x) || 0;
      const offsetY = Number.parseFloat(y) || 0;
      held = {
        id: event.pointerId,
        startX: event.clientX, startY: event.clientY,
        x: event.clientX, y: event.clientY,
        grabX: event.clientX - box.left, grabY: event.clientY - box.top,
        offsetX, offsetY, dragged: false,
      };
      skipPointerClick = false;
      ghost.dataset.grabbed = "";
      ghost.style.setProperty("--ghost-drag-x", `${offsetX}px`);
      ghost.style.setProperty("--ghost-drag-y", `${offsetY}px`);
      button.setPointerCapture(event.pointerId);
      schedule();
    };

    const move = (event: PointerEvent) => {
      if (!held || event.pointerId !== held.id) return;
      held.x = event.clientX;
      held.y = event.clientY;
      if (!held.dragged && Math.hypot(held.x - held.startX, held.y - held.startY) > 5) {
        held.dragged = true;
        ghost.dataset.dragging = "";
        setCaught(true);
        window.clearTimeout(hideMessageTimer.current);
        setReaction(null);
      }
    };

    const release = () => {
      if (!held) return;
      const { id, dragged } = held;
      held = null;
      skipPointerClick = dragged;
      delete ghost.dataset.grabbed;
      delete ghost.dataset.dragging;
      ghost.style.removeProperty("--ghost-drag-x");
      ghost.style.removeProperty("--ghost-drag-y");
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    };

    const finishPointer = (event: PointerEvent) => {
      if (event.pointerId !== held?.id) return;
      if (event.type === "pointerup") {
        move(event);
        followPointer();
        if (held.dragged) {
          onSound("cyanGhost");
          onDiscover("Whoa! I thought I was floating.", button);
        }
      }
      release();
    };

    const cancelGrab = (event: KeyboardEvent) => {
      if (event.key === "Escape") release();
    };

    const suppressDragClick = (event: MouseEvent) => {
      if (!skipPointerClick || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener("blur", release);
    window.addEventListener("keydown", cancelGrab);
    button.addEventListener("pointerdown", grab);
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", finishPointer);
    button.addEventListener("pointercancel", finishPointer);
    button.addEventListener("lostpointercapture", finishPointer);
    button.addEventListener("click", suppressDragClick, true);
    schedule();

    return () => {
      release();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("blur", release);
      window.removeEventListener("keydown", cancelGrab);
      button.removeEventListener("pointerdown", grab);
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerup", finishPointer);
      button.removeEventListener("pointercancel", finishPointer);
      button.removeEventListener("lostpointercapture", finishPointer);
      button.removeEventListener("click", suppressDragClick, true);
    };
  }, [inactive, onSound, onDiscover]);

  useEffect(() => () => window.clearTimeout(hideMessageTimer.current), []);

  function dismissReaction() {
    window.clearTimeout(hideMessageTimer.current);
    setReaction(null);
  }

  function catchGhost(source: HTMLElement) {
    onSound("cyanGhost");
    const id = catchCount.current++;
    window.clearTimeout(hideMessageTimer.current);
    setCaught(true);
    setReaction({ id, text: ghostLines[id % ghostLines.length] });
    onDiscover(ghostLines[id % ghostLines.length], source);
    hideMessageTimer.current = window.setTimeout(() => setReaction(null), 5000);
  }

  return (
    <div className={styles.anchor} id="roaming-ghost" inert={inactive}>
      <div className={pixelStyles.orbit}>
      <div className={styles.ghost} ref={ghostRef}>
      <button
        className={styles.catchButton}
        type="button"
        data-piece-sfx="cyanGhost"
        aria-label="Catch the arcade ghost"
        title="Drag and release, or tap to catch"
        onClick={(event) => catchGhost(event.currentTarget)}
        onKeyDown={(event) => { if (event.key === "Escape") dismissReaction(); }}
      >
        <span className={styles.sprite} data-hopping={reaction !== null} key={reaction ? `sprite-${reaction.id}` : "sprite"} aria-hidden="true">
          <PixelObject kind="cyanGhost" />
        </span>
        {reaction && <span className={styles.burst} key={`burst-${reaction.id}`} aria-hidden="true" />}
      </button>
      {!caught && <span className={styles.hint} aria-hidden="true"><span>Catch me</span></span>}
      </div>
      </div>
    </div>
  );
}
