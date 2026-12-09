import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import templateConfig from "../data/digital/templates/roaring-20s.json";
import { submitRsvpResponse } from "../services/rsvp";
import { isFirebaseConfigured } from "../lib/firebase";
import { toSafeHttpUrl } from "../lib/safeUrl";
import {
  absolutePackLayerStyle,
  getAbsoluteSectionPacking,
  isSectionActive,
} from "../templates/digitalInviteSections";
import { getInviteText } from "../templates/digitalInviteTexts";
import { getInviteMedia } from "../templates/digitalInviteMedia";
import AudioPlayer from "../components/audio/AudioPlayer";
import DigitalInviteEntrance from "../components/digital/DigitalInviteEntrance";

import heroFramePoster from "../assets/digital/roaring-20s/hero-frame-poster.jpg";
import pearlsStrand from "../assets/digital/roaring-20s/pearls-strand.png";
import pearlsSwag from "../assets/digital/roaring-20s/pearls-swag.png";
import curtain from "../assets/digital/roaring-20s/curtain.png";
import featherFan from "../assets/digital/roaring-20s/feather-fan.png";
import vintageCar from "../assets/digital/roaring-20s/car.png";
import dancers from "../assets/digital/roaring-20s/dancers.png";
import ornament from "../assets/digital/roaring-20s/ornament.svg";
import ornamentSmall from "../assets/digital/roaring-20s/ornament-small.svg";
import formalFrame from "../assets/digital/roaring-20s/formal-frame.svg";
import radioOn from "../assets/digital/roaring-20s/radio-on.svg";
import radioOff from "../assets/digital/roaring-20s/radio-off.svg";
import timelineLine from "../assets/digital/roaring-20s/timeline-line.svg";

/** Figma 1750:173 — "roaring 20's" (430 × 4817) */
const PAGE_W = 430;
const PAGE_H = 4817;

const MEDIA = "/assets/digital/roaring-20s";
const ENTRANCE_VIDEO = `${MEDIA}/entrance.mp4`;
const HERO_VIDEO = `${MEDIA}/hero-frame.mp4`;
const VINYL_VIDEO = `${MEDIA}/vinyl.mp4`;
const VINYL_POSTER = `${MEDIA}/vinyl-poster.jpg`;
const CHAMPAGNE_VIDEO = `${MEDIA}/champagne.mp4`;
const CHAMPAGNE_POSTER = `${MEDIA}/champagne-poster.jpg`;

const GOLD = "#c29555";
const F = {
  /** Onirom will be added later; Bodoni Moda (already loaded) stands in meanwhile */
  display: "'Onirom', 'Bodoni Moda', serif",
  script: "'Beau Rivage', cursive",
  serif: "'Cormorant', 'Cormorant Garamond', serif",
};

const defaultInvite = templateConfig.sample;
const fixedText = templateConfig.fixedText;

/**
 * Contiguous Y ranges — when an optional section is off, the sections below
 * move up and the canvas gets shorter (same system as the other templates).
 */
const R20_PACK_RANGES = [
  { id: "hero", y0: 0, y1: 704 },
  { id: "reveal", y0: 704, y1: 1110 },
  { id: "countdown", y0: 1110, y1: 1300 },
  { id: "our-story", y0: 1300, y1: 1800 },
  { id: "details", y0: 1800, y1: 2600 },
  { id: "formal-invite", y0: 2600, y1: 3270 },
  { id: "timeline", y0: 3270, y1: 3640 },
  { id: "dresscode", y0: 3640, y1: 4070 },
  { id: "rsvp", y0: 4070, y1: 4620 },
  { id: "footer", y0: 4620, y1: PAGE_H },
];

/** Timeline: car drives on the gold line (x 25 → 406) */
const CAR_W = 91;
const CAR_H = 53;
const CAR_START_X = 25;
const CAR_MIN_X = 25;
const CAR_MAX_X = 25 + 381 - CAR_W;
const STEP_CENTERS = [86, 172, 258, 344];

/** Absolute box at Figma coordinates */
const box = (x, y, w, h, extra = {}) => ({
  position: "absolute",
  left: x,
  top: y,
  width: w,
  height: h,
  maxWidth: "none",
  boxSizing: "border-box",
  ...extra,
});
/** Same, positioned by its horizontal centre */
const cbox = (cx, y, w, h, extra = {}) => box(cx - w / 2, y, w, h, extra);

const bodyText = {
  fontFamily: F.serif,
  fontWeight: 500,
  fontSize: 18,
  lineHeight: "24px",
  color: GOLD,
  textAlign: "center",
  textTransform: "capitalize",
  whiteSpace: "pre-line",
  margin: 0,
};

/** Script section titles ("Reveal", "Countdown"…) — vertically centred on y */
function ScriptTitle({ children, cy, cx = 215.5, size = 35, width = 260 }) {
  return (
    <div
      style={cbox(cx, cy - 30, width, 60, {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.script,
        fontSize: size,
        lineHeight: "54px",
        letterSpacing: 4,
        color: GOLD,
        textAlign: "center",
        whiteSpace: "nowrap",
      })}
    >
      {children}
    </div>
  );
}

/** Pearl strand rotated inside its Figma bounding box */
function Pearls({ x, y, boxW, boxH, w, h, rotate, flip = false }) {
  return (
    <div
      aria-hidden
      style={box(x, y, boxW, boxH, {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      })}
    >
      <img
        src={pearlsStrand}
        alt=""
        draggable={false}
        style={{
          width: w,
          height: h,
          maxWidth: "none",
          flex: "none",
          objectFit: "cover",
          transform: `rotate(${rotate}deg)${flip ? " scaleX(-1)" : ""}`,
        }}
      />
    </div>
  );
}

function capFirst(value) {
  const text = String(value || "");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

function getCountdown(dateStr, timeStr) {
  const empty = { days: "00", hours: "00", minutes: "00" };
  if (!dateStr) return empty;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return empty;
  const [h = 0, m = 0] = (String(timeStr || "").match(/\d+/g) || []).map(Number);
  target.setHours(h || 0, m || 0, 0, 0);
  const diff = Math.max(0, target.getTime() - Date.now());
  return {
    days: pad2(diff / 86400000),
    hours: pad2((diff % 86400000) / 3600000),
    minutes: pad2((diff % 3600000) / 60000),
  };
}

function formatShortDate(dateStr) {
  const parts = String(dateStr || "").split("-");
  if (parts.length !== 3) return "12 . 11 . 2026";
  return `${parts[2]} . ${parts[1]} . ${parts[0]}`;
}

function formatLongDate(dateStr) {
  const date = new Date(`${dateStr}T12:00:00`);
  if (!dateStr || Number.isNaN(date.getTime())) return "Jeudi 12 Novembre 2026";
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date).replace(/^./, (c) => c.toUpperCase());
}

/** "6PM\nWelcome" → { time, label } */
function splitStep(value) {
  const [time = "", ...rest] = String(value || "").split("\n");
  return { time: time.trim(), label: rest.join(" ").trim() };
}

/** True once a real "Onirom" @font-face is registered (font file added later) */
function useOniromAvailable() {
  const check = () => {
    if (typeof document === "undefined" || !document.fonts) return false;
    let found = false;
    document.fonts.forEach((face) => {
      if (String(face.family).replace(/["']/g, "").trim().toLowerCase() === "onirom") found = true;
    });
    return found;
  };
  const [available, setAvailable] = useState(check);
  useEffect(() => {
    let alive = true;
    document.fonts?.ready?.then(() => {
      if (alive) setAvailable(check());
    });
    return () => {
      alive = false;
    };
  }, []);
  return available;
}

function Roaring20sInvitePage({
  invite = defaultInvite,
  previewMode = false,
  demoInMockup = false,
  /** Aperçu latéral éditeur — pas de welcome */
  editorPreview = false,
}) {
  const sectionInvite = { ...invite, template: invite?.template || templateConfig.id };
  const { shifts, packedHeight } = getAbsoluteSectionPacking(sectionInvite, R20_PACK_RANGES);
  const showSection = (id) => isSectionActive(sectionInvite, id);
  const canvasH = packedHeight || PAGE_H;
  const layer = (id, zIndex = 1) => ({
    ...absolutePackLayerStyle(shifts[id] || 0, PAGE_W, PAGE_H),
    zIndex,
    pointerEvents: "none",
  });

  /** Dashboard text or the design default, first letter upper-cased like the design */
  const t = (key) => capFirst(getInviteText(invite, key, fixedText[key] || ""));
  const hasOnirom = useOniromAvailable();
  /** Display font: Onirom is very condensed — the stand-in needs a smaller size */
  const display = (size, fallbackRatio) => ({
    fontFamily: F.display,
    fontSize: hasOnirom ? size : Math.round(size * fallbackRatio),
    fontWeight: 400,
    color: GOLD,
    textAlign: "center",
    whiteSpace: "nowrap",
    textTransform: "uppercase",
    letterSpacing: hasOnirom ? 0 : "0.04em",
  });

  // ── Welcome video ─────────────────────────────────────────────
  const skipWelcome = invite.videoIntroEnabled === false || Boolean(editorPreview);
  const [entered, setEntered] = useState(skipWelcome);
  useEffect(() => {
    setEntered(skipWelcome);
  }, [skipWelcome]);

  // ── Fit the 430px canvas to the phone width ───────────────────
  const [scale, setScale] = useState(() => {
    if (previewMode || demoInMockup || typeof window === "undefined") return 1;
    const w = Math.min(window.innerWidth, document.documentElement.clientWidth || window.innerWidth);
    return w > 0 && w < PAGE_W ? w / PAGE_W : 1;
  });
  useLayoutEffect(() => {
    if (previewMode || demoInMockup) {
      setScale(1);
      return undefined;
    }
    const update = () => {
      const w = Math.min(window.innerWidth, document.documentElement.clientWidth || window.innerWidth);
      setScale(w > 0 && w < PAGE_W ? w / PAGE_W : 1);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [previewMode, demoInMockup]);

  // Lock page scroll while the welcome video plays
  useEffect(() => {
    if (previewMode || entered) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => {
      document.body.style.overflow = prev;
    };
  }, [entered, previewMode]);

  // ── Hero foil frame: plays once when the invitation opens, then holds ──
  const heroVideoRef = useRef(null);
  useEffect(() => {
    if (!entered) return;
    const el = heroVideoRef.current;
    if (!el) return;
    el.currentTime = 0;
    el.play?.()?.catch?.(() => {});
  }, [entered]);

  // ── Countdown ─────────────────────────────────────────────────
  const [countdown, setCountdown] = useState(() => getCountdown(invite.eventDate, invite.time));
  useEffect(() => {
    const tick = () => setCountdown(getCountdown(invite.eventDate, invite.time));
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, [invite.eventDate, invite.time]);

  // ── Vinyl "Press play": spins, starts the music, reveals the date ──
  const musicUrl = getInviteMedia(invite, "musicUrl", "") || invite.musicUrl || "";
  const audioRef = useRef(null);
  const vinylRef = useRef(null);
  const [dateRevealed, setDateRevealed] = useState(false);
  const [vinylPlaying, setVinylPlaying] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const revealOn = showSection("reveal");

  // Without the Reveal section, music starts on opening (like the other templates)
  useEffect(() => {
    if (entered && !revealOn) setMusicOn(true);
  }, [entered, revealOn]);

  const setVinyl = (playing) => {
    const el = vinylRef.current;
    if (playing) el?.play?.()?.catch?.(() => {});
    else el?.pause?.();
    setVinylPlaying(playing);
  };

  const handleVinylPress = () => {
    setDateRevealed(true);
    if (vinylPlaying) {
      setVinyl(false);
      audioRef.current?.pause();
      return;
    }
    setVinyl(true);
    if (!musicUrl) return;
    if (!musicOn) setMusicOn(true);
    else audioRef.current?.play()?.catch?.(() => {});
  };

  // ── Timeline car ──────────────────────────────────────────────
  const [carX, setCarX] = useState(CAR_START_X);
  const [stepsShown, setStepsShown] = useState(0);
  const dragRef = useRef(null);
  const carRef = useRef(null);

  const moveCar = (nextX) => {
    const x = Math.min(CAR_MAX_X, Math.max(CAR_MIN_X, nextX));
    setCarX(x);
    // an event appears once the middle of the car reaches it (left → right)
    const carCenter = x + CAR_W / 2;
    const passed = STEP_CENTERS.filter((cx) => carCenter >= cx).length;
    setStepsShown((prev) => Math.max(prev, passed));
  };

  const onCarPointerDown = (event) => {
    const rect = carRef.current?.getBoundingClientRect();
    // Real on-screen scale (phone scaling, editor zoom, mockup…)
    const ratio = rect && rect.width ? rect.width / CAR_W : 1;
    dragRef.current = { startX: event.clientX, startCar: carX, ratio };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onCarPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    moveCar(drag.startCar + (event.clientX - drag.startX) / drag.ratio);
  };
  const onCarPointerUp = () => {
    dragRef.current = null;
  };
  const onCarKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveCar(carX + 40);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveCar(carX - 40);
    }
  };

  // Editor preview / phone mockup: everything visible straight away
  const showAll = previewMode || demoInMockup;
  const isDateVisible = showAll || dateRevealed;
  const visibleSteps = showAll ? STEP_CENTERS.length : stepsShown;

  // ── RSVP ──────────────────────────────────────────────────────
  const [attending, setAttending] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState("");
  const [rsvpError, setRsvpError] = useState("");

  const inviteId = invite.id || invite.slug || "";
  const canSubmitRsvp = Boolean(invite.ownerId && inviteId && isFirebaseConfigured && !previewMode);

  const handleRsvpSubmit = async (event) => {
    event?.preventDefault?.();
    setRsvpError("");
    setRsvpStatus("");
    if (!fullName.trim()) {
      setRsvpError("Veuillez indiquer votre nom.");
      return;
    }
    if (!canSubmitRsvp) {
      setRsvpError("RSVP disponible sur le lien publié de l'invitation.");
      return;
    }
    setSubmitting(true);
    try {
      await submitRsvpResponse({
        inviteId,
        ownerId: invite.ownerId,
        clientUserId: invite.clientUserId || "",
        clientEmail: invite.clientEmail || "",
        inviteSlug: invite.slug || inviteId,
        fullName,
        email,
        phone,
        guestCount: guestCount || 1,
        attending,
      });
      setRsvpStatus("Merci ! Votre réponse a bien été enregistrée.");
      setFullName("");
      setEmail("");
      setPhone("");
      setGuestCount("");
      setAttending(true);
    } catch (error) {
      setRsvpError(error?.message || "Impossible d'enregistrer le RSVP.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Content ───────────────────────────────────────────────────
  const couple = invite.coupleNames || defaultInvite.coupleNames;
  const venue = invite.venueName || defaultInvite.venueName;
  const mapUrl = toSafeHttpUrl(invite.mapUrl, defaultInvite.mapUrl);
  const eventDate = invite.eventDate || defaultInvite.eventDate;
  const steps = [1, 2, 3, 4].map((n) => splitStep(t(`timelineStep${n}`)));

  const fieldStyle = {
    width: "100%",
    height: 40,
    border: "none",
    borderBottom: `1px solid ${GOLD}`,
    background: "transparent",
    outline: "none",
    padding: "0 0 8px",
    fontFamily: F.serif,
    fontWeight: 500,
    fontSize: 16,
    color: GOLD,
    borderRadius: 0,
  };

  const mockupH = Math.ceil((PAGE_W * 370) / 166);

  if (demoInMockup && !entered) {
    return (
      <div className="relative overflow-hidden" style={{ width: PAGE_W, height: mockupH, background: "#000" }}>
        <DigitalInviteEntrance
          video={ENTRANCE_VIDEO}
          alt="Roaring 20's invitation"
          background="#000"
          autoOnly
          autoOpenAfterMs={14000}
          contained
          onOpen={() => setEntered(true)}
        />
      </div>
    );
  }

  return (
    <>
      {!entered ? (
        <DigitalInviteEntrance
          video={ENTRANCE_VIDEO}
          alt="Roaring 20's invitation"
          background="#000"
          autoOnly
          autoOpenAfterMs={14000}
          onOpen={() => {
            window.scrollTo(0, 0);
            setEntered(true);
          }}
        />
      ) : null}

      {!demoInMockup && !previewMode && musicUrl ? (
        <AudioPlayer
          ref={audioRef}
          src={musicUrl}
          active={entered && musicOn}
          themeColor={GOLD}
          onPlayingChange={(playing) => setVinyl(playing)}
        />
      ) : null}

      <style>
        {`
          .r20-layer > * { pointer-events: auto; }
          .r20-field::placeholder { color: ${GOLD}; opacity: 1; text-transform: capitalize; }
          .r20-step { transition: opacity .7s ease, transform .7s cubic-bezier(.16,1,.3,1); }
          .r20-car:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 4px; border-radius: 6px; }
          .r20-vinyl:focus-visible, .r20-btn:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 4px; }
          .r20-hint { animation: r20Hint 2.4s ease-in-out infinite; }
          @keyframes r20Hint { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        `}
      </style>

      <div
        style={{
          width: "100%",
          minHeight: previewMode || demoInMockup ? undefined : "100vh",
          // dark art-deco sides so the white invite stands out on wide screens
          background: "#14110d",
          display: "flex",
          justifyContent: "center",
          overflowX: "hidden",
        }}
      >
        <div style={{ width: PAGE_W * scale, height: canvasH * scale, position: "relative" }}>
          <div
            id="roaring-20s-canvas"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: PAGE_W,
              height: canvasH,
              background: "#ffffff",
              overflow: "hidden",
              transform: scale !== 1 ? `scale(${scale})` : undefined,
              transformOrigin: "top left",
            }}
          >
            {/* ════════ HERO (0 – 704) ════════ */}
            <div className="r20-layer" style={layer("hero", 1)}>
              {/* Animated gold foil frame (Figma "bg" -27,-24 · 485×728) */}
              <div style={box(-27, -24, 485, 728, { overflow: "hidden", pointerEvents: "none" })}>
                <video
                  ref={heroVideoRef}
                  src={HERO_VIDEO}
                  poster={heroFramePoster}
                  muted
                  playsInline
                  preload="auto"
                  autoPlay={entered}
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: "6.22%",
                    top: "-4.94%",
                    width: "87.92%",
                    height: "104.94%",
                    maxWidth: "none",
                    objectFit: "cover",
                    // the last frames drift to cream — keep the page white
                    filter: "brightness(1.055)",
                  }}
                />
              </div>

              <p style={cbox(215.5, 211, 340, 46, { ...display(50, 0.46), lineHeight: "44px", margin: 0 })}>
                {t("heroLine1")}
              </p>
              <p
                style={cbox(215.5, 278, 340, 88, {
                  ...display(50, 0.46),
                  lineHeight: "44px",
                  whiteSpace: "pre-line",
                  margin: 0,
                })}
              >
                {t("heroLine2").replace(/\s+/, "\n")}
              </p>
              <div
                style={cbox(214.5, 383.5, 320, 60, {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.script,
                  fontSize: 45,
                  lineHeight: "54px",
                  letterSpacing: 4,
                  color: GOLD,
                  whiteSpace: "nowrap",
                })}
              >
                {t("heroScript")}
              </div>
              <p style={cbox(218.5, 457, 300, 46, { ...display(50, 0.46), lineHeight: "44px", margin: 0 })}>
                {t("heroLine3")}
              </p>
              <img
                src={ornamentSmall}
                alt=""
                aria-hidden
                style={box(202, 549, 25, 27, { transform: "rotate(180deg)" })}
              />
            </div>

            {/* ════════ REVEAL (704 – 1110) ════════ */}
            {showSection("reveal") ? (
              <div className="r20-layer" style={layer("reveal", 3)}>
                <img src={pearlsSwag} alt="" aria-hidden style={box(-11, 704, 226, 226, { objectFit: "cover" })} />
                <img
                  src={pearlsSwag}
                  alt=""
                  aria-hidden
                  style={box(215, 704, 226, 226, { objectFit: "cover", transform: "scaleX(-1)" })}
                />
                <ScriptTitle cy={807.5}>Reveal</ScriptTitle>
                <p className="r20-hint" style={cbox(215, 832, 252, 24, bodyText)}>
                  {t("revealHint")}
                </p>
                <button
                  type="button"
                  className="r20-vinyl"
                  onClick={handleVinylPress}
                  aria-label={vinylPlaying ? "Mettre la musique en pause" : "Lancer la musique et révéler la date"}
                  aria-pressed={vinylPlaying}
                  style={box(128, 868, 176, 182, {
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    borderRadius: "50%",
                  })}
                >
                  <video
                    ref={vinylRef}
                    src={VINYL_VIDEO}
                    poster={VINYL_POSTER}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-hidden
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      mixBlendMode: "multiply",
                      // artwork background is 252–254, lift it to page white
                      filter: "brightness(1.03)",
                      pointerEvents: "none",
                    }}
                  />
                </button>
                <p
                  aria-live="polite"
                  style={cbox(214.5, 1059, 309, 44, {
                    ...display(40, 0.7),
                    lineHeight: "44px",
                    margin: 0,
                    opacity: isDateVisible ? 1 : 0,
                    transform: isDateVisible ? "translateY(0)" : "translateY(12px)",
                    transition: "opacity .9s ease, transform .9s cubic-bezier(.16,1,.3,1)",
                  })}
                >
                  {formatShortDate(eventDate)}
                </p>
                <Pearls x={-97} y={975} boxW={183.17} boxH={255.29} w={128} h={230} rotate={15} />
              </div>
            ) : null}

            {/* ════════ COUNTDOWN (1110 – 1300) ════════ */}
            {showSection("countdown") ? (
              <div className="r20-layer" style={layer("countdown", 2)}>
                <ScriptTitle cy={1173.5}>Countdown</ScriptTitle>
                {[
                  { cx: 88, value: countdown.days, label: "Days", w: 56 },
                  { cx: 202, value: countdown.hours, label: "Hours", w: 56 },
                  { cx: 329, value: countdown.minutes, label: "Minutes", w: 82 },
                ].map((item) => (
                  <React.Fragment key={item.label}>
                    <p style={cbox(item.cx, 1219, 90, 40, { ...display(50, 0.8), lineHeight: "40px", margin: 0 })}>
                      {item.value}
                    </p>
                    <p
                      style={cbox(item.cx, 1262, item.w + 20, 24, {
                        ...bodyText,
                        fontSize: 16,
                        lineHeight: "24px",
                        textTransform: "uppercase",
                      })}
                    >
                      {item.label}
                    </p>
                  </React.Fragment>
                ))}
              </div>
            ) : null}

            {/* ════════ OUR STORY (1300 – 1800) ════════ */}
            {showSection("our-story") ? (
              <div className="r20-layer" style={layer("our-story", 1)}>
                <img src={ornament} alt="" aria-hidden style={box(198, 1331, 34, 37)} />
                <ScriptTitle cy={1426} cx={214}>
                  Our Story
                </ScriptTitle>
                <p style={cbox(214.5, 1466, 309, 150, { ...bodyText, overflow: "hidden" })}>{t("storyText")}</p>
                <div style={box(171, 1622, 89, 156, { overflow: "hidden", pointerEvents: "none" })}>
                  <video
                    src={CHAMPAGNE_VIDEO}
                    poster={CHAMPAGNE_POSTER}
                    muted
                    loop
                    autoPlay
                    playsInline
                    preload="metadata"
                    aria-hidden
                    style={{
                      position: "absolute",
                      left: 0,
                      top: "-0.93%",
                      width: "100%",
                      height: "101%",
                      objectFit: "cover",
                      mixBlendMode: "multiply",
                      // artwork background is 252–254, lift it to page white
                      filter: "brightness(1.03)",
                    }}
                  />
                </div>
                <Pearls x={344} y={1356} boxW={230} boxH={128} w={128} h={230} rotate={90} />
              </div>
            ) : null}

            {/* ════════ THE DETAILS (1800 – 2600) ════════ */}
            {showSection("details") ? (
              <div className="r20-layer" style={layer("details", 1)}>
                <img src={curtain} alt="" aria-hidden style={box(0, 1825, 430, 770, { pointerEvents: "none" })} />
                <div
                  aria-hidden
                  style={box(-1, 1825, 432, 95, {
                    background: "linear-gradient(to bottom, #ffffff, rgba(255,255,255,0))",
                    pointerEvents: "none",
                  })}
                />
                <ScriptTitle cy={2098.5}>The Details</ScriptTitle>
                <p style={cbox(215.5, 2168, 260, 48, bodyText)}>{t("detailsIntro")}</p>
                <p style={cbox(215.5, 2237, 300, 24, bodyText)}>{formatLongDate(eventDate)}</p>
                <p
                  style={cbox(215, 2278, 300, 28, {
                    ...bodyText,
                    fontWeight: 700,
                    fontSize: 20,
                    lineHeight: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  })}
                >
                  {venue}
                </p>
                <p style={cbox(215.5, 2306, 260, 59, bodyText)}>{t("venueAddress")}</p>
                <a
                  className="r20-btn"
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={box(136, 2382, 158, 45, {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#ffffff",
                    border: `1px solid ${GOLD}`,
                    borderRadius: 50,
                    textDecoration: "none",
                    ...bodyText,
                    lineHeight: "20px",
                  })}
                >
                  {t("mapButton")}
                </a>
              </div>
            ) : null}

            {/* ════════ FORMAL INVITE (2600 – 3270) ════════ */}
            {showSection("formal-invite") ? (
              <div className="r20-layer" style={layer("formal-invite", 1)}>
                <Pearls x={325} y={3097} boxW={211.8} boxH={295.24} w={148} h={266} rotate={15} />
                <Pearls x={-187} y={2602} boxW={300.51} boxH={258.07} w={146.47} h={262.43} rotate={120} />
                <ScriptTitle cy={2682.5}>Formal Invite</ScriptTitle>
                {/* Art-deco frame (467×329 artwork turned upright) */}
                <div style={box(51, 2788, 329, 467, { pointerEvents: "none" })}>
                  <img
                    src={formalFrame}
                    alt=""
                    aria-hidden
                    width={467.36}
                    height={329.343}
                    style={{
                      position: "absolute",
                      left: (329 - 467.36) / 2,
                      top: (467 - 329.343) / 2,
                      width: 467.36,
                      height: 329.343,
                      maxWidth: "none",
                      transform: "rotate(90deg)",
                    }}
                  />
                </div>
                {/* Classic invitation text inside the frame */}
                <div
                  style={box(85, 2870, 260, 310, {
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 12,
                    textAlign: "center",
                  })}
                >
                  <p style={{ ...bodyText, fontStyle: "italic", fontSize: 16, lineHeight: "20px" }}>
                    {t("formalIntro")}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontFamily: F.script,
                      fontSize: 34,
                      lineHeight: "40px",
                      letterSpacing: 2,
                      color: GOLD,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {couple}
                  </p>
                  {/* narrower: this line sits between the frame medallions; continues the sentence after the names */}
                  <p style={{ ...bodyText, fontSize: 16, lineHeight: "20px", textTransform: "none", maxWidth: 190 }}>
                    {getInviteText(invite, "formalBody", fixedText.formalBody)}
                  </p>
                  <p style={{ ...display(26, 0.7), lineHeight: "30px", margin: 0 }}>
                    {formatShortDate(eventDate)}
                  </p>
                  <p style={{ ...bodyText, fontWeight: 700, fontSize: 17, lineHeight: "20px" }}>
                    {[venue, invite.city].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
            ) : null}

            {/* ════════ TIMELINE (3270 – 3640) ════════ */}
            {showSection("timeline") ? (
              <div className="r20-layer" style={layer("timeline", 1)}>
                <ScriptTitle cy={3362.5}>Timeline</ScriptTitle>
                <p className="r20-hint" style={cbox(215, 3392, 300, 24, bodyText)}>
                  {t("timelineHint")}
                </p>
                <img src={timelineLine} alt="" aria-hidden style={box(25, 3508.5, 381, 1)} />
                <div
                  ref={carRef}
                  className="r20-car"
                  role="slider"
                  tabIndex={0}
                  aria-label="Faire avancer la voiture pour révéler le programme"
                  aria-valuemin={CAR_MIN_X}
                  aria-valuemax={CAR_MAX_X}
                  aria-valuenow={Math.round(carX)}
                  onPointerDown={onCarPointerDown}
                  onPointerMove={onCarPointerMove}
                  onPointerUp={onCarPointerUp}
                  onPointerCancel={onCarPointerUp}
                  onKeyDown={onCarKeyDown}
                  style={box(carX, 3464, CAR_W, CAR_H, {
                    overflow: "hidden",
                    cursor: "grab",
                    touchAction: "none",
                    userSelect: "none",
                  })}
                >
                  {/* car faces right (Figma flips the artwork) */}
                  <img
                    src={vintageCar}
                    alt=""
                    draggable={false}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: "-115.65%",
                      width: "100%",
                      height: "311.3%",
                      maxWidth: "none",
                      transform: "scaleX(-1)",
                      mixBlendMode: "multiply",
                      // artwork background is 252–254, lift it to page white
                      filter: "brightness(1.03)",
                      pointerEvents: "none",
                    }}
                  />
                </div>
                {steps.map((step, index) => {
                  const shown = index < visibleSteps;
                  const cx = STEP_CENTERS[index];
                  const fade = {
                    opacity: shown ? 1 : 0,
                    transform: shown ? "translateY(0)" : "translateY(10px)",
                  };
                  return (
                    <React.Fragment key={index}>
                      <p
                        className="r20-step"
                        style={cbox(cx, 3529, 86, 40, {
                          ...display(30, 0.62),
                          lineHeight: "40px",
                          margin: 0,
                          ...fade,
                        })}
                      >
                        {step.time}
                      </p>
                      <p
                        className="r20-step"
                        style={cbox(cx, 3567, 86, 24, { ...bodyText, fontSize: 16, ...fade })}
                      >
                        {step.label}
                      </p>
                    </React.Fragment>
                  );
                })}
              </div>
            ) : null}

            {/* ════════ DRESSCODE (3640 – 4070) ════════ */}
            {showSection("dresscode") ? (
              <div className="r20-layer" style={layer("dresscode", 1)}>
                <img src={ornament} alt="" aria-hidden style={box(198, 3655, 34, 37)} />
                <ScriptTitle cy={3736.5}>Dresscode</ScriptTitle>
                <p style={cbox(215, 3775, 252, 72, bodyText)}>{t("dresscodeText")}</p>
                <Pearls x={-83} y={3595} boxW={183.17} boxH={255.29} w={128} h={230} rotate={15} />
                <div style={box(135, 3855, 160, 208, { overflow: "hidden", pointerEvents: "none" })}>
                  <img
                    src={dancers}
                    alt=""
                    aria-hidden
                    style={{
                      position: "absolute",
                      left: 0,
                      top: "-22.31%",
                      width: "100%",
                      height: "137.82%",
                      maxWidth: "none",
                    }}
                  />
                </div>
              </div>
            ) : null}

            {/* ════════ RSVP (4070 – 4620) ════════ */}
            {showSection("rsvp") ? (
              <div className="r20-layer" style={layer("rsvp", 1)}>
                <ScriptTitle cy={4132.5}>RSVP</ScriptTitle>
                <p style={box(16, 4171, 200, 24, { ...bodyText, fontSize: 16, textAlign: "left" })}>
                  {t("rsvpAttendLabel")}
                </p>
                {[
                  { value: true, x: 16, labelX: 41, label: "Yes, I will be there" },
                  { value: false, x: 215, labelX: 242, label: "Sorry, I can’t make it" },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="radio"
                    aria-checked={attending === option.value}
                    onClick={() => setAttending(option.value)}
                    style={box(option.x, 4199, 190, 28, {
                      display: "flex",
                      alignItems: "center",
                      gap: option.labelX - option.x - 14,
                      padding: 0,
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                    })}
                  >
                    <img src={attending === option.value ? radioOn : radioOff} alt="" width={14} height={14} />
                    <span style={{ ...bodyText, fontSize: 16, textAlign: "left" }}>{option.label}</span>
                  </button>
                ))}

                <form onSubmit={handleRsvpSubmit} style={box(16, 4259, 398, 340)}>
                  {[
                    { key: "name", placeholder: "Name", value: fullName, set: setFullName, type: "text", top: 0, w: 395 },
                    { key: "email", placeholder: "Email", value: email, set: setEmail, type: "email", top: 70, w: 395 },
                    { key: "phone", placeholder: "Phone Number", value: phone, set: setPhone, type: "tel", top: 140, w: 398 },
                    { key: "guests", placeholder: "Number of Guests", value: guestCount, set: setGuestCount, type: "number", top: 210, w: 398 },
                  ].map((field) => (
                    <input
                      key={field.key}
                      className="r20-field"
                      type={field.type}
                      min={field.type === "number" ? 1 : undefined}
                      placeholder={field.placeholder}
                      aria-label={field.placeholder}
                      value={field.value}
                      onChange={(event) => field.set(event.target.value)}
                      style={{ ...fieldStyle, position: "absolute", left: 0, top: field.top, width: field.w }}
                    />
                  ))}
                  <button
                    type="submit"
                    className="r20-btn"
                    disabled={submitting}
                    style={box(120, 294, 158, 45, {
                      border: "none",
                      borderRadius: 50,
                      background: GOLD,
                      cursor: submitting ? "wait" : "pointer",
                      ...bodyText,
                      color: "#ffffff",
                    })}
                  >
                    {submitting ? "Envoi…" : t("sendButton")}
                  </button>
                </form>
                {rsvpError || rsvpStatus ? (
                  <p
                    role="status"
                    style={cbox(215, 4600, 380, 20, {
                      ...bodyText,
                      fontSize: 14,
                      lineHeight: "18px",
                      textTransform: "none",
                      color: rsvpError ? "#9F1239" : GOLD,
                    })}
                  >
                    {rsvpError || rsvpStatus}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* ════════ FOOTER (4620 – 4817) ════════ */}
            <div className="r20-layer" style={layer("footer", 1)}>
              <img
                src={featherFan}
                alt=""
                aria-hidden
                style={box(165, 4637, 101, 101, { objectFit: "cover", mixBlendMode: "multiply", filter: "brightness(1.03)" })}
              />
              <p
                style={cbox(215, 4753, 300, 46, {
                  margin: 0,
                  fontFamily: F.script,
                  fontSize: 22,
                  lineHeight: "44px",
                  letterSpacing: 1.1,
                  color: GOLD,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                })}
              >
                {t("footerQuote")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Roaring20sInvitePage;
