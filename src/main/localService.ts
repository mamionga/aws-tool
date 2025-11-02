import fs from "fs";
import os from "os";
import path from "path";

function readFileIfExists(p: string): string | null {
  try {
    return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
  } catch {
    return null;
  }
}

// super-light INI-ish parsing: find [section] and key=value lines
function parseIniSections(content: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  let current: string | null = null;
  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith(";") || line.startsWith("#")) continue;
    const sec = line.match(/^\[([^\]]+)\]$/);
    if (sec) {
      current = sec[1].trim();
      if (!out[current]) out[current] = {};
      continue;
    }
    const kv = line.match(/^([^=]+?)\s*=\s*(.*)$/);
    if (kv && current) {
      out[current][kv[1].trim()] = kv[2].trim();
    }
  }
  return out;
}

export const getAWSProfiles = async () => {
  const home = os.homedir();
  const credPath =
    process.env.AWS_SHARED_CREDENTIALS_FILE || path.join(home, ".aws", "credentials");
  const confPath = process.env.AWS_CONFIG_FILE || path.join(home, ".aws", "config");

  const cred = readFileIfExists(credPath);
  const conf = readFileIfExists(confPath);

  const profiles: string[] = [];
  const profileRegion: Record<string, string> = {};
  let defaultRegion = "";

  if (cred) {
    const sections = parseIniSections(cred);
    for (const sec of Object.keys(sections)) {
      // credentials uses [default] or [profile-name]
      profiles.push(sec);
    }
  }

  if (conf) {
    const sections = parseIniSections(conf);
    for (const sec of Object.keys(sections)) {
      // config uses [default] or [profile profile-name]
      const m = sec.match(/^profile\s+(.+)$/);
      const name = m ? m[1] : sec; // default or actual
      const reg = sections[sec]["region"];
      if (reg) profileRegion[name] = reg;
      if (sec === "default" && reg) defaultRegion = reg;
    }
  }

  // ensure unique profiles
  const uniqueProfiles = Array.from(
    new Set(profiles.length ? profiles : Object.keys(profileRegion))
  );
  // default should be present even if no credentials
  if (!uniqueProfiles.includes("default")) uniqueProfiles.unshift("default");

  return { profiles: uniqueProfiles, profileRegion, defaultRegion };
};
