# TODO

## Landing zones: move off Google My Maps

Current source: the landing zones map on Google My Maps.

- [ ] Don't rely on Google Maps, especially a map hosted under a personal account. Everything must come from the repo.
  - [ ] Export the landing zones from the My Maps map (KML/KMZ) and commit them to the repo as data (e.g. GeoJSON).
  - [ ] Render them on the site from that repo data (no embedded Google map).
- [ ] Find the PDF with the per-LZ descriptions written with Nathan, and add it to the repo (or port its content to the LZ data/pages).
  - [ ] State clearly that these LZs are mostly meant for **hang gliding**, which requires bigger fields with little slope.

## Emergencies

- [ ] Publish the contact email for InReach/SPOT devices (sos@clubpenon.org) in the emergency pages (EN/ES).
  - [ ] Configure sos@clubpenon.org to forward automatically to Damian, Pana, me, and other pilots.
  - [ ] Ideally, also alert on WhatsApp when a message arrives.
- [ ] Rule about landing or leaving the area when Helicopter arrives.
- [ ] Page with a list of landings for the helicopter.
- [ ] Agregar a responsiva o registro que SAR no es el Club que lo hace, ni es su responsabilidad.
- [ ] Agregar a responsiva o registro que los rescatistas cobran lo que quieren y no es pedo del club.
- [X] Obligación de inscribir su frecuencia en el pizarrón y volar, o con su frecuencia, o con la de emergencia.
- [X] Subir precios de meme.

## Waypoints and downloads

- [ ] Resolve the apparent duplicates in `waypoints.gpx`: A34 sits at the same spot as A03 (19.2541, -100.0238), and B93 at the same spot as B64 (19.3141, -100.1862). Check with the MonarcaOpen people whether they are intentional (e.g. kept for existing tasks) before removing or moving either.
- [ ] Understand the original numbering scheme (see "Numbering" in `resources/downloads/waypoints/README.md`), so new waypoints follow it. Ask MonarcaOpen / long-time pilots.
- [ ] Write the real short (`cmt`) and long (`desc`) texts for all waypoints; today both equal the name.
- [ ] Add a landing at Corral de Piedras (spelling to confirm) to `waypoints.gpx`, then regenerate (`npm run waypoints`).
  - [ ] The XC guides have no Peñón–Monarca guide: add one (or extend a guide) explaining how to fly to and land at Corral de Piedras. Mirror it in ES.
- [ ] In the airspace page, don't link directly to the airspace file: link to the download page with an anchor on airspace, and also mention that waypoints are available.

## Membership and passes

- [ ] Con cada compra, mandar correo con las reglas junto con el QR del pase.

## Site content

- [ ] Site info: joke tip, El Peñón is also called *El Peñón del Diablo*, so don't get too close (write EN/ES variants).
- [ ] Check across the entire documentation:
  - [ ] The tone and writing style are the same everywhere. We've been talking to the pilot directly a lot ("you"), so be consistent.
  - [ ] Spelling is consistent (e.g. don't mix licence and license).

## Project housekeeping

- [ ] Move WEBSITE-IDEAS to where it belongs (new website planning).

## Cleanup (after the above is done)

- [ ] Delete the personal Google Drive paragliding folder.
  - Only once the map data and the PDF are safely in the repo.

## Done: rules and membership content

- [X] Rules: explain the tandem rules in more detail.
  - [X] Commercial tandems vs. "cortesías" (flying friends and family for free).
  - [X] Costs and membership options for tandem pilots.
  - [X] Committee approval.
- [X] Add a page explaining the different memberships and their costs, plus the entrance passes and how they work.
- [X] Explain the agreement with the Club de Vuelo y Vela de Valle de Bravo in more detail.
- [X] Other rules: explain the "cortesías" (free Annual Pass) we give to:
  - people with disabilities (minusválidos);
  - minors (menores de edad);
  - natives of El Peñón (nativos del Peñón);
  - services rendered to the Club (por servicios rendidos).
