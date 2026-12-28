import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import { InvitationModeSwitcher } from "./InvitationModeSwitcher";
import { homeDigitalAssets as a } from "./homeDigitalAssets";
import { INVITATION_VIDEOS } from "../../assets/videos/inviteVideos";

const HERO_FRONT_VIDEO_SRC = `${process.env.PUBLIC_URL || ""}/assets/videos/hero-front-phone.mp4`;
const HERO_FRONT_PLAYBACK_RATE = 0.72;

/** Composition mobile Figma 2232:976..992 — 2 téléphones, badge RSVP et illustrations */
function MobileHeroShowcase({ onOpenCatalog, onOpenMajestic }) {
  return (
    <div
      className="relative mx-auto w-full max-w-[399px] select-none"
      style={{ aspectRatio: "399 / 446" }}
    >
      {/* Cercle décoratif taupe/marron (Figma 2232:976 — 399×398) */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 top-[3.8%] z-[0] aspect-square w-full rounded-full bg-[#C4A69C]/20"
      />

      {/* Pendentif cœurs (Figma 2232:986) */}
      <img
        src={a.heroHeartPendant}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute z-[1] object-contain"
        style={{ left: "70.2%", top: "0%", width: "14.04%", height: "16.82%" }}
      />

      {/* Téléphone arrière (Figma 2232:977 — 162.25×321.45) */}
      <button
        type="button"
        onClick={onOpenCatalog}
        aria-label="Découvrir les modèles d'invitations"
        className="group absolute z-[2] cursor-pointer text-left"
        style={{ left: "49.6%", top: "15.36%", width: "40.66%", height: "72.07%" }}
      >
        <div className="relative h-full w-full rounded-[26px] bg-[#1F1C1B] p-[3.8%] shadow-[0_18px_40px_-14px_rgba(62,53,49,0.28)]">
          <div className="h-full w-full overflow-hidden rounded-[22px] bg-[#F7F2EC]">
            <img
              src={a.heroBackPhone}
              alt="Aperçu invitation avec ruban blanc"
              className="h-full w-full object-cover object-center"
              draggable={false}
            />
          </div>
          <span
            className="pointer-events-none absolute left-1/2 top-[4.4%] h-[3.8%] w-[25.7%] -translate-x-1/2 rounded-full bg-[#1F1C1B]"
            aria-hidden
          />
        </div>
      </button>

      {/* Téléphone avant (Figma 2232:981 — 174.5×349) */}
      <button
        type="button"
        onClick={onOpenMajestic}
        aria-label="Découvrir l'invitation Majestic White"
        className="group absolute z-[3] cursor-pointer text-left"
        style={{ left: "11.3%", top: "9.87%", width: "43.73%", height: "78.25%" }}
      >
        <div className="relative h-full w-full rounded-[28px] bg-[#1A1817] p-[3.5%] shadow-[0_20px_48px_-14px_rgba(62,53,49,0.34)]">
          <div className="h-full w-full overflow-hidden rounded-[23px] bg-white">
            <video
              src={HERO_FRONT_VIDEO_SRC}
              poster={a.heroFrontPhone}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => {
                e.currentTarget.defaultPlaybackRate = HERO_FRONT_PLAYBACK_RATE;
                e.currentTarget.playbackRate = HERO_FRONT_PLAYBACK_RATE;
              }}
              aria-label="Aperçu vidéo défilante Majestic White"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <span
            className="pointer-events-none absolute left-1/2 top-[4.2%] h-[3.86%] w-[26.67%] -translate-x-1/2 rounded-full bg-[#1A1817]"
            aria-hidden
          />
        </div>
      </button>

      {/* Badge flottant RSVP (Figma 2232:988) */}
      <div
        className="lw-float-rsvp pointer-events-none absolute z-[4] flex items-center gap-1.5 rounded-[10px] bg-white px-2.5 py-1.5 shadow-[0_6px_20px_rgba(62,53,49,0.1)]"
        style={{ left: "1%", top: "31.8%" }}
      >
        <span className="flex size-[16px] shrink-0 items-center justify-center rounded-full bg-lw-primary text-white">
          <FiCheck size={10} strokeWidth={2.5} aria-hidden />
        </span>
        <span
          className="whitespace-nowrap text-[10px] font-bold leading-tight text-[#332B29]"
          style={{ fontFamily: "Inter, system-ui, sans-serif" }}
        >
          RSVP en ligne inclus
        </span>
      </div>

      {/* Illustration couple fontaine (Figma 2232:987) */}
      <img
        src={a.heroCoupleDrawing}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute z-[4] object-contain"
        style={{ left: "0%", top: "44.6%", width: "17.79%", height: "28.48%" }}
      />

      {/* Cachet de cire doré SF (Figma 2232:985) */}
      <img
        src={a.heroWaxSeal}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute z-[4] object-contain"
        style={{ left: "76.2%", top: "73.1%", width: "17.04%", height: "27.35%" }}
      />
    </div>
  );
}

/** Composition desktop Figma 2036:33 — 2 téléphones, badge RSVP et illustrations */
function DesktopHeroShowcase({ onOpenCatalog, onOpenMajestic }) {
  const frontVideoRef = useRef(null);
  const [playDesktopVideos, setPlayDesktopVideos] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return (
      window.matchMedia("(min-width: 1024px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const desktopMq = window.matchMedia("(min-width: 1024px)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setPlayDesktopVideos(desktopMq.matches && !motionMq.matches);
    };
    desktopMq.addEventListener("change", update);
    motionMq.addEventListener("change", update);
    return () => {
      desktopMq.removeEventListener("change", update);
      motionMq.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const video = frontVideoRef.current;
    if (!playDesktopVideos || !video) return;
    video.defaultPlaybackRate = HERO_FRONT_PLAYBACK_RATE;
    video.playbackRate = HERO_FRONT_PLAYBACK_RATE;
  }, [playDesktopVideos]);

  return (
    <div
      className="relative hidden w-full select-none justify-self-end lg:mt-0 lg:block"
      style={{
        aspectRatio: "640 / 501",
        maxWidth: "clamp(380px, calc((100dvh - 275px) * 1.277), 640px)",
      }}
    >
      {/* Cercle décoratif taupe/marron en arrière-plan (Figma #1912:843 — 573×573) */}
      <div
        aria-hidden
        className="pointer-events-none absolute z-[0] aspect-square rounded-full bg-[#C4A69C]/20"
        style={{ left: "11.56%", top: "-7.39%", width: "89.53%" }}
      />

      {/* Pendentif cœurs (Figma #1912:858) */}
      <img
        src={a.heroHeartPendant}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute z-[1] object-contain"
        style={{ left: "67.81%", top: "-11.5%", width: "13.44%", height: "22.95%" }}
      />

      {/* Téléphone arrière (Figma Back_Phone #1912:811) */}
      <button
        type="button"
        onClick={onOpenCatalog}
        aria-label="Découvrir les modèles d'invitations"
        className="group absolute z-[2] cursor-pointer text-left transition-transform duration-300 ease-out hover:-translate-y-1"
        style={{ left: "54.96%", top: "7.02%", width: "36.39%", height: "92.11%" }}
      >
        <div className="relative h-full w-full rounded-[32px] bg-[#1F1C1B] p-[3.77%] shadow-[0_20px_48px_-18px_rgba(62,53,49,0.28)]">
          <div className="h-full w-full overflow-hidden rounded-[25px] bg-[#F7F2EC]">
            {playDesktopVideos ? (
              <video
                src={INVITATION_VIDEOS["majestic-white"]}
                poster={a.heroBackPhone}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                aria-label="Aperçu vidéo Majestic White avec ruban blanc"
                className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <img
                src={a.heroBackPhone}
                alt="Aperçu invitation avec ruban blanc"
                className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                draggable={false}
              />
            )}
          </div>
          <span
            className="pointer-events-none absolute left-1/2 top-[4.38%] h-[3.81%] w-[25.66%] -translate-x-1/2 rounded-full bg-[#1F1C1B]"
            aria-hidden
          />
        </div>
      </button>

      {/* Téléphone avant (Figma Front_Phone #1912:815 — Majestic White) */}
      <button
        type="button"
        onClick={onOpenMajestic}
        aria-label="Découvrir l'invitation Majestic White"
        className="group absolute z-[3] cursor-pointer text-left transition-transform duration-300 ease-out hover:-translate-y-1.5"
        style={{ left: "20.63%", top: "0%", width: "39.14%", height: "100%" }}
      >
        <div className="relative h-full w-full rounded-[34px] bg-[#1A1817] p-[3.51%] shadow-[0_24px_56px_-16px_rgba(62,53,49,0.35)]">
          <div className="h-full w-full overflow-hidden rounded-[27px] bg-white">
            {playDesktopVideos ? (
              <video
                ref={frontVideoRef}
                src={HERO_FRONT_VIDEO_SRC}
                poster={a.heroFrontPhone}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  e.currentTarget.defaultPlaybackRate = HERO_FRONT_PLAYBACK_RATE;
                  e.currentTarget.playbackRate = HERO_FRONT_PLAYBACK_RATE;
                }}
                onPlay={(e) => {
                  e.currentTarget.playbackRate = HERO_FRONT_PLAYBACK_RATE;
                }}
                aria-label="Aperçu vidéo défilante Majestic White"
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
              />
            ) : (
              <img
                src={a.heroFrontPhone}
                alt="Aperçu invitation Majestic White"
                fetchPriority="high"
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                draggable={false}
              />
            )}
          </div>
          <span
            className="pointer-events-none absolute left-1/2 top-[4.21%] h-[3.86%] w-[26.67%] -translate-x-1/2 rounded-full bg-[#1A1817]"
            aria-hidden
          />
        </div>
      </button>

      {/* Badge flottant RSVP (Figma Floating_RSVP_Badge #1912:829) */}
      <div
        className="lw-float-rsvp pointer-events-none absolute z-[4] flex items-center gap-2.5 rounded-[12px] bg-white px-3.5 py-2 shadow-[0_6px_22px_rgba(62,53,49,0.08)]"
        style={{ left: "0%", top: "26.15%", minWidth: "33.44%" }}
      >
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-lw-primary text-white">
          <FiCheck size={12} strokeWidth={2.5} aria-hidden />
        </span>
        <div className="leading-tight" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
          <p className="whitespace-nowrap text-[12px] font-bold leading-[15px] text-[#3E3531]">
            RSVP en ligne inclus
          </p>
          <p className="whitespace-nowrap text-[11px] font-normal leading-[13px] text-[#766B65]">
            Confirmation en 1 clic
          </p>
        </div>
      </div>

      {/* Illustration couple fontaine (Figma #1912:857) */}
      <img
        src={a.heroCoupleDrawing}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute z-[4] object-contain"
        style={{ left: "1.56%", top: "40.92%", width: "19.06%", height: "43.71%" }}
      />

      {/* Cachet de cire doré SF (Figma #1908:646) */}
      <img
        src={a.heroWaxSeal}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute z-[4] object-contain"
        style={{ left: "85.78%", top: "62.67%", width: "14.22%", height: "32.53%" }}
      />
    </div>
  );
}

/** Hero — mobile: rail animé · desktop: composition Figma 2036:33 */
function HeroSection() {
  const navigate = useNavigate();

  return (
    <section className="flex flex-1 flex-col overflow-x-clip bg-[#F7F2EC] lg:justify-center lg:pb-[clamp(24px,4.5dvh,56px)] lg:pt-[clamp(16px,3dvh,36px)]">
      <div className="mx-auto flex w-full flex-1 flex-col lg:flex-none lg:px-12 xl:px-[160px]">
        {/* Desktop Switcher : centré juste au-dessus du sommet du grand téléphone */}
        <InvitationModeSwitcher
          mode="digitale"
          navigate={navigate}
          wrapperClassName="relative z-20 hidden justify-center lg:mb-2 lg:flex"
        />

        <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-center lg:gap-6">
          <div className="mx-auto flex w-full flex-col items-center px-6 pt-4 text-center lg:mx-0 lg:items-start lg:px-0 lg:pt-4 lg:text-left">
            <h1 className="lw-hero w-full text-center text-[26px] leading-[33px] text-[#332B29] min-[380px]:text-[30px] min-[380px]:leading-[36px] lg:text-left lg:text-[38px] lg:leading-[47px] lg:tracking-normal min-[1440px]:text-[48px] min-[1440px]:leading-[58px]">
              <span className="block min-[360px]:whitespace-nowrap">Pour tous les moments</span>
              <span className="relative inline-block">
                qui comptent
                <img
                  src={a.heroHoliday}
                  alt="Holiday"
                  draggable={false}
                  className="pointer-events-none hidden lg:absolute lg:-top-[3px] lg:left-full lg:ml-[1px] lg:block lg:h-[28px] lg:w-auto lg:max-w-none min-[1440px]:-top-[5px] min-[1440px]:ml-[3px] min-[1440px]:h-[35px]"
                />
              </span>
            </h1>
            <p className="lw-hero-sub mt-[9px] max-w-[335px] text-center text-[17px] leading-[24px] lg:mt-[20px] lg:max-w-[495px] lg:text-left lg:text-[18px] lg:leading-[26px] min-[1440px]:text-[20px] min-[1440px]:leading-[28px]">
              Un site d&apos;invitation élégant à partager en un clic, enveloppe animée, musique,
              suivi RSVP en direct pour simplifier votre organisation.
            </p>
            <button
              type="button"
              onClick={() => navigate("/invitations-digital")}
              className="mt-10 hidden h-[56px] min-w-[285px] items-center justify-center gap-[10px] whitespace-nowrap rounded-full bg-lw-primary pl-6 pr-5 font-glacial text-[20px] font-bold leading-[24px] text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347] lg:mt-[30px] lg:inline-flex"
            >
              Découvrir la collection
              <FiArrowRight aria-hidden className="size-[22px] shrink-0" strokeWidth={1.75} />
            </button>
          </div>

          {/* Mobile : composition Figma 2232:976..992 */}
          <div className="my-4 flex w-full justify-center px-3 lg:hidden">
            <MobileHeroShowcase
              onOpenCatalog={() => navigate("/invitations-digital")}
              onOpenMajestic={() => navigate("/invitations-digital/majestic-white")}
            />
          </div>

          {/* Desktop : composition Figma 2036:33 */}
          <DesktopHeroShowcase
            onOpenCatalog={() => navigate("/invitations-digital")}
            onOpenMajestic={() => navigate("/invitations-digital/majestic-white")}
          />

          <div className="flex justify-center px-6 pb-6 lg:hidden">
            <button
              type="button"
              onClick={() => navigate("/invitations-digital")}
              className="inline-flex h-[44px] w-auto items-center justify-center gap-2 rounded-full bg-lw-primary pl-6 pr-5 font-glacial text-[15px] font-bold leading-none text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_20px_rgba(168,125,115,0.28)]"
            >
              Découvrir la collection
              <FiArrowRight aria-hidden className="size-[18px] shrink-0" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
