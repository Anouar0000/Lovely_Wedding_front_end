/**
 * Essentiel: turns invitation_data (the order form) into the invite a template reads.
 *
 * Templates fall back to their demo content when a value is missing. An invitation
 * published automatically must never show it (other names, dates, schedules,
 * photos of other couples), so anything the couple didn't provide is hidden.
 */

// Counts as "filled in" for the templates (trim() keeps it) but shows nothing
const BLANK = "\u200B";

const TITLES = {
  "sidi-bousaid": "Sidi Bou Said",
  "dolce-vita": "La Dolce Vita",
  bridgerton: "Bridgerton",
  "majestic-white": "Majestic White",
  "club-capri": "Club Capri",
  "sakura-koi": "Sakura Koi",
  "brezza-marina": "Brezza Marina",
  celestial: "Celestial",
  "roaring-20s": "Roaring 20's",
};

const COPY = {
  fr: {
    noDressCode: "Tenue libre",
    reply: "Merci de nous confirmer votre présence",
    welcome: "Nous avons hâte de célébrer ce jour avec vous",
  },
  en: {
    noDressCode: "No dress code",
    reply: "Kindly let us know if you can join us",
    welcome: "We can't wait to celebrate this day with you",
  },
};

/** "19:30" → "19H30", as written in the designs */
const displayTime = (time) => (time ? time.replace(":", "H") : "");

/** "2027-05-15" → "15 May 2027" (the templates are in English) */
const longDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const replyBy = (iso) => `The favour of a reply is kindly requested by ${longDate(iso)}`;

const mapSearch = (place) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

const lines = (...parts) => parts.filter(Boolean).join("\n");

/**
 * One entry per template: the sections to show, and the fields that are not
 * simply "same key in the form and in the template".
 */
const TEMPLATES = {
  "sidi-bousaid": (d) => ({
    sections: [
      "hero",
      d.storyPhoto && "story",
      "countdown",
      "celebrations",
      d.dressCodeText && "dress-code",
      "rsvp",
      "footer",
    ],
    fields: {
      timeline: [
        {
          title: "Mariage",
          titleAr: "العرس",
          date: d.eventDate,
          time: d.time,
          venue: d.venueName,
          // The card has no line for the time: it goes under the venue
          city: displayTime(d.time),
          venueAr: "",
        },
      ],
    },
  }),

  "dolce-vita": (d) => ({
    // Timeline and menu only hold demo content
    sections: ["hero", "countdown", "location", "rsvp", "closing", "footer"],
    fields: { time: displayTime(d.time), city: d.locationLabel },
    place: lines(d.venueName, d.locationLabel),
  }),

  bridgerton: (d) => ({
    // RSVP and guest messages aren't saved by this template yet
    sections: ["hero", "countdown", "celebrations", "location", d.dressCodeText && "dress-code", "footer"],
    fields: { rsvpDeadline: d.rsvpDeadline && replyBy(d.rsvpDeadline) },
    // "Transport" shares the dress code section and holds demo information
    styleOverrides: { "transport-title": { text: BLANK }, "transport-text": { text: BLANK } },
    place: d.venueDetails,
  }),

  "majestic-white": (d, copy) => ({
    // RSVP and guest messages aren't saved by this template yet
    sections: [
      "hero",
      d.storyPhoto && "our-story",
      "countdown",
      "formal-invite",
      "celebrations",
      "footer",
    ],
    fields: {
      singleCelebration: true,
      storyText: d.storyText || copy.welcome,
      celebrationsSubtitle: BLANK,
      celebration1MapUrl:
        d.celebration1MapUrl || mapSearch(`${d.celebration1Title} ${d.celebration1Address}`),
    },
  }),

  "club-capri": (d, copy) => ({
    sections: ["hero", "intro", "celebrations", d.dressCode && "dress-code", "rsvp", "footer"],
    fields: {
      singleCelebration: true,
      time: displayTime(d.time),
      celebrationAddress1: lines(d.celebrationAddress1, displayTime(d.time)),
      musicUrl: "/assets/audio/capri-summer.mp3",
    },
    place: d.celebrationAddress1,
    // Without a deadline, the template would ask for a reply by the wedding day
    texts: { rsvpDeadline: d.rsvpDeadline ? replyBy(d.rsvpDeadline) : copy.reply },
  }),

  "sakura-koi": (d) => ({
    // The formal invite is a picture with another couple's names and date on it
    sections: ["hero", "countdown", d.storyPhotoLeft && "our-story", "venue", "rsvp", "footer"],
    fields: {
      time: displayTime(d.time),
      storyPhotoRight: d.storyPhotoLeft,
      musicUrl: "/assets/audio/sakura-ambient.mp3",
    },
  }),

  "brezza-marina": (d, copy) => ({
    // This template always shows all its sections
    sections: ["hero", "countdown", "location", "our-story", "timeline", "dress-code", "rsvp", "footer"],
    fields: {
      ourStoryText: d.ourStoryText || copy.welcome,
      dressCodeText: d.dressCodeText || copy.noDressCode,
      rsvpDeadline: d.rsvpDeadline && longDate(d.rsvpDeadline),
    },
    styleOverrides: d.rsvpDeadline ? {} : { "rsvp-form": { text: copy.reply } },
  }),

  celestial: (d) => ({
    sections: ["hero", "our-story", "reveal", "venue", d.principlesP1 && "principles", "rsvp", "footer"],
    fields: { principlesP2: BLANK },
  }),

  "roaring-20s": (d) => ({
    sections: [
      "hero",
      "reveal",
      "countdown",
      d.storyText && "our-story",
      "details",
      "formal-invite",
      d.dresscodeText && "dresscode",
      "rsvp",
      "footer",
    ],
    fields: {
      venueAddress: lines(d.venueAddress, d.time),
      musicUrl: "/assets/audio/it-had-to-be-you.mp3",
    },
    place: lines(d.venueName, d.venueAddress, d.city),
  }),
};

function buildInvite({ templateId, data, locale = "fr" }) {
  const build = TEMPLATES[templateId];
  if (!build) throw new Error(`Unknown template: ${templateId}`);

  const { partner1, partner2, ...given } = data;
  const { sections, fields = {}, texts = {}, styleOverrides = {}, place } = build(
    data,
    COPY[locale] || COPY.fr
  );

  const invite = {
    template: templateId,
    title: TITLES[templateId],
    coupleNames: `${partner1} & ${partner2}`,
    venueName: "",
    city: "",
    locationLabel: "",
    time: "",
    timeline: [],
    rsvpEnabled: true,
    videoIntroEnabled: true,
    mapUrl: mapSearch(place || data.venueName || ""),
    ...given,
    ...fields,
    texts,
    styleOverrides,
    activeSections: sections.filter(Boolean),
  };
  // Firestore rejects undefined
  Object.keys(invite).forEach((key) => invite[key] === undefined && delete invite[key]);
  return invite;
}

module.exports = { buildInvite, TEMPLATE_IDS: Object.keys(TEMPLATES) };
