# GPSBabel style files

`cup.style` is GPSBabel's own style file for the SeeYou `.cup` format, copied from
<https://github.com/GPSBabel/gpsbabel/blob/6b0822b81ac054c1b7792e8adbcb955d93baa662/style/cup.style>
(commit `6b0822b`, 2026-11-30) and **modified in two places**. GPSBabel is licensed under the GNU GPL, version 2.

Modifications (the upstream style writes the short name into the CUP *Name* column, which the CUP spec defines as the long name):

- column 1 (`name`) is `DESCRIPTION` (GPX `<cmt>`) instead of `SHORTNAME`;
- the last column (`desc`) is `NOTES` (GPX `<desc>`) instead of `DESCRIPTION`.

Distribution packages (e.g. Fedora's `gpsbabel`) ship the binary without the style files, so the one we need is kept here.
`scripts/generate-waypoints.mjs` passes it to GPSBabel as `-o xcsv,style=scripts/gpsbabel/cup.style`.
