"use client";

import { type CSSProperties, type FormEvent, type MouseEvent as ReactMouseEvent, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { ArcadeProject } from "../lib/projects/types";
import { ProjectToolIcons } from "../lib/projects/ProjectToolIcons";
import { MediaBrowser } from "../lib/projects/MediaBrowser";
import type { SiteSettings } from "../lib/settings/types";
import { ArcadeAtmosphere } from "./ArcadeAtmosphere";
import { ClickPixelBurst } from "./ClickPixelBurst";
import { IllustratedArcade, illustratedArcadeImage } from "./IllustratedArcade";
import illustratedArcadeStyles from "./IllustratedArcade.module.css";
import { playGhostHopSfx, playPieceSfx, type PieceSfx } from "./pieceSfx";

type UiSfx = "click" | "exit";
type LibraryFilter = "all" | "graphic" | "motion";

const defaultArcadeImage = "/assets/arcade/v2/arcade-room-v2.png";
const portfolioSectionIds = ["about", "work", "motion", "contact"];
const visibleNavigationIndexes = [0, 1, 3] as const;
const libraryPageSize = 6;
const wipeColumns = 12;
const wipeRows = 7;
const wipeTiles = Array.from({ length: wipeColumns * wipeRows }, (_, index) => index);

function optimizedLocalAsset(src: string) {
  if (src === "/assets/arcade/v3/samer-profile.png") return "/assets/arcade/v3/samer-profile.webp";
  if (["/assets/arcade/v3/samer-mark-transparent.png", "/assets/arcade/v3/samer-mark-transparent.webp"].includes(src)) return "/assets/arcade/v3/samer-mark-160.webp";
  return src;
}

function playArcadeSfx(context: AudioContext, kind: UiSfx, siteVolume: number) {
  const now = context.currentTime;
  const master = context.createGain();
  const filter = context.createBiquadFilter();
  const volume = Math.min(0.085, Math.max(0.025, siteVolume * 0.16));
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(kind === "click" ? 2600 : 1800, now);
  master.gain.setValueAtTime(volume, now);
  master.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "click" ? 0.09 : 0.18));
  master.connect(filter).connect(context.destination);

  const primary = context.createOscillator();
  primary.type = "square";
  primary.frequency.setValueAtTime(kind === "click" ? 920 : 560, now);
  primary.frequency.exponentialRampToValueAtTime(kind === "click" ? 660 : 210, now + (kind === "click" ? 0.075 : 0.16));
  primary.connect(master);
  primary.start(now);
  primary.stop(now + (kind === "click" ? 0.1 : 0.19));

  if (kind === "exit") {
    const echo = context.createOscillator();
    const echoGain = context.createGain();
    echo.type = "triangle";
    echo.frequency.setValueAtTime(280, now + 0.045);
    echo.frequency.exponentialRampToValueAtTime(130, now + 0.18);
    echoGain.gain.setValueAtTime(volume * 0.7, now + 0.045);
    echoGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    echo.connect(echoGain).connect(filter);
    echo.start(now + 0.045);
    echo.stop(now + 0.2);
  }
}

function midiToHz(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

function startIntroJingle(context: AudioContext, siteVolume: number) {
  const now = context.currentTime;
  const master = context.createGain();
  const compressor = context.createDynamicsCompressor();
  const notes = [64, 67, 71, 76, 71, 79, 76, 83, 79, 76, 71, 74, 76, 79, 83, 88, 83, 79, 76, 71, 74, 79, 76, 83];
  const level = Math.min(.16, Math.max(.065, siteVolume * .34));
  master.gain.setValueAtTime(.0001, now);
  master.gain.exponentialRampToValueAtTime(level, now + .08);
  compressor.threshold.setValueAtTime(-18, now);
  compressor.ratio.setValueAtTime(4, now);
  master.connect(compressor).connect(context.destination);

  notes.forEach((note, index) => {
    const start = now + index * .17;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    oscillator.type = index % 4 === 3 ? "triangle" : "square";
    oscillator.frequency.setValueAtTime(midiToHz(note), start);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, start);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(index % 4 === 0 ? .23 : .15, start + .015);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + .145);
    oscillator.connect(filter).connect(envelope).connect(master);
    oscillator.start(start);
    oscillator.stop(start + .16);

    if (index % 4 === 0) {
      const bass = context.createOscillator();
      const bassGain = context.createGain();
      bass.type = "triangle";
      bass.frequency.setValueAtTime(midiToHz(note - 24), start);
      bassGain.gain.setValueAtTime(.18, start);
      bassGain.gain.exponentialRampToValueAtTime(.0001, start + .55);
      bass.connect(bassGain).connect(master);
      bass.start(start);
      bass.stop(start + .58);
    }
  });

  return master;
}

function playWhooshSfx(context: AudioContext, siteVolume: number) {
  const now = context.currentTime;
  const duration = 1.05;
  const volume = Math.min(.12, Math.max(.045, siteVolume * .25));
  const output = context.createGain();
  output.gain.setValueAtTime(.0001, now);
  output.gain.linearRampToValueAtTime(volume, now + .12);
  output.gain.linearRampToValueAtTime(volume * .72, now + .4);
  output.gain.exponentialRampToValueAtTime(.0001, now + duration);
  output.connect(context.destination);

  const oscillator = context.createOscillator();
  const oscillatorGain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(135, now);
  oscillator.frequency.exponentialRampToValueAtTime(220, now + .24);
  oscillator.frequency.exponentialRampToValueAtTime(62, now + duration);
  oscillatorGain.gain.setValueAtTime(.0001, now);
  oscillatorGain.gain.linearRampToValueAtTime(.19, now + .14);
  oscillatorGain.gain.exponentialRampToValueAtTime(.0001, now + duration);
  oscillator.connect(oscillatorGain).connect(output);
  oscillator.start(now);
  oscillator.stop(now + duration);

  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < channel.length; index += 1) {
    const progress = index / channel.length;
    const envelope = Math.sin(Math.PI * progress) ** 1.7;
    channel[index] = (Math.random() * 2 - 1) * envelope;
  }
  const noise = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const noiseGain = context.createGain();
  noise.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.exponentialRampToValueAtTime(2800, now + .32);
  filter.frequency.exponentialRampToValueAtTime(240, now + duration);
  filter.Q.setValueAtTime(.35, now);
  noiseGain.gain.setValueAtTime(.0001, now);
  noiseGain.gain.linearRampToValueAtTime(.62, now + .18);
  noiseGain.gain.exponentialRampToValueAtTime(.0001, now + duration);
  noise.connect(filter).connect(noiseGain).connect(output);
  noise.start(now);
}

function CustomArtArcadeStage({
  countdown,
  ready,
  started,
  onStart,
  settings,
  onArtworkReady,
}: {
  countdown: string;
  ready: boolean;
  started: boolean;
  onStart: () => void;
  settings: SiteSettings["homepage"];
  onArtworkReady: () => void;
}) {
  return (
    <section className="arcade-stage" aria-label="Press start scene" data-artwork-ready={ready}>
      <div className="arcade-artboard">
        <img
          className="arcade-room-art"
          src={settings.arcadeImage}
          alt={settings.arcadeImageAlt}
          fetchPriority="high"
          onLoad={onArtworkReady}
          onError={onArtworkReady}
          data-arcade-artwork
          decoding="async"
          draggable={false}
        />

        <div className="removed-marquee" aria-hidden="true" hidden>
          <span>▦</span>
          <span>▦</span>
        </div>

        <button
          className={`machine-screen ${ready && !started ? "is-ready" : ""}`}
          onClick={onStart}
          disabled={!ready || started}
          aria-label="Press start to enter the portfolio"
        >
          <span className="screen-scanlines" aria-hidden="true" />
          {countdown ? (
            <span className={`countdown ${countdown === "GO" ? "go" : ""}`}>{countdown}</span>
          ) : (
            <span className="screen-display">
              <span className="screen-score" aria-hidden="true">
                <i>1UP</i>
                <i>HIGH SCORE</i>
                <i>{settings.screenPlayerLabel}</i>
              </span>
              <span className="screen-pac-dots" aria-hidden="true">
                {Array.from({ length: 9 }, (_, index) => <i key={index} />)}
              </span>
              <small>{settings.systemLabel}</small>
              <strong>
                <span>{settings.pressText}</span>
                <span className="start-line"><i className="start-cursor" />{settings.startText}</span>
              </strong>
              <em>{settings.screenCta}</em>
            </span>
          )}
        </button>
      </div>

      <p className="start-hint"><span aria-hidden="true">●</span> {settings.startHint}</p>
    </section>
  );
}

/* Legacy AboutSection markup retained in version history.
  const [activeSection, setActiveSection] = useState(0);
  const [highestSection, setHighestSection] = useState(0);
  const heartCount = Math.min(5, highestSection + 1);

  const visitSection = (index: number) => {
    setActiveSection(index);
    setHighestSection((current) => Math.max(current, index));
  };

  useEffect(() => {
    const syncSectionFromHash = () => {
      const hash = window.location.hash.slice(1);
      const index = data.navigation.findIndex((item) => item.toLowerCase() === hash);
      if (index >= 0) visitSection(index);
    };

    syncSectionFromHash();
    window.addEventListener("hashchange", syncSectionFromHash);
    return () => window.removeEventListener("hashchange", syncSectionFromHash);
  }, []);

  return (
    <main className="about-level" aria-labelledby="about-heading">
      <nav className="game-nav" aria-label="Portfolio sections">
        <a href="#about" className="brand" aria-label="Samer Ben Abdallah — About"><img className="brand-mark" src={data.brandMark} alt="" /><span className="sr-only">{data.playerLabel}</span></a>
        <div className="nav-links">
          {data.navigation.map((item, index) => (
            <a
              key={item}
              className={index === activeSection ? "active" : ""}
              href={`#${item.toLowerCase()}`}
              onClick={() => visitSection(index)}
            >
              {item}
            </a>
          ))}
        </div>
        <div className="lives" aria-label={`${heartCount} of 5 hearts unlocked`}>
          {Array.from({ length: 5 }, (_, index) => {
            const filled = index < heartCount;
            return (
              <span
                key={`${index}-${filled}`}
                className={`heart ${filled ? "filled" : "empty"}`}
                aria-hidden="true"
              >
                {filled ? "♥" : "♡"}
              </span>
            );
          })}
        </div>
      </nav>

      <section className="about-shell" id="about">
        <div className="level-kicker"><span>LEVEL 01</span><i /><small>PLAYER PROFILE</small></div>

        <div className="about-grid">
          <figure className="profile-panel">
            <img src={data.profileImage} alt="Pixel-art portrait of Samer Ben Abdallah" />
            <figcaption>SAMER BEN ABDALLAH // GRAPHIC &amp; MOTION DESIGNER</figcaption>
          </figure>

          <div className="about-copy">
            <div className="about-title-row">
              <img src={data.brandMark} alt="" />
              <div>
                <p>CHARACTER SELECTED</p>
                <h1 id="about-heading"><strong>SAMER BEN ABDALLAH</strong></h1>
              </div>
            </div>
            <p className="bio">{data.about}</p>

            <div className="stats" aria-label="Portfolio statistics">
              {data.stats.map((stat) => (
                <div className="stat" key={stat.label}>
                  <img src={stat.icon} alt="" />
                  <div><strong>{stat.value}</strong><small>{stat.label}</small></div>
                </div>
              ))}
            </div>

            <div className="inventory">
              <div className="section-label"><span>SKILLS &amp; TOOLS</span><i /></div>
              <div className="skill-list">
                {data.skills.map((skill) => (
                  <div className="skill" key={skill.name} title={skill.name}>
                    <img src={skill.icon} alt="" /><small>{skill.name}</small>
                  </div>
                ))}
              </div>
            </div>

            <a className="work-button" href="#work" onClick={() => visitSection(1)}>VIEW MY WORK <span>▶</span></a>
          </div>
        </div>
      </section>

      <section className="future-levels" aria-label="Future portfolio levels">
        <div id="work"><span>LEVEL 02</span><strong>SELECTED WORK</strong></div>
        <div id="motion"><span>LEVEL 03</span><strong>MOTION LAB</strong></div>
        <div id="contact"><span>LEVEL 04</span><strong>CONTACT</strong></div>
      </section>
    </main>
  );
*/

function ProjectModal({ project, onClose, onPrevious, onNext, position, total }: { project: ArcadeProject; onClose: () => void; onPrevious?: () => void; onNext?: () => void; position: number; total: number }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.getSelection()?.removeAllRanges();
    closeButton.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { onClose(); return; }
      if (event.key !== "Tab" || !modal.current) return;
      const focusable = Array.from(modal.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex='-1'])"))
        .filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !modal.current.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.current.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div className="case-overlay">
      <button className="case-backdrop" type="button" onClick={onClose} tabIndex={-1} aria-hidden="true" data-sfx="exit" />
      <article
        ref={modal}
        className="case-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-title"
        style={{ "--project-accent": project.accent, "--project-secondary": project.secondary } as CSSProperties}
      >
        <header className={`case-header ${project.kind}`}>
          <div><p className="case-eyebrow">CASE FILE / {project.category}</p><h2 id="case-title">{project.title}</h2></div>
          <button ref={closeButton} className="case-close" type="button" onClick={onClose} aria-label="Close project case file"><span aria-hidden="true">×</span></button>
        </header>
        <MediaBrowser title={project.title} kind={project.kind} images={project.images} videos={project.videos} cover={project.kind === "motion" ? project.poster : project.thumbnail} longform={project.longform} />
        <footer className="case-footer">
          <ProjectToolIcons tools={project.tools} />
          <a className="case-page-link" href={`/projects/${project.slug}`}>Open full case file <span aria-hidden="true">↗</span></a>
          <div className="case-project-nav" aria-label="Browse projects"><span aria-live="polite">Project {position} of {total}</span><div><button type="button" disabled={!onPrevious} onClick={() => { window.getSelection()?.removeAllRanges(); onPrevious?.(); }} aria-label="Previous project">←</button><button type="button" disabled={!onNext} onClick={() => { window.getSelection()?.removeAllRanges(); onNext?.(); }} aria-label="Next project">→</button></div></div>
        </footer>
      </article>
    </div>
  );
}

function MotionLivePreview({ src, poster, paused }: { src: string; poster?: string; paused: boolean }) {
  const previewRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview || paused) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const syncPlayback = () => {
      if (visible && !paused && !document.hidden && !reducedMotion.matches) {
        if (!preview.getAttribute("src")) preview.src = src;
        void preview.play().catch(() => undefined);
      }
      else preview.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .12;
      syncPlayback();
    }, { threshold: 0.12 });

    observer.observe(preview);
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      preview.pause();
    };
  }, [src, paused]);

  return <video key={src} ref={previewRef} className="motion-poster motion-live-preview" poster={poster} muted loop playsInline preload="none" />;
}

function LibraryCard({ project, paused, onOpen }: { project: ArcadeProject; paused: boolean; onOpen: (project: ArcadeProject, trigger: HTMLElement) => void }) {
  const isMotion = project.kind === "motion";
  const clip = project.videos?.[0];
  const cover = isMotion ? clip?.poster || project.poster : project.thumbnail || project.images?.[0]?.src;
  return (
    <button type="button" className={`library-card ${isMotion ? "is-motion" : ""}`} aria-label={`Open ${project.title} project`} onClick={(event) => onOpen(project, event.currentTarget)}>
      <span className="library-art" aria-hidden="true">
        {isMotion && clip?.src ? <MotionLivePreview src={clip.src} poster={cover} paused={paused} /> : cover ? <img src={cover} alt="" loading="lazy" decoding="async" /> : <span className="library-no-cover">No preview</span>}
        <span className="library-media-label"><span>{isMotion ? "▶" : "▧"}</span> {isMotion ? "Motion" : "Graphic"}</span>
      </span>
      <span className="library-card-copy">
        <span className="library-card-title">{project.title}</span>
        <span className="library-card-category">{project.category}</span>
        <span className="library-card-bottom"><ProjectToolIcons tools={project.tools} /><span className="library-card-arrow" aria-hidden="true">↗</span></span>
      </span>
    </button>
  );
}

function AboutSection({ projects, settings, onPieceSfx, onDiscover, entered }: { projects: ArcadeProject[]; settings: SiteSettings; onPieceSfx: (kind: PieceSfx) => void; onDiscover: (message: string, source: HTMLElement) => void; entered: boolean }) {
  const data = {
    playerLabel: settings.profile.name,
    role: settings.profile.role,
    about: settings.profile.about,
    profileImage: optimizedLocalAsset(settings.profile.profileImage),
    brandMark: optimizedLocalAsset(settings.profile.brandMark),
    stats: settings.profile.stats,
    skills: settings.profile.skills,
    contactEmail: settings.contact.email,
    navigation: settings.sections.navigation,
  };
  const [activeSection, setActiveSection] = useState(0);
  const [heartLevel, setHeartLevel] = useState(0);
  const [breakingHeart, setBreakingHeart] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ArcadeProject | null>(null);
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>("all");
  const [libraryLimit, setLibraryLimit] = useState(libraryPageSize);
  const libraryFilterRef = useRef<LibraryFilter>("all");
  const [contactStatus, setContactStatus] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const contactOpenedAt = useRef(0);
  const lastProjectTrigger = useRef<HTMLElement | null>(null);
  const activeSectionRef = useRef(0);
  const heartLevelRef = useRef(0);
  const heartTargetRef = useRef(0);
  const heartAnimationActive = useRef(false);
  const heartBreakTimer = useRef<number | null>(null);
  const heartCount = Math.min(visibleNavigationIndexes.length, heartLevel + 1);
  // Motion is a filter inside Work, so both use the same navigation highlight.
  const currentLevel = activeSection === 2 ? 1 : Math.min(activeSection, portfolioSectionIds.length - 1);
  const graphicProjects = projects.filter((project) => project.kind === "graphic");
  const motionProjects = projects.filter((project) => project.kind === "motion");
  // Mix both disciplines in the default feed, respecting the CMS order within each.
  const allLibraryProjects = Array.from({ length: Math.max(graphicProjects.length, motionProjects.length) }, (_, index) => [graphicProjects[index], motionProjects[index]].filter((project): project is ArcadeProject => Boolean(project))).flat();
  const libraryProjects = libraryFilter === "graphic" ? graphicProjects : libraryFilter === "motion" ? motionProjects : allLibraryProjects;
  const visibleProjects = libraryProjects.slice(0, libraryLimit);
  const selectedProjectIndex = selectedProject ? libraryProjects.findIndex((project) => project.id === selectedProject.id) : -1;

  function animateHeartLevel() {
    const current = heartLevelRef.current;
    const target = heartTargetRef.current;

    if (current === target) {
      heartAnimationActive.current = false;
      heartBreakTimer.current = null;
      setBreakingHeart(null);
      return;
    }

    heartAnimationActive.current = true;
    if (current < target) {
      const next = current + 1;
      heartLevelRef.current = next;
      setHeartLevel(next);
      setBreakingHeart(null);
      heartBreakTimer.current = window.setTimeout(animateHeartLevel, 760);
      return;
    }

    setBreakingHeart(current);
    heartBreakTimer.current = window.setTimeout(() => {
      const next = Math.max(0, heartLevelRef.current - 1);
      heartLevelRef.current = next;
      setHeartLevel(next);
      setBreakingHeart(null);
      heartBreakTimer.current = window.setTimeout(animateHeartLevel, 120);
    }, 820);
  }

  const queueHeartLevel = (target: number) => {
    // About, the shared Graphic/Motion library, and Contact are the three levels.
    heartTargetRef.current = target === 0 ? 0 : target < 3 ? 1 : 2;
    if (!heartAnimationActive.current) animateHeartLevel();
  };

  const visitSection = (index: number, closeMenu = true) => {
    if (index !== activeSectionRef.current) {
      activeSectionRef.current = index;
      setActiveSection(index);
      queueHeartLevel(index);
    }
    if (closeMenu) setMobileMenuOpen(false);
  };

  const changeLibraryFilter = (filter: LibraryFilter) => {
    if (libraryFilterRef.current !== filter) {
      libraryFilterRef.current = filter;
      setLibraryFilter(filter);
      setLibraryLimit(libraryPageSize);
    }
  };

  const navigateSection = (index: number) => {
    if (index === 1) changeLibraryFilter("all");
    if (index === 2) changeLibraryFilter("motion");
    visitSection(index);
  };

  const followSectionLink = (event: ReactMouseEvent<HTMLAnchorElement>, index: number) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateSection(index);
    const hash = `#${portfolioSectionIds[index]}`;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    // Wait for the mobile menu to close before calculating the anchor position.
    window.requestAnimationFrame(() => document.getElementById(portfolioSectionIds[index])?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    }));
  };

  const selectLibraryFilter = (filter: LibraryFilter) => {
    changeLibraryFilter(filter);
    visitSection(filter === "motion" ? 2 : 1);
    window.history.replaceState(null, "", filter === "motion" ? "#motion" : "#work");
  };

  const openProject = (project: ArcadeProject, trigger: HTMLElement) => {
    lastProjectTrigger.current = trigger;
    setSelectedProject(project);
  };

  const closeProject = useCallback(() => {
    setSelectedProject(null);
    window.setTimeout(() => lastProjectTrigger.current?.focus({ preventScroll: true }), 0);
  }, [setSelectedProject]);

  useEffect(() => {
    if (!entered) return;
    // Measure the time the contact form becomes available, not the render time.
    const contactReadyTimer = window.setTimeout(() => { contactOpenedAt.current = Date.now(); }, 0);
    const sectionIds = [...portfolioSectionIds, "finish"];
    let scrollFrame = 0;
    const syncSectionFromHash = () => {
      const index = sectionIds.indexOf(window.location.hash.slice(1));
      if (index >= 0) navigateSection(index);
    };
    const syncSectionFromScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        const anchor = window.innerHeight * 0.38;
        let nextSection = 0;
        sectionIds.forEach((id, index) => {
          const section = document.getElementById(id);
          if (index === 2) return; // Motion is a filter within the same library now.
          if (section && section.getBoundingClientRect().top <= anchor) nextSection = index === 1 && libraryFilterRef.current === "motion" ? 2 : index;
        });
        if (window.scrollY <= 8) nextSection = 0;
        visitSection(nextSection, false);
      });
    };

    syncSectionFromHash();
    syncSectionFromScroll();
    window.addEventListener("hashchange", syncSectionFromHash);
    window.addEventListener("scroll", syncSectionFromScroll, { passive: true });
    window.addEventListener("resize", syncSectionFromScroll);
    return () => {
      window.clearTimeout(contactReadyTimer);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      if (heartBreakTimer.current !== null) window.clearTimeout(heartBreakTimer.current);
      window.removeEventListener("hashchange", syncSectionFromHash);
      window.removeEventListener("scroll", syncSectionFromScroll);
      window.removeEventListener("resize", syncSectionFromScroll);
    };
  }, [entered]);

  const submitContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const projectType = String(formData.get("projectType") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const companyWebsite = String(formData.get("companyWebsite") ?? "").trim();

    if (!name || !email || !projectType || !message || !/^\S+@\S+\.\S+$/.test(email)) {
      setContactStatus("CHECK INPUT // COMPLETE EVERY FIELD WITH A VALID EMAIL");
      return;
    }

    setContactBusy(true);
    setContactStatus("TRANSMITTING // SENDING YOUR MISSION BRIEF");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, projectType, message, companyWebsite, openedAt: contactOpenedAt.current }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "The message could not be sent.");
      setContactStatus("MESSAGE RECEIVED // THANK YOU, I WILL REPLY SOON");
      form.reset();
      contactOpenedAt.current = Date.now();
    } catch (error) {
      setContactStatus(`TRANSMISSION FAILED // ${error instanceof Error ? error.message : "PLEASE TRY AGAIN"}`);
    } finally {
      setContactBusy(false);
    }
  };

  return (
    <main className="about-level portfolio-redesign" aria-labelledby="about-heading">
      <nav className="game-nav" aria-label="Portfolio sections">
        <a href="#about" className="brand" aria-label={`${data.playerLabel} — About`} onClick={(event) => followSectionLink(event, 0)}><img className="brand-mark" src={data.brandMark} alt="" /></a>
        <div id="portfolio-navigation" className={`nav-links ${mobileMenuOpen ? "is-open" : ""}`}>
          {visibleNavigationIndexes.map((index) => (
            <a key={portfolioSectionIds[index]} className={index === currentLevel ? "active" : ""} href={`#${portfolioSectionIds[index]}`} aria-current={index === currentLevel ? "location" : undefined} onClick={(event) => followSectionLink(event, index)}>{data.navigation[index]}</a>
          ))}
        </div>
        <button className="mobile-nav-toggle" type="button" aria-controls="portfolio-navigation" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((current) => !current)}>
          <i /><i /><i /><span className="sr-only">Toggle section navigation</span>
        </button>
        <div className="lives" aria-label={`${heartCount} of ${visibleNavigationIndexes.length} hearts unlocked`}>
          {Array.from({ length: visibleNavigationIndexes.length }, (_, index) => {
            const filled = index < heartCount;
            const breaking = breakingHeart === index;
            return (
              <span key={`${index}-${filled}-${breaking}`} className={`heart ${breaking ? "breaking" : filled ? "filled" : "empty"}`} aria-hidden="true">
                {filled || breaking ? "♥" : "♡"}
                {breaking && <span className="heart-shards"><i /><i /><i /><i /></span>}
              </span>
            );
          })}
        </div>
      </nav>

      <nav className="level-progress" aria-label="Portfolio progress">
        {visibleNavigationIndexes.map((index) => (
          <a
            key={portfolioSectionIds[index]}
            href={`#${portfolioSectionIds[index]}`}
            className={index <= currentLevel ? "is-reached" : undefined}
            aria-current={index === currentLevel ? "location" : undefined}
            onClick={(event) => followSectionLink(event, index)}
          >
            <span>{data.navigation[index]}</span>
          </a>
        ))}
      </nav>

      <section className="about-shell" id="about">
        <div className="about-grid">
          <div className="about-copy">
            <p className="editorial-kicker">{settings.sections.profileLevelLabel}<span>{settings.sections.profileArchiveLabel}</span></p>
            <h1 id="about-heading" tabIndex={-1}><strong>{data.playerLabel}</strong></h1>
            <p className="profile-role">{data.role}</p>
            <p className="bio">{data.about}</p>
            <a className="work-button" href="#work" onClick={(event) => followSectionLink(event, 1)}>{settings.profile.workButtonLabel}</a>
          </div>
          <figure className="profile-panel">
            <img src={data.profileImage} alt={`Portrait of ${data.playerLabel}`} decoding="async" fetchPriority="low" />
          </figure>
        </div>
        <div className="profile-details">
          <section className="player-stats-panel" aria-labelledby="player-stats-heading">
            <h2 className="hud-heading" id="player-stats-heading">Player stats</h2>
            <div className="stats">
              {data.stats.map((stat) => (
                <div className="stat" key={stat.label}>
                  <img src={stat.icon} alt="" width={56} height={56} />
                  <div><strong>{stat.value}</strong><small>{stat.label}</small></div>
                </div>
              ))}
            </div>
          </section>
          <section className="inventory" aria-labelledby="inventory-heading">
            <h2 className="hud-heading" id="inventory-heading">Skills &amp; tools</h2>
            <div className="skill-list">
              {data.skills.map((skill) => (
                <div className="skill" key={skill.name} title={skill.name}>
                  <img src={skill.icon} alt="" width={48} height={48} />
                  <small>{skill.name}</small>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>

      <section className={`portfolio-level work-level game-library ${libraryFilter === "motion" ? "library-motion" : ""}`} id="work" aria-labelledby="work-heading">
        <span id="motion" className="library-motion-anchor" aria-hidden="true" />
        <div className="level-shell">
          <header className="library-heading">
            <p className="editorial-kicker">{libraryFilter === "motion" ? settings.sections.motionLevelLabel : settings.sections.graphicLevelLabel}<span>{settings.sections.libraryArchiveLabel}</span></p>
            <h2 id="work-heading">{settings.sections.libraryHeadingAccent} <em>{settings.sections.libraryHeadingRest}</em></h2>
            <p className="library-intro">{settings.sections.libraryIntro}</p>
          </header>
          <div className="library-toolbar">
            <div className="library-filters" role="group" aria-label="Filter projects">
              {([
                ["all", "All projects", projects.length],
                ["graphic", "Graphic", graphicProjects.length],
                ["motion", "Motion", motionProjects.length],
              ] as const).map(([filter, label, count]) => <button key={filter} className={`library-filter ${filter === "motion" ? "motion-filter" : ""}`} type="button" aria-pressed={libraryFilter === filter} onClick={() => selectLibraryFilter(filter)}>{label}<span>{count}</span></button>)}
            </div>
            <span className="library-results" aria-live="polite">{libraryProjects.length} {libraryProjects.length === 1 ? "project" : "projects"}</span>
          </div>
          <div className="library-grid">
            {visibleProjects.map((project) => <LibraryCard key={project.id} project={project} paused={!entered || selectedProject !== null || mobileMenuOpen} onOpen={openProject} />)}
            {!libraryProjects.length && <p className="library-empty">No projects published in this category yet. Check back soon.</p>}
          </div>
          <footer className="library-footer">
            {libraryProjects.length > visibleProjects.length && <button type="button" className="library-more" onClick={() => setLibraryLimit((limit) => limit + libraryPageSize)}>Load more <span aria-hidden="true">↓</span></button>}
            <span aria-live="polite">Showing {visibleProjects.length} of {libraryProjects.length}</span>
          </footer>
        </div>
      </section>

      <section className="portfolio-level contact-level" id="contact" aria-labelledby="contact-heading">
        <div className="level-shell">
          <header className="level-heading">
            <p className="editorial-kicker">{settings.sections.contactLevelLabel}<span>{settings.sections.contactArchiveLabel}</span></p>
            <h2 id="contact-heading">{settings.sections.contactHeadingAccent} {settings.sections.contactHeadingRest}</h2>
            <p className="level-intro">{settings.sections.contactIntro}</p>
          </header>
          <div className="contact-grid">
            <aside className="contact-brief">
              <h3>{settings.contact.availabilityHeading}</h3>
              <a className="contact-email" href={`mailto:${data.contactEmail}`}>{data.contactEmail}</a>
              <ul>{settings.contact.services.map((service) => <li key={service}>{service}</li>)}</ul>
              <div className="response-time"><small>{settings.contact.responseLabel}</small><strong>{settings.contact.responseValue}</strong></div>
            </aside>
            <form className="contact-form" onSubmit={submitContact} noValidate>
              <label className="contact-honeypot" aria-hidden="true"><span>WEBSITE</span><input name="companyWebsite" type="text" tabIndex={-1} autoComplete="off" /></label>
              <div className="form-row"><label><span>Name</span><input name="name" type="text" autoComplete="name" placeholder="Your name" /></label><label><span>Email</span><input name="email" type="email" autoComplete="email" placeholder="you@example.com" /></label></div>
              <label><span>Project type</span><select name="projectType" defaultValue=""><option value="" disabled>Select a project type</option><option>Graphic Design</option><option>Motion Design</option><option>Brand Identity</option><option>Social Campaign</option><option>Something Else</option></select></label>
              <label><span>Message</span><textarea name="message" rows={5} placeholder="Tell me what you want to create..." /></label>
              <button className="send-button" type="submit" disabled={contactBusy}>{contactBusy ? "SENDING..." : settings.contact.sendButtonLabel}</button>
              <p className={`form-status ${contactStatus ? "is-visible" : ""}`} role="status">{contactStatus}</p>
            </form>
          </div>
        </div>
      </section>

      <footer className="game-footer" id="finish">
        <div><strong>{settings.footer.heading}</strong><span>{settings.footer.subheading}</span><small>© {new Date().getFullYear()} {settings.footer.copyright}</small></div>
      </footer>
      <button className="back-to-top" type="button" onClick={() => { visitSection(0); window.history.replaceState(null, "", "#about"); document.getElementById("about")?.scrollIntoView({ behavior: "smooth" }); }} aria-label="Back to top">
        <span aria-hidden="true">↑</span>
      </button>
      {entered && <ArcadeAtmosphere inactive={selectedProject !== null || mobileMenuOpen} onPieceSfx={onPieceSfx} onDiscover={onDiscover} />}
      {selectedProject && <ProjectModal key={selectedProject.id} project={selectedProject} onClose={closeProject} position={selectedProjectIndex + 1} total={libraryProjects.length} onPrevious={selectedProjectIndex > 0 ? () => setSelectedProject(libraryProjects[selectedProjectIndex - 1]) : undefined} onNext={selectedProjectIndex >= 0 && selectedProjectIndex < libraryProjects.length - 1 ? () => setSelectedProject(libraryProjects[selectedProjectIndex + 1]) : undefined} />}
    </main>
  );
}

export function ArcadePortfolio({ projects, settings, dataReady = true }: { projects: ArcadeProject[]; settings: SiteSettings; dataReady?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [loadedArtwork, setLoadedArtwork] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [entryRequested, setEntryRequested] = useState(false);
  const [entryArtwork, setEntryArtwork] = useState<SiteSettings["homepage"] | null>(null);
  const [discovery, setDiscovery] = useState<{ text: string; left: number; top: number; below: boolean; id: number } | null>(null);
  const discoveryTimer = useRef<number | null>(null);
  const discoveryId = useRef(0);
  const [countdown, setCountdown] = useState("");
  const [sfxOn, setSfxOn] = useState(false);
  const confirmContextRef = useRef<AudioContext | null>(null);
  const introMusicGainRef = useRef<GainNode | null>(null);
  const introTrackRef = useRef<HTMLAudioElement | null>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const entryTimeline = useRef<gsap.core.Timeline | null>(null);
  // Keep intentionally uploaded artwork available as an admin override.
  const introSettings = entryArtwork ?? settings.homepage;
  const useIllustratedArcade = [illustratedArcadeImage, defaultArcadeImage, "/assets/arcade/v2/arcade-room-v2.webp"].includes(introSettings.arcadeImage);
  const artworkKey = useIllustratedArcade ? illustratedArcadeImage : introSettings.arcadeImage;
  const artworkReady = loadedArtwork === artworkKey;
  const onArtworkReady = useCallback(() => setLoadedArtwork(artworkKey), [artworkKey]);

  useEffect(() => {
    // A cached image can finish before React attaches its load handler.
    const image = root.current?.querySelector<HTMLImageElement>("[data-arcade-artwork]");
    if (image?.complete) onArtworkReady();
    // Never trap visitors on the intro if an uploaded asset is unavailable.
    const timer = window.setTimeout(onArtworkReady, 8000);
    return () => window.clearTimeout(timer);
  }, [artworkKey, onArtworkReady]);

  useEffect(() => {
    const cursorElement = cursor.current;
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!cursorElement || !finePointer.matches || reducedMotion.matches) return;

    const moveCursor = (event: PointerEvent) => {
      const cursorWidth = 36;
      const cursorHeight = 40;
      const x = Math.min(window.innerWidth - cursorWidth, Math.max(0, event.clientX - 3));
      const y = Math.min(window.innerHeight - cursorHeight, Math.max(0, event.clientY - 3));
      cursorElement.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      cursorElement.classList.add("is-visible");
      const target = event.target;
      cursorElement.classList.toggle(
        "is-targeting",
        target instanceof Element && Boolean(target.closest("a, button, input, textarea, select, [role='button']")),
      );
    };
    const pressCursor = () => cursorElement.classList.add("is-clicking");
    const releaseCursor = () => cursorElement.classList.remove("is-clicking");
    const hideCursor = () => cursorElement.classList.remove("is-visible", "is-targeting", "is-clicking");

    window.addEventListener("pointermove", moveCursor, { passive: true });
    window.addEventListener("pointerdown", pressCursor);
    window.addEventListener("pointerup", releaseCursor);
    document.documentElement.addEventListener("mouseleave", hideCursor);

    return () => {
      window.removeEventListener("pointermove", moveCursor);
      window.removeEventListener("pointerdown", pressCursor);
      window.removeEventListener("pointerup", releaseCursor);
      document.documentElement.removeEventListener("mouseleave", hideCursor);
    };
  }, []);

  const onPieceSfx = useCallback((kind: PieceSfx) => {
    if (!settings.audio.enabled) return;
    let audio = confirmContextRef.current;
    // A click on an intro object is a user gesture, so it can unlock browser audio.
    // If the visitor has already switched SFX off, keep that preference.
    if (!audio) {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio = new AudioContextClass();
      confirmContextRef.current = audio;
      setSfxOn(true);
    } else if (!sfxOn || audio.state === "closed") return;
    if (audio.state !== "running") void audio.resume().catch(() => {});
    playPieceSfx(audio, kind, settings.audio.volume);
  }, [settings.audio.enabled, settings.audio.volume, sfxOn, setSfxOn]);

  const onGhostHop = (index: number) => {
    const audio = confirmContextRef.current;
    if (entered || !settings.audio.enabled || !sfxOn || !audio || document.hidden) return;
    playGhostHopSfx(audio, index, settings.audio.volume);
  };

  const onDiscover = useCallback((message: string, source: HTMLElement) => {
    const rect = source.getBoundingClientRect();
    const width = Math.min(224, window.innerWidth - 24);
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left + rect.width / 2 - width / 2));
    const below = rect.top < 105;
    const top = below ? Math.min(window.innerHeight - 90, rect.bottom + 10) : Math.min(window.innerHeight - 12, rect.top - 10);
    if (discoveryTimer.current !== null) window.clearTimeout(discoveryTimer.current);
    setDiscovery({ text: message, left, top, below, id: ++discoveryId.current });
    discoveryTimer.current = window.setTimeout(() => setDiscovery(null), 4000);
  }, [setDiscovery]);

  useEffect(() => {
    const dismiss = () => { if (discoveryTimer.current !== null) window.clearTimeout(discoveryTimer.current); setDiscovery(null); };
    window.addEventListener("scroll", dismiss, { passive: true });
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("resize", dismiss);
      if (discoveryTimer.current !== null) window.clearTimeout(discoveryTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!sfxOn) return;

    const playSfx = (kind: UiSfx) => {
      const audio = confirmContextRef.current;
      if (!audio || audio.state === "closed") return;
      void audio.resume();
      playArcadeSfx(audio, kind, settings.audio.volume);
    };
    const handleUiClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest("a, button, select, [role='button']");
      if (!interactive || interactive.matches(".machine-screen, .audio-control, [data-piece-sfx]")) return;
      playSfx(interactive.matches(".case-close, .back-to-top, [data-sfx='exit']") ? "exit" : "click");
    };
    const handleUiKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && document.querySelector(".case-overlay")) playSfx("exit");
    };

    document.addEventListener("click", handleUiClick, true);
    window.addEventListener("keydown", handleUiKey, true);
    return () => {
      document.removeEventListener("click", handleUiClick, true);
      window.removeEventListener("keydown", handleUiKey, true);
    };
  }, [settings.audio.volume, sfxOn]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      gsap.set(".arcade-stage", { autoAlpha: 1 });
      gsap.set(".about-level", { autoAlpha: 0, display: "none" });

      const intro = gsap.timeline({ defaults: { ease: "power3.out" } })
        .fromTo(".machine-screen", { filter: "brightness(1.45)" }, { filter: "brightness(1)", duration: reduced ? .1 : .4 });
      const controlNodes = root.current?.querySelectorAll(".start-hint, .audio-controls");
      if (controlNodes?.length) intro.fromTo(controlNodes, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.28 }, "-=0.1");
    }, root);

    return () => {
      entryTimeline.current?.kill();
      entryTimeline.current = null;
      ctx.revert();
      const audio = confirmContextRef.current;
      if (introTrackRef.current) {
        introTrackRef.current.pause();
        introTrackRef.current = null;
      }
      if (introMusicGainRef.current && audio && audio.state !== "closed") {
        introMusicGainRef.current.gain.cancelScheduledValues(audio.currentTime);
        introMusicGainRef.current.gain.setValueAtTime(.0001, audio.currentTime);
        introMusicGainRef.current = null;
      }
      if (audio) {
        void audio.close();
        confirmContextRef.current = null;
      }
      document.body.style.overflow = "";
    };
  }, []);

  const playConfirm = (audio: AudioContext) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(220, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(760, audio.currentTime + 0.13);
    gain.gain.setValueAtTime(0.05, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.16);
  };

  const startIntroAudio = (audio: AudioContext) => {
    if (settings.audio.audioUrl) {
      const track = new Audio(settings.audio.audioUrl);
      track.preload = "auto";
      track.loop = false;
      track.volume = settings.audio.volume;
      introTrackRef.current = track;
      void track.play().catch(() => {
        introTrackRef.current = null;
        introMusicGainRef.current = startIntroJingle(audio, settings.audio.volume);
      });
      return;
    }

    introMusicGainRef.current = startIntroJingle(audio, settings.audio.volume);
  };

  const fadeOutIntroAudio = () => {
    const track = introTrackRef.current;
    if (track) {
      gsap.killTweensOf(track);
      gsap.to(track, {
        volume: 0,
        duration: .62,
        ease: "power2.in",
        onComplete: () => {
          track.pause();
          track.currentTime = 0;
          if (introTrackRef.current === track) introTrackRef.current = null;
        },
      });
    }

    const audio = confirmContextRef.current;
    const gain = introMusicGainRef.current;
    if (audio && gain && audio.state !== "closed") {
      const now = audio.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .62);
      introMusicGainRef.current = null;
    }
  };

  const startGame = () => {
    if (!artworkReady || started) return;
    setDiscovery(null);
    window.history.replaceState(null, "", "#about");
    setEntryArtwork(introSettings);
    setStarted(true);
    setCountdown("BOOTING");
    if (settings.audio.enabled) {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audio = confirmContextRef.current ?? new AudioContextClass();
      confirmContextRef.current = audio;
      void audio.resume();
      setSfxOn(true);
      playConfirm(audio);
      startIntroAudio(audio);
    }
    const timeline = gsap.timeline()
      .to(".machine-screen", { scale: 0.985, duration: 0.08 })
      .to(".machine-screen", { scale: 1, duration: 0.1 })
      .call(() => setCountdown("LINKING"), [], "+=0.42")
      .call(() => setCountdown("SYNCING"), [], "+=0.42")
      .call(() => setEntryRequested(true), [], "+=0.42");
    entryTimeline.current = timeline;
  };

  // Accept the click and run the countdown immediately. Only wait before GO
  // if the project request outlasts the countdown; never require a second click.
  useEffect(() => {
    if (!entryRequested || !dataReady || entered) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeline = gsap.timeline()
      .call(() => setCountdown("VERIFYING"))
      .call(() => {
        setCountdown("GO");
        fadeOutIntroAudio();
        const audio = confirmContextRef.current;
        if (audio && audio.state !== "closed") playWhooshSfx(audio, settings.audio.volume);
      }, [], "+=0.42");
    entryTimeline.current = timeline;
    const wipe = wipeRef.current;
    const useWipe = !reduced && wipe !== null;

    if (useWipe) {
      const tiles = Array.from(wipe.children);
      const waveDelay = (index: number, reverse = false) => {
        const column = index % wipeColumns;
        const row = Math.floor(index / wipeColumns);
        return (reverse ? wipeColumns - 1 - column : column) * .025 + row * .018;
      };

      timeline.set(wipe, { visibility: "visible" }, "+=0.44")
        .to(tiles, { opacity: 1, duration: .075, stagger: (index) => waveDelay(index), ease: "steps(1)" })
        // Switch screens only after the mosaic fully covers the cabinet.
        .set(".arcade-stage", { display: "none" })
        .set(".about-level", { display: "block", autoAlpha: 1 })
        .addLabel("about-reveal", "+=0.07")
        .to(tiles, { opacity: 0, duration: .075, stagger: (index) => waveDelay(index, true), ease: "steps(1)" }, "about-reveal")
        .set(wipe, { visibility: "hidden" });
    } else {
      timeline.to(".arcade-stage", { scale: reduced ? 1 : 1.08, autoAlpha: 0, duration: reduced ? .25 : .58, ease: "power3.in" }, "+=0.52")
        .set(".arcade-stage", { display: "none" })
        .set(".about-level", { display: "block", autoAlpha: 1 });
    }

    const finishEntry = () => {
      document.body.style.overflow = "auto";
      window.history.replaceState(null, "", "#about");
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      root.current?.querySelector<HTMLElement>("#about-heading")?.focus({ preventScroll: true });
      setEntered(true);
    };
    timeline.fromTo(".about-grid > *",
      { y: reduced || useWipe ? 0 : 24, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, stagger: useWipe ? 0 : .09, duration: reduced || useWipe ? .2 : .52, ease: "power3.out" },
      useWipe ? "about-reveal" : ">")
      .call(finishEntry);
    return () => { timeline.kill(); };
  }, [entryRequested, dataReady, entered]);

  const toggleSfx = () => {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audio = confirmContextRef.current ?? new AudioContextClass();
    if (!confirmContextRef.current) confirmContextRef.current = audio;
    void audio.resume();
    playArcadeSfx(audio, sfxOn ? "exit" : "click", settings.audio.volume);
    setSfxOn((current) => !current);
  };

  return (
    <div className="portfolio-root" ref={root} style={{ "--ink": settings.theme.ink, "--blue": settings.theme.blue, "--cyan": settings.theme.cyan, "--pink": settings.theme.pink, "--yellow": settings.theme.yellow, "--shell-yellow": settings.theme.shellYellow, "--shell-pink": settings.theme.shellPink, "--shell-blue": settings.theme.shellBlue } as CSSProperties}>
      <ClickPixelBurst />
      <div className="arcade-cursor" ref={cursor} aria-hidden="true">
        <img className="arcade-pointer" src="/assets/arcade/icons/pixel-arrow-cursor-144.png" alt="" width={36} height={40} draggable={false} />
      </div>
      {!entered && (useIllustratedArcade ? (
        <>
          <IllustratedArcade countdown={entryRequested && !dataReady ? "SYNCING" : countdown} ready={artworkReady} started={started} onStart={startGame} settings={introSettings} onDiscover={onDiscover} onPieceSfx={onPieceSfx} onGhostHop={onGhostHop} onArtworkReady={onArtworkReady} />
          <div ref={wipeRef} className={illustratedArcadeStyles.pixelWipe} aria-hidden="true" style={{ "--wipe-cols": wipeColumns, "--wipe-rows": wipeRows } as CSSProperties}>
            {wipeTiles.map((index) => <span key={index} />)}
          </div>
        </>
      ) : (
        <CustomArtArcadeStage countdown={entryRequested && !dataReady ? "SYNCING" : countdown} ready={artworkReady} started={started} onStart={startGame} settings={introSettings} onArtworkReady={onArtworkReady} />
      ))}

      <AboutSection projects={projects} settings={settings} onPieceSfx={onPieceSfx} onDiscover={onDiscover} entered={entered} />
      {!entered && !artworkReady && <div className="arcade-boot" role="status" aria-label="Starting arcade"><div className="arcade-boot-inner"><div className="arcade-boot-pixels" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index} style={{ "--boot-delay": `${index * 85}ms` } as CSSProperties} />)}</div></div></div>}
      <div className="arcade-discovery-live" role="status" aria-live="polite" aria-atomic="true">{discovery && <div key={discovery.id} className={`arcade-discovery ${discovery.below ? "below" : ""}`} style={{ left: discovery.left, top: discovery.top }}><span>✦ SECRET FOUND</span><strong>{discovery.text}</strong></div>}</div>

      {settings.audio.enabled && <div className="audio-controls" aria-label="Website audio controls">
        <button className={`audio-control sfx-toggle ${sfxOn ? "is-on" : ""}`} onClick={toggleSfx} aria-pressed={sfxOn} aria-label={`Interface sound effects ${sfxOn ? "on" : "off"}`} title={`Sound effects ${sfxOn ? "on" : "off"}`}>
          <span className="sfx-icon" aria-hidden="true">✦</span>
        </button>
      </div>}
    </div>
  );
}
