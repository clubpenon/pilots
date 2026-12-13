# GPSBabel style files

`cup.style` is GPSBabel's own style file for the SeeYou `.cup` format, copied unmodified from
<https://github.com/GPSBabel/gpsbabel/blob/6b0822b81ac054c1b7792e8adbcb955d93baa662/style/cup.style>
(commit `6b0822b`, 2026-11-30). GPSBabel is licensed under the GNU GPL, version 2.

Distribution packages (e.g. Fedora's `gpsbabel`) ship the binary without the style files, so the one we need is kept here.
`scripts/generate-waypoints.mjs` passes it to GPSBabel as `-o xcsv,style=scripts/gpsbabel/cup.style`.
