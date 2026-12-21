import React, { useEffect, useRef, useState } from "react";
import { WHATSAPP_URL } from "../../config/siteContact";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

const TEAM_MEMBERS = [
  {
    name: "Azza",
    role: "Direction Artistique",
    image: a.teamAzza,
    col: "left",
    aspect: "aspect-[254/317]",
  },
  {
    name: "Karim",
    role: "Relation Mariés",
    image: a.teamKarim,
    col: "left",
    aspect: "aspect-[254/248]",
  },
  {
    name: "Houssem",
    role: "Designer & PM",
    image: a.teamHoussem,
    col: "right",
    aspect: "aspect-[254/248]",
  },
  {
    name: "Anouar",
    role: "Expérience Digitale",
    image: a.teamAnouar,
    col: "right",
    aspect: "aspect-[254/248]",
  },
];

const TEAM_STATS = [
  { prefix: "+", target: 250, suffix: "", label: "Mariages accompagnés", finalValue: "+250" },
  { prefix: "", target: 30, suffix: "+", label: "Créations exclusives", finalValue: "30+" },
  { prefix: "< ", target: 2, suffix: "h", label: "Réponse sur WhatsApp", finalValue: "< 2h" },
];

const STATS_DURATION_MS = 1600;

function TeamMemberCard({ member }) {
  return (
    <figure className={`group relative w-full overflow-hidden rounded-[20px] bg-[#EFE6DB] shadow-[0_14px_34px_-22px_rgba(51,43,41,0.35)] ${member.aspect}`}>
      <img
        src={member.image}
        alt={`${member.name} — ${member.role}`}
        loading="lazy"
        draggable={false}
        className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(28, 22, 20, 0) 0%, rgba(28, 22, 20, 0.72) 100%)",
        }}
      />
      <figcaption className="absolute inset-x-0 bottom-0 px-4 pb-3.5 text-left">
        <p className="font-lora text-[17px] font-normal leading-tight text-white">
          {member.name}
        </p>
        <p className="mt-0.5 font-glacial text-[11.5px] font-normal text-[#F2EAE4]">
          {member.role}
        </p>
      </figcaption>
    </figure>
  );
}

/** Section Équipe — Figma Y:7951-8575 ("DERRIÈRE LOVELY WEDDING") */
function TeamSection() {
  const leftMembers = TEAM_MEMBERS.filter((m) => m.col === "left");
  const rightMembers = TEAM_MEMBERS.filter((m) => m.col === "right");
  const statsRef = useRef(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [counts, setCounts] = useState(() => TEAM_STATS.map(() => 0));

  useEffect(() => {
    const el = statsRef.current;
    if (!el || hasStarted) return undefined;

    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setCounts(TEAM_STATS.map((s) => s.target));
      setHasStarted(true);
      return undefined;
    }

    if (typeof IntersectionObserver === "undefined") {
      setCounts(TEAM_STATS.map((s) => s.target));
      setHasStarted(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted) return undefined;

    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / STATS_DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      setCounts(TEAM_STATS.map((s) => Math.round(s.target * eased)));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hasStarted]);

  return (
    <section
      id="equipe"
      className="scroll-mt-24 overflow-x-clip bg-white px-4 py-14 lg:px-12 lg:py-24 xl:px-[160px]"
    >
      <div className="mx-auto grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] min-[1440px]:grid-cols-[minmax(0,550px)_minmax(0,1fr)] min-[1440px]:gap-16">
        {/* Left Staggered 2×2 Collage (Figma Collage_4_Members 2225:939) */}
        <div className="relative mx-auto w-full max-w-[530px] lg:mx-0">
          <img
            src={a.teamBgArch}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute left-1/2 top-[51%] z-0 aspect-square w-[108%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none opacity-95"
          />
          <div className="relative z-10 grid grid-cols-2 items-start gap-4 sm:gap-5">
            <div className="flex flex-col gap-4 pb-6 sm:gap-5 sm:pb-10">
              {leftMembers.map((member) => (
                <TeamMemberCard key={member.name} member={member} />
              ))}
            </div>
            <div className="flex flex-col gap-4 pt-16 sm:gap-5 sm:pt-28">
              {rightMembers.map((member) => (
                <TeamMemberCard key={member.name} member={member} />
              ))}
            </div>
          </div>
        </div>

        {/* Right Copy & KPIs (Figma Team_Split_3_Members 2225:901) */}
        <div className="text-left">
          <p className="font-glacial text-[16px] font-normal uppercase leading-8 tracking-[0.04em] text-lw-primary lg:text-[24px] lg:leading-[42px]">
            DERRIÈRE LOVELY WEDDING
          </p>
          <h2 className="mt-1 font-lora text-[32px] font-medium leading-[40px] text-[#332B29] lg:text-[48px] lg:leading-[56px]">
            Pensé avec amour,
            <br />
            façonné en équipe.
          </h2>
          <p className="mt-5 max-w-[600px] font-glacial text-[16px] font-normal leading-[26px] text-[#78716C] lg:text-[20px] lg:leading-[28px]">
            Nous sommes une équipe de designers et créatifs passionnés par la papeterie
            d&apos;exception et le digital. Chaque invitation est imaginée pour refléter votre
            histoire et émouvoir vos proches dès la première seconde.
          </p>

          <div ref={statsRef} className="mt-8 border-t border-[#E6DCD2] pt-7">
            <div className="grid grid-cols-3 gap-4 sm:gap-6">
              {TEAM_STATS.map((stat, idx) => (
                <div key={stat.label}>
                  <p className="font-lora text-[24px] font-normal tabular-nums leading-tight text-[#3A2E2A] sm:text-[30px]">
                    {counts[idx] >= stat.target
                      ? stat.finalValue
                      : `${stat.prefix}${counts[idx]}${stat.suffix}`}
                  </p>
                  <p className="mt-1 font-glacial text-[13px] leading-tight text-[#766B65] sm:text-[15px]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-9">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[56px] w-full max-w-[326px] items-center justify-center gap-2 rounded-full bg-lw-primary px-7 font-glacial text-[17px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(161,9,43,0.45)] transition hover:bg-lw-primaryHover sm:text-[19px]"
            >
              Discuter avec notre équipe →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TeamSection;
