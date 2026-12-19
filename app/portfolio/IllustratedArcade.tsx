import type { CSSProperties } from "react";
import type { SiteSettings } from "../lib/settings/types";
import { PixelObject } from "./PixelObject";
import type { PieceSfx } from "./pieceSfx";
import styles from "./IllustratedArcade.module.css";

export const illustratedArcadeImage = "/assets/arcade/player01-intro.webp";
const mobileArcadeImage = "/assets/arcade/player01-intro-mobile.webp";
const ghosts = ["orangeGhost", "cyanGhost", "greenGhost", "redGhost", "pinkGhost"] as const;
const ghostMessages = ["Hot tip: creativity is contagious.", "I'm the blue screen of delight.", "Green means go!", "Too fast to be caught!", "Certified pixel sweetheart."];

export function IllustratedArcade({ countdown, ready, started, onStart, settings, onDiscover, onPieceSfx, onGhostHop, onArtworkReady }: {
  countdown: string;
  ready: boolean;
  started: boolean;
  onStart: () => void;
  settings: SiteSettings["homepage"];
  onDiscover: (message: string, source: HTMLElement) => void;
  onPieceSfx: (kind: PieceSfx) => void;
  onGhostHop: (index: number) => void;
  onArtworkReady: () => void;
}) {
  return (
    <section className={`arcade-stage portfolio-scene-backdrop ${styles.stage}`} aria-label="Press start scene" data-artwork-ready={ready}>
      <div className={`arcade-cabinet ${styles.artboard}`}>
        <picture>
          <source media="(max-aspect-ratio: 3/4)" srcSet={mobileArcadeImage} />
          <img
            className={styles.artwork}
            src={illustratedArcadeImage}
            alt="A red-and-gold Player 01 arcade cabinet"
            width={1672}
            height={941}
            fetchPriority="high"
            onLoad={onArtworkReady}
            onError={onArtworkReady}
            data-arcade-artwork
            draggable={false}
          />
        </picture>
        <button type="button" className={`${styles.sideProp} ${styles.sideMascot} ${styles.eggProp}`} disabled={started} aria-label="Meet the Player 01 mascot" data-piece-sfx="star" onClick={(event) => { onDiscover("Hey, Player Two. Welcome to my world!", event.currentTarget); onPieceSfx("star"); }}>
          <img className={styles.mascotImage} src="/assets/arcade/player01-mascot.webp" alt="" width={512} height={512} draggable={false} />
        </button>
        <button type="button" className={`${styles.sideProp} ${styles.sideCoin} ${styles.eggProp}`} disabled={started} aria-label="Collect the start screen coin" data-piece-sfx="coin" onClick={(event) => { onDiscover("One coin. Infinite ideas.", event.currentTarget); onPieceSfx("coin"); }}>
          <PixelObject kind="coin" />
        </button>
        <div className={styles.ghostShelf}>
          {ghosts.map((kind, index) => (
            <button type="button" className={`${styles.ghost} ${styles.eggProp}`} style={{ "--hop-delay": `${index * 145}ms` } as CSSProperties} key={kind} disabled={started} aria-label={`Discover the ${kind.replace("Ghost", "")} ghost`} data-piece-sfx={index % 2 ? "pinkGhost" : "cyanGhost"} onAnimationIteration={(event) => { if (ready && event.target === event.currentTarget) onGhostHop(index); }} onClick={(event) => { onDiscover(ghostMessages[index], event.currentTarget); onPieceSfx(index % 2 ? "pinkGhost" : "cyanGhost"); }}>
              <PixelObject kind={kind} />
            </button>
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
              <span className={styles.hud} aria-hidden="true">
                <span>1UP</span>
                <span className={styles.highScore}>HIGH SCORE</span>
                <span>{settings.screenPlayerLabel}</span>
              </span>
              <span className={styles.pellets} aria-hidden="true"><i /><i /><i /><i /><i /></span>
              <small>{settings.systemLabel}</small>
              <strong>
                <span>{settings.pressText}</span>
                <span className={styles.startLine}><i aria-hidden="true" />{settings.startText}</span>
              </strong>
              <span className={styles.cta}>{settings.screenCta === "CLICK TO PLAY" ? "CLICK OR TAP TO PLAY" : settings.screenCta}</span>
            </span>
          )}
        </button>
        <span className="sr-only" role="status">{countdown === "GO" ? "Entering the portfolio" : countdown}</span>
      </div>
    </section>
  );
}
