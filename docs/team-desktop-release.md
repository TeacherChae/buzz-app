# Team desktop builds

This fork ships its own desktop builds from `team/custom-desktop`. They update
from this fork's feed and are signed with the team's updater key, never from
the upstream feeds.

## Release

1. Commit to `team/custom-desktop` and push it.
2. Push a new tag `team-desktop-vX.Y.Z-team.N` on that commit. Never move a
   tag; a fix gets the next `N`.
3. When both builds finish, approve `team-desktop-release` on the run page.
   The run then signs the payloads, publishes the tag's release and moves
   `team-desktop-latest/latest.json`.

Installed team builds see the new version only after step 3. A version lower
than the one already in the feed is refused.

## One-time repository setup

- Repository secret `BUZZ_UPDATER_PUBLIC_KEY`: the updater public key
  (single-line base64). Builds embed it.
- Environment `team-desktop-release` with a required reviewer and the
  deployment tag rule `team-desktop-v*`, holding the secrets
  `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.

Without a required reviewer the run stops before signing.

## Limits

- macOS builds are Apple Silicon only and ad-hoc signed, not notarized: the
  first launch needs right-click, then Open.
- Windows installers are not code signed, so SmartScreen warns.
- Changing the updater key strands every installed build. Keep the key.
