// AUTHORED-BY Claude Opus 5.6
/**
 * Alex's two photos of the damage. The demo has no camera, so each "photo" is an illustration
 * (SVG, a few kilobytes) stored in the pod as `image/svg+xml`, exactly as a JPEG would be: a
 * resource the pod serves, protects and refuses like any other. One is the wide view of the car's
 * rear, the other a close-up of the left corner with a measuring card. Each carries the time it
 * was "taken" and says that it is an illustration.
 */
import { PHOTOS } from "./facts.js";

export const PHOTO_TYPE = "image/svg+xml";

const SANS = "font-family='ui-sans-serif,system-ui,sans-serif'";

/** Paints both drawings share. */
const PAINT =
  "<linearGradient id='b' x2='0' y2='1'><stop stop-color='#5b8cc4'/><stop offset='.45' stop-color='#2f5f9b'/><stop offset='1' stop-color='#1c3f6d'/></linearGradient>" +
  "<linearGradient id='c' x2='0' y2='1'><stop stop-color='#3f71ae'/><stop offset='.3' stop-color='#2a578f'/><stop offset='1' stop-color='#16345b'/></linearGradient>" +
  "<linearGradient id='r' x2='1' y2='1'><stop stop-color='#ef5148'/><stop offset='.5' stop-color='#b5161b'/><stop offset='1' stop-color='#6d0a10'/></linearGradient>" +
  "<linearGradient id='f' x2='0' y2='1'><stop stop-color='#8d8f90'/><stop offset='1' stop-color='#5f6163'/></linearGradient>";

const photo = (title: string, defs: string, body: string, stamp: string) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 480 320' role='img' aria-label='${title}'><title>${title}</title><defs>${PAINT}${defs}</defs>${body}<rect y='294' width='480' height='26' fill='#0b0f14' opacity='.72'/><text x='12' y='312' ${SANS} font-size='13' font-weight='600' fill='#fff'>${stamp}</text><text x='468' y='312' ${SANS} font-size='12' text-anchor='end' fill='#d8dde3'>Illustration, not a real photo</text></svg>`;

/** The rear of a parked blue hatchback: the left corner pushed in, the bumper split, the lamp broken. */
const wideView = (stamp: string) =>
  photo(
    PHOTOS[0].caption,
    "<linearGradient id='w' x2='1' y2='1'><stop stop-color='#1a2632'/><stop offset='.5' stop-color='#4d6478'/><stop offset='.56' stop-color='#28394a'/><stop offset='1' stop-color='#111a23'/></linearGradient>" +
      "<radialGradient id='s'><stop stop-color='#000' stop-opacity='.65'/><stop offset='1' stop-color='#000' stop-opacity='0'/></radialGradient>" +
      "<radialGradient id='d'><stop stop-color='#081a30' stop-opacity='.85'/><stop offset='1' stop-color='#081a30' stop-opacity='0'/></radialGradient>",
    // The car park: wall, floor, bay lines, a column.
    "<rect width='480' height='190' fill='#b9b6ae'/><path d='M0 62h480M0 124h480' stroke='#a29f97' stroke-width='2'/><rect x='398' width='46' height='200' fill='#cfccc3'/><rect x='398' y='92' width='46' height='46' fill='#d9a91c'/><rect x='434' width='10' height='200' fill='#000' opacity='.12'/>" +
      "<rect y='188' width='480' height='132' fill='url(#f)'/><path d='M30 188 L-30 320h22L48 188z M432 188l60 132h22L450 188z' fill='#e9e6da' opacity='.85'/>" +
      "<ellipse cx='240' cy='274' rx='190' ry='22' fill='url(#s)'/>" +
      // Tyres.
      "<path d='M100 214h44v54q0 8-8 8h-28q-8 0-8-8z M336 214h44v54q0 8-8 8h-28q-8 0-8-8z' fill='#17181a'/>" +
      // Body shell, pushed in at the lower left.
      "<path d='M150 34 Q240 22 330 34 Q344 37 350 50 L374 112 Q392 122 394 146 L396 216 Q396 232 382 234 L104 234 Q98 233 101 224 L98 206 L103 190 L92 176 L86 146 Q88 122 106 112 L130 50 Q136 37 150 34z' fill='url(#b)'/>" +
      // Roof spoiler, high brake light, glass, wiper.
      "<path d='M150 34Q240 22 330 34L338 48Q240 38 142 48z' fill='#24507f'/><rect x='214' y='38' width='52' height='5' rx='2' fill='#7d1216'/>" +
      "<path d='M150 54Q240 44 330 54L350 104Q240 112 130 104z' fill='url(#w)' stroke='#0d151d' stroke-width='3'/><path d='M168 60l46-5-34 46-36-1z' fill='#fff' opacity='.13'/><path d='M240 104l62-14' stroke='#0b0f13' stroke-width='4' stroke-linecap='round'/>" +
      // Tailgate seam, badge, handle, plate.
      "<path d='M134 112Q240 120 346 112L352 196Q240 204 136 197z' fill='#3569a7' stroke='#173a63' stroke-width='2'/><path d='M136 146Q240 154 350 145' stroke='#7ba6d6' stroke-width='2' fill='none' opacity='.7'/>" +
      "<circle cx='240' cy='132' r='8' fill='#d7dde3' stroke='#7e8993' stroke-width='2'/><rect x='190' y='160' width='100' height='28' rx='3' fill='#f4f3ec' stroke='#2a2f35' stroke-width='2'/>" +
      `<text x='240' y='180' ${SANS} font-size='17' font-weight='700' text-anchor='middle' fill='#1b3a63'>DEMO 208</text>` +
      // Right lamp, whole.
      "<path d='M352 118l22 2q14 8 15 28l-1 26-32 2z' fill='url(#r)' stroke='#4c070b' stroke-width='2'/><path d='M356 146l32-1v12l-32 1z' fill='#f3e9e4' opacity='.9'/><path d='M358 124l14 1' stroke='#fff' stroke-width='3' opacity='.55' stroke-linecap='round'/>" +
      // Left lamp, broken: dark housing, bulb, lens remnants.
      "<path d='M128 118l-22 2q-14 8-15 28l1 26 32 2z' fill='#16181b' stroke='#4c070b' stroke-width='2'/><circle cx='110' cy='150' r='6' fill='#e8dfc4'/><circle cx='110' cy='150' r='10' fill='none' stroke='#8a8f94' stroke-width='2'/><path d='M128 118l-22 2q-7 4-11 12l12-4 5 8 7-7 8 6z M124 176l-32-2-1-12 9 5 7-6 6 9 12-8z' fill='url(#r)'/>" +
      // Bumper: whole on the right, dropped and torn on the left.
      "<path d='M136 200Q240 210 396 196L398 236Q398 254 380 255L150 257L146 246L134 250L128 238L139 226z' fill='url(#c)' stroke='#0f2744' stroke-width='2'/>" +
      "<path d='M134 204L139 226L128 238L134 250L112 262Q92 262 88 246L84 214Q104 208 134 204z' fill='url(#c)' stroke='#0f2744' stroke-width='2' transform='rotate(-7 110 234)'/>" +
      "<path d='M134 203l6 23-12 12 6 13' fill='none' stroke='#05090e' stroke-width='6' stroke-linejoin='round'/><path d='M140 226l22 5 13-4M128 238l-18-3' fill='none' stroke='#0a1a2e' stroke-width='2'/>" +
      "<path d='M168 236Q260 244 372 232L370 250L172 252z' fill='#1b1f24'/><rect x='346' y='214' width='34' height='8' rx='3' fill='#b8232a'/><path d='M176 206Q280 212 384 201' stroke='#86aeda' stroke-width='2' fill='none' opacity='.6'/>" +
      // The dent in the quarter panel, scuffs, and pieces on the floor.
      "<ellipse cx='106' cy='192' rx='24' ry='15' fill='url(#d)'/><path d='M90 186q14 10 34 6M94 200q10 2 26-2' stroke='#9dbfe2' stroke-width='1.6' fill='none' opacity='.75'/><path d='M94 222l26-6M92 230l30-8M98 238l20-5' stroke='#ece8dd' stroke-width='2' opacity='.75' stroke-linecap='round'/>" +
      "<path d='M92 284l9-5 4 7zM118 280l7 2-5 6zM74 278l6-4 3 6zM136 288l8-2-3 6z' fill='#c3232a'/><path d='M104 290l6-3 2 5z' fill='#f1ece6'/>" +
      // Alex circled the damage.
      "<ellipse cx='108' cy='196' rx='50' ry='72' fill='none' stroke='#ffd23c' stroke-width='4' stroke-dasharray='10 7'/>" +
      `<path d='M150 24h-126v26h126z' fill='#ffd23c' transform='translate(-10 -8)'/><text x='22' y='35' ${SANS} font-size='14' font-weight='700' fill='#1b1b1b'>Rear left corner</text><path d='M80 42l14 78' stroke='#ffd23c' stroke-width='3'/>`,
    stamp,
  );

/** Close up on the left corner: the broken lamp, the split bumper, the dent, and a scale card. */
const closeUp = (stamp: string) => {
  const ticks = Array.from({ length: 11 }, (_, cm) => {
    const x = 262 + cm * 17;
    return `M${x} 246v${cm % 5 === 0 ? 14 : 8}`;
  }).join("");
  return photo(
    PHOTOS[1].caption,
    "<radialGradient id='d'><stop stop-color='#06172b' stop-opacity='.8'/><stop offset='.7' stop-color='#0d2947' stop-opacity='.35'/><stop offset='1' stop-color='#0d2947' stop-opacity='0'/></radialGradient>" +
      "<radialGradient id='l'><stop stop-color='#fff8dc'/><stop offset='.5' stop-color='#cfc7a8'/><stop offset='1' stop-color='#77756a'/></radialGradient>",
    "<rect width='480' height='320' fill='url(#b)'/>" +
      // Light across the panel, the tailgate seam, the wheel-arch side of the corner.
      "<path d='M0 0h150Q104 90 116 206H0z' fill='#16365e' opacity='.45'/><path d='M352 0Q344 120 356 214' fill='none' stroke='#0d2440' stroke-width='6'/><path d='M358 0Q350 120 362 214' fill='none' stroke='#8db4de' stroke-width='2' opacity='.7'/><path d='M362 78Q420 84 480 80' stroke='#8db4de' stroke-width='3' fill='none' opacity='.5'/>" +
      // Lamp: housing, reflector, bulbs, then what is left of the lens.
      "<path d='M156 34Q238 22 322 34Q334 100 328 172Q248 186 172 174Q142 104 156 34z' fill='#0f1114' stroke='#071525' stroke-width='6'/>" +
      "<path d='M170 48Q240 38 310 48L314 104Q240 112 168 106z' fill='#3d4247'/><path d='M170 114Q240 120 314 112L312 160Q246 170 182 162z' fill='#2b2f33'/>" +
      "<circle cx='216' cy='78' r='24' fill='#7f858a'/><circle cx='216' cy='78' r='13' fill='url(#l)'/><circle cx='278' cy='138' r='20' fill='#757b80'/><circle cx='278' cy='138' r='10' fill='url(#l)'/>" +
      "<path d='M156 34Q238 22 322 34L330 92L300 84L306 60L272 70L262 44L236 58L214 40L196 60L178 52L166 78L150 74z' fill='url(#r)' stroke='#ffb3a9' stroke-width='1.5'/>" +
      "<path d='M172 174Q146 128 150 98L170 112L164 130L190 134L188 152L214 146L222 166L240 156L252 178Q210 180 172 174z' fill='url(#r)' stroke='#ffb3a9' stroke-width='1.5'/>" +
      "<path d='M330 118L312 126L318 146L296 160L300 176L328 172z' fill='#f3e9e4' stroke='#fff' stroke-width='1.5' opacity='.92'/><path d='M176 44l50-7M262 40l40 2' stroke='#fff' stroke-width='4' opacity='.55' stroke-linecap='round'/>" +
      // Dent in the quarter panel, creases catching the light.
      "<ellipse cx='88' cy='150' rx='70' ry='52' fill='url(#d)'/><path d='M34 128Q86 162 146 146M44 172Q88 184 140 166M62 104Q84 122 118 122' stroke='#b7d1ec' stroke-width='2.5' fill='none' opacity='.75'/><path d='M96 150l18 22 6 24' stroke='#0a1f38' stroke-width='3' fill='none'/><path d='M100 152l10 12' stroke='#d9dde0' stroke-width='4'/>" +
      // The bumper cover: split, with the gap showing the foam behind it.
      "<path d='M0 210Q120 196 206 206L196 232L216 246L204 268L222 294H0z' fill='url(#c)'/><path d='M214 206Q340 212 480 202V294H240L224 268L236 246L212 230z' fill='url(#c)'/><path d='M206 206L196 232L216 246L204 268L222 294H240L224 268L236 246L212 230L214 206z' fill='#0a0d10'/><path d='M214 216l-6 14M226 248l-10 16' stroke='#cdbf9b' stroke-width='5'/>" +
      "<path d='M0 210Q120 196 206 206M214 206Q340 212 480 202' stroke='#04101f' stroke-width='7' fill='none'/><path d='M0 216Q120 202 204 212M216 212Q340 218 480 208' stroke='#8db4de' stroke-width='2' fill='none' opacity='.7'/>" +
      "<path d='M196 232l-44 10-22-8M204 268l-30 2' stroke='#071525' stroke-width='3' fill='none'/><path d='M30 236l104-12M22 250l122-10M46 264l92-10M60 276l64-6' stroke='#eae6da' stroke-width='3' opacity='.65' stroke-linecap='round'/>" +
      // The measuring card.
      `<g transform='rotate(-2 350 256)'><rect x='252' y='232' width='196' height='46' rx='4' fill='#fbfaf4' stroke='#22262b' stroke-width='2'/><rect x='252' y='232' width='196' height='12' fill='#ffd23c'/><path d='${ticks}' stroke='#22262b' stroke-width='2'/><text x='262' y='273' ${SANS} font-size='11' text-anchor='middle'>0</text><text x='347' y='273' ${SANS} font-size='11' text-anchor='middle'>5</text><text x='428' y='273' ${SANS} font-size='11' text-anchor='middle'>10 cm</text></g>` +
      // Alex's notes on the photo.
      `<g ${SANS} font-size='14' font-weight='700' fill='#1b1b1b'><path d='M336 14h132v24H336z M12 66h72v24H12z M20 182h108v0z' fill='#ffd23c'/><text x='344' y='31'>Lamp lens broken</text><text x='22' y='83'>Dent</text></g><path d='M336 30l-34 34M58 90l18 36' stroke='#ffd23c' stroke-width='3'/>`,
    stamp,
  );
};

/** Each photo's file name, caption and drawing, stamped with when it was taken. */
export interface PhotoFile {
  readonly file: string;
  readonly caption: string;
  readonly svg: string;
}

/** The two photos. `date` ("Dec 2, 2026") goes on the stamp when the demo's date is known. */
export function photoFiles(date?: string): PhotoFile[] {
  const stamp = (time: string) => (date === undefined ? time : `${date} · ${time}`);
  return [
    { ...PHOTOS[0], svg: wideView(stamp(PHOTOS[0].taken)) },
    { ...PHOTOS[1], svg: closeUp(stamp(PHOTOS[1].taken)) },
  ];
}
