import type { CSSProperties } from "react";
import type { SiteSettings } from "../lib/settings/types";
import { PixelObject } from "./PixelObject";
import styles from "./IllustratedArcade.module.css";

export const illustratedArcadeImage = "/assets/arcade/player01-intro.webp";
const mobileArcadeImage = "/assets/arcade/player01-intro-mobile.webp";
const ghosts = ["orangeGhost", "cyanGhost", "greenGhost", "redGhost", "pinkGhost"] as const;

export function IllustratedArcade({ countdown, ready, started, onStart, settings }: {
  countdown: string;
  ready: boolean;
  started: boolean;
  onStart: () => void;
  settings: SiteSettings["homepage"];
}) {
  return (
    <section className={`arcade-stage ${styles.stage}`} aria-label="Press start scene">
      <div className={`arcade-cabinet ${styles.artboard}`}>
        <picture>
          <source media="(max-aspect-ratio: 3/4)" srcSet={mobileArcadeImage} />
          <img
            className={styles.artwork}
            src={illustratedArcadeImage}
            alt="A red-and-gold Player 01 arcade cabinet flanked by a cyan ghost and gold coin"
            width={1672}
            height={941}
            fetchPriority="high"
            draggable={false}
          />
        </picture>
        <div className={styles.ghostShelf} aria-hidden="true">
          {ghosts.map((kind, index) => (
            <span className={styles.ghost} style={{ "--hop-delay": `${index * 145}ms` } as CSSProperties} key={kind}>
              <PixelObject kind={kind} />
            </span>
          ))}
        </div>
        <button
          type="button"
          className={`machine-screen ${styles.crt}`}
          onClick={onStart}
          disabled={!ready || started}
          aria-label={`${settings.pressText} ${settings.startText} to enter the portfolio`}
        >
          {countdown ? (
            <span className={styles.count} data-go={countdown === "GO"} key={countdown}>{countdown}</span>
          ) : (
            <span className={styles.prompt}>
              <small>{settings.systemLabel === "PLAYER 1 // INSERT COIN" ? "ARCADE PORTFOLIO" : settings.systemLabel}</small>
              <strong>{settings.pressText} {settings.startText}</strong>
              <span className={styles.cta}>{settings.screenCta}</span>
            </span>
          )}
        </button>
        <span className="sr-only" role="status">{countdown === "GO" ? "Entering the portfolio" : countdown}</span>
      </div>
    </section>
  );
}
