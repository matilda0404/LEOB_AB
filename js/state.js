/*
 * Delat, föränderligt tillstånd för körningen. Samlat i ett objekt så att alla
 * moduler läser och skriver samma värden utan globala variabler.
 */
export const state = {
  /* Bilen på vägnätet */
  route: 'ring', // vägen bilen står på när man scrollar
  s: 0, // nuvarande sträcka längs vägen (px)
  targetS: 0, // sträckan scrollningen vill nå
  speed: 0, // fjäderns hastighet (px/bildruta)
  mode: 'scroll', // 'scroll' | 'drive' (automatisk körning) | 'anim' (parkering) | 'tele' (överbländning)
  heading: 0, // 0 = kör framåt, 1 = vänd (backar) – tonas mjukt
  headingTarget: 0,
  poseRoute: 'ring', // vägen/sträckan som bilen faktiskt ritas på (kan vara en båge under körning)
  poseS: 0,
  carPos: null, // senaste ritade pose {x, y, rot, ang, e}
  curStop: null, // aktuellt stopp (sida) eller null

  /* Kamera */
  compact: false, // mobil/platta (<900) – uppdateras varje bildruta
  zoom: null, // nuvarande zoom (glider mot målzoomen)
  cam: { x: 2240, y: 1460 },
  hLock: false, // låst vågrät kamera under pågående körning
  nextLock: false, // nästa körning ska ha låst kamera

  /* Fordon och parkering */
  driving: 'montage1', // fordonet man kör
  hitched: false, // släpet är kopplat
  parkAnim: false, // en parkeringsanimation pågår
  carInLot: false, // bilen står parkerad (förare går mellan fordon)
  trailerPose: null, // släpets utjämnade pose

  /* Kontoret (inzoomning) */
  officeOpen: false,
  officeBusy: false, // inzoomning pågår – scroll ignoreras
  officeReturn: false, // på väg tillbaka till vägen efter "Tillbaka"
  officeAuto: false, // kör automatiskt fram till kontoret
  officeCam: false,
  officeToken: 0, // räknare som avbryter gamla väntelopar
  officeY: null, // kontorsbyggnadens y (sätts av layoutPeople på desktop)
  officeCardKey: null, // senaste kortbredd då personkortens höjd utjämnades

  worldDrawn: false, // världen har ritats första gången
};

/** Kontorets y-koordinat med standardvärde. */
export const officeY = () => state.officeY || 1080;
