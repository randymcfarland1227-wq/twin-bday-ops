/**
 * Static initial dataset and visual metadata for Twin Bday Ops: Dec 27.
 */

export const INITIAL_DATA = {
  appMeta: {
    title: "Twin Bday Ops: Dec 27",
    birthday: "2026-12-27",
    turningAge: 26,
    twins: [
      { name: "Randy", homeBase: "Baltimore, MD", vibe: "Novelty / New City / Social" },
      { name: "Riley", homeBase: "Morgantown, WV", vibe: "Sentimental / Cabin / Mimosas & Manhunt" }
    ]
  },
  defaultConstraints: {
    catMode: "morgantown_sitter",
    lodgingMode: "hybrid_split",
    hiltonDiscountPercent: 50,
    catSitterFlatCost: 95,
    guestCounts: {
      twins: 2,
      baltimoreFriends: 2,
      morgantownFriends: 3,
      localDestinationFriends: 2
    },
    dates: {
      start: "2026-12-26",
      end: "2026-12-28"
    }
  },
  scenarios: [
    {
      id: "richmond-hilton",
      name: "The Hilton Anchor",
      city: "Richmond, VA",
      tagline: "Easy drive, built-in friend crew, and maximum Hilton discount leverage.",
      driveHoursFromBaltimore: 2.5,
      driveHoursFromMorgantown: 4.75,
      vibeScores: {
        sentimental: 6,
        novelty: 9
      },
      baseLodgingPerNight: {
        hilton: 210,
        cabin: 340
      },
      pros: [
        "Shortest drive from Baltimore right after Christmas",
        "Existing local friend base cuts down coordination",
        "Strong Hilton property options downtown / Scott's Addition"
      ],
      cons: [
        "Longer haul for Morgantown friends (~4.75 hrs)",
        "Hotel vibe requires intentional effort to hit Riley's cozy/manhunt energy"
      ],
      timeline: [
        {
          id: "rva-1",
          day: "Dec 26",
          timeSlot: "Afternoon",
          title: "Post-Christmas Convoy to RVA + Check-in",
          category: "travel",
          estimatedTotalCost: 65,
          splitBy: "twins_only"
        },
        {
          id: "rva-2",
          day: "Dec 26",
          timeSlot: "Evening",
          title: "Scott's Addition Brewery & Arcade Crawl",
          category: "novelty_you",
          estimatedTotalCost: 240,
          splitBy: "all_guests"
        },
        {
          id: "rva-3",
          day: "Dec 27 (BDAY)",
          timeSlot: "Morning",
          title: "Suite Mimosas, Brunch Spread & Twin Toasts",
          category: "sentimental_riley",
          estimatedTotalCost: 130,
          splitBy: "all_guests"
        },
        {
          id: "rva-4",
          day: "Dec 27 (BDAY)",
          timeSlot: "Afternoon",
          title: "Maymont Park / Belle Isle Group Scavenger & Manhunt",
          category: "sentimental_riley",
          estimatedTotalCost: 0,
          splitBy: "all_guests"
        },
        {
          id: "rva-5",
          day: "Dec 27 (BDAY)",
          timeSlot: "Evening",
          title: "Birthday Dinner + Rooftop / Cocktail Bar Hop",
          category: "novelty_you",
          estimatedTotalCost: 420,
          splitBy: "all_guests"
        },
        {
          id: "rva-6",
          day: "Dec 28",
          timeSlot: "Morning",
          title: "Coffee, Pastries & Checkout",
          category: "food_drink",
          estimatedTotalCost: 75,
          splitBy: "all_guests"
        },
        {
          id: "rva-7",
          day: "Dec 29",
          timeSlot: "Morning",
          title: "Bonus Day: Carytown Thrift & Vinyl Run",
          category: "novelty_you",
          estimatedTotalCost: 90,
          splitBy: "twins_only"
        }
      ]
    },
    {
      id: "cville-hybrid",
      name: "The Blue Ridge Cabin",
      city: "Charlottesville / Blue Ridge, VA",
      tagline: "Cabin in the woods for Riley, 15 minutes from a new city for you.",
      driveHoursFromBaltimore: 2.75,
      driveHoursFromMorgantown: 4.25,
      vibeScores: {
        sentimental: 9,
        novelty: 8
      },
      baseLodgingPerNight: {
        hilton: 195,
        cabin: 390
      },
      pros: [
        "Hits both twins' dream scenarios simultaneously",
        "Closer midpoint for Morgantown friends than Richmond or Raleigh",
        "Private yard/woods for nighttime manhunt + firepit"
      ],
      cons: [
        "Higher upfront cabin cost if fewer friends commit",
        "Requires designated drivers or Ubers between cabin and downtown"
      ],
      timeline: [
        {
          id: "cville-1",
          day: "Dec 26",
          timeSlot: "Afternoon",
          title: "Grocery Run + Cabin Check-in & Stock the Fridge",
          category: "food_drink",
          estimatedTotalCost: 220,
          splitBy: "all_guests"
        },
        {
          id: "cville-2",
          day: "Dec 26",
          timeSlot: "Evening",
          title: "Firepit, Board Games & Night 1 Manhunt",
          category: "sentimental_riley",
          estimatedTotalCost: 30,
          splitBy: "all_guests"
        },
        {
          id: "cville-3",
          day: "Dec 27 (BDAY)",
          timeSlot: "Morning",
          title: "Cabin Mimosa Bar & Homemade Pancakes",
          category: "sentimental_riley",
          estimatedTotalCost: 85,
          splitBy: "all_guests"
        },
        {
          id: "cville-4",
          day: "Dec 27 (BDAY)",
          timeSlot: "Afternoon",
          title: "Blue Ridge Cidery / Winery Hop",
          category: "novelty_you",
          estimatedTotalCost: 210,
          splitBy: "all_guests"
        },
        {
          id: "cville-5",
          day: "Dec 27 (BDAY)",
          timeSlot: "Evening",
          title: "Downtown Mall Birthday Dinner + Live Music",
          category: "novelty_you",
          estimatedTotalCost: 380,
          splitBy: "all_guests"
        },
        {
          id: "cville-6",
          day: "Dec 28",
          timeSlot: "Morning",
          title: "Cabin Cleanup, Leftover Mimosas & Checkout",
          category: "sentimental_riley",
          estimatedTotalCost: 0,
          splitBy: "all_guests"
        },
        {
          id: "cville-7",
          day: "Dec 29",
          timeSlot: "Afternoon",
          title: "Bonus Day: Skyline Drive Overlook & Coffee Stop",
          category: "novelty_you",
          estimatedTotalCost: 55,
          splitBy: "twins_only"
        }
      ]
    },
    {
      id: "raleigh-full-send",
      name: "The Full Send",
      city: "Raleigh, NC",
      tagline: "Brand-new city energy, NC friends, and warmer December weather.",
      driveHoursFromBaltimore: 5.0,
      driveHoursFromMorgantown: 5.75,
      vibeScores: {
        sentimental: 5,
        novelty: 10
      },
      baseLodgingPerNight: {
        hilton: 185,
        cabin: 310
      },
      pros: [
        "Maximum 'new year, new city' experience",
        "Friends already in NC + lower hotel base rates",
        "Great food hall, music, and nightlife scene"
      ],
      cons: [
        "Too far if locked into a 48-hour cat turnaround",
        "Tough ask for Morgantown friends unless staying 3 nights"
      ],
      timeline: [
        {
          id: "rdu-1",
          day: "Dec 26",
          timeSlot: "Morning",
          title: "Early Road Trip South to Raleigh",
          category: "travel",
          estimatedTotalCost: 110,
          splitBy: "twins_only"
        },
        {
          id: "rdu-2",
          day: "Dec 26",
          timeSlot: "Evening",
          title: "Transfer Co. Food Hall + Glenwood South Kickoff",
          category: "novelty_you",
          estimatedTotalCost: 260,
          splitBy: "all_guests"
        },
        {
          id: "rdu-3",
          day: "Dec 27 (BDAY)",
          timeSlot: "Morning",
          title: "Birthday Mimosa Brunch with NC Crew",
          category: "sentimental_riley",
          estimatedTotalCost: 220,
          splitBy: "all_guests"
        },
        {
          id: "rdu-4",
          day: "Dec 27 (BDAY)",
          timeSlot: "Afternoon",
          title: "NC Museum of Art Park Walk + Unique Group Experience",
          category: "novelty_you",
          estimatedTotalCost: 160,
          splitBy: "all_guests"
        },
        {
          id: "rdu-5",
          day: "Dec 27 (BDAY)",
          timeSlot: "Evening",
          title: "26th Birthday Dinner + Speakeasy / Late-Night Lounge",
          category: "novelty_you",
          estimatedTotalCost: 450,
          splitBy: "all_guests"
        },
        {
          id: "rdu-6",
          day: "Dec 28",
          timeSlot: "Afternoon",
          title: "Durham / Chapel Hill Detour or Chill Hang",
          category: "novelty_you",
          estimatedTotalCost: 120,
          splitBy: "all_guests"
        },
        {
          id: "rdu-7",
          day: "Dec 29",
          timeSlot: "Morning",
          title: "Drive Back North (Baltimore & Morgantown Split)",
          category: "travel",
          estimatedTotalCost: 110,
          splitBy: "twins_only"
        }
      ]
    }
  ],
  opsTaskTemplates: {
    core: [
      { id: "task-1", title: "Pitch top 2 scenarios to Riley & lock destination", owner: "Randy", done: false },
      { id: "task-2", title: "Book primary lodging & confirm cancellation window", owner: "Both", done: false },
      { id: "task-3", title: "Send Partiful / group text invite with per-person cost estimate", owner: "Randy", done: false },
      { id: "task-4", title: "Lock Dec 27 birthday dinner reservation", owner: "Randy", done: false },
      { id: "task-5", title: "Confirm Dec 26 post-Christmas departure time from Baltimore", owner: "Both", done: false }
    ],
    conditional: [
      {
        id: "cond-hilton",
        trigger: "lodgingMode === 'hilton_discount' || lodgingMode === 'hybrid_split'",
        title: "Text sister's partner's mom to check Hilton Friends & Family rate availability",
        owner: "Randy",
        done: false
      },
      {
        id: "cond-cat-sitter",
        trigger: "catMode === 'morgantown_sitter'",
        title: "Book Morgantown cat sitter for Dec 25–29",
        owner: "Riley",
        done: false
      },
      {
        id: "cond-cat-travel",
        trigger: "catMode === 'travels_to_bmore'",
        title: "Confirm pet-friendly lodging policy & pack cat travel setup",
        owner: "Riley",
        done: false
      },
      {
        id: "cond-morgantown-friends",
        trigger: "guestCounts.morgantownFriends > 0",
        title: "Coordinate Morgantown friend carpool & final headcount for cost split",
        owner: "Riley",
        done: false
      },
      {
        id: "cond-cabin",
        trigger: "lodgingMode === 'cabin_rental' || lodgingMode === 'hybrid_split'",
        title: "Collect Venmo deposits from friends before cabin booking deadline",
        owner: "Both",
        done: false
      }
    ]
  }
};

export const CATEGORY_META = {
  novelty_you: { label: "Randy / Novelty", shortLabel: "Novelty", color: "#E11D48" },
  sentimental_riley: { label: "Riley / Sentimental", shortLabel: "Sentimental", color: "#D97706" },
  food_drink: { label: "Food & Drink", shortLabel: "Food", color: "#0D9488" },
  travel: { label: "Travel / Logistics", shortLabel: "Travel", color: "#2563EB" }
};

export const LODGING_MODES = [
  { id: "hilton_discount", label: "Hilton" },
  { id: "hybrid_split", label: "Hybrid" },
  { id: "cabin_rental", label: "Cabin" }
];

export const CAT_MODES = [
  { id: "morgantown_sitter", label: "MoTown Sitter ($95)" },
  { id: "travels_to_bmore", label: "Cat to Bmore ($0)" }
];

export const DAY_ORDER = ["Dec 26", "Dec 27 (BDAY)", "Dec 28", "Dec 29"];
export const TIME_SLOTS = ["Morning", "Afternoon", "Evening", "Late Night"];
