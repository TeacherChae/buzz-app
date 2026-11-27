import { expect, it } from "vitest";
import {
  TEAM_UPDATER_ENDPOINT,
  teamBuildConfig,
  teamManifest,
} from "./team-release.mjs";

const tag = "team-desktop-v1.0.8-team.2";
const signatures = { "darwin-aarch64": "mac-sig\n", "windows-x86_64": "win" };

it("builds team versions that update only from this fork's feed", () => {
  const config = teamBuildConfig(tag, " team-key\n");
  expect(config.version).toBe("1.0.8-team.2");
  expect(config.plugins.updater).toEqual({
    pubkey: "team-key",
    endpoints: [TEAM_UPDATER_ENDPOINT],
  });
  expect(TEAM_UPDATER_ENDPOINT).not.toContain("block/");
  expect(() => teamBuildConfig(tag, "")).toThrow(/BUZZ_UPDATER_PUBLIC_KEY/);
  // Upstream release tags never produce a team build.
  for (const other of [
    "v1.0.8",
    "team-desktop-v1.0.8",
    "team-desktop-v1.0.8-team.0",
  ]) {
    expect(() => teamBuildConfig(other, "team-key")).toThrow(/Not a team tag/);
  }
});

it("serves both platforms from the tag's release and never an older version", () => {
  const manifest = teamManifest(tag, signatures, { version: "1.0.8-team.2" });
  expect(manifest.version).toBe("1.0.8-team.2");
  expect(manifest.platforms).toEqual({
    "darwin-aarch64": {
      signature: "mac-sig",
      url: `https://github.com/TeacherChae/buzz-app/releases/download/${tag}/Buzz_1.0.8-team.2_aarch64.app.tar.gz`,
    },
    "windows-x86_64": {
      signature: "win",
      url: `https://github.com/TeacherChae/buzz-app/releases/download/${tag}/Buzz_1.0.8-team.2_x64-setup.exe`,
    },
  });
  expect(() => teamManifest(tag, { "windows-x86_64": "win" })).toThrow(
    /Missing updater signature for darwin-aarch64/,
  );
  for (const newer of ["1.0.8-team.10", "1.0.9-team.1", "1.1.0-team.1"]) {
    expect(() => teamManifest(tag, signatures, { version: newer })).toThrow(
      /Refusing to move the update channel back/,
    );
  }
  expect(
    teamManifest(tag, signatures, { version: "1.0.7-team.9" }).version,
  ).toBe("1.0.8-team.2");
});
