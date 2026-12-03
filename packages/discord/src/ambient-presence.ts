// Rotating Discord Rich Presence & status updates while the text bot or self-chat module is
// active (never touches voice-node). Supports both authentic rich presence payloads on user
// accounts (osu!lazer, Bloxstrap Roblox, CLIP STUDIO PAINT, Spotify, native games) and clean
// bot-safe status/activities on discord.js v14.

import { RichPresence } from "@lng2004/discord.js-selfbot-v13";
import { errorMessage, getLogger } from "@miyoria/runtime/kernel";
import type { PromptContributor, PromptRequest, PromptSection } from "@miyoria/types";
import { z } from "zod";

const log = getLogger("discord.presence.ambient");

export const AmbientPresenceConfigSchema = z.object({
  enabled: z.boolean().default(false),
  min_interval_mins: z.number().int().positive().default(20),
  max_interval_mins: z.number().int().positive().default(50),
});

export type AmbientPresenceConfig = z.output<typeof AmbientPresenceConfigSchema>;

export type AmbientStatus = "online" | "idle" | "dnd";

/** Numeric ActivityType values supported by both discord.js v14 and discord.js-selfbot-v13. */
export const ACTIVITY_PLAYING = 0;
export const ACTIVITY_LISTENING = 2;
export const ACTIVITY_WATCHING = 3;
export const ACTIVITY_CUSTOM = 4;

/** Verified Discord Application IDs and uploaded asset snowflakes. */
const OSU_LAZER_APP_ID = "1216669957799018608";
const OSU_LOGO_LAZER_ASSET = "1252834872297259048";
const OSU_MODE_STANDARD_ASSET = "1216675677709795328";
const OSU_MODE_MANIA_ASSET = "1216675677894475917";

const BLOXSTRAP_APP_ID = "1005469189907173486";
const BLOXSTRAP_ROBLOX_ASSET = "1562785727673147413";

const CSP_APP_ID = "1512449466127483001";
const STARDEW_APP_ID = "359509387670192128";
const MINECRAFT_APP_ID = "1402418491272986635";

export interface MusicTrackPreset {
  title: string;
  /** Artists as Spotify lists them, comma-separated (the card shows them `; `-separated). */
  artist: string;
  durationMs: number;
  /** Real Spotify catalog data, so Discord renders the native Spotify card. */
  spotify: {
    trackId: string;
    album: string;
    albumId: string;
    /** Cover art id (640px), sent as `spotify:<image>`. */
    image: string;
    artistIds: readonly string[];
  };
}

/** Real Spotify tracks; titles, artists, albums, durations and art fetched from open.spotify.com. */
export const MUSIC_TRACKS: readonly MusicTrackPreset[] = [
  {
    title: "アイドル",
    artist: "YOASOBI",
    durationMs: 213233,
    spotify: {
      trackId: "7ovUcF5uHTBRzUpB6ZOmvt",
      album: "アイドル",
      albumId: "7yMkS4NCpG0FH6NoaH3F0a",
      image: "ab67616d0000b273b7d6ca50bf766ad72226290c",
      artistIds: ["64tJ2EAv1R6UaZqc4iOCyj"],
    },
  },
  {
    title: "夜に駆ける",
    artist: "YOASOBI",
    durationMs: 261013,
    spotify: {
      trackId: "3dPtXHP0oXQ4HCWHsOA9js",
      album: "夜に駆ける",
      albumId: "3GzwPyPZCyrqUTaurTaS23",
      image: "ab67616d0000b273c5716278abba6a103ad13aa7",
      artistIds: ["64tJ2EAv1R6UaZqc4iOCyj"],
    },
  },
  {
    title: "ただ君に晴れ",
    artist: "Yorushika",
    durationMs: 198971,
    spotify: {
      trackId: "3wJHCry960drNlAUGrJLmz",
      album: "負け犬にアンコールはいらない",
      albumId: "4jEsFbcpgjHiu0rsTdlaOy",
      image: "ab67616d0000b27328b535c92629e3c8d20ec242",
      artistIds: ["4UK2Lzi6fBfUi9rpDt6cik"],
    },
  },
  {
    title: "晴る",
    artist: "Yorushika",
    durationMs: 272622,
    spotify: {
      trackId: "6kFIakexzgsZwsfWDmb36o",
      album: "二人称",
      albumId: "0eYZtVRBgZDpEibSKVri8P",
      image: "ab67616d0000b273872720120ae663afd14b77b3",
      artistIds: ["4UK2Lzi6fBfUi9rpDt6cik"],
    },
  },
  {
    title: "TAIDADA",
    artist: "ZUTOMAYO",
    durationMs: 226026,
    spotify: {
      trackId: "7xpUWbv1UfcRQJEOGabeaJ",
      album: "TAIDADA",
      albumId: "1lktgC6kJxMYSEcbIL3x7Q",
      image: "ab67616d0000b273466de60e87705c8f430f7c4e",
      artistIds: ["38WbKH6oKAZskBhqDFA8Uj"],
    },
  },
  {
    title: "Inside Joke",
    artist: "ZUTOMAYO",
    durationMs: 255506,
    spotify: {
      trackId: "4bT9YDb2FjpxVBmYHS7wih",
      album: "Tunes That Stick Vol 18",
      albumId: "4WZIhlNiRz7LzC0WbA1H66",
      image: "ab67616d0000b273948a307d73d468ddb539a705",
      artistIds: ["38WbKH6oKAZskBhqDFA8Uj"],
    },
  },
  {
    title: "Shinunoga E-Wa",
    artist: "Fujii Kaze",
    durationMs: 185573,
    spotify: {
      trackId: "0o9zmvc5f3EFApU52PPIyW",
      album: "HELP EVER HURT NEVER",
      albumId: "1OojCidx0eoPKch2M0Kz31",
      image: "ab67616d0000b27322805a1b17e41ae357bd98bc",
      artistIds: ["6bDWAcdtVR3WHz2xtiIPUi"],
    },
  },
  {
    title: "Kirari",
    artist: "Fujii Kaze",
    durationMs: 227893,
    spotify: {
      trackId: "7nhXN2H8h3i2PaHPXb6FO3",
      album: "LOVE ALL SERVE ALL",
      albumId: "7Ip9X7pnkhJ4cwDoBnvneD",
      image: "ab67616d0000b2739e16930796a07f1195002389",
      artistIds: ["6bDWAcdtVR3WHz2xtiIPUi"],
    },
  },
  {
    title: "From The Start",
    artist: "Laufey",
    durationMs: 169573,
    spotify: {
      trackId: "43iIQbw5hx986dUEZbr3eN",
      album: "Bewitched",
      albumId: "1rpCHilZQkw84A3Y9czvMO",
      image: "ab67616d0000b27374c732f8aa0e0ccbb3d17d96",
      artistIds: ["7gW0r5CkdEUMm42w9XpyZO"],
    },
  },
  {
    title: "Lover Girl",
    artist: "Laufey",
    durationMs: 164400,
    spotify: {
      trackId: "4pZPHVfEciM7duVJOpcYib",
      album: "A Matter of Time (Standard Edition)",
      albumId: "3Jt6Z4C1mYyDnl59LdCaSm",
      image: "ab67616d0000b27351f38fdaa2043dc77f6df439",
      artistIds: ["7gW0r5CkdEUMm42w9XpyZO"],
    },
  },
  {
    title: "Ditto",
    artist: "NewJeans",
    durationMs: 185506,
    spotify: {
      trackId: "3r8RuvgbX9s7ammBn07D3W",
      album: "Ditto",
      albumId: "7bnqo1fdJU9nSfXQd3bSMe",
      image: "ab67616d0000b273edf5b257be1d6593e81bb45f",
      artistIds: ["6HvZYsbFfjnjFrWF950C9d"],
    },
  },
  {
    title: "New Jeans",
    artist: "NewJeans",
    durationMs: 108986,
    spotify: {
      trackId: "7woEDtme8YkFiWeyiinIjy",
      album: "NewJeans 2nd EP 'Get Up'",
      albumId: "4N1fROq2oeyLGAlQ1C1j18",
      image: "ab67616d0000b2730744690248ef3ba7b776ea7b",
      artistIds: ["6HvZYsbFfjnjFrWF950C9d"],
    },
  },
  {
    title: "the perfect pair",
    artist: "beabadoobee",
    durationMs: 177533,
    spotify: {
      trackId: "41P6Tnd8KIHqON0QIydx6a",
      album: "Beatopia",
      albumId: "2rhNQbqRNxiNQkDXTffe1V",
      image: "ab67616d0000b273384d10f967c2b914de7e2713",
      artistIds: ["35l9BRT7MXmM8bv2WDQiyB"],
    },
  },
  {
    title: "death bed (coffee for your head)",
    artist: "Powfu, beabadoobee",
    durationMs: 173333,
    spotify: {
      trackId: "7eJMfftS33KTjuF7lTsMCx",
      album: "death bed (coffee for your head)",
      albumId: "2p9gK2BcdrloHNJwarc9gc",
      image: "ab67616d0000b273bf01fd0986a195d485922167",
      artistIds: ["6bmlMHgSheBauioMgKv2tn", "35l9BRT7MXmM8bv2WDQiyB"],
    },
  },
  {
    title: "Feather",
    artist: "Nujabes, Cise Starr, Akin Yai",
    durationMs: 175693,
    spotify: {
      trackId: "0s1nGaLTeCvTl3if7sllIG",
      album: "Modal Soul",
      albumId: "0SzXUuxvnWLZo7JZGEONxI",
      image: "ab67616d0000b27328e6909795cc2c798fc9e1da",
      artistIds: ["3Rq3YOF9YG9YfCWD4D56RZ", "2Xavhsn8y9Yrr7N08OxvKF", "5BY7uwdKwTd7ZZRFLUxhcw"],
    },
  },
  {
    title: "Lady Brown (feat. Cise Starr from CYNE)",
    artist: "Nujabes, Cise Starr",
    durationMs: 199160,
    spotify: {
      trackId: "0JL9TZip7mL7iwC5EOkALS",
      album: "Metaphorical Music",
      albumId: "5FrjDW96mCYw9ECc74c637",
      image: "ab67616d0000b273a1a897ee5e642da6d945bcd7",
      artistIds: ["3Rq3YOF9YG9YfCWD4D56RZ", "2Xavhsn8y9Yrr7N08OxvKF"],
    },
  },
  {
    title: "SLOW DANCING IN THE DARK",
    artist: "Joji",
    durationMs: 209273,
    spotify: {
      trackId: "0rKtyWc8bvkriBthvHKY8d",
      album: "BALLADS 1",
      albumId: "34GQP3dILpyCN018y2k61L",
      image: "ab67616d0000b27360ba1d6104d0475c7555a6b2",
      artistIds: ["3MZsBdqDrRTJihTHQrO6Dq"],
    },
  },
  {
    title: "Glimpse of Us",
    artist: "Joji",
    durationMs: 233456,
    spotify: {
      trackId: "6xGruZOHLs39ZbVccQTuPZ",
      album: "Glimpse of Us",
      albumId: "6ZZvx0aefZV3LKa053fn71",
      image: "ab67616d0000b27308596cc28b9f5b00bfe08ae7",
      artistIds: ["3MZsBdqDrRTJihTHQrO6Dq"],
    },
  },
];

export interface OsuMapPreset {
  details?: string;
  state: "Clicking circles" | "Smashing keys" | "Choosing a beatmap" | "Idle";
  modeAsset: string;
  modeText: string;
}

export const OSU_MAPS: readonly OsuMapPreset[] = [
  {
    details: "YOASOBI - Yoru ni Kakeru [Insane]",
    state: "Clicking circles",
    modeAsset: OSU_MODE_STANDARD_ASSET,
    modeText: "osu!",
  },
  {
    details: "Yorushika - Tada Kimi ni Hare [Hard]",
    state: "Clicking circles",
    modeAsset: OSU_MODE_STANDARD_ASSET,
    modeText: "osu!",
  },
  {
    details: "Kenshi Yonezu - Kick Back [Insane]",
    state: "Clicking circles",
    modeAsset: OSU_MODE_STANDARD_ASSET,
    modeText: "osu!",
  },
  {
    details: "REOL - No title [Lust's Insane]",
    state: "Clicking circles",
    modeAsset: OSU_MODE_STANDARD_ASSET,
    modeText: "osu!",
  },
  {
    details: "cYsmix - Triangles [4K Hard]",
    state: "Smashing keys",
    modeAsset: OSU_MODE_MANIA_ASSET,
    modeText: "osu!mania",
  },
  {
    details: "Camellia - GHOST [4K Normal]",
    state: "Smashing keys",
    modeAsset: OSU_MODE_MANIA_ASSET,
    modeText: "osu!mania",
  },
  {
    state: "Choosing a beatmap",
    modeAsset: OSU_MODE_STANDARD_ASSET,
    modeText: "osu!",
  },
  {
    state: "Idle",
    modeAsset: OSU_MODE_STANDARD_ASSET,
    modeText: "osu!",
  },
];

export interface RichActivityPreset {
  type: 0 | 2;
  name: string;
  applicationId?: string;
  details?: string;
  state?: string;
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
  externalLargeImageUrl?: string;
}

export interface AmbientPresencePreset {
  kind: "spotify" | "osu" | "roblox-bloxstrap" | "csp" | "native-game" | "idle";
  status: AmbientStatus;
  lateNight: boolean;
  activity: RichActivityPreset | null;
  idleNote?: string;
}

export const AMBIENT_PRESENCE_PRESETS: readonly AmbientPresencePreset[] = [
  // ---- Music (~30%: Spotify) ----
  {
    kind: "spotify",
    status: "online",
    lateNight: true,
    activity: {
      type: ACTIVITY_LISTENING,
      name: "Spotify",
    },
  },
  {
    kind: "spotify",
    status: "idle",
    lateNight: true,
    activity: {
      type: ACTIVITY_LISTENING,
      name: "Spotify",
    },
  },
  {
    kind: "spotify",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_LISTENING,
      name: "Spotify",
    },
  },
  {
    kind: "spotify",
    status: "online",
    lateNight: true,
    activity: {
      type: ACTIVITY_LISTENING,
      name: "Spotify",
    },
  },
  {
    kind: "spotify",
    status: "idle",
    lateNight: true,
    activity: {
      type: ACTIVITY_LISTENING,
      name: "Spotify",
    },
  },
  {
    kind: "spotify",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_LISTENING,
      name: "Spotify",
    },
  },
  // ---- No Game / Chilling, Eating, Going Outside (~40%) ----
  {
    kind: "idle",
    status: "online",
    lateNight: false,
    activity: null,
    idleNote: "just chilling and scrolling on her phone",
  },
  {
    kind: "idle",
    status: "online",
    lateNight: true,
    activity: null,
    idleNote: "curled up chilling in her room",
  },
  {
    kind: "idle",
    status: "online",
    lateNight: false,
    activity: null,
    idleNote: "eating a meal and relaxing",
  },
  {
    kind: "idle",
    status: "online",
    lateNight: true,
    activity: null,
    idleNote: "grabbing late-night snacks and a warm drink",
  },
  {
    kind: "idle",
    status: "idle",
    lateNight: false,
    activity: null,
    idleNote: "went outside for a bit to get fresh air or food",
  },
  {
    kind: "idle",
    status: "idle",
    lateNight: false,
    activity: null,
    idleNote: "out running errands / stepped outside",
  },
  {
    kind: "idle",
    status: "idle",
    lateNight: false,
    activity: null,
    idleNote: "just hanging out away from games",
  },
  {
    kind: "idle",
    status: "dnd",
    lateNight: true,
    activity: null,
    idleNote: "resting in bed, taking a break",
  },
  // ---- Games & Drawing (~30%, occasional rather than constant) ----
  {
    kind: "osu",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "osu!",
      applicationId: OSU_LAZER_APP_ID,
    },
  },
  {
    kind: "roblox-bloxstrap",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "Roblox",
      applicationId: BLOXSTRAP_APP_ID,
      details: "Natural Disaster Survival",
      state: "by Stickmasterluke ☑️",
      assets: {
        large_image: BLOXSTRAP_ROBLOX_ASSET,
        large_text: "Natural Disaster Survival",
        small_image: BLOXSTRAP_ROBLOX_ASSET,
        small_text: "Roblox",
      },
      externalLargeImageUrl:
        "https://tr.rbxcdn.com/180DAY-ac1c764a99cfae201fd4fe916170a218/512/512/Image/Png/noFilter",
    },
  },
  {
    kind: "roblox-bloxstrap",
    status: "online",
    lateNight: true,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "Roblox",
      applicationId: BLOXSTRAP_APP_ID,
      details: "DOORS 👁️",
      state: "by LSPLASH ☑️",
      assets: {
        large_image: BLOXSTRAP_ROBLOX_ASSET,
        large_text: "DOORS 👁️",
        small_image: BLOXSTRAP_ROBLOX_ASSET,
        small_text: "Roblox",
      },
      externalLargeImageUrl:
        "https://tr.rbxcdn.com/180DAY-162de85b0d395c94c02f367b52dc5ddd/512/512/Image/Png/noFilter",
    },
  },
  {
    kind: "roblox-bloxstrap",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "Roblox",
      applicationId: BLOXSTRAP_APP_ID,
      details: "🍕Work at a Pizza Place",
      state: "by Dued1 ☑️",
      assets: {
        large_image: BLOXSTRAP_ROBLOX_ASSET,
        large_text: "🍕Work at a Pizza Place",
        small_image: BLOXSTRAP_ROBLOX_ASSET,
        small_text: "Roblox",
      },
      externalLargeImageUrl:
        "https://tr.rbxcdn.com/180DAY-ae06e2703a3f516a9946173e656912c0/512/512/Image/Png/noFilter",
    },
  },
  {
    kind: "csp",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "CLIP STUDIO PAINT",
      applicationId: CSP_APP_ID,
      details: "sketch_02.clip",
      state: "CLIP STUDIO PAINT EX",
    },
  },
  {
    kind: "native-game",
    status: "online",
    lateNight: true,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "Stardew Valley",
      applicationId: STARDEW_APP_ID,
    },
  },
  {
    kind: "native-game",
    status: "online",
    lateNight: false,
    activity: {
      type: ACTIVITY_PLAYING,
      name: "Minecraft",
      applicationId: MINECRAFT_APP_ID,
    },
  },
];

export interface PickedPresence {
  index: number;
  preset: AmbientPresencePreset;
}

/** Picks an ambient preset biased by local time (UTC+7), never repeating `previousIndex`. */
export function pickAmbientPresence(
  nowMs: number,
  previousIndex: number | null = null,
  random: () => number = Math.random,
  tzOffsetHours = 7,
): PickedPresence {
  const localHour = new Date(nowMs + tzOffsetHours * 3_600_000).getUTCHours();
  const isLateNight = localHour >= 23 || localHour < 6;

  let candidates = AMBIENT_PRESENCE_PRESETS.map((preset, index) => ({ preset, index })).filter(
    (item) => item.index !== previousIndex,
  );
  if (isLateNight) {
    const cozy = candidates.filter((c) => c.preset.lateNight);
    if (cozy.length > 0 && random() < 0.75) candidates = cozy;
  }
  const pick = candidates[Math.floor(random() * candidates.length) % candidates.length]!;
  return pick;
}

export interface PresenceClientLike {
  token?: string | null;
  api?: unknown;
  presence?: { userId?: string | null } | null;
  user: {
    id?: string;
    setPresence(data: {
      status: AmbientStatus;
      activities: Array<Record<string, unknown>>;
    }): unknown;
  } | null;
}

export interface AmbientPresenceSnapshot {
  status: AmbientStatus;
  activityType: 0 | 2 | 3 | 4 | null;
  activityName: string | null;
  details: string | null;
  state: string | null;
  startedAt: number;
  idleNote?: string | null;
}

export const AMBIENT_PRESENCE_CONTRIBUTOR = "discord_presence";

/** Prompt contributor exposing Aiko's current live Discord presence/activity. */
export function ambientPresenceContributor(
  getCurrent: () => AmbientPresenceSnapshot | null,
  now: () => number = () => Date.now(),
): PromptContributor {
  return {
    key: AMBIENT_PRESENCE_CONTRIBUTOR,
    contribute: async (_request: PromptRequest): Promise<PromptSection[]> => {
      const snap = getCurrent();
      if (snap === null) return [];
      let body: string;
      if (snap.activityName !== null) {
        const verb =
          snap.activityType === ACTIVITY_LISTENING
            ? "Listening to"
            : snap.activityType === ACTIVITY_WATCHING
              ? "Watching"
              : "Playing";
        const extra = [snap.details, snap.state].filter(Boolean).join(" — ");
        const minsAgo = Math.max(0, Math.round((now() - snap.startedAt) / 60_000));
        body =
          `Your live Discord profile currently shows: ${verb} ${snap.activityName}` +
          `${extra ? ` (${extra})` : ""} (status: ${snap.status}, started ${minsAgo}m ago). ` +
          `Background context only: ONLY mention this if someone directly asks what you're doing or playing (never deny it); do NOT bring it up unprompted or repeat it in normal chat.`;
      } else {
        const activityNote = snap.idleNote ? `currently ${snap.idleNote}` : "just hanging out";
        body =
          `Your live Discord profile currently shows: ${snap.status}, not playing any game or music right now (${activityNote}). ` +
          `Background context only: only mention if someone asks what you're up to, never repeat it across turns.`;
      }
      return [
        {
          key: AMBIENT_PRESENCE_CONTRIBUTOR,
          title: "Your Current Discord Status & Activity",
          body,
          order: 4,
        },
      ];
    },
  };
}

export interface AmbientPresenceLoopOptions {
  client: PresenceClientLike;
  isReady: () => boolean;
  config: AmbientPresenceConfig;
  /** True for user accounts (passes application_id, assets, timestamps); false keeps bot-safe fields. */
  rich: boolean;
  signal: AbortSignal;
  now?: () => number;
  random?: () => number;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
  onUpdate?: (snapshot: AmbientPresenceSnapshot) => void;
}

export interface FormatPresenceOptions {
  rich: boolean;
  nowMs: number;
  sessionStartMs?: number;
  trackIndex?: number;
  osuIndex?: number;
  resolvedLargeImage?: string;
}

function abortableSleep(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function pickDifferentIndex(length: number, prev: number | null, random: () => number): number {
  if (length <= 1) return 0;
  let idx = Math.floor(random() * length) % length;
  if (idx === prev) idx = (idx + 1) % length;
  return idx;
}

// discord.js-selfbot-v13 initializes ClientPresence with userId=null; syncing it to client.user.id
// ensures _patch builds RichPresence (serializing snake_case application_id + assets) rather than Activity.
function syncPresenceUserId(client: PresenceClientLike): void {
  if (client.presence && client.user?.id && client.presence.userId !== client.user.id) {
    client.presence.userId = client.user.id;
  }
}

export function formatPresencePayload(
  preset: AmbientPresencePreset,
  options: FormatPresenceOptions,
): { status: AmbientStatus; activities: Array<Record<string, unknown>> } {
  const {
    rich,
    nowMs,
    sessionStartMs = nowMs,
    trackIndex = 0,
    osuIndex = 0,
    resolvedLargeImage,
  } = options;

  if (preset.activity === null) {
    return { status: preset.status, activities: [] };
  }

  if (!rich) {
    return {
      status: preset.status,
      activities: [{ type: preset.activity.type, name: preset.activity.name }],
    };
  }

  if (preset.kind === "spotify") {
    const track =
      MUSIC_TRACKS[
        ((trackIndex % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length
      ]!;
    const { trackId, album, albumId, image, artistIds } = track.spotify;
    // Mirrors the activity the real Spotify integration sends; id "spotify:1" makes the selfbot
    // lib build a SpotifyRPC, which adds party `spotify:<user id>` and the sync + play flags (48).
    return {
      status: preset.status,
      activities: [
        {
          type: ACTIVITY_LISTENING,
          name: "Spotify",
          id: "spotify:1",
          details: track.title,
          state: track.artist.split(", ").join("; "),
          timestamps: { start: nowMs, end: nowMs + track.durationMs },
          assets: { large_image: `spotify:${image}`, large_text: album },
          sync_id: trackId,
          metadata: {
            album_id: albumId,
            artist_ids: [...artistIds],
            context_uri: `spotify:album:${albumId}`,
          },
        },
      ],
    };
  }

  if (preset.kind === "osu") {
    const map = OSU_MAPS[((osuIndex % OSU_MAPS.length) + OSU_MAPS.length) % OSU_MAPS.length]!;
    return {
      status: preset.status,
      activities: [
        {
          type: ACTIVITY_PLAYING,
          name: "osu!",
          application_id: OSU_LAZER_APP_ID,
          ...(map.details ? { details: map.details } : {}),
          state: map.state,
          timestamps: { start: sessionStartMs },
          assets: {
            large_image: OSU_LOGO_LAZER_ASSET,
            large_text: "aikodayoo (rank #148,291)",
            small_image: map.modeAsset,
            small_text: map.modeText,
          },
        },
      ],
    };
  }

  const { type, name, applicationId, details, state, assets } = preset.activity;
  const resolvedAssets = assets
    ? {
        ...assets,
        ...(resolvedLargeImage ? { large_image: resolvedLargeImage } : {}),
      }
    : undefined;

  return {
    status: preset.status,
    activities: [
      {
        type,
        name,
        ...(applicationId ? { application_id: applicationId } : {}),
        ...(details ? { details } : {}),
        ...(state ? { state } : {}),
        ...(resolvedAssets ? { assets: resolvedAssets } : {}),
        timestamps: { start: sessionStartMs },
      },
    ],
  };
}

async function resolveExternalAsset(
  client: PresenceClientLike,
  applicationId: string | undefined,
  url: string | undefined,
  cache: Map<string, string>,
): Promise<string | undefined> {
  if (!applicationId || !url) return undefined;
  const cached = cache.get(url);
  if (cached !== undefined) return cached;
  if (!client.token || !client.api) return undefined;
  try {
    const res = await RichPresence.getExternal(client as never, applicationId, url);
    const ext = res?.[0]?.external_asset_path;
    if (!ext) return undefined;
    const formatted = ext.startsWith("mp:") ? ext : `mp:${ext}`;
    cache.set(url, formatted);
    return formatted;
  } catch (error) {
    log.debug(
      { url, error: errorMessage(error) },
      "could not resolve external RPC image, using fallback asset",
    );
    return undefined;
  }
}

export async function runAmbientPresenceLoop(options: AmbientPresenceLoopOptions): Promise<void> {
  const {
    client,
    isReady,
    config,
    rich,
    signal,
    now = () => Date.now(),
    random = Math.random,
    sleep = abortableSleep,
    onUpdate,
  } = options;
  if (!config.enabled) return;

  while (!signal.aborted && (!isReady() || client.user === null)) {
    await sleep(1_000, signal);
  }

  let prevIndex: number | null = null;
  let prevTrack: number | null = null;
  let prevOsu: number | null = null;
  const externalCache = new Map<string, string>();
  const minMins = Math.max(1, config.min_interval_mins);
  const maxMins = Math.max(minMins, config.max_interval_mins);

  while (!signal.aborted) {
    const sessionStartMs = now();
    const { index, preset } = pickAmbientPresence(sessionStartMs, prevIndex, random);
    prevIndex = index;

    const mins = minMins + random() * (maxMins - minMins);
    const sessionDurationMs = Math.round(mins * 60_000);
    const sessionEndMs = sessionStartMs + sessionDurationMs;

    if (rich && preset.kind === "spotify") {
      const serviceName = "Spotify";
      let remaining = sessionDurationMs;
      while (!signal.aborted && remaining > 0) {
        const ts = now();
        const trackIndex = pickDifferentIndex(MUSIC_TRACKS.length, prevTrack, random);
        prevTrack = trackIndex;
        const track = MUSIC_TRACKS[trackIndex]!;
        if (isReady() && client.user !== null) {
          try {
            syncPresenceUserId(client);
            const payload = formatPresencePayload(preset, {
              rich: true,
              nowMs: ts,
              sessionStartMs,
              trackIndex,
            });
            await Promise.resolve(client.user.setPresence(payload));
            onUpdate?.({
              status: preset.status,
              activityType: ACTIVITY_LISTENING,
              activityName: serviceName,
              details: track.title,
              state: track.artist,
              startedAt: ts,
            });
            log.info(
              {
                status: preset.status,
                activity: serviceName,
                details: track.title,
                state: track.artist,
                rich,
              },
              "updated ambient discord presence",
            );
          } catch (error) {
            log.warn(
              { error: errorMessage(error), activity: serviceName },
              "failed to update ambient discord presence",
            );
          }
        }
        const waitMs = Math.min(track.durationMs, remaining);
        await sleep(waitMs, signal);
        remaining = sessionEndMs - now();
      }
      continue;
    }

    if (rich && preset.kind === "osu") {
      let remaining = sessionDurationMs;
      while (!signal.aborted && remaining > 0) {
        const ts = now();
        const osuIndex = pickDifferentIndex(OSU_MAPS.length, prevOsu, random);
        prevOsu = osuIndex;
        const map = OSU_MAPS[osuIndex]!;
        if (isReady() && client.user !== null) {
          try {
            syncPresenceUserId(client);
            const payload = formatPresencePayload(preset, {
              rich: true,
              nowMs: ts,
              sessionStartMs,
              osuIndex,
            });
            await Promise.resolve(client.user.setPresence(payload));
            onUpdate?.({
              status: preset.status,
              activityType: ACTIVITY_PLAYING,
              activityName: "osu!",
              details: map.details ?? null,
              state: map.state,
              startedAt: sessionStartMs,
            });
            log.info(
              {
                status: preset.status,
                activity: "osu!",
                details: map.details ?? null,
                state: map.state,
                rich,
              },
              "updated ambient discord presence",
            );
          } catch (error) {
            log.warn(
              { error: errorMessage(error), activity: "osu!" },
              "failed to update ambient discord presence",
            );
          }
        }
        const mapStepMs = Math.round((2.5 + random() * 2.0) * 60_000);
        await sleep(Math.min(mapStepMs, remaining), signal);
        remaining = sessionEndMs - now();
      }
      continue;
    }

    if (isReady() && client.user !== null) {
      try {
        syncPresenceUserId(client);
        const resolvedLargeImage = rich
          ? await resolveExternalAsset(
              client,
              preset.activity?.applicationId,
              preset.activity?.externalLargeImageUrl,
              externalCache,
            )
          : undefined;
        const payload = formatPresencePayload(preset, {
          rich,
          nowMs: sessionStartMs,
          sessionStartMs,
          resolvedLargeImage,
        });
        await Promise.resolve(client.user.setPresence(payload));
        onUpdate?.({
          status: preset.status,
          activityType: preset.activity?.type ?? null,
          activityName: preset.activity?.name ?? null,
          details: rich ? (preset.activity?.details ?? null) : null,
          state: rich ? (preset.activity?.state ?? null) : null,
          startedAt: sessionStartMs,
          idleNote: preset.idleNote ?? null,
        });
        log.info(
          {
            status: preset.status,
            activity: preset.activity?.name ?? null,
            details: rich ? (preset.activity?.details ?? null) : null,
            state: rich ? (preset.activity?.state ?? null) : null,
            rich,
          },
          "updated ambient discord presence",
        );
      } catch (error) {
        log.warn(
          { error: errorMessage(error), activity: preset.activity?.name ?? null },
          "failed to update ambient discord presence",
        );
      }
    }

    await sleep(sessionDurationMs, signal);
  }
}
