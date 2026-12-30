/**
 * Feature flags, set at build time through CRA env variables.
 * essentiel_v2_flow: new self-serve Essentiel journey (KAN-5). Turned on in KAN-8.
 */
export function isEssentielV2Enabled() {
  return process.env.REACT_APP_ESSENTIEL_V2_FLOW === "true";
}
