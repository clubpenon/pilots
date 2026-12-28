# Waypoints

`waypoints.gpx` is the **reference**. It is the only file edited by hand (e.g. with Viking). Every other file in this
folder is generated from it, so never edit those. Only the dated files `waypoints_<YYYY-MM-DD>.<ext>` are published on
the Downloads page; `waypoints.gpx` and this README are not.

## Regenerating

```
npm run waypoints            # needs gpsbabel installed
npm run waypoints -- --date 2026-12-13
```

- It runs **only when someone runs it**, never in `npm run build` or CI. The generated files are committed, and CI just
  publishes them.
- It replaces the previous dated set with a new one dated today (or `--date`), and updates the links and the "Current
  version" line in `src/content/docs/{en,es}/resources/downloads.md`.
- GPSBabel writes the GPX, KML and CUP; `scripts/generate-waypoints.mjs` writes the CompeGPS, `.wpt`, GEO (`.FS.wpt`)
  and UTM files, which GPSBabel cannot produce. The CUP style is `scripts/gpsbabel/cup.style`.
- The script refuses to run on bad data: duplicate names, commas, double quotes or line breaks in names or texts,
  characters outside Latin-1 in names and short texts.

## Nomenclature

Names follow Spanish (Mexico):

| Prefix | Meaning |
| --- | --- |
| A | **A**terrizaje: landing |
| D | **D**espegue: launch |
| E | **E**xterior: outside the usual area (E01…, short text "Ext1"…) |
| R | **R**estringida: restricted zone (R01…, short text "RA01"…) |
| B | **B**aliza: turnpoint / marker |

A35 and A36 are the Club's own additions; the rest comes from the MonarcaOpen 2026 set (including A97).

## Short and long text: `<cmt>` and `<desc>`

Each waypoint has a name (`A01`) and up to two texts. In the reference GPX:

- `<cmt>`: **short** text. In GPX it is what is sent to the GPS ("comment").
- `<desc>`: **long** description, for humans. If missing, `<cmt>` is used; if both are missing, the name.

| Format | Name | Short text (`cmt`) | Long text (`desc`) |
| --- | --- | --- | --- |
| `.gpx` | `name` | `cmt` | `desc` |
| `.cup` | `code` | `name` (the CUP's "long name") | `desc` |
| `.GoogleEarth.kml` | `name` | not included | `description` (the long text) |
| `.CompeGPS.wpt`, `.wpt`, `.FS.wpt`, `.utm` | name | the one text field | not included |

The KML is for people, so it gets the long text; the formats made for instruments get the short text.

Neither text (nor a name) may contain **commas or double quotes**: the CUP is comma-separated, and GPSBabel would
silently drop them there, leaving the formats out of step. The script refuses them with an error naming the waypoint, so
write with periods or dashes instead. Line breaks are refused too.

## CUP columns

`name,code,country,lat,lon,elev,style,rwdir,rwlen,freq,desc`

- `name`: long name (our short text); `code`: short name shown on the GPS (our waypoint name).
- `country`: unused. `style`: 1 = normal waypoint. `elev`: meters.
- `rwdir`, `rwlen`, `freq`: runway heading in degrees, runway length with unit, and radio frequency. They only apply to
  airfield/landing-field styles (2–5) and are always empty here.
- `desc`: free text (our long description).

## Numbering

Not documented anywhere; this is what the coordinates suggest (an analysis done in December 2026, **not confirmed**
by the people who made the set). Existing pilots and task setters know these names by heart, so **do not renumber**
existing waypoints; new ones should follow the scheme once it is understood.

- E01–E15 form a ring of about 60 km around the area, numbered in one direction (about 21 km apart). E05 and E11 are
  missing.
- B01–B18 trace a loop around the area, in route order (5–20 km between consecutive numbers), not by sector.
- A10–A16: the mountains to the east (2600–3560 m). A20–A21: the area near the town. A01–A04: a north–south line of
  landing fields. B50–B52: south-east; B60–B64: west; B90–B98: far-away points (up to ~120 km from A01).
- Gaps in the numbers are normal (points removed over the years).
- Same-position pairs, to be checked: A34/A03 and B93/B64 (see `TODO.md`).
- A35 and A36 (the Club's) were numbered after the last used A30s number to avoid conflicts with MonarcaOpen's set.
