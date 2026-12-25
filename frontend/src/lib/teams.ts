import type { FormatCode } from "api/types";

export interface OptionGroup {
  label?: string;
  options: string[];
}

const FORMER_IPL_TEAMS = new Set([
  "Deccan Chargers",
  "Delhi Daredevils",
  "Gujarat Lions",
  "Kings XI Punjab",
  "Kochi Tuskers Kerala",
  "Pune Warriors",
  "Rising Pune Supergiant",
  "Rising Pune Supergiants",
  "Royal Challengers Bangalore",
]);

const FULL_MEMBERS = new Set([
  "Afghanistan",
  "Australia",
  "Bangladesh",
  "England",
  "India",
  "Ireland",
  "New Zealand",
  "Pakistan",
  "South Africa",
  "Sri Lanka",
  "West Indies",
  "Zimbabwe",
]);

/** Put the teams people look for first. The model still knows the older and smaller sides. */
export function groupTeams(format: FormatCode, teams: string[]): OptionGroup[] {
  if (format === "Test") {
    return [{ options: teams }];
  }
  if (format === "IPL") {
    return [
      { label: "Current teams", options: teams.filter((team) => !FORMER_IPL_TEAMS.has(team)) },
      { label: "Former teams and names", options: teams.filter((team) => FORMER_IPL_TEAMS.has(team)) },
    ];
  }
  return [
    { label: "Full members", options: teams.filter((team) => FULL_MEMBERS.has(team)) },
    { label: "Other teams", options: teams.filter((team) => !FULL_MEMBERS.has(team)) },
  ];
}

interface TeamStyle {
  code: string;
  main: string;
  accent: string;
}

/** Short codes and kit colours, for our own badges. These are not official logos. */
const TEAM_STYLES: Record<string, TeamStyle> = {
  "Chennai Super Kings": { code: "CSK", main: "#F7C600", accent: "#1B4F9C" },
  "Deccan Chargers": { code: "DC", main: "#3A4A63", accent: "#C9D3E0" },
  "Delhi Capitals": { code: "DC", main: "#17479E", accent: "#D71920" },
  "Delhi Daredevils": { code: "DD", main: "#17479E", accent: "#D71920" },
  "Gujarat Lions": { code: "GL", main: "#E04F16", accent: "#18355E" },
  "Gujarat Titans": { code: "GT", main: "#1B2133", accent: "#B79B5B" },
  "Kings XI Punjab": { code: "KXIP", main: "#C8102E", accent: "#C0C6CC" },
  "Kochi Tuskers Kerala": { code: "KTK", main: "#E46A17", accent: "#5B2A86" },
  "Kolkata Knight Riders": { code: "KKR", main: "#3A225D", accent: "#D4AF37" },
  "Lucknow Super Giants": { code: "LSG", main: "#0B5FA5", accent: "#F28C28" },
  "Mumbai Indians": { code: "MI", main: "#004B8D", accent: "#D1AB3E" },
  "Pune Warriors": { code: "PWI", main: "#1E7F9E", accent: "#C0C6CC" },
  "Punjab Kings": { code: "PBKS", main: "#C8102E", accent: "#C0C6CC" },
  "Rajasthan Royals": { code: "RR", main: "#D6176C", accent: "#1B4F9C" },
  "Rising Pune Supergiant": { code: "RPS", main: "#6B2C7F", accent: "#E06A9A" },
  "Rising Pune Supergiants": { code: "RPS", main: "#6B2C7F", accent: "#E06A9A" },
  "Royal Challengers Bangalore": { code: "RCB", main: "#C3142D", accent: "#1A1A1A" },
  "Royal Challengers Bengaluru": { code: "RCB", main: "#C3142D", accent: "#1A1A1A" },
  "Sunrisers Hyderabad": { code: "SRH", main: "#E8541A", accent: "#1A1A1A" },
  Afghanistan: { code: "AFG", main: "#0B57A4", accent: "#C8102E" },
  Australia: { code: "AUS", main: "#FFCD00", accent: "#00693E" },
  Bangladesh: { code: "BAN", main: "#006A4E", accent: "#F42A41" },
  England: { code: "ENG", main: "#1C2C5B", accent: "#CE1124" },
  India: { code: "IND", main: "#1560BD", accent: "#FF8F1C" },
  Ireland: { code: "IRE", main: "#169B62", accent: "#1C2C5B" },
  "New Zealand": { code: "NZ", main: "#16181C", accent: "#B8BEC4" },
  Pakistan: { code: "PAK", main: "#0B5D3B", accent: "#9BD17B" },
  "South Africa": { code: "SA", main: "#007A4D", accent: "#FFB81C" },
  "Sri Lanka": { code: "SL", main: "#14327A", accent: "#F2B705" },
  "West Indies": { code: "WI", main: "#7B1233", accent: "#F2B705" },
  Zimbabwe: { code: "ZIM", main: "#D40000", accent: "#FFD200" },
};

export function teamStyle(team: string): TeamStyle {
  return (
    TEAM_STYLES[team] ?? {
      code: team
        .replace(/[^A-Za-z]/g, "")
        .slice(0, 3)
        .toUpperCase(),
      main: "#51625A",
      accent: "#B4C2BA",
    }
  );
}
