const SCHEMAS = require("../orderFormSchema.json");

const VALUES = {
  partner1: "Lina",
  partner2: "Youssef",
  eventDate: "2027-06-19",
  time: "19:30",
  eventTime: "19:30",
  rsvpDeadline: "2027-05-15",
};

/** Valid form answers for a template; only the required ones when `full` is false. */
function sampleData(templateId, full = true) {
  const data = {};
  SCHEMAS[templateId].forEach(({ key, type, required, maxLength }) => {
    if (!full && !required) return;
    if (VALUES[key]) data[key] = VALUES[key];
    else if (type === "image") data[key] = "data:image/jpeg;base64,AAAA";
    else if (type === "url") data[key] = "https://maps.example.com/place";
    else data[key] = `Mon ${key}`.slice(0, maxLength);
  });
  return data;
}

module.exports = { sampleData, TEMPLATE_IDS: Object.keys(SCHEMAS) };
