import { describe, expect, it } from "vitest";
import {
  ACTIVITY_LISTENING,
  ACTIVITY_PLAYING,
  AMBIENT_PRESENCE_CONTRIBUTOR,
  AMBIENT_PRESENCE_PRESETS,
  type AmbientPresenceSnapshot,
  ambientPresenceContributor,
} from "../src/ambient-presence.js";

describe("ambientPresenceContributor", () => {
  it("returns empty array when snapshot is null", async () => {
    const contributor = ambientPresenceContributor(() => null);
    expect(contributor.key).toBe(AMBIENT_PRESENCE_CONTRIBUTOR);
    const sections = await contributor.contribute({} as never);
    expect(sections).toEqual([]);
  });

  it("formats osu! playing snapshot with map details, state, and age", async () => {
    const start = 1_000_000;
    const snap: AmbientPresenceSnapshot = {
      status: "online",
      activityType: ACTIVITY_PLAYING,
      activityName: "osu!",
      details: "YOASOBI - Yoru ni Kakeru [Insane]",
      state: "Clicking circles",
      startedAt: start,
    };
    const contributor = ambientPresenceContributor(
      () => snap,
      () => start + 5 * 60_000,
    );
    const sections = await contributor.contribute({} as never);
    expect(sections).toHaveLength(1);
    expect(sections[0]!.body).toContain("Playing osu!");
    expect(sections[0]!.body).toContain("YOASOBI - Yoru ni Kakeru [Insane] — Clicking circles");
    expect(sections[0]!.body).toContain("started 5m ago");
    expect(sections[0]!.body).toContain("never deny it");
  });

  it("formats Spotify listening snapshot with track title and artist", async () => {
    const now = 2_000_000;
    const snap: AmbientPresenceSnapshot = {
      status: "idle",
      activityType: ACTIVITY_LISTENING,
      activityName: "Spotify",
      details: "Ditto",
      state: "NewJeans",
      startedAt: now,
    };
    const contributor = ambientPresenceContributor(
      () => snap,
      () => now,
    );
    const sections = await contributor.contribute({} as never);
    expect(sections).toHaveLength(1);
    expect(sections[0]!.body).toContain("Listening to Spotify (Ditto — NewJeans)");
  });

  it("formats idle snapshot cleanly", async () => {
    const snap: AmbientPresenceSnapshot = {
      status: "dnd",
      activityType: null,
      activityName: null,
      details: null,
      state: null,
      startedAt: 1_000_000,
    };
    const contributor = ambientPresenceContributor(() => snap);
    const sections = await contributor.contribute({} as never);
    expect(sections).toHaveLength(1);
    expect(sections[0]!.body).toContain("dnd, not playing any game or music right now");
  });

  it("has no Aseprite preset in AMBIENT_PRESENCE_PRESETS", () => {
    const names = AMBIENT_PRESENCE_PRESETS.map((p) => p.activity?.name).filter(Boolean);
    expect(names).not.toContain("Aseprite");
  });

  it("includes Spotify and non-gaming idle presets (chilling, eating, outside)", () => {
    const kinds = AMBIENT_PRESENCE_PRESETS.map((p) => p.kind);
    expect(kinds).toContain("spotify");
    const notes = AMBIENT_PRESENCE_PRESETS.map((p) => p.idleNote ?? "").join(" ");
    expect(notes).toContain("chilling");
    expect(notes).toContain("eating");
    expect(notes).toContain("outside");
  });

  it("formats idle snapshot with idleNote cleanly", async () => {
    const contributor = ambientPresenceContributor(() => ({
      status: "idle",
      activityType: null,
      activityName: null,
      details: null,
      state: null,
      startedAt: 1_000_000,
      idleNote: "went outside for a bit to get fresh air or food",
    }));
    const sections = await contributor.contribute({} as never);
    expect(sections).toHaveLength(1);
    expect(sections[0]!.body).toContain("currently went outside for a bit");
    expect(sections[0]!.body).toContain("not playing any game or music right now");
  });
});

describe("spotify rich presence", () => {
  it("sends the native Spotify card fields and the selfbot lib serializes them", async () => {
    const { formatPresencePayload, MUSIC_TRACKS } = await import("../src/ambient-presence.js");
    const { Client } = await import("@lng2004/discord.js-selfbot-v13");
    // Same path as production: ClientPresence builds a SpotifyRPC when userId matches the client user.
    const client = new Client();
    Object.defineProperty(client, "user", { value: { id: "42" } });
    const presence = (client as unknown as { presence: unknown }).presence as {
      userId: string;
      _patch(d: unknown): void;
      activities: Array<{ toJSON(): unknown }>;
    };
    presence.userId = "42";
    const preset = AMBIENT_PRESENCE_PRESETS.find((p) => p.kind === "spotify")!;
    const { activities } = formatPresencePayload(preset, {
      rich: true,
      nowMs: 1_000,
      trackIndex: 1,
    });
    const track = MUSIC_TRACKS[1]!;
    presence._patch({ status: "online", activities });
    const json = presence.activities[0]!.toJSON() as Record<string, unknown>;
    expect(json).toMatchObject({
      name: "Spotify",
      type: ACTIVITY_LISTENING,
      sync_id: track.spotify.trackId,
      party: { id: "spotify:42" },
      assets: { large_image: `spotify:${track.spotify.image}`, large_text: track.spotify.album },
      metadata: {
        album_id: track.spotify.albumId,
        artist_ids: [...track.spotify.artistIds],
        context_uri: `spotify:album:${track.spotify.albumId}`,
      },
      details: track.title,
      state: track.artist,
    });
    expect(json.flags).toBe(48);
    // Multi-artist tracks read like the real card: "Powfu; beabadoobee".
    const duo = MUSIC_TRACKS.findIndex((t) => t.spotify.artistIds.length === 2);
    const duoPayload = formatPresencePayload(preset, { rich: true, nowMs: 1_000, trackIndex: duo });
    expect(duoPayload.activities[0]!.state).toBe(MUSIC_TRACKS[duo]!.artist.replace(", ", "; "));
  });
});
