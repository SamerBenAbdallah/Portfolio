"use client";

import { useEffect, useRef, useState } from "react";
import type { ProjectImage, ProjectVideo } from "./types";
import styles from "./MediaBrowser.module.css";

type MediaBrowserProps = {
  title: string;
  kind: "graphic" | "motion";
  images?: ProjectImage[];
  videos?: ProjectVideo[];
  cover?: string;
  longform?: boolean;
  standalone?: boolean;
};

export function MediaBrowser({ title, kind, images = [], videos = [], cover, longform = false, standalone = false }: MediaBrowserProps) {
  const isMotion = kind === "motion";
  const media = isMotion && videos.length ? videos : images.length ? images : cover ? [{ src: cover, alt: `${title} — cover artwork` }] : [];
  const [active, setActive] = useState(0);
  const index = Math.min(active, Math.max(media.length - 1, 0));
  const selected = media[index];
  const count = media.length;
  const isLongform = !isMotion && longform;
  const stage = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const activeIndex = useRef(0);

  useEffect(() => { activeIndex.current = index; }, [index]);

  useEffect(() => {
    const element = stage.current;
    if (!element || count < 2 || isLongform) return;
    let lastChange = 0;
    function onWheel(event: WheelEvent) {
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (event.ctrlKey || Math.abs(delta) < 8) return;
      // At either end, let the containing case file scroll normally.
      if ((delta < 0 && activeIndex.current === 0) || (delta > 0 && activeIndex.current >= count - 1)) return;
      event.preventDefault();
      if (Date.now() - lastChange < 350) return;
      lastChange = Date.now();
      setActive((current) => Math.min(count - 1, Math.max(0, current + (delta > 0 ? 1 : -1))));
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [count, isLongform]);

  useEffect(() => {
    if (stage.current) stage.current.scrollTop = 0;
    const list = rail.current;
    const button = list?.querySelector<HTMLElement>(`[data-media-index="${index}"]`);
    if (!list || !button) return;
    const bounds = list.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollBy({ top: item.top - bounds.top - 5, behavior: "instant" });
    else if (item.bottom > bounds.bottom) list.scrollBy({ top: item.bottom - bounds.bottom + 5, behavior: "instant" });
  }, [index]);

  function choose(next: number) {
    window.getSelection()?.removeAllRanges();
    setActive(Math.min(count - 1, Math.max(0, next)));
  }

  if (!selected) return <div className={styles.empty}>No project media available yet.</div>;
  const selectedVideo = "title" in selected ? selected : null;
  const label = selectedVideo ? selectedVideo.title : isLongform ? "Complete case study" : `Artwork ${String(index + 1).padStart(2, "0")}`;

  return (
    <section className={`${styles.browser} ${count === 1 ? styles.single : ""} ${standalone ? styles.standalone : ""}`} data-media-kind={kind} aria-label={`${title} media viewer`}>
      <div className={styles.main}>
        <div ref={stage} className={`${styles.stage} ${isLongform ? styles.longform : ""} ${count > 1 && !isLongform ? styles.wheelBrowse : ""}`}>
          {selectedVideo ? (
            // Portfolio motion clips may be visual-only and omit caption files.
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video key={selectedVideo.src} controls playsInline preload="metadata" poster={selectedVideo.poster} src={selectedVideo.src} />
          ) : <img key={selected.src} src={selected.src} alt={"alt" in selected ? selected.alt : title} decoding="async" draggable={false} />}
        </div>
        <div className={styles.controls}>
          <div className={styles.current} aria-live="polite"><strong>{label}</strong><span>{selectedVideo ? `Motion clip · ${selectedVideo.duration}` : isLongform ? "Full artwork · Scroll to explore" : "Graphic artwork · Full image"}</span></div>
          {count > 1 && <div className={styles.arrows}><button type="button" disabled={index === 0} aria-label="Previous media" onClick={() => choose(index - 1)}>‹</button><span>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span><button type="button" disabled={index === count - 1} aria-label="Next media" onClick={() => choose(index + 1)}>›</button></div>}
        </div>
      </div>
      {count > 1 && <aside className={styles.rail} aria-label="Project media collection">
        <div className={styles.railHead}><strong>In this project</strong><span>{count} {isMotion ? "clips" : "images"}</span></div>
        <div ref={rail} className={styles.items}>
          {media.map((item, i) => {
            const video = "title" in item ? item : null;
            const itemTitle = video ? video.title : `Artwork ${String(i + 1).padStart(2, "0")}`;
            const thumbnail = video ? video.poster : item.src;
            return <button className={styles.item} key={`${item.src}-${i}`} data-media-index={i} type="button" aria-pressed={i === index} aria-label={`View ${video ? video.title : "alt" in item ? item.alt || itemTitle : itemTitle}`} onClick={() => choose(i)}>
              <span className={styles.thumb}>{thumbnail && <img src={thumbnail} alt="" loading="lazy" decoding="async" draggable={false} />}<span className={styles.badge} aria-hidden="true">{video ? "▶" : String(i + 1).padStart(2, "0")}</span></span>
              <span className={styles.itemCopy}><strong>{itemTitle}</strong><span>{video ? video.duration : "Graphic artwork"}{i === index && <i className={styles.activeDot} aria-hidden="true" />}</span></span>
            </button>;
          })}
        </div>
      </aside>}
    </section>
  );
}
