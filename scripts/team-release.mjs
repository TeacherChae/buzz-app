#!/usr/bin/env node
// Team builds of this fork: their version, updater configuration and feed.
// They never use the upstream feeds, key or release tags.
import assert from "node:assert/strict";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TEAM_REPOSITORY = "TeacherChae/buzz-app";
const TAG = /^team-desktop-v((\d+)\.(\d+)\.(\d+)-team\.([1-9]\d*))$/;
const downloads = `https://github.com/${TEAM_REPOSITORY}/releases/download`;
/** Installed team builds read this; it is embedded at build time. */
export const TEAM_UPDATER_ENDPOINT = `${downloads}/team-desktop-latest/latest.json`;

function parts(tag) {
  const match = TAG.exec(tag ?? "");
  assert.ok(match, `Not a team tag (team-desktop-vX.Y.Z-team.N): ${tag}`);
  return match;
}

export function teamVersion(tag) {
  return parts(tag)[1];
}

/** The updater payload each platform downloads, by feed key. */
export function teamAssets(tag) {
  const version = teamVersion(tag);
  return {
    "darwin-aarch64": `Buzz_${version}_aarch64.app.tar.gz`,
    "windows-x86_64": `Buzz_${version}_x64-setup.exe`,
  };
}

/** Tauri config merged into the build. macOS is ad-hoc signed: no Apple ID. */
export function teamBuildConfig(tag, publicKey) {
  const pubkey = publicKey?.trim();
  assert.ok(
    pubkey && !/\s/.test(pubkey),
    "BUZZ_UPDATER_PUBLIC_KEY must be a single-line base64 key",
  );
  return {
    version: teamVersion(tag),
    bundle: { createUpdaterArtifacts: false, macOS: { signingIdentity: "-" } },
    plugins: { updater: { pubkey, endpoints: [TEAM_UPDATER_ENDPOINT] } },
  };
}

/**
 * The feed for a tag, from its signatures. Refuses a feed that would move
 * installed apps back to an older version than the one they already see.
 */
export function teamManifest(tag, signatures, current, now = new Date()) {
  const version = teamVersion(tag);
  const platforms = {};
  for (const [platform, asset] of Object.entries(teamAssets(tag))) {
    const signature = signatures[platform]?.trim();
    assert.ok(signature, `Missing updater signature for ${platform}`);
    platforms[platform] = { signature, url: `${downloads}/${tag}/${asset}` };
  }
  if (current) {
    const next = parts(tag).slice(2).map(Number);
    const shown = parts(`team-desktop-v${current.version}`)
      .slice(2)
      .map(Number);
    const order = next.map((n, i) => n - shown[i]).find((d) => d !== 0) ?? 0;
    assert.ok(
      order >= 0,
      `Refusing to move the update channel back from ${current.version} to ${version}`,
    );
  }
  return {
    version,
    notes: `Buzz team build ${version}`,
    pub_date: now.toISOString(),
    platforms,
  };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const [command, tag, ...rest] = process.argv.slice(2);
  try {
    if (command === "config") {
      const config = teamBuildConfig(tag, process.env.BUZZ_UPDATER_PUBLIC_KEY);
      writeFileSync(
        join(process.env.RUNNER_TEMP, "candidate.json"),
        JSON.stringify(config),
      );
      // build.rs registers the updater only when both are in the environment.
      appendFileSync(
        process.env.GITHUB_ENV,
        `VERSION=${config.version}\nBUZZ_UPDATER_ENDPOINT=${TEAM_UPDATER_ENDPOINT}\n`,
      );
    } else if (command === "manifest") {
      const [dir, out, currentPath] = rest;
      const signatures = Object.fromEntries(
        Object.entries(teamAssets(tag)).map(([platform, asset]) => [
          platform,
          readFileSync(join(dir, `${asset}.sig`), "utf8"),
        ]),
      );
      const current = currentPath
        ? JSON.parse(readFileSync(currentPath, "utf8"))
        : undefined;
      writeFileSync(
        out,
        `${JSON.stringify(teamManifest(tag, signatures, current), null, 2)}\n`,
      );
    } else {
      throw new Error(
        "Usage: team-release.mjs config <tag> | manifest <tag> <signed-dir> <out> [current]",
      );
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
