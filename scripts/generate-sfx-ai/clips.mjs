export const CATEGORY_FOLDER_MAP = {
  scream: 'aksi/teriakan',
  groan: 'aksi/mengeluh',
  rage: 'aksi/marah',
  yelp: 'aksi/kaget',
  cheer: 'aksi/sorak',
  blast: 'aksi/reaksi_ledakan',
};

/**
 * Clean, monetization-safe, ultra-expressive dramatic human vocalizations
 * generated via Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) as real WAV files.
 * Played via Web Audio AudioBufferSourceNode so 100% are captured in Shorts/YT recordings!
 */
export const VOCAL_CLIPS = [
  // SCREAM (KO / flying / explosion panic)
  {
    id: 'scream_01',
    category: 'scream',
    voice: 'Fenrir',
    lang: 'en-US',
    text: '<gasp> AAAAAAGGGHHH! NOOOOO!',
    style: 'Panicked dramatic action movie scream as a car explodes nearby, intense and punchy, very short burst',
  },
  {
    id: 'scream_02',
    category: 'scream',
    voice: 'Puck',
    lang: 'en-US',
    text: 'WHOAAAA! AAAAAAHHH!',
    style: 'Frantic cartoon action yelp turning into a falling scream, loud and energetic, short',
  },
  {
    id: 'scream_03',
    category: 'scream',
    voice: 'Kore',
    lang: 'en-US',
    text: '<gasp> AAAAAAHH! OH NO!',
    style: 'Startled high-energy scream reacting to a sudden massive blast, short and vivid',
  },
  {
    id: 'scream_04',
    category: 'scream',
    voice: 'Charon',
    lang: 'id-ID',
    text: 'AAAAAHHH! TOLOOOONG!',
    style: 'Teriakan panik dramatis film aksi saat ledakan besar, sangat ekspresif, pendek',
  },

  // GROAN (complaining / knocked out / heavy damage)
  {
    id: 'groan_01',
    category: 'groan',
    voice: 'Fenrir',
    lang: 'en-US',
    text: '<groan> UUUUGGGHHH... no way!',
    style: 'Heavy exhausted groan of pain and frustration after getting slammed hard, dramatic, short',
  },
  {
    id: 'groan_02',
    category: 'groan',
    voice: 'Charon',
    lang: 'id-ID',
    text: '<groan> ADUUUHH... sakit banget!',
    style: 'Erangan mengeluh kesakitan setelah tertabrak keras, sangat realistis dan ekspresif, pendek',
  },
  {
    id: 'groan_03',
    category: 'groan',
    voice: 'Puck',
    lang: 'en-US',
    text: '<groan> OOOOHHH... seriously?!',
    style: 'Comedic frustrated groan complaining after getting hit in a wild battle, punchy and short',
  },

  // RAGE (boss roar / angry counterattack / heavy fire)
  {
    id: 'rage_01',
    category: 'rage',
    voice: 'Fenrir',
    lang: 'en-US',
    text: '<grunt> GRRRAAAAAHHH! TAKE THAT!',
    style: 'Fierce booming action villain battle shout, aggressive and thunderous, short',
  },
  {
    id: 'rage_02',
    category: 'rage',
    voice: 'Charon',
    lang: 'id-ID',
    text: '<grunt> HAAAAAHH! AWAS KAU!',
    style: 'Teriakan marah menggelegar bos monster saat menyerang, garang dan bertenaga, pendek',
  },
  {
    id: 'rage_03',
    category: 'rage',
    voice: 'Fenrir',
    lang: 'en-US',
    text: 'RAAAAAGGGHHH!',
    style: 'Raw guttural monster battle roar, powerful and intimidating, short burst',
  },

  // YELP (sudden hit / crash / close call)
  {
    id: 'yelp_01',
    category: 'yelp',
    voice: 'Puck',
    lang: 'en-US',
    text: '<gasp> WHOA! OUCH!',
    style: 'Sharp sudden impact reaction yelp when struck or bumping hard, fast and loud',
  },
  {
    id: 'yelp_02',
    category: 'yelp',
    voice: 'Zephyr',
    lang: 'id-ID',
    text: '<gasp> WADUH! KAGET!',
    style: 'Teriakan kaget spontan dan lucu saat hampir meledak, cepat dan keras',
  },
  {
    id: 'yelp_03',
    category: 'yelp',
    voice: 'Kore',
    lang: 'en-US',
    text: '<gasp> YIKES! WATCH OUT!',
    style: 'Urgent energetic dodge reaction shout, crisp and expressive, very short',
  },

  // CHEER (KO scored / victory / air drop / word complete)
  {
    id: 'cheer_01',
    category: 'cheer',
    voice: 'Puck',
    lang: 'en-US',
    text: 'WOO-HOO! YESSSS!',
    style: 'Hyped gaming streamer victory shout after scoring an epic explosion knockout, energetic and loud',
  },
  {
    id: 'cheer_02',
    category: 'cheer',
    voice: 'Zephyr',
    lang: 'id-ID',
    text: 'MANTAAAP! BOOM!',
    style: 'Sorakan penuh semangat dan bangga saat berhasil menghancurkan lawan, keras dan ceria',
  },
  {
    id: 'cheer_03',
    category: 'cheer',
    voice: 'Kore',
    lang: 'en-US',
    text: 'OH YEAH! <laugh> GOTCHA!',
    style: 'Excited playful triumph cheer after a cool hit, bright and punchy, short',
  },

  // EXPLOSION REACTION (specifically triggered right as big blasts go off!)
  {
    id: 'blast_react_01',
    category: 'blast',
    voice: 'Fenrir',
    lang: 'en-US',
    text: 'BOOOM! WHOAAAA!',
    style: 'Hyped booming action announcer shout during a massive fiery explosion, huge energy, short',
  },
  {
    id: 'blast_react_02',
    category: 'blast',
    voice: 'Charon',
    lang: 'id-ID',
    text: 'DUAAARR! GILA!',
    style: 'Teriakan heboh penuh adrenalin tepat saat ledakan dahsyat terjadi, keras dan dramatis, pendek',
  },
];
