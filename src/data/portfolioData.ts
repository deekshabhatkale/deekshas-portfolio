export type InteractiveType =
  | 'journal'
  | 'book'
  | 'laptop'
  | 'r36s'
  | 'destination'
  | 'tv'
  | 'window'
  | 'sims';

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  mood: string;
  excerpt: string;
  body: string;
}

export interface BookPage {
  heading: string;
  body: string;
}

export interface BookItem {
  id: string;
  shelf: 0 | 1 | 2;
  title: string;
  spineLabel: string;
  coverSubtitle: string;
  author: string;
  spineColor: string;
  foilColor: string;
  category: string;
  year: string;
  readTime: string;
  pages: BookPage[];
}

export interface ProjectItem {
  id: string;
  name: string;
  shortName: string;
  category: string;
  year: string;
  stack: string;
  demoUrl: string;
  summary: string;
  highlights: string[];
  simType: 'sims' | 'cyberdeck' | 'aibuddy' | 'nfcring';
}

export interface GameCartridge {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  year: string;
  status: string;
  itchUrl: string;
  shellHex: string;
  accentHex: string;
  darkHex: string;
  engine: 'pet' | 'farm' | 'coin' | 'cook' | 'jet';
}

export interface SimsBuild {
  id: string;
  name: string;
  world: string;
  lotSize: string;
  value: string;
  galleryId: string;
  style: 'cottage' | 'modern' | 'loft' | 'coastal' | 'greenhouse';
  palette: [string, string, string, string];
  packs: string;
  story: string;
  notes: string[];
}

export interface PhotoSlide {
  caption: string;
  location: string;
  exif: string;
  sceneVariant: number;
  palette: [string, string, string, string];
  url?: string;
}

export interface DestinationAlbum {
  id: string;
  name: string;
  shortName: string;
  region: string;
  year: string;
  subtitle: string;
  themeColor: string;
  artStyle:
    | 'goa'
    | 'maharashtra'
    | 'vietnam'
    | 'pondicherry'
    | 'kodaikanal'
    | 'wayanad'
    | 'mysore'
    | 'bangalore'
    | 'honnavar';
  photos: PhotoSlide[];
}

export interface RoomStation {
  id: string;
  label: string;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  description: string;
}

export const ROOM_STATIONS: RoomStation[] = [
  { id: 'overview', label: 'Entrance', x: 0.4, z: 5.5, yaw: 0.14, pitch: -0.06, description: 'Full dusk view' },
];

export const PORTFOLIO_CONFIG = {
  studioName: "Dee's Corner",
  journalHtmlFile: 'journal.html',
  tvYoutubeVideoId: 'M7lc1UVf-VE',
  tvIntroTitle: 'Studio Walkthrough & Creative Story',
  tvIntroSubtitle: 'Hardware builds, essays, field photography, and small games made after sunset.',

  journalEntries: [
    {
      id: 'j-1',
      date: '14 Oct 2026',
      title: 'Why I Build Rooms Instead of Resumes',
      mood: 'Golden Hour · Quiet Focus',
      excerpt: 'A list of bullet points tells someone what I shipped. A desk tells them what I notice when the light hits the wall.',
      body: 'Most portfolios flatten everything into identical rectangles: a thumbnail, a verb, a stack tag. Lately I have wanted something slower—closer to pausing beside a friend’s desk at six in the evening when the sun slips low and every shelf carries a trace of what they were obsessing over that season.\n\nEverything in Dee’s Corner started as a late-night side quest: a wearable hairclip showing mood bars, a pocket cyberdeck on a breadboard, stories written during monsoon power cuts, Sims builds finished at 2 AM, and frames pulled from nine trips across India and Vietnam.',
    },
    {
      id: 'j-2',
      date: '02 Oct 2026',
      title: 'Notes From the Soldering Desk',
      mood: 'Late Evening · Hardware',
      excerpt: 'Debugging deep-sleep current draws feels remarkably similar to figuring out where your attention leaks during a week.',
      body: 'I spent three evenings chasing a mysterious 4mA phantom drain on the ESP32 prototype before discovering a single floating pull-up resistor quietly burning power in the dark.\n\nCreative work has its own floating resistors—tabs left open, half-answered messages, obligations carried without questioning why. Switching to one quiet dusk hour changed how fast I finish prototypes.',
    },
    {
      id: 'j-3',
      date: '19 Sep 2026',
      title: 'Light Between Monsoons',
      mood: 'Travel Log · Photography',
      excerpt: 'The best twenty minutes of any day arrive right after the rain clears and before the streetlights wake up.',
      body: 'Looking back through the folders from Honnavar, Wayanad, and Hoi An, almost every favorite frame happened without planning—just stopping on a damp boardwalk because the water turned amber for ninety seconds.\n\nI want my software, builds, and small games to feel like that window of light: calm, tactile, slightly imperfect, and warm to linger inside.',
    },
  ] as JournalEntry[],

  books: [
    {
      id: 'book-illuminae',
      shelf: 0,
      title: 'Illuminae Files Series and Why One Should Read',
      spineLabel: 'Illuminae Files',
      coverSubtitle: 'Dossiers, rogue AI & zero-gravity tension',
      author: 'Dee’s Reading Notes',
      spineColor: '#6e3230',
      foilColor: '#e8c48d',
      category: 'Sci-Fi Review',
      year: '2025',
      readTime: '5 min',
      pages: [
        { heading: 'Why It Hits Different', body: 'Told entirely through hacked dossiers, ship schematics, chat logs, and surveillance transcripts, Amie Kaufman and Jay Kristoff turn a space-opera survival thriller into a visual rollercoaster.\n\nInstead of passive paragraphs, you piece together the Kerenza IV evacuation right beside the characters.' },
        { heading: 'The Magnetism of AIDAN', body: 'AIDAN remains one of the most morally fascinating AI characters in modern sci-fi—protective, terrifying, ruthless, and unexpectedly poetic.\n\nEvery decision forces you to weigh mathematical survival against messy human compassion.' },
        { heading: 'Pacing Without Filler', body: 'Most trilogies sag in the middle. The Illuminae Files accelerates—each jump from ship deck to encrypted transcript trims away unnecessary exposition.\n\nEven a single blank page containing one blinking error code hits harder than three chapters of prose.' },
        { heading: 'Found Family Under Pressure', body: 'Kady and Ezra feel real because they argue, mess up, and still show up when oxygen runs thin.\n\nThe sequel introduces Hanna and Nik, proving the universe holds just as much heart away from the first cast.' },
        { heading: 'Visual Storytelling Craft', body: 'Typography itself carries emotion here: panic turns sentences into spirals, explosions scatter words across corners, and static swallows whispered confessions.\n\nIf you design interfaces or tell visual stories, study how layout amplifies tension.' },
        { heading: 'Final Verdict', body: 'Pick up the physical hardcover if you can—half the magic lives in holding those classified schematics in your hands past midnight.\n\nRating on my shelf: Permanent Keeper.' },
      ],
    },
    {
      id: 'book-freida',
      shelf: 0,
      title: 'Freida McFadden: A Guide to Thriller Mystery',
      spineLabel: 'Thriller Craft',
      coverSubtitle: 'Domestic tension & razor-sharp twists',
      author: 'Dee’s Craft Notes',
      spineColor: '#363d52',
      foilColor: '#e6cf9f',
      category: 'Fiction Craft',
      year: '2025',
      readTime: '4 min',
      pages: [
        { heading: 'The Art of Tight Tension', body: 'Domestic thrillers work best when ordinary rooms turn slightly unsettling. Polite dinners, spare keys, and closed attic doors carry more suspense than sweeping conspiracies.' },
        { heading: 'Unreliable Quietude', body: 'When every character guards a small private lie, the reader stops trusting clean summaries and begins scanning dialogue for hairline cracks.' },
        { heading: 'Ending on Micro-Hooks', body: 'Each chapter closes one inch before the truth lands—a phone buzz, a mismatched alibi, a familiar bracelet on the wrong wrist.\n\nThat rhythm turns “one more chapter” into finishing the book at 2 AM.' },
        { heading: 'The Midpoint Flip', body: 'The best twists feel inevitable in hindsight. Plant ordinary clues early so that when the camera rotates halfway through, every earlier scene suddenly illuminates a different motive.' },
        { heading: 'Where to Start', body: 'Begin with The Housemaid for brisk pacing and unforgettable atmosphere, then explore Never Lie when you want a snowbound locked-room puzzle.' },
        { heading: 'Takeaway for Writers', body: 'Suspense is rarely about volume. Clarity, restraint, and one well-placed contradiction outperform five dramatic car chases.' },
      ],
    },
    {
      id: 'book-tog',
      shelf: 0,
      title: 'Throne of Glass: Not Just a Book Series',
      spineLabel: 'Throne of Glass',
      coverSubtitle: 'Resilience, identity & slow-burn fantasy',
      author: 'Dee’s Retrospective',
      spineColor: '#31473c',
      foilColor: '#e9c88b',
      category: 'Fantasy Essay',
      year: '2024',
      readTime: '6 min',
      pages: [
        { heading: 'Beyond the First Tournament', body: 'What begins as an assassin’s contest inside a glass castle grows quietly into an expansive epic about grief, reclaimed identity, and refusing to break under history.' },
        { heading: 'Earned Transformation', body: 'Celaena’s evolution into Aelin never erases her flaws or vanity. Her love of velvet dresses and terrible jokes coexists with devastating strategic brilliance.' },
        { heading: 'Unforgettable Side Arcs', body: 'Manon Blackbeak and the Thirteen carry some of the sharpest emotional growth in modern fantasy. Watching duty crack open into tenderness is pure storytelling gold.' },
        { heading: 'Quiet Loyalty', body: 'Dorian’s restrained strength, Elide’s resourcefulness, and Rowan’s steadiness prove courage takes far more forms than swinging a sword.' },
        { heading: 'Why It Stays With Readers', body: '“You do not yield” stops sounding like fantasy dialogue somewhere around Heir of Fire and becomes a calm personal reminder during hard seasons.' },
        { heading: 'Closing Reflection', body: 'Eight books feel intimidating until you close Kingdom of Ash and immediately wish you could step back into Rifthold for the very first time.' },
      ],
    },
    {
      id: 'book-tvshows',
      shelf: 0,
      title: 'Curated TV Shows & Watchlist',
      spineLabel: 'Watchlist Index',
      coverSubtitle: 'Late-night mysteries & rainy-day rewatches',
      author: 'Dee’s Screen Log',
      spineColor: '#7a542d',
      foilColor: '#f3dfb6',
      category: 'Culture Index',
      year: '2026',
      readTime: '3 min',
      pages: [
        { heading: 'Severance', body: 'Crisp mid-century minimalism meets psychological dread. Every hallway symmetry and fluorescent hum builds an unforgettable corporate mystery.' },
        { heading: 'Dark', body: 'A rare time-travel puzzle where every single thread ties neatly together across three seasons without cheating its own rules.' },
        { heading: 'Arcane', body: 'Every paused frame looks like an oil painting. Raw emotional tragedy layered over razor-sharp world-building.' },
        { heading: 'Fleabag', body: 'Fourth-wall humor masking aching honesty. Two short seasons that accomplish more than most shows manage in ten.' },
        { heading: 'Comfort Rewatches', body: 'Gilmore Girls when autumn rain starts tapping against the glass, The Good Place for warm ethics disguised as sharp comedy, and Brooklyn Nine-Nine after heavy debugging.' },
        { heading: 'Currently Queued', body: 'Next up on my desk screen: Slow Horses, Pachinko, and finishing the latest season of Silo with a hot cup of filter coffee.' },
      ],
    },
    {
      id: 'book-mentalhealth',
      shelf: 1,
      title: 'Mental Health and Why Many Do Not Understand',
      spineLabel: 'Invisible Weight',
      coverSubtitle: 'Empathy, nervous systems & unseen burnout',
      author: 'Dee’s Personal Essay',
      spineColor: '#3a4b5c',
      foilColor: '#e8d7b7',
      category: 'Personal Essay',
      year: '2025',
      readTime: '5 min',
      pages: [
        { heading: 'The Invisible Weight', body: 'People readily honor a fractured bone because an X-ray makes pain visible. When exhaustion or anxiety lives inside nervous-system overload, it often gets misread as apathy.' },
        { heading: 'When Advice Hurts', body: '“Just stay positive” skips straight past recognition. Validation creates breathing room; premature optimism only convinces someone they are failing twice.' },
        { heading: 'Executive Dysfunction Explained', body: 'Staring at a simple five-minute task for two hours isn’t laziness—it is a saturated circuit unable to convert intention into ignition.' },
        { heading: 'How Quiet Support Looks', body: 'Sitting beside someone without rushing to fix them, lowering the threshold for small wins, and asking “do you want solutions or company?” changes everything.' },
        { heading: 'Rest Without Guilt', body: 'Rest is not a prize unlocked after total collapse. It is routine maintenance for any mind trying to build thoughtful things.' },
        { heading: 'Reminder', body: 'Invisible storms deserve the same gentleness we instinctively offer to rain you can hear on the roof.' },
      ],
    },
    {
      id: 'book-selfdiscovery',
      shelf: 1,
      title: 'My Journey of Self Discovery',
      spineLabel: 'Self Discovery',
      coverSubtitle: 'Unlearning scripts & trusting quiet curiosity',
      author: 'Dee’s Notebook',
      spineColor: '#6d444d',
      foilColor: '#edd0a4',
      category: 'Reflection',
      year: '2025',
      readTime: '4 min',
      pages: [
        { heading: 'Unlearning Borrowed Maps', body: 'Most of us start with checklists handed down by people who cared for us. Self-discovery begins the evening you realize some checked boxes feel strangely hollow.' },
        { heading: 'Following Energy, Not Applause', body: 'Notice which evenings make you forget the clock: tinkering with ESP32 boards, arranging miniature rooms, writing dialogue nobody asked for.' },
        { heading: 'Allowing Contradictions', body: 'You do not have to choose between being analytical and deeply soft. The most interesting work lives right at the intersection.' },
        { heading: 'Small Daily Signals', body: 'Self-trust is built in quiet promises kept to yourself—twenty minutes of reading, a short evening walk, closing the laptop at dusk.' },
        { heading: 'Notes on Comparison', body: 'Other people’s highlights rarely show their messy drafts, dead batteries, or rewritten chapters. Keep your focus close to your own workbench.' },
        { heading: 'Open Ending', body: 'This book stays unfinished on purpose—every season keeps rewriting what matters most.' },
      ],
    },
    {
      id: 'book-pcod',
      shelf: 1,
      title: 'Psychology, Neuroscience and PCOD',
      spineLabel: 'Psych & PCOD',
      coverSubtitle: 'The feedback loop between hormones, brain & mood',
      author: 'Dee’s Research Notes',
      spineColor: '#483a54',
      foilColor: '#ebd2a3',
      category: 'Science & Health',
      year: '2026',
      readTime: '5 min',
      pages: [
        { heading: 'Beyond One Checklist', body: 'PCOD is too often narrowed to a reproductive symptom list, ignoring the profound loop between insulin resistance, cortisol spikes, and emotional regulation.' },
        { heading: 'The Neuro-Endocrine Link', body: 'Rapid blood-sugar crashes trigger adrenaline and cortisol waves that mirror sudden anxiety—leaving people blaming their mindset for a biochemical shift.' },
        { heading: 'Sleep & Circadian Anchors', body: 'Morning daylight and consistent sleep windows dramatically steady hormone rhythm, sharpening memory and easing afternoon brain fog.' },
        { heading: 'Strength Over Exhaustion', body: 'Moderate resistance training acts like a sponge for circulating glucose without spiking chronic stress hormones the way punishing cardio sometimes does.' },
        { heading: 'Why Literacy Brings Relief', body: 'Once you map symptoms to real physiology, self-judgment softens into curiosity and steady experimentation.' },
        { heading: 'Further Reading', body: 'Pair clinical lab tracking with gentle daily logs of sleep, energy, protein timing, and mood trends.' },
      ],
    },
    {
      id: 'book-babysitter',
      shelf: 2,
      title: 'The Babysitter',
      spineLabel: 'The Babysitter',
      coverSubtitle: 'An original short mystery on Elm Ridge',
      author: 'Original Story by Dee',
      spineColor: '#5c2d36',
      foilColor: '#e7c38a',
      category: 'Short Story',
      year: '2024',
      readTime: '5 min',
      pages: [
        { heading: 'Chapter I — Rules on the Fridge', body: 'The house on Elm Ridge smelled of lavender wax and old rain. Mrs. Menon left three rules pinned beneath a brass magnet: lock the conservatory at nine, ignore the landline after midnight, keep Leo’s nightlight on.' },
        { heading: 'Chapter II — 11:47 PM', body: 'A floorboard creaked near the staircase—inside the locked conservatory. Maya checked the brass deadbolt twice. Cold brass. Untouched.' },
        { heading: 'Chapter III — The Monitor', body: 'On the audio monitor, Leo slept peacefully, clutching his rabbit. Beneath his quiet breathing, someone began humming Mrs. Menon’s exact lullaby.' },
        { heading: 'Chapter IV — The Landline', body: 'At 12:03 AM the kitchen landline rang once and died. The yellow voicemail light pulsed slowly against the dark tile.' },
        { heading: 'Chapter V — Changed Ink', body: 'Maya turned back to the refrigerator note. Below the third rule sat a fourth line written in careful slanted cursive: “Don’t look in the crib.”' },
        { heading: 'Epilogue — Morning Light', body: 'When sunlight finally broke through the oaks, the conservatory door stood open three inches—and two muddy footprints stopped neatly before the rug.' },
      ],
    },
    {
      id: 'book-mom',
      shelf: 2,
      title: 'Mom, Do You Love Me?',
      spineLabel: 'Do You Love Me?',
      coverSubtitle: 'Unspoken languages between two generations',
      author: 'Original Story by Dee',
      spineColor: '#3d5144',
      foilColor: '#ecd2a5',
      category: 'Short Story',
      year: '2025',
      readTime: '4 min',
      pages: [
        { heading: 'Part I — Small Offerings', body: 'In our house, love rarely arrived wrapped in effortless three-word confessions. It appeared as sliced apples placed silently beside my keyboard past midnight.' },
        { heading: 'Part II — Winter Shawls', body: 'It lived in a wool shawl adjusted across my shoulders during exam weeks, and in a porch light kept glowing even when I claimed I didn’t need it.' },
        { heading: 'Part III — The Question', body: 'The evening I finally asked, “Mom, do you love me?” she froze holding a teacup, bewildered that something braided into every breath could ever sound invisible.' },
        { heading: 'Part IV — Translation', body: 'She set the cup down and smiled quietly: “Who else wakes up at five just to warm your lunch before the bus arrives?”' },
        { heading: 'Part V — Two Dialects', body: 'Sometimes two generations love fiercely inside entirely different languages—one spoken in poems, the other spoken in steady hands.' },
        { heading: 'Part VI — Afterwards', body: 'Now when I leave a mug of tea beside her chair without saying anything, she understands the translation instantly.' },
      ],
    },
    {
      id: 'book-mahaayaana',
      shelf: 2,
      title: 'Mahaayaana',
      spineLabel: 'Mahaayaana',
      coverSubtitle: 'Lanterns, estuaries & the great inner crossing',
      author: 'Original Story by Dee',
      spineColor: '#69452d',
      foilColor: '#f1cfa0',
      category: 'Short Story',
      year: '2026',
      readTime: '5 min',
      pages: [
        { heading: 'Prologue — The Mist', body: 'Where the Western Ghats soften into mist and river estuaries meet the Arabian Sea, travelers whisper of Mahaayaana—not a dot on parchment, but a passage between selves.' },
        { heading: 'II — Clay Lamps', body: 'At dusk every autumn, clay lamps drifted downstream carrying one memory the bearer finally felt ready to loosen.' },
        { heading: 'III — Mossy Steps', body: 'Aarav sat on the wet stone jetty holding two unlit wicks: one named for the harbor behind him, one for the fog ahead.' },
        { heading: 'IV — The Ferryman', body: 'An old boatman tied his oar loosely and remarked, “The river never asks you to forget the shore. Only to stop gripping it while we cross.”' },
        { heading: 'V — Amber Water', body: 'The wind rose gently off the mangroves. Both lamps caught flame, turning the dark estuary into a moving mirror of stars.' },
        { heading: 'Epilogue — Beyond Fog', body: 'Morning returned crisp and salt-bright, and for the first time in years Aarav stepped lightly onto the opposite bank.' },
      ],
    },
  ] as BookItem[],

  simsBuilds: [
    {
      id: 'sims-willow',
      name: 'Willow Creek Conservatory',
      world: 'Willow Creek',
      lotSize: '30 × 20',
      value: '§84,200',
      galleryId: 'deescorner',
      style: 'greenhouse',
      palette: ['#1d2822', '#4c6652', '#c9a675', '#f2d9b2'],
      packs: 'Base Game · Cottage Living · Greenhouse Haven',
      story: 'A sunlit Victorian glasshouse anchored to a brick writer’s cottage, overflowing with hanging pothos, potting benches, and a sunken reading nook.',
      notes: [
        'Wrap-around clerestory windows angled to flood the dining table at dusk',
        'Custom tool-moved stepped garden planters & cobblestone walkway',
        'Playtested 2 bed / 1.5 bath with zero routing glitches',
      ],
    },
    {
      id: 'sims-sunset-loft',
      name: 'Spice Market Artist Loft',
      world: 'San Myshuno',
      lotSize: 'Penthouse',
      value: '§112,500',
      galleryId: 'deescorner',
      style: 'loft',
      palette: ['#241918', '#784136', '#d68f54', '#f7d29e'],
      packs: 'City Living · Eco Lifestyle · Book Nook Kit',
      story: 'Converted amber-brick industrial loft featuring mezzanine bookshelves, tall arched steel windows, terracotta textiles, and an easel corner facing sunset.',
      notes: [
        'Double-height wall gallery displaying custom painted city studies',
        'Warm recessed cove lighting tucked beneath floating walnut shelves',
        'Open rooftop terrace with string lights and coffee bar',
      ],
    },
    {
      id: 'sims-santorini',
      name: 'Tartosa Cliffside Villa',
      world: 'Tartosa',
      lotSize: '40 × 30',
      value: '§148,900',
      galleryId: 'deescorner',
      style: 'coastal',
      palette: ['#1b2330', '#4f5e75', '#d98f5c', '#f5d6a6'],
      packs: 'My Wedding Stories · Island Living · Desert Luxe',
      story: 'Sun-bleached lime plaster terraces overlooking the bay with olive trees, arched outdoor kitchen, shallow reflecting pool, and breezy linen drapery.',
      notes: [
        'Multi-tier cliff patio with pergola shade beams',
        'Soft monochrome stone palette lifted with burnt terracotta cushions',
        'Ideal golden-hour backdrop for family dinner storytelling',
      ],
    },
    {
      id: 'sims-midcentury',
      name: 'Copper Canyon Mid-Century',
      world: 'Oasis Springs',
      lotSize: '30 × 20',
      value: '§96,400',
      galleryId: 'deescorner',
      style: 'modern',
      palette: ['#241d1a', '#6e4635', '#cc834b', '#f2cd98'],
      packs: 'Dream Home Decorator · Desert Luxe · Base Game',
      story: 'Low-slung cantilevered wood-and-concrete desert home inspired by Palm Springs architecture, framed around a glowing central fire-pit courtyard.',
      notes: [
        'Fluted walnut feature wall behind a sunken conversation pit',
        'Clean horizontal rooflines aligned with low canyon dusk sun',
        'Compact minimalist studio wing dedicated to hardware tinkering',
      ],
    },
    {
      id: 'sims-henford',
      name: 'Mossberry Tea Cottage',
      world: 'Henford-on-Bagley',
      lotSize: '20 × 15',
      value: '§42,800',
      galleryId: 'deescorner',
      style: 'cottage',
      palette: ['#1d241c', '#4a5a41', '#b89464', '#edd2a6'],
      packs: 'Cottage Living · Paranormal · Blooming Rooms',
      story: 'A cozy starter farmhouse tucked beside mossy boulders with a thatched roof, vegetable patch, chicken coop, and fireplace nook warmed by hanging copper pots.',
      notes: [
        'Built under starter-friendly budget with rich clutter storytelling',
        'Wrap-around picket garden filled with lavender and wild thyme',
        'Warm amber lantern lighting placed for moody autumn evenings',
      ],
    },
  ] as SimsBuild[],

  projects: [
    {
      id: 'proj-hairclip',
      name: 'Sims Needs LCD Hairclip',
      shortName: 'Sims LCD Clip',
      category: 'Wearable Electronics',
      year: '2026',
      stack: 'ESP32 · Micro LCD · 3D Resin',
      demoUrl: 'https://example.com/demos/sims-lcd-hairclip',
      summary: 'A sculptural wearable hairclip with an embedded color LCD and warm plumbob indicator displaying live Energy, Focus, Social, and Creativity bars toggled through a companion app.',
      highlights: [
        'Custom 32mm bezel enclosure balanced for all-day weight comfort',
        'BLE low-power sync with animated bar transitions and sleep mode',
        'Quick mood presets triggered by double-tap capacitive pad',
      ],
      simType: 'sims',
    },
    {
      id: 'proj-cyberdeck',
      name: 'Raspberry Pi Mini Cyberdeck',
      shortName: 'Pi Cyberdeck',
      category: 'Embedded Hardware',
      year: '2025',
      stack: 'Raspberry Pi · Linux · Kailh Choc',
      demoUrl: 'https://example.com/demos/raspberry-pi-cyberdeck',
      summary: 'Portable field-coding deck machined around a Raspberry Pi, high-contrast 4.3-inch DSI display, low-profile mechanical switches, and dual-cell UPS power management.',
      highlights: [
        'Custom split-hinge enclosure printed in matte charcoal PETG',
        '4.5-hour battery runtime with real-time INA219 draw telemetry',
        'One-key boot into tmux workspace and serial hardware console',
      ],
      simType: 'cyberdeck',
    },
    {
      id: 'proj-aibuddy',
      name: 'Voice Desk AI Buddy',
      shortName: 'Desk AI Buddy',
      category: 'Edge AI & Cloud',
      year: '2026',
      stack: 'Whisper · LLM Pipeline · MongoDB',
      demoUrl: 'https://example.com/demos/desk-ai-buddy',
      summary: 'Desktop voice companion that captures spoken fragments, runs local Whisper transcription, shapes clean structured action notes, and syncs privately to MongoDB Atlas.',
      highlights: [
        'Push-to-talk hardware dome with warm amber status ring',
        'Zero-latency local audio buffering during flaky Wi-Fi',
        'Automatic markdown tagging for essays, bugs, and errands',
      ],
      simType: 'aibuddy',
    },
    {
      id: 'proj-nfcring',
      name: 'NFC Networking Event Ring',
      shortName: 'NFC Smart Ring',
      category: 'Connected Jewelry',
      year: '2025',
      stack: 'NTAG215 · Resin Seal · Web vCard',
      demoUrl: 'https://example.com/demos/nfc-networking-ring',
      summary: 'Slim resin-encased NTAG215 smart ring programmed for instant tap-to-open portfolio and LinkedIn handshakes at engineering meetups and conferences.',
      highlights: [
        'Waterproof UV-cured shell tuned for quick phone antenna lock',
        'Dynamic redirect endpoint allowing profile updates without reflashing',
        'Tested across iOS and Android flagship NFC coils',
      ],
      simType: 'nfcring',
    },
  ] as ProjectItem[],

  games: [
    {
      id: 'game-pet',
      title: 'Pawfect Wardrobe',
      subtitle: 'Cozy Pet Dress-Up Studio',
      genre: 'Simulation',
      year: '2025',
      status: 'In Dev',
      itchUrl: 'https://itch.io',
      shellHex: '#92a18d', // Classic sage cartridge shell like reference!
      accentHex: '#e08d6c',
      darkHex: '#1f231e',
      engine: 'pet',
    },
    {
      id: 'game-farm',
      title: 'Sunpetal Valley',
      subtitle: 'Solo Farm, Decor & TV Shop',
      genre: 'Cozy Sim',
      year: '2026',
      status: 'Prototype',
      itchUrl: 'https://itch.io',
      shellHex: '#6c8294', // Dusty slate blue shell
      accentHex: '#7da881',
      darkHex: '#192128',
      engine: 'farm',
    },
    {
      id: 'game-coin',
      title: 'Starcoin Dash',
      subtitle: 'Dusk Platform Coin Runner',
      genre: 'Platformer',
      year: '2024',
      status: 'Playable',
      itchUrl: 'https://itch.io',
      shellHex: '#9e8f77', // Warm vintage taupe shell
      accentHex: '#e8b366',
      darkHex: '#231e18',
      engine: 'coin',
    },
    {
      id: 'game-cook',
      title: 'Cozy Kitchen Rush',
      subtitle: 'Artisan Bento & Pastry Prep',
      genre: 'Arcade',
      year: '2025',
      status: 'Playable',
      itchUrl: 'https://itch.io',
      shellHex: '#2b292e', // Sleek obsidian shell
      accentHex: '#d47f5d',
      darkHex: '#181416',
      engine: 'cook',
    },
    {
      id: 'game-jet',
      title: 'Skywing Interceptor',
      subtitle: 'Twilight Freighter Shooter',
      genre: 'Shmup',
      year: '2024',
      status: 'Playable',
      itchUrl: 'https://itch.io',
      shellHex: '#3f537e', // Classic cobalt cartridge shell
      accentHex: '#8d92b8',
      darkHex: '#171c2b',
      engine: 'jet',
    },
  ] as GameCartridge[],

  destinations: [
    {
      id: 'dest-goa',
      name: 'Goa',
      shortName: 'Goa',
      region: 'West Coast, India',
      year: '2025',
      subtitle: 'Ochre alleys, leaning palms, and slow amber tides along the Arabian Sea.',
      themeColor: '#d98a5f',
      artStyle: 'goa',
      photos: [
        { caption: 'Fontainhas balconies bathed in late afternoon warmth', location: 'Panaji, Goa', exif: '35mm · f/2.8 · 1/640s · ISO 100', sceneVariant: 0, palette: ['#2b2030', '#9f5249', '#e89558', '#f6c88a'] },
        { caption: 'Quiet South Goa shoreline right before dusk', location: 'Agonda Beach', exif: '50mm · f/4.0 · 1/320s · ISO 160', sceneVariant: 1, palette: ['#1e2736', '#725663', '#dc875d', '#f5cb92'] },
        { caption: 'Palm silhouettes echoing over wet tide flats', location: 'Palolem Bay', exif: '28mm · f/5.6 · 1/200s · ISO 200', sceneVariant: 2, palette: ['#281d22', '#824344', '#c9784c', '#f0c080'] },
      ],
    },
    {
      id: 'dest-maharashtra',
      name: 'Maharashtra Waterfalls',
      shortName: 'Sahyadris',
      region: 'Western Ghats, India',
      year: '2025',
      subtitle: 'Monsoon mist drifting over basalt cliffs and thunderous cascades.',
      themeColor: '#6f989c',
      artStyle: 'maharashtra',
      photos: [
        { caption: 'Emerald valley parting briefly beneath storm clouds', location: 'Malshej Ghat', exif: '24mm · f/8.0 · 1/125s · ISO 400', sceneVariant: 0, palette: ['#1e2b2f', '#3b5859', '#7d9288', '#e5c59b'] },
        { caption: 'Twin ribbons dropping into a veil of warm fog', location: 'Tamhini Ghat', exif: '50mm · f/5.0 · 1/60s · ISO 320', sceneVariant: 1, palette: ['#192528', '#334d4d', '#6e8c87', '#d8d0bd'] },
        { caption: 'Late light piercing rain ridges at trail’s end', location: 'Bhandardara', exif: '35mm · f/4.0 · 1/250s · ISO 200', sceneVariant: 2, palette: ['#232a33', '#495a5e', '#b08669', '#efc898'] },
      ],
    },
    {
      id: 'dest-vietnam',
      name: 'Vietnam',
      shortName: 'Vietnam',
      region: 'Central & North Vietnam',
      year: '2026',
      subtitle: 'Silk lanterns glowing on the river, limestone karsts, and slow egg coffee.',
      themeColor: '#d97b4c',
      artStyle: 'vietnam',
      photos: [
        { caption: 'Lanterns reflecting across the Thu Bon river at twilight', location: 'Hoi An Old Town', exif: '35mm · f/1.8 · 1/80s · ISO 800', sceneVariant: 0, palette: ['#1b1826', '#61323b', '#d97b45', '#f7ca7b'] },
        { caption: 'Karst islands fading into hazy amber mist', location: 'Ha Long Bay', exif: '70mm · f/5.6 · 1/400s · ISO 100', sceneVariant: 1, palette: ['#222b35', '#4c5c63', '#b88563', '#f2cf9a'] },
        { caption: 'Morning steam rising above Old Quarter rooftops', location: 'Hanoi', exif: '50mm · f/2.0 · 1/200s · ISO 250', sceneVariant: 2, palette: ['#2b2321', '#6e4c3f', '#c9885b', '#f2d3ab'] },
      ],
    },
    {
      id: 'dest-pondicherry',
      name: 'Pondicherry',
      shortName: 'Pondicherry',
      region: 'Coromandel Coast, India',
      year: '2024',
      subtitle: 'Mustard colonial facades, bougainvillea shadows, and quiet morning promenades.',
      themeColor: '#c97665',
      artStyle: 'pondicherry',
      photos: [
        { caption: 'Bougainvillea catching sunset glare on ochre plaster', location: 'White Town', exif: '35mm · f/2.8 · 1/500s · ISO 100', sceneVariant: 0, palette: ['#2c2128', '#8c444d', '#d9984c', '#f5d293'] },
        { caption: 'Warm horizon over the dark boulders at Rock Beach', location: 'Promenade', exif: '28mm · f/4.0 · 1/160s · ISO 200', sceneVariant: 1, palette: ['#1c2433', '#525266', '#cc7a5c', '#f3c68c'] },
        { caption: 'Quiet courtyard shadows beside a coastal bakery', location: 'Rue Romain Rolland', exif: '50mm · f/2.0 · 1/400s · ISO 125', sceneVariant: 2, palette: ['#291e1c', '#7c4c40', '#d19866', '#f2dec0'] },
      ],
    },
    {
      id: 'dest-kodaikanal',
      name: 'Kodaikanal',
      shortName: 'Kodaikanal',
      region: 'Palani Hills, India',
      year: '2024',
      subtitle: 'Tall pine corridors, valley clouds rolling below foot, and cool lake fog.',
      themeColor: '#768ca3',
      artStyle: 'kodaikanal',
      photos: [
        { caption: 'Last light cutting straight through the pine forest', location: 'Coaker’s Walk', exif: '50mm · f/3.2 · 1/320s · ISO 200', sceneVariant: 0, palette: ['#192129', '#394c57', '#a67b63', '#f0c592'] },
        { caption: 'Glassy reflection across the evening lake bend', location: 'Kodai Lake', exif: '35mm · f/4.0 · 1/200s · ISO 320', sceneVariant: 1, palette: ['#1f2530', '#485466', '#a88272', '#ecd0a9'] },
        { caption: 'Above the cloud sea watching indigo settle in', location: 'Pillar Rocks', exif: '24mm · f/8.0 · 1/250s · ISO 100', sceneVariant: 2, palette: ['#1a1e2e', '#4f4e69', '#c4836c', '#f2ca98'] },
      ],
    },
    {
      id: 'dest-wayanad',
      name: 'Wayanad',
      shortName: 'Wayanad',
      region: 'Kerala, India',
      year: '2025',
      subtitle: 'Layered tea hills, wet cardamom trails, and calm reservoir twilight.',
      themeColor: '#678266',
      artStyle: 'wayanad',
      photos: [
        { caption: 'Rolling tea terraces turning bronze after evening showers', location: 'Meppadi Hills', exif: '55mm · f/5.6 · 1/250s · ISO 160', sceneVariant: 0, palette: ['#1b2620', '#3d5743', '#9d8a64', '#eccf97'] },
        { caption: 'Still water mirroring dusk ridges at Banasura', location: 'Banasura Sagar', exif: '35mm · f/4.5 · 1/160s · ISO 250', sceneVariant: 1, palette: ['#1d242e', '#3e4e59', '#b58460', '#f0cb9a'] },
        { caption: 'Forest canopy framed above winding hill bends', location: 'Edakkal Trail', exif: '28mm · f/4.0 · 1/200s · ISO 200', sceneVariant: 2, palette: ['#1f261e', '#475941', '#8a7a5c', '#e6c899'] },
      ],
    },
    {
      id: 'dest-mysore',
      name: 'Mysore',
      shortName: 'Mysore',
      region: 'Karnataka, India',
      year: '2024',
      subtitle: 'Illuminated palace domes, jasmine markets, and warm sandstone boulevards.',
      themeColor: '#d4a359',
      artStyle: 'mysore',
      photos: [
        { caption: 'Golden bulbs tracing royal arches against deep twilight', location: 'Amba Vilas Palace', exif: '35mm · f/2.8 · 1/60s · ISO 640', sceneVariant: 0, palette: ['#181624', '#4d3339', '#c9883b', '#fae09e'] },
        { caption: 'Warm haze over heritage domes from Chamundi slope', location: 'Chamundi Hill', exif: '85mm · f/5.6 · 1/320s · ISO 200', sceneVariant: 1, palette: ['#221d2b', '#69464d', '#d18e54', '#f4d29c'] },
        { caption: 'Quiet lamp-lit courtyard at dusk', location: 'Devaraja Quarters', exif: '50mm · f/2.0 · 1/125s · ISO 500', sceneVariant: 2, palette: ['#241b17', '#6b412e', '#d6974b', '#f5da9f'] },
      ],
    },
    {
      id: 'dest-bangalore',
      name: 'Bangalore',
      shortName: 'Bangalore',
      region: 'Karnataka, India',
      year: '2026',
      subtitle: 'Blossoming avenues, quiet Cubbon mornings, and rain-slick cafe evenings.',
      themeColor: '#b57b7f',
      artStyle: 'bangalore',
      photos: [
        { caption: 'Soft blossom canopies arching above dusk traffic glow', location: 'Indiranagar', exif: '35mm · f/2.2 · 1/250s · ISO 250', sceneVariant: 0, palette: ['#241d26', '#694352', '#c97f73', '#f2cfb6'] },
        { caption: 'Sunbeams cutting across giant bamboo groves', location: 'Cubbon Park', exif: '50mm · f/2.8 · 1/400s · ISO 125', sceneVariant: 1, palette: ['#1d261f', '#3d5440', '#a68b5a', '#eed4a2'] },
        { caption: 'Filter coffee warmth beside a fogged rain window', location: 'Jayanagar', exif: '35mm · f/1.8 · 1/100s · ISO 400', sceneVariant: 2, palette: ['#1f1916', '#543a2e', '#ba7e4d', '#edc896'] },
      ],
    },
    {
      id: 'dest-honnavar',
      name: 'Honnavar',
      shortName: 'Honnavar',
      region: 'Coastal Karnataka, India',
      year: '2025',
      subtitle: 'Timber boardwalks curving through mangroves where the Sharavathi meets dusk.',
      themeColor: '#6fa182',
      artStyle: 'honnavar',
      photos: [
        { caption: 'Mangrove boardwalk glowing under amber dusk skies', location: 'Sharavathi Backwaters', exif: '24mm · f/4.0 · 1/160s · ISO 200', sceneVariant: 0, palette: ['#1a2524', '#38574b', '#ba8754', '#f2d094'] },
        { caption: 'Quiet ferry crossing toward the river mouth', location: 'Kasarkod', exif: '50mm · f/4.0 · 1/320s · ISO 160', sceneVariant: 1, palette: ['#1d242e', '#4c5261', '#cf8253', '#f5cb8d'] },
        { caption: 'Empty shoreline holding the final strip of sunset', location: 'Eco Beach', exif: '35mm · f/5.6 · 1/200s · ISO 100', sceneVariant: 2, palette: ['#241e26', '#694245', '#d48251', '#f5c78a'] },
      ],
    },
  ] as DestinationAlbum[],
};
