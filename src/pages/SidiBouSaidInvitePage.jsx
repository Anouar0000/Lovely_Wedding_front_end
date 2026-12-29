import React, { useEffect, useMemo, useRef, useState } from "react";
import exportLayers from "../assets/digital/sidi-bousaid/export-v2/layers.json";
import templateConfig from "../data/digital/templates/sidi-bousaid.json";
import DigitalInviteEntrance from "../components/digital/DigitalInviteEntrance";
import { submitRsvpResponse } from "../services/rsvp";
import { isFirebaseConfigured } from "../lib/firebase";
import { toSafeHttpUrl } from "../lib/safeUrl";
import { isSectionActive } from "../templates/digitalInviteSections";
import { getInviteText } from "../templates/digitalInviteTexts";
import { getInviteMedia } from "../templates/digitalInviteMedia";
import watercolorBougainvillea from "../assets/digital/sidi-bousaid/exported/watercolor-bougainvillea-figma.png";
import tape from "../assets/digital/sidi-bousaid/exported/tape-8.png";
import tornPaper from "../assets/digital/sidi-bousaid/exported/torn-paper-3.png";
import stamp2 from "../assets/digital/sidi-bousaid/exported/stamp-2.png";
import stamp3 from "../assets/digital/sidi-bousaid/exported/stamp-3.png";
import vectorBg from "../assets/digital/sidi-bousaid/exported/vector-bg.png";
import layer1 from "../assets/digital/sidi-bousaid/exported/layer-1.png";
import layer2 from "../assets/digital/sidi-bousaid/exported/layer-2.png";
import rect118 from "../assets/digital/sidi-bousaid/exported/rect-118.png";
import rect119 from "../assets/digital/sidi-bousaid/exported/rect-119.png";
import rect120 from "../assets/digital/sidi-bousaid/exported/rect-120.png";
import rect121 from "../assets/digital/sidi-bousaid/exported/rect-121.png";
import { fitFontSize } from "../utils/fitText";

/** Welcome / ouverture — même pattern Capri & Sakura */
const ENTRANCE_VIDEO = "/assets/digital/sidi-bousaid/entrance.mp4";

const exportImageContext = require.context("../assets/digital/sidi-bousaid/export-v2", false, /\.(png|svg)$/);
const exportImageSources = exportImageContext.keys().reduce((images, key) => {
  images[key.replace("./", "")] = exportImageContext(key);
  return images;
}, {});

const doorFrameContext = require.context("../assets/digital/sidi-bousaid/renders-webp", false, /\.webp$/);
const doorFrameSources = doorFrameContext
  .keys()
  .sort()
  .map((key) => doorFrameContext(key));

const defaultInvite = templateConfig.sample;
const blue = "#0093d8";
const pageWidth = 430;

const doorSlots = [
  { left: 86, top: 631, width: 63, height: 99 },
  { left: 183, top: 631, width: 63, height: 99 },
  { left: 280, top: 631, width: 63, height: 99 },
];

const formatEventDate = (dateString) => {
  if (!dateString) return { weekday: "", day: "", month: "", year: "" };
  const parts = dateString.split("-");
  if (parts.length < 3) return { weekday: "", day: "", month: "", year: "" };
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return {
    weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
    day: d.getDate(),
    month: d.toLocaleDateString("en-US", { month: "short" }),
    year: d.getFullYear(),
  };
};

const pct = (value, total) => `${(value / total) * 100}%`;

const formatDateParts = (dateString) => {
  if (!dateString) {
    return { day: "20", month: "July", weekday: "Monday", year: "2026", display: "20 July 2026" };
  }

  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return { day: "20", month: "July", weekday: "Monday", year: "2026", display: "20 July 2026" };
  }

  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: date.toLocaleString("en", { month: "long" }),
    weekday: date.toLocaleString("en", { weekday: "long" }),
    year: String(date.getFullYear()),
    display: date.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
  };
};

const getArabicVenueAndCity = (venue, city) => {
  const venueLower = (venue || "").toLowerCase();
  const cityLower = (city || "").toLowerCase();
  if (venueLower.includes("dar sidi") || cityLower.includes("sidi bou said")) {
    return "دار سيدي بوسعيد";
  }
  return "هيفاء بالاصمرناق";
};

const getNames = (coupleNames) => {
  const [firstName = "Sarah", secondName = "Hedi"] = (coupleNames || "Sarah & Hedi").split(/\s*&\s*|\s+et\s+/i);
  return {
    firstName: firstName.trim() || "Sarah",
    secondName: secondName.trim() || "Hedi",
  };
};

const getCountdownParts = (dateString) => {
  const eventDate = dateString ? new Date(`${dateString}T00:00:00`) : new Date("2026-07-20T00:00:00");
  const diff = Math.max(0, eventDate.getTime() - Date.now());
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  return {
    days: Math.floor(totalHours / 24),
    hours: totalHours % 24,
    minutes: Math.floor((diff / (1000 * 60)) % 60),
  };
};

const numberToOrdinalWord = (num) => {
  const ordinals = [
    "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth",
    "Eleventh", "Twelfth", "Thirteenth", "Fourteenth", "Fifteenth", "Sixteenth", "Seventeenth", "Eighteenth", "Nineteenth", "Twentieth",
    "Twenty-first", "Twenty-second", "Twenty-third", "Twenty-fourth", "Twenty-fifth", "Twenty-sixth", "Twenty-seventh", "Twenty-eighth", "Twenty-ninth", "Thirtieth",
    "Thirty-first"
  ];
  return ordinals[num - 1] || String(num);
};

const getRsvpDeadline = (eventDateString) => {
  if (!eventDateString) {
    return {
      stacked: "The Favour Of A Reply Is\nKindly Requested By The\nFifteenth Of June, 2026",
      inline: "The Favour Of A Reply Is Kindly\nRequested By The Fifteenth Of June, 2026"
    };
  }
  const date = new Date(`${eventDateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return {
      stacked: "The Favour Of A Reply Is\nKindly Requested By The\nFifteenth Of June, 2026",
      inline: "The Favour Of A Reply Is Kindly\nRequested By The Fifteenth Of June, 2026"
    };
  }

  // Subtract exactly 1 month
  const rsvpDate = new Date(date);
  rsvpDate.setMonth(rsvpDate.getMonth() - 1);

  const dayWord = numberToOrdinalWord(rsvpDate.getDate());
  const monthName = rsvpDate.toLocaleString("en", { month: "long" });
  const yearStr = String(rsvpDate.getFullYear());

  return {
    stacked: `The Favour Of A Reply Is\nKindly Requested By The\n${dayWord} Of ${monthName}, ${yearStr}`,
    inline: `The Favour Of A Reply Is Kindly\nRequested By The ${dayWord} Of ${monthName}, ${yearStr}`
  };
};

// Map original graphic layer overrides so they snap exactly perfectly into place
const customTops = {
  'our-story-hand-small.svg': 2070,
  'our-story-photo.png': 2140,
  'our-story-ornament.svg': 2151,
  'countdown-panel.png': 1174,
  'dress-code-illustration.png': 2850,
  'programme-flourish-right.svg': 3410,
  'programme-flourish-left.svg': 3430,
  'programme-line-top.svg': 3485,
  'programme-line-bottom.svg': 3565,
  'closing-small-ornament.png': 4385,
};

const baseLayers = exportLayers.map(layer => {
  const name = layer.srcName || layer.name;
  let top = customTops[name] !== undefined ? customTops[name] : layer.top;
  let left = layer.left;
  let width = layer.width;
  let height = layer.height;

  if (layer.name === "reveal-hand.svg") {
    width = 36;
    height = 43;
    left = 197;
    top = 753;
  }

  return { ...layer, top, left, width, height };
});

// Event decorations source of truth (from Outeya / first event)
const eventDecorations = [
  { name: "celebration-right-floral.png", left: 328, top: 17, width: 102, height: 95 },
  { name: "celebration-left-floral.png", left: 0, top: 161, width: 103, height: 95 },
  { name: "celebration-small-floral.png", left: 343, top: 323, width: 57, height: 61 }
];

// A localized section wrapper that provides scoped absolute coordinates for child graphics
const Section = ({ startY, height, bg = "transparent", layerNames = [], children }) => {
  const absoluteBox = ({ left, top, width: w, height: h }) => ({
    position: "absolute",
    left: pct(left, pageWidth),
    top: pct(top - startY, height),
    width: pct(w, pageWidth),
    height: h ? pct(h, height) : undefined,
  });

  const textLayer = ({ left, top, width: w, children: textChildren, color = blue, fontSize = 16, lineHeight, family = "Cormorant Infant, serif", weight = 400, style = "normal", align = "center", letterSpacing = 0, wordSpacing = "normal", transform, zIndex = 3, pointerEvents }) => (
    <div style={{
      ...absoluteBox({ left, top, width: w }),
      color,
      fontFamily: family,
      fontSize: `clamp(${fontSize * 0.78}px, calc(${(fontSize / pageWidth) * 100} * var(--vwu, 1vw)), ${fontSize}px)`,
      fontStyle: style,
      fontWeight: weight,
      lineHeight: lineHeight ? `${lineHeight / fontSize}` : 1.2,
      textAlign: align,
      letterSpacing,
      wordSpacing,
      textTransform: transform,
      whiteSpace: "pre-wrap",
      zIndex,
      pointerEvents,
    }}>
      {textChildren}
    </div>
  );

  const sectionLayers = baseLayers.filter(l => layerNames.includes(l.name));

  return (
    <section style={{ position: "relative", width: "100%", aspectRatio: `${pageWidth} / ${height}`, backgroundColor: bg, overflow: "hidden" }}>
       {sectionLayers.map(layer => (
          <img 
            key={layer.name} 
            src={exportImageSources[layer.srcName || layer.name]} 
            style={{ ...absoluteBox(layer), transform: layer.transform, zIndex: layer.zIndex || 2 }} 
            alt="" 
            draggable="false" 
          />
       ))}
       {children({ absoluteBox, textLayer })}
    </section>
  );
};

const WavyCircle = ({ percent }) => {
  if (percent === 0) {
    return (
      <div 
        style={{ 
          width: "100%", 
          height: "100%", 
          borderRadius: "50%", 
          border: "1.2px solid #2e88e2", 
          backgroundColor: "#fff" 
        }} 
      />
    );
  }

  const y = 13 - (13 * percent);
  const wavePath = percent === 1
    ? "M 0 0 L 26 0 L 26 13 L 0 13 Z"
    : `M 0 ${y} Q 3.25 ${y - 1.2}, 6.5 ${y} T 13 ${y} Q 16.25 ${y - 1.2}, 19.5 ${y} T 26 ${y} L 26 13 L 0 13 Z`;

  return (
    <div 
      style={{ 
        position: "relative", 
        width: "100%", 
        height: "100%", 
        borderRadius: "50%", 
        border: "1.2px solid #2e88e2", 
        backgroundColor: "#fff", 
        overflow: "hidden" 
      }}
    >
      <style>{`
        @keyframes waveMove {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        .animate-wave {
          animation: waveMove 1.5s linear infinite;
        }
      `}</style>
      <svg 
        width="200%" 
        height="100%" 
        viewBox="0 0 26 13" 
        style={{ position: "absolute", top: 0, left: 0, display: "block" }}
      >
        <path 
          className={percent === 1 ? "" : "animate-wave"}
          d={wavePath} 
          fill="#2e88e2" 
        />
      </svg>
    </div>
  );
};

function SidiBouSaidInvitePage({
  invite = defaultInvite,
  previewMode = false,
  /** Démo produit : welcome dans le mockup (sans plein écran / sans toucher au body) */
  demoInMockup = false,
  /** Aperçu latéral de l’éditeur dashboard — pas de welcome (le mockup produit / lien public /preview oui) */
  editorPreview = false,
}) {
  const sectionInvite = {
    ...invite,
    template: invite?.template || templateConfig.id,
  };
  const welcomeEnabled = invite.videoIntroEnabled !== false;
  const skipWelcome =
    !welcomeEnabled ||
    Boolean(editorPreview) ||
    Boolean(previewMode) ||
    (typeof window !== "undefined" &&
      (new URLSearchParams(window.location.search).get("skipIntro") === "1" ||
        new URLSearchParams(window.location.search).get("preview") === "1"));
  const [entered, setEntered] = useState(skipWelcome);
  const [doorFrame, setDoorFrame] = useState(0);
  const doorTimerRef = useRef(null);
  const [rsvpFirstName, setRsvpFirstName] = useState("");
  const [rsvpLastName, setRsvpLastName] = useState("");
  const [rsvpEmail, setRsvpEmail] = useState("");
  const [rsvpGuests, setRsvpGuests] = useState("1");
  const [rsvpStatus, setRsvpStatus] = useState("");
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);

  const inviteId = invite.id || invite.slug || "";
  const canSubmitRsvp = Boolean(invite.ownerId && inviteId && isFirebaseConfigured && !previewMode);

  const handleRsvpSubmit = async (event) => {
    event.preventDefault();
    setRsvpError("");
    setRsvpStatus("");

    if (!canSubmitRsvp) {
      setRsvpError("RSVP disponible sur le lien publie de l'invitation (dashboard).");
      return;
    }

    const fullName = `${rsvpFirstName} ${rsvpLastName}`.trim();
    if (!fullName) {
      setRsvpError("Le nom est requis.");
      return;
    }

    setRsvpSubmitting(true);
    try {
      await submitRsvpResponse({
        inviteId,
        ownerId: invite.ownerId,
        clientUserId: invite.clientUserId || "",
        clientEmail: invite.clientEmail || "",
        inviteSlug: invite.slug || inviteId,
        fullName,
        lastName: rsvpLastName,
        email: rsvpEmail,
        guestCount: rsvpGuests,
        attending: true,
      });
      setRsvpStatus("Merci ! Votre réponse a bien été enregistrée.");
      setRsvpFirstName("");
      setRsvpLastName("");
      setRsvpEmail("");
      setRsvpGuests("1");
    } catch (error) {
      setRsvpError(error.message || "Impossible d'enregistrer le RSVP.");
    } finally {
      setRsvpSubmitting(false);
    }
  };

  useEffect(() => {
    const skip =
      invite.videoIntroEnabled === false ||
      Boolean(editorPreview) ||
      Boolean(previewMode) ||
      (typeof window !== "undefined" &&
        (new URLSearchParams(window.location.search).get("skipIntro") === "1" ||
          new URLSearchParams(window.location.search).get("preview") === "1"));
    setEntered(skip);
  }, [invite.videoIntroEnabled, editorPreview, previewMode]);

  const lastEvent = useMemo(() => {
    return invite.timeline && invite.timeline.length > 0
      ? invite.timeline[invite.timeline.length - 1]
      : null;
  }, [invite.timeline]);

  const effectiveEventDate = useMemo(() => {
    return lastEvent?.date || invite.eventDate;
  }, [lastEvent, invite.eventDate]);

  const dateParts = useMemo(() => formatDateParts(effectiveEventDate), [effectiveEventDate]);
  const revealDateParts = useMemo(() => {
    const dateObj = effectiveEventDate ? new Date(`${effectiveEventDate}T00:00:00`) : new Date("2026-07-20T00:00:00");
    return {
      day: String(dateObj.getDate()).padStart(2, "0"),
      monthNum: String(dateObj.getMonth() + 1).padStart(2, "0"),
      year2D: String(dateObj.getFullYear()).slice(-2),
    };
  }, [effectiveEventDate]);
  const rsvpDeadline = useMemo(() => getRsvpDeadline(effectiveEventDate), [effectiveEventDate]);
  const names = useMemo(() => getNames(invite.coupleNames), [invite.coupleNames]);
  // Long names: smaller text, and the month / year beside the second name move outwards
  const heroNameSize = fitFontSize(46, `${names.firstName}\n${names.secondName}`, 11);
  const secondNameHalf = (names.secondName.length * 0.42 * heroNameSize) / 2;
  const heroDateLeft = secondNameHalf > 60 ? Math.max(4, 215 - secondNameHalf - 8 - 75) : 80;
  const heroDateRight = secondNameHalf > 60 ? Math.min(351, 215 + secondNameHalf + 8) : 275;
  const countdown = useMemo(() => getCountdownParts(effectiveEventDate), [effectiveEventDate]);

  useEffect(() => {
    if (previewMode || demoInMockup) return undefined;
    if (entered) {
      document.body.style.overflow = "auto";
    } else {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [entered, previewMode, demoInMockup]);

  /** Précharge les frames porte seulement au 1er clic (pas au montage) */
  const preloadDoorFrames = () => {
    doorFrameSources.forEach((frame) => {
      const image = new Image();
      image.src = frame;
    });
  };

  useEffect(() => {
    return () => {
      if (doorTimerRef.current) {
        window.clearInterval(doorTimerRef.current);
      }
    };
  }, []);

  const handleDoorClick = () => {
    if (!doorFrameSources.length || doorTimerRef.current || doorFrame === doorFrameSources.length - 1) {
      return;
    }

    preloadDoorFrames();
    setDoorFrame(0);

    doorTimerRef.current = window.setInterval(() => {
      setDoorFrame((currentFrame) => {
        const nextFrame = currentFrame + 1;
        if (nextFrame >= doorFrameSources.length - 1) {
          window.clearInterval(doorTimerRef.current);
          doorTimerRef.current = null;
          return doorFrameSources.length - 1;
        }
        return nextFrame;
      });
    }, 34);
  };

  const handleScrollDown = () => {
    const container = document.querySelector('main');
    if (container) {
      const scale = container.clientWidth / pageWidth;
      window.scrollTo({
        top: 500 * scale,
        behavior: "smooth",
      });
    }
  };

  /**
   * Remplit le mockup produit (166×370) en coords design 430 —
   * évite la bande / ligne blanche (fond scroll + hauteur trop basse).
   */
  const mockupPhoneH = Math.ceil((pageWidth * 370) / 166);

  if (!entered) {
    if (demoInMockup) {
      return (
        <div
          className="relative overflow-hidden bg-black"
          style={{ width: pageWidth, height: mockupPhoneH }}
        >
          <DigitalInviteEntrance
            video={`${ENTRANCE_VIDEO}?v=7`}
            alt="Sidi Bou Said — welcome"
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
      <DigitalInviteEntrance
        video={`${ENTRANCE_VIDEO}?v=7`}
        alt="Sidi Bou Said — welcome"
        background="#000"
        autoOnly
        autoOpenAfterMs={14000}
        onOpen={() => {
          window.scrollTo(0, 0);
          setEntered(true);
        }}
      />
    );
  }

  return (
    <main
      className={`${previewMode || demoInMockup ? "bg-[#dcebf0]" : "min-h-screen bg-[#dcebf0]"} font-urbanist text-[#0093d8]`}
      style={
        previewMode || demoInMockup
          ? // Dans le mockup / l'éditeur, 1 "vw" = 1 % de la largeur design (pas de la fenêtre du visiteur)
            { "--vwu": `${pageWidth / 100}px` }
          : undefined
      }
    >
      <div className="mx-auto w-full bg-[#fffcf9] shadow-2xl flex flex-col" style={{ maxWidth: pageWidth }}>
        
        {/* Canvas 1: Hero & Reveal */}
        <Section 
          startY={0} 
          height={804}
          layerNames={[
            "reveal-corner-top-right.png", 
            "reveal-hand.svg", 
            "reveal-corner-bottom-left.png"
          ]}
        >
          {({ absoluteBox, textLayer }) => {
            const revealOpacity = doorFrameSources.length ? doorFrame / (doorFrameSources.length - 1) : 0;
            return (
              <>
                <video
                  className="absolute left-0 top-0 h-auto w-full"
                  style={{ height: pct(501, 804), objectFit: "cover", zIndex: 1 }}
                  src={`${ENTRANCE_VIDEO}?v=3`}
                  autoPlay
                  muted
                  loop
                  playsInline
                />

                {/* Initials Oval */}
                <div style={{ ...absoluteBox({ left: 194, top: 75, width: 42, height: 64 }), border: "1.5px solid #fff", borderRadius: "100px", zIndex: 3 }}>
                  <div style={{ position: "absolute", top: "15%", left: "20%", color: "#fff", fontFamily: "Cormorant Infant, serif", fontSize: `clamp(20px, calc(${(25 / pageWidth) * 100} * var(--vwu, 1vw)), 25px)`, lineHeight: "1", fontWeight: "600" }}>{names.firstName.charAt(0).toUpperCase()}</div>
                  <div style={{ position: "absolute", bottom: "15%", right: "20%", color: "#fff", fontFamily: "Cormorant Infant, serif", fontSize: `clamp(20px, calc(${(25 / pageWidth) * 100} * var(--vwu, 1vw)), 25px)`, lineHeight: "1", fontWeight: "600" }}>{names.secondName.charAt(0).toUpperCase()}</div>
                </div>

                {/* Names */}
                {textLayer({ left: 85, top: 168, width: 260, fontSize: heroNameSize, lineHeight: 46, family: "Cormorant Infant, serif", color: "#fff", children: `${names.firstName}\n${names.secondName}` })}

                {/* Subtitle */}
                {textLayer({ left: 85, top: 285, width: 260, fontSize: 16, lineHeight: 18, family: "Cormorant Infant, serif", color: "#fff", letterSpacing: "0.1em", children: "Welcome To Our\nMediterranean Abode" })}

                {/* Dates Left and Right */}
                {textLayer({ left: heroDateLeft, top: 216, width: 75, fontSize: 17, lineHeight: 18, family: "Cormorant Infant, serif", style: "italic", color: "#fff", transform: "uppercase", letterSpacing: "0.15em", align: "right", children: dateParts.month })}
                {textLayer({ left: heroDateRight, top: 216, width: 75, fontSize: 17, lineHeight: 18, family: "Cormorant Infant, serif", style: "italic", color: "#fff", transform: "uppercase", letterSpacing: "0.15em", align: "left", children: dateParts.year })}

                {/* Scroll down button */}
                <button
                  type="button"
                  onClick={handleScrollDown}
                  style={{ 
                    ...absoluteBox({ left: 155, top: 355, width: 120, height: 38 }), 
                    backgroundColor: "#fff", 
                    borderRadius: "100px", 
                    zIndex: 3, 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center", 
                    border: "none", 
                    cursor: "pointer" 
                  }}
                >
                  <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(12px, calc(${(15 / pageWidth) * 100} * var(--vwu, 1vw)), 15px)`, color: blue }}>Scroll down</span>
                </button>

                {/* Reveal Titles */}
                {textLayer({ left: 85, top: 535, width: 260, fontSize: 22, family: "Cormorant Infant, serif", color: blue, children: "Reveal" })}
                {textLayer({ left: 85, top: 565, width: 260, fontSize: 26, family: "Gulzar, serif", color: blue, children: "النهار جاء" })}

                {/* Reveal Box Content */}
                {textLayer({ left: 86, top: 668, width: 63, fontSize: 20, family: "Antic Didone, serif", color: blue, align: "center", zIndex: 7, pointerEvents: "none", children: <div style={{ opacity: revealOpacity, transition: "opacity 0.25s ease-out" }}>{revealDateParts.day}</div> })}
                {textLayer({ left: 183, top: 668, width: 63, fontSize: 20, family: "Antic Didone, serif", color: blue, align: "center", zIndex: 7, pointerEvents: "none", children: <div style={{ opacity: revealOpacity, transition: "opacity 0.25s ease-out" }}>{revealDateParts.monthNum}</div> })}
                {textLayer({ left: 280, top: 668, width: 63, fontSize: 20, family: "Antic Didone, serif", color: blue, align: "center", zIndex: 7, pointerEvents: "none", children: <div style={{ opacity: revealOpacity, transition: "opacity 0.25s ease-out" }}>{revealDateParts.year2D}</div> })}

                {doorFrameSources.length ? (
                  <button
                    type="button"
                    onClick={handleDoorClick}
                    aria-label="Open reveal doors"
                    className="absolute cursor-pointer bg-transparent p-0 focus:outline-none"
                    style={{ ...absoluteBox({ left: 82, top: 610, width: 267, height: 170 }), zIndex: 6 }}
                  >
                    {doorSlots.map((door) => (
                      <img
                        key={door.left}
                        src={doorFrameSources[doorFrame]}
                        alt=""
                        className="absolute"
                        style={{ left: pct(door.left - 82, 267), top: pct(door.top - 610, 170), width: pct(door.width, 267), height: pct(door.height, 170) }}
                        draggable="false"
                      />
                    ))}
                  </button>
                ) : null}
              </>
            );
          }}
        </Section>

        {/* Canvas 5: Our Story (moved here, startY=804, height=340) */}
        {isSectionActive(sectionInvite, "story") ? (
        <Section 
          startY={804} 
          height={340}
          layerNames={[]}
        >
          {({ absoluteBox, textLayer }) => (
            <>
              {/* Tile Ornaments */}
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 0, top: 804 + 290, width: 32, height: 40 }), zIndex: 2 }}
                alt=""
                src={layer1}
                draggable="false"
              />
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 398, top: 804 + 15, width: 32, height: 40 }), zIndex: 2 }}
                alt=""
                src={layer2}
                draggable="false"
              />

              {/* Watercolor bougainvillea */}
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 85, top: 804 + 65, width: 164, height: 164 }), zIndex: 2 }}
                alt="Watercolor bougainvillea"
                src={watercolorBougainvillea}
                draggable="false"
              />

              {/* Decorative tape */}
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 256, top: 804 + 93, width: 114, height: 52 }), zIndex: 3 }}
                alt="Decorative tape"
                src={tape}
                draggable="false"
              />

              {/* Couple Photo */}
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 185, top: 800 + 110, width: 225.25, height: 172.48 }), zIndex: 2 }}
                alt="Couple"
                src={getInviteMedia(invite, "storyPhoto", vectorBg)}
                draggable="false"
              />

              {/* Torn paper */}
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 15, top: 804 + 138, width: 223, height: 165 }), zIndex: 2 }}
                alt="Torn paper"
                src={tornPaper}
                draggable="false"
              />

              {/* Decorative stamp (layered for depth) */}
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 301, top: 804 + 230, width: 68, height: 101 }), opacity: 0.9, zIndex: 3 }}
                alt="Decorative stamp"
                src={stamp2}
                draggable="false"
              />
              <img
                className="absolute"
                style={{ ...absoluteBox({ left: 306, top: 804 + 237, width: 57, height: 86 }), zIndex: 4 }}
                alt="Decorative stamp"
                src={stamp3}
                draggable="false"
              />

              {/* Our Story titles */}
              {textLayer({ left: 131, top: 804 + 17, width: 168, fontSize: 22, family: "Antic Didone, serif", color: blue, letterSpacing: "1.1px", children: "Our Story" })}
              {textLayer({ left: 134, top: 804 + 47, width: 162, fontSize: 20, family: "Gulzar, serif", color: blue, children: "حكايتنا" })}

              {/* Rotated text on torn paper */}
              <div 
                style={{ 
                  ...absoluteBox({ left: 8, top: 804 + 195, width: 241 }), 
                  transform: "rotate(-10deg)", 
                  fontFamily: "Cormorant Infant, serif", 
                  fontSize: `clamp(11px, calc(${(12 / pageWidth) * 100} * var(--vwu, 1vw)), 12px)`, 
                  color: "#49606b", 
                  textAlign: "center",
                  letterSpacing: "1.2px",
                  lineHeight: "18px",
                  zIndex: 3
                }}
              >
                Our Happy Ever After
                <br />
                starts
                <br />
                now
              </div>
            </>
          )}
        </Section>
        ) : null}

        {/* Canvas 2: Countdown (shifted, startY=1144, height=296) */}
        {isSectionActive(sectionInvite, "countdown") ? (
        <Section 
          startY={1144} 
          height={296}
          layerNames={["countdown-panel.png"]}
        >
          {({ absoluteBox, textLayer }) => (
            <>
              {textLayer({ left: 85, top: 1201, width: 260, fontSize: 22, family: "Cormorant Infant, serif", color: "#fff", letterSpacing: "0.1em", children: "Countdown" })}
              {textLayer({ left: 85, top: 1236, width: 260, fontSize: 22, family: "Gulzar, serif", color: "#fff", children: "العد التنازلي" })}

              {[
                { left: 75, value: countdown.days, label: "Days" },
                { left: 185, value: countdown.hours, label: "Hours" },
                { left: 295, value: countdown.minutes, label: "Minutes" },
              ].map((box) => (
                <div
                  key={box.label}
                  style={{
                    ...absoluteBox({ left: box.left, top: 1300, width: 60, height: 60 }),
                    backgroundColor: "rgba(240, 248, 255, 0.9)",
                    border: `1px solid ${blue}`,
                    borderRadius: "12px",
                    zIndex: 3,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(14px, calc(${(16 / pageWidth) * 100} * var(--vwu, 1vw)), 16px)`, color: blue, lineHeight: "1.2", fontWeight: "600" }}>{String(box.value).padStart(2, '0')}</div>
                  <div style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(9px, calc(${(10 / pageWidth) * 100} * var(--vwu, 1vw)), 10px)`, color: blue, letterSpacing: "0.05em", marginTop: "2px" }}>{box.label}</div>
                </div>
              ))}
            </>
          )}
        </Section>
        ) : null}

        {/* Canvas 3: Celebrations Title (shifted, startY=1440, height=100) */}
        {isSectionActive(sectionInvite, "celebrations") ? (
        <>
        <Section startY={1440} height={100}>
          {({ textLayer }) => (
            <>
              {textLayer({ left: 85, top: 1457, width: 260, fontSize: 22, family: "Cormorant Infant, serif", color: blue, letterSpacing: "0.05em", children: "The Celebrations" })}
              {textLayer({ left: 85, top: 1487, width: 260, fontSize: 22, family: "Gulzar, serif", color: blue, children: "الليالي" })}
            </>
          )}
        </Section>

        {/* Canvas 4: Dynamic Flex Celebrations Container */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", backgroundColor: "transparent" }}>
          {(invite.timeline || []).map((event, index) => {
            return (
              <section 
                key={index} 
                style={{ 
                  position: "relative", 
                  width: "100%", 
                  aspectRatio: `${pageWidth} / 460`, 
                  overflow: "hidden" 
                }}
              >
                {/* Render the identical source-of-truth decorations for each card */}
                {eventDecorations.map(dec => (
                  <img
                    key={dec.name}
                    src={exportImageSources[dec.name]}
                    style={{
                      position: "absolute",
                      left: pct(dec.left, pageWidth),
                      top: pct(dec.top, 460),
                      width: pct(dec.width, pageWidth),
                      height: pct(dec.height, 460),
                      zIndex: 2
                    }}
                    alt=""
                    draggable="false"
                  />
                ))}

                {/* Event Card Content Box */}
                <div 
                  style={{ 
                    position: "absolute",
                    left: pct(55, pageWidth),
                    top: pct(0, 460),
                    width: pct(320, pageWidth),
                    height: pct(420, 460),
                    border: `1.5px solid ${blue}`, 
                    borderRadius: "10px", 
                    zIndex: 3, 
                    display: "flex", 
                    flexDirection: "column", 
                    alignItems: "center", 
                    paddingTop: "35px", 
                    backgroundColor: "transparent" 
                  }}
                >
                  <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(24px, calc(${(32 / pageWidth) * 100} * var(--vwu, 1vw)), 32px)`, color: blue, lineHeight: "1" }}>{event.title}</span>
                  <span style={{ fontFamily: "Gulzar, serif", fontSize: `clamp(20px, calc(${(24 / pageWidth) * 100} * var(--vwu, 1vw)), 24px)`, color: blue, lineHeight: "1.2", marginTop: "5px" }}>{event.titleAr}</span>
                  
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "80%", marginTop: "30px" }}>
                    <div style={{ borderTop: "1px solid #777", borderBottom: "1px solid #777", padding: "8px 0", flex: 1, textAlign: "center" }}>
                      <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(16px, calc(${(20 / pageWidth) * 100} * var(--vwu, 1vw)), 20px)`, color: "rgb(73, 96, 107)" }}>{formatEventDate(event.date || invite.eventDate).weekday}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 15px" }}>
                      <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(30px, calc(${(36 / pageWidth) * 100} * var(--vwu, 1vw)), 36px)`, color: "rgb(73, 96, 107)", lineHeight: "1" }}>{formatEventDate(event.date || invite.eventDate).day}</span>
                      <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(14px, calc(${(18 / pageWidth) * 100} * var(--vwu, 1vw)), 18px)`, color: "rgb(73, 96, 107)", lineHeight: "1", marginTop: "2px" }}>{formatEventDate(event.date || invite.eventDate).year}</span>
                    </div>
                    <div style={{ borderTop: "1px solid #777", borderBottom: "1px solid #777", padding: "8px 0", flex: 1, textAlign: "center" }}>
                      <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(16px, calc(${(20 / pageWidth) * 100} * var(--vwu, 1vw)), 20px)`, color: "rgb(73, 96, 107)" }}>{formatEventDate(event.date || invite.eventDate).month}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "40px" }}>
                    <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(10px, calc(${(13 / pageWidth) * 100} * var(--vwu, 1vw)), 13px)`, color: blue, letterSpacing: "0.15em", textTransform: "uppercase", textAlign: "center", lineHeight: "1.4", whiteSpace: "pre-wrap" }}>{`${event.venue || ""}\n${event.city || ""}`}</span>
                    <span style={{ fontFamily: "Gulzar, serif", fontSize: `clamp(14px, calc(${(18 / pageWidth) * 100} * var(--vwu, 1vw)), 18px)`, color: blue, textAlign: "center", marginTop: "10px", lineHeight: "1.4" }}>{event.venueAr ?? getArabicVenueAndCity(event.venue, event.city)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const url = toSafeHttpUrl(
                        event.mapUrl || invite.mapUrl,
                        "https://maps.google.com"
                      );
                      if (url) window.open(url, "_blank", "noopener,noreferrer");
                    }}
                    style={{ border: "1px solid #e0e0e0", borderRadius: "10px", padding: "10px 20px", marginTop: "35px", backgroundColor: "#fff", cursor: "pointer" }}
                  >
                    <span style={{ fontFamily: "Cormorant Infant, serif", fontSize: `clamp(10px, calc(${(12 / pageWidth) * 100} * var(--vwu, 1vw)), 12px)`, color: "rgb(73, 96, 107)", letterSpacing: "0.1em" }}>Open in maps</span>
                  </button>
                </div>
              </section>
            );
          })}
        </div>
        </>
        ) : null}

        {/* Canvas 6: Dress Code (shifted, startY=2790, height=430) */}
        {isSectionActive(sectionInvite, "dress-code") ? (
        <Section 
          startY={2790} 
          height={430}
          layerNames={["dress-code-illustration.png"]}
        >
          {({ textLayer }) => (
            <>
              {textLayer({ left: 85, top: 2790, width: 260, fontSize: 22, family: "Cormorant Infant, serif", color: blue, align: "center", letterSpacing: "0.05em", children: "Dress Code" })}
              {textLayer({ left: 85, top: 2820, width: 260, fontSize: 22, family: "Gulzar, serif", color: blue, align: "center", children: "التبديلة" })}
              {textLayer({ left: 85, top: 3100, width: 260, fontSize: 14, family: "Cormorant, serif", color: "#49606B", align: "center", weight: 400, wordSpacing: "0.15em", children: getInviteText(invite, "dressCodeText", "We Request Attending The Outeya\nWith A Traditional Attire") })}
            </>
          )}
        </Section>
        ) : null}

        {/* Canvas 7: Programme (shifted, startY=3220, height=430) */}
        {isSectionActive(sectionInvite, "programme") ? (
        <Section 
          startY={3220} 
          height={430}
          layerNames={[]}
        >
          {({ absoluteBox, textLayer }) => (
            <>
              {textLayer({ left: 85, top: 3220, width: 260, fontSize: 22, family: "Cormorant Infant, serif", color: blue, align: "center", letterSpacing: "0.05em", children: "Programme" })}
              {textLayer({ left: 85, top: 3250, width: 260, fontSize: 22, family: "Gulzar, serif", color: blue, align: "center", children: "البرنامج" })}

              {/* Vertical line indicator */}
              <div 
                style={{ 
                  ...absoluteBox({ left: 215, top: 3345, width: 1, height: 212 }), 
                  backgroundColor: "#2e88e2", 
                  zIndex: 2 
                }} 
              />

              {/* Programme Steps mapping */}
              {(invite.programmeSteps || [
                { time: "17:00", name: "Sdek" },
                { time: "18:00", name: "Reception" },
                { time: "20:00", name: "Dinner" },
                { time: "00:00", name: "Dance" },
              ]).map((item, index) => {
                const isFinal = index === 3;
                const top = 3330 + index * 75;
                const image = [rect121, rect120, rect119, rect118][index];
                const percent = [0, 0.25, 0.50, 1.00][index];
                return (
                  <div key={index}>
                    {/* Time */}
                    <div 
                      style={{ 
                        ...absoluteBox({ left: 131, top: top, width: 54, height: 18 }), 
                        fontFamily: "Cormorant Infant, serif", 
                        fontWeight: "600", 
                        fontSize: `clamp(11px, calc(${(12 / pageWidth) * 100} * var(--vwu, 1vw)), 12px)`, 
                        color: "#2e88e2", 
                        letterSpacing: "1.2px", 
                        textAlign: "left",
                        zIndex: 3
                      }}
                    >
                      {item.time}
                    </div>

                    {/* Dot */}
                    <div
                      style={{
                        ...absoluteBox({ left: 209, top: top + 2, width: 13, height: 13 }),
                        zIndex: 3
                      }}
                    >
                      <WavyCircle percent={percent} />
                    </div>

                    {/* Step Icon Flourish */}
                    <img
                      className="absolute"
                      style={{ ...absoluteBox({ left: 248, top: top - 13, width: 37, height: 33 }), zIndex: 3 }}
                      alt=""
                      src={image}
                    />

                    {/* Label */}
                    <div 
                      style={{ 
                        ...absoluteBox({ left: 217, top: top + (isFinal ? 20 : 25), width: 100, height: 18 }), 
                        fontFamily: "Cormorant Infant, serif", 
                        fontSize: `clamp(11px, calc(${(12 / pageWidth) * 100} * var(--vwu, 1vw)), 12px)`, 
                        color: "#49606b", 
                        letterSpacing: "1.2px", 
                        textAlign: "center",
                        zIndex: 3
                      }}
                    >
                      {item.name}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </Section>
        ) : null}

        {/* Canvas 8: RSVP (shifted, startY=3650, height=560) */}
        {isSectionActive(sectionInvite, "rsvp") ? (
          <Section startY={3650} height={560}>
            {({ absoluteBox, textLayer }) => (
              <>
                {textLayer({ left: 131, top: 3650, width: 168, fontSize: 22, family: "Cormorant Infant, serif", color: blue, align: "center", letterSpacing: "0.05em", children: "RSVP" })}
                {textLayer({ left: 45, top: 3685, width: 340, fontSize: 12, lineHeight: 20, family: "Cormorant Infant, serif", color: "rgb(73, 96, 107)", align: "center", children: rsvpDeadline.inline })}

                <form
                  onSubmit={handleRsvpSubmit}
                  style={{ ...absoluteBox({ left: 40, top: 3750, width: 350, height: 420 }), zIndex: 10, display: "flex", flexDirection: "column", gap: "15px" }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <label style={{ fontFamily: "Cormorant Infant, serif", fontSize: "16px", color: "rgb(73, 96, 107)", fontWeight: 600 }}>Prénom</label>
                    <input
                      type="text"
                      required
                      value={rsvpFirstName}
                      onChange={(e) => setRsvpFirstName(e.target.value)}
                      style={{ padding: "12px", border: "1px solid #ccc", borderRadius: "8px", outline: "none", fontFamily: "Cormorant Infant, serif", fontSize: "16px", backgroundColor: "#fff" }}
                    />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <label style={{ fontFamily: "Cormorant Infant, serif", fontSize: "16px", color: "rgb(73, 96, 107)", fontWeight: 600 }}>Nom</label>
                    <input
                      type="text"
                      value={rsvpLastName}
                      onChange={(e) => setRsvpLastName(e.target.value)}
                      style={{ padding: "12px", border: "1px solid #ccc", borderRadius: "8px", outline: "none", fontFamily: "Cormorant Infant, serif", fontSize: "16px", backgroundColor: "#fff" }}
                    />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <label style={{ fontFamily: "Cormorant Infant, serif", fontSize: "16px", color: "rgb(73, 96, 107)", fontWeight: 600 }}>Email</label>
                    <input
                      type="email"
                      value={rsvpEmail}
                      onChange={(e) => setRsvpEmail(e.target.value)}
                      style={{ padding: "12px", border: "1px solid #ccc", borderRadius: "8px", outline: "none", fontFamily: "Cormorant Infant, serif", fontSize: "16px", backgroundColor: "#fff" }}
                    />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <label style={{ fontFamily: "Cormorant Infant, serif", fontSize: "16px", color: "rgb(73, 96, 107)", fontWeight: 600 }}>Nombre d&apos;invités</label>
                    <input
                      type="number"
                      min="1"
                      value={rsvpGuests}
                      onChange={(e) => setRsvpGuests(e.target.value)}
                      style={{ padding: "12px", border: "1px solid #ccc", borderRadius: "8px", outline: "none", fontFamily: "Cormorant Infant, serif", fontSize: "16px", backgroundColor: "#fff" }}
                    />
                  </div>
                  {rsvpError ? (
                    <p style={{ color: "#b91c1c", fontSize: "13px", fontFamily: "Cormorant Infant, serif", margin: 0 }}>{rsvpError}</p>
                  ) : null}
                  {rsvpStatus ? (
                    <p style={{ color: "#047857", fontSize: "13px", fontFamily: "Cormorant Infant, serif", margin: 0 }}>{rsvpStatus}</p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    style={{ backgroundColor: "#008CDE", color: "#fff", padding: "16px", borderRadius: "8px", border: "none", marginTop: "15px", fontFamily: "Cormorant Infant, serif", fontSize: "18px", cursor: "pointer", width: "100%", opacity: rsvpSubmitting ? 0.7 : 1 }}
                  >
                    {rsvpSubmitting ? "Envoi…" : "Confirmer ma présence"}
                  </button>
                </form>
              </>
            )}
          </Section>
        ) : null}

        {/* Canvas 9: Footer (shifted, startY=4210, height=240) */}
        <Section 
          startY={4210} 
          height={240}
          layerNames={["closing-small-ornament.png"]}
        >
          {({ absoluteBox, textLayer }) => (
            <>
              <div style={{ ...absoluteBox({ left: 194, top: 4250, width: 42, height: 64 }), border: `1.5px solid ${blue}`, borderRadius: "100px", zIndex: 3 }}>
                <div style={{ position: "absolute", top: "15%", left: "20%", color: blue, fontFamily: "Cormorant Infant, serif", fontSize: `clamp(20px, calc(${(25 / pageWidth) * 100} * var(--vwu, 1vw)), 25px)`, lineHeight: "1", fontWeight: "600" }}>{names.firstName.charAt(0).toUpperCase()}</div>
                <div style={{ position: "absolute", bottom: "15%", right: "20%", color: blue, fontFamily: "Cormorant Infant, serif", fontSize: `clamp(20px, calc(${(25 / pageWidth) * 100} * var(--vwu, 1vw)), 25px)`, lineHeight: "1", fontWeight: "600" }}>{names.secondName.charAt(0).toUpperCase()}</div>
              </div>
              {textLayer({ left: 85, top: 4336, width: 260, fontSize: 26, family: "Gulzar, serif", color: blue, align: "center", children: "ان شاء الله ليلتكم زينة" })}
            </>
          )}
        </Section>

      </div>
    </main>
  );
}

export default SidiBouSaidInvitePage;
