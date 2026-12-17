export interface StateAttractionRowInput {
  id?: string;
  slug: string;
  name: string;
  state_code?: string | null;
  state_name: string;
  region_type?: string | null;
  primary_category?: string | null;
  tags?: string[] | null;
  short_summary?: string | null;
  is_unesco?: boolean | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface EnrichedAttractionContent {
  description: string;
  suggestedDuration: string;
  whatToExpect: string;
  tips: string[];
  history: string;
  trivia: string[];
  closures: string[];
  publicTransport: Array<{
    mode: string;
    stationOrStop: string;
    walkOrRideTime?: string;
  }>;
}

function getStateSeasonNote(stateName: string): string {
  const s = (stateName || '').toLowerCase();
  if (/ladakh|himachal|uttarakhand|jammu|kashmir|sikkim|arunachal/.test(s)) {
    return 'April to June and September to October offer clear mountain roads and pleasant daytime weather; winter months (December to February) bring snow at higher elevations.';
  }
  if (/rajasthan|gujarat|madhya pradesh|uttar pradesh|delhi|haryana|punjab|bihar/.test(s)) {
    return 'October to March is the prime travel window with crisp, comfortable daytime temperatures for outdoor sightseeing and heritage walks.';
  }
  if (/goa|kerala|karnataka|tamil nadu|andhra|telangana|puducherry|andaman|lakshadweep/.test(s)) {
    return 'November to February brings pleasant coastal and backwater weather; June to September turns the Western Ghats lush green during the southwest monsoon.';
  }
  if (/maharashtra/.test(s)) {
    return 'October to February is ideal for hill forts and heritage sightseeing, while July to September transforms the Sahyadri ranges into misty monsoon landscapes.';
  }
  if (/meghalaya|assam|nagaland|manipur|mizoram|tripura|west bengal|odisha/.test(s)) {
    return 'October to April offers clear skies and comfortable sightseeing conditions across eastern and northeastern India.';
  }
  return 'October to March generally provides the most comfortable weather for sightseeing across most regions of India.';
}

export function buildStateAttractionEnrichment(
  row: StateAttractionRowInput
): EnrichedAttractionContent {
  const slug = (row.slug || '').toLowerCase();
  const nameLower = (row.name || '').toLowerCase();
  const stateName = row.state_name || 'India';
  const catLower = (row.primary_category || '').toLowerCase();
  const tagsBlob = Array.isArray(row.tags) ? row.tags.join(' ').toLowerCase() : '';
  const combined = `${slug} ${nameLower} ${catLower} ${tagsBlob}`;
  const seasonNote = getStateSeasonNote(stateName);

  // Curated rich override for Chauler Fort (Nashik, Maharashtra)
  if (slug === 'chauler-fort-maharashtra' || nameLower.includes('chauler fort') || nameLower.includes('chaulher fort')) {
    return {
      description:
        row.short_summary && row.short_summary.trim().length > 55
          ? row.short_summary.trim()
          : 'Chauler Fort (also known as Chauragad or Chalheri) is a historic hill fortress rising to ~3,700 ft in the Satmala-Selbari mountain range near Satana (Baglan) in Nashik district, Maharashtra. Approached from the base village of Wadi Chaulher, the fort is renowned for its multi-gateway rock-cut entrance tunnel, ancient stone cisterns, cliffside escarpments, and sweeping views across neighbouring Baglan forts.',
      suggestedDuration: '3 to 4 hours (including ~1.5 hr ascent each way & plateau exploration)',
      whatToExpect:
        'Expect a ~3 km one-way hill trek from Wadi Chaulher (~1,711 ft elevation gain) passing through multiple fortified stone gateways, a rock-cut tunnel entrance, ancient water cisterns (including Moti Taake), shrines dedicated to Lord Chaurangnath and Lord Hanuman, and panoramic views of Salher, Mulher, and the Selbari-Dolbari range.',
      tips: [
        'Start the climb early in the morning (before 7:30 AM) so you ascend the exposed rock-cut steps before midday heat.',
        'Carry at least 2 litres of drinking water and packed snacks, as there are no shops or eateries at Wadi Chaulher or atop the fort.',
        'Wear sturdy trekking shoes with high-traction soles and exercise caution near unfenced cliff edges, especially during post-monsoon mist.',
      ],
      history:
        'Situated in the strategic Baglan region between Gujarat and the Deccan plateau, Chauler Fort was ruled by the Baglan Rathore kings before falling to Mughal forces in 1637, later becoming part of the Maratha Empire alongside Salher and Mulher until its capture by the British in 1818.',
      trivia: [
        'Stands at approximately 3,700 feet above sea level in the valley between the Girna and Aram rivers.',
        'Features a series of seven historic entrance gates and rock-cut water tanks carved directly into the basalt plateau.',
        'An annual village fair honoring Chaurangnath is held on Pithori Amavasya (August).',
        'Best visited from September to February when post-monsoon greenery and clear skies frame the Sahyadri peaks.',
      ],
      closures: [
        'Open year-round with no fixed weekly closing day; avoid trekking during heavy monsoon downpours or after sunset due to steep unlit escarpments.',
      ],
      publicTransport: [
        {
          mode: 'Nearest Railway Station',
          stationOrStop: 'Nashik Road (NK) or Manmad Junction (MMR)',
          walkOrRideTime: '~95-110 km by road via Satana',
        },
        {
          mode: 'State Bus & Local Jeep',
          stationOrStop: 'MSRTC bus from Nashik to Satana, onward bus/auto to Tilwan & Wadi Chaulher base village',
          walkOrRideTime: '~25 min from Tilwan',
        },
      ],
    };
  }

  const isFortOrHeritage =
    /fort|palace|heritage|monument|mahal|cave|stepwell|baoli|tomb|ruins|archaeological|citadel|garh|killa/.test(combined);
  const isTempleOrSpiritual =
    /temple|mandir|shrine|mosque|dargah|church|gurudwara|monastery|spiritual|pilgrim|jyotirlinga|peeth/.test(combined);
  const isNatureOrPark =
    /national park|wildlife|sanctuary|waterfall|lake|hill|peak|valley|garden|botanical|forest|trek|reserve|biosphere/.test(combined);
  const isBeachOrCoastal =
    /beach|island|coast|bay|lighthouse|sea|lagoon|backwater/.test(combined);
  const isMuseumOrCulture =
    /museum|gallery|science|planetarium|cultural|art|memorial/.test(combined);

  let suggestedDuration = '1.5 to 2.5 hours';
  let whatToExpect = `Explore ${row.name} in ${stateName}, featuring notable regional architecture, local cultural heritage, and scenic surroundings.`;
  let tips = [
    'Arrive in the early morning or late afternoon for cooler temperatures, softer photography light, and lighter crowds.',
    'Carry sufficient drinking water, sun protection, and comfortable walking shoes.',
    'Verify local entry timings, ticket counters, and camera rules on arrival as schedules can vary on public holidays.',
  ];
  let history = `${row.name} is a prominent ${row.primary_category || 'heritage and cultural'} destination in ${stateName}, showcasing the historical legacy and local identity of the region.`;
  let closures: string[] = [];
  const publicTransport = [
    {
      mode: 'Local Taxi / Auto-Rickshaw',
      stationOrStop: `Accessible via local cabs, auto-rickshaws, and state transport buses in ${stateName}`,
      walkOrRideTime: 'Varies by nearest city hub',
    },
    {
      mode: 'Intercity Rail / Air Connectivity',
      stationOrStop: `Connect via the nearest major Indian Railways junction or domestic airport in ${stateName}`,
      walkOrRideTime: 'Onward road transfer',
    },
  ];

  if (isFortOrHeritage) {
    suggestedDuration = '2 to 3.5 hours';
    whatToExpect = `Walk through historic fortifications, carved stone gateways, courtyards, ramparts, and elevated viewpoints at ${row.name} in ${stateName}.`;
    tips = [
      'Start early in the morning to explore open courtyards and ramparts before midday heat.',
      'Wear sturdy, non-slip footwear suitable for uneven stone steps and historic pathways.',
      'Carry drinking water and sun protection, especially at hilltop or sprawling fort complexes.',
    ];
    history = `${row.name} stands as an enduring architectural and historical landmark in ${stateName}, reflecting centuries of regional craftsmanship, governance, and strategic heritage.`;
    closures = [
      'Most heritage monuments remain open daily from sunrise to sunset; verify ASI or state tourism holiday notices before visiting.',
    ];
  } else if (isTempleOrSpiritual) {
    suggestedDuration = '1 to 2 hours';
    whatToExpect = `Experience traditional sacred architecture, intricate stone or wood carvings, devotional rituals, and peaceful courtyards at ${row.name}.`;
    tips = [
      'Dress modestly with shoulders and knees covered, and remove footwear at designated shoe counters before entering.',
      'Visit during early morning darshan or evening aarti hours for the most serene atmosphere.',
      'Check mobile phone and photography restrictions inside inner sanctums before entering.',
    ];
    closures = [
      'Open daily; afternoon break hours (typically ~12:30 PM to 4:00 PM) may apply at certain temples between morning and evening rituals.',
    ];
  } else if (isNatureOrPark) {
    suggestedDuration = '2.5 to 4 hours';
    whatToExpect = `Experience scenic landscapes, native flora and fauna, nature trails, and panoramic viewpoints around ${row.name} in ${stateName}.`;
    tips = [
      'Plan an early morning visit for clearer views, pleasant temperatures, and higher wildlife or birding activity.',
      'Carry drinking water, binoculars, and weather-appropriate layers.',
      'Stay on marked trails and follow local forest department or eco-tourism guidelines.',
    ];
    closures = [
      'Many Indian wildlife reserves and forest zones observe weekly rest days or seasonal monsoon closures (typically July to September).',
    ];
  } else if (isBeachOrCoastal) {
    suggestedDuration = '2 to 3 hours';
    whatToExpect = `Enjoy coastal breezes, shoreline walks, local seafood or snack shacks, and sunset views at ${row.name} in ${stateName}.`;
    tips = [
      'Late afternoon through sunset offers the best coastal lighting and cooler sea breezes.',
      'Follow local lifeguard flags and tide advisories before entering the water.',
      'Carry reef-safe sunscreen, sunglasses, and footwear suited for warm sand.',
    ];
  } else if (isMuseumOrCulture) {
    suggestedDuration = '1.5 to 2.5 hours';
    whatToExpect = `Browse curated galleries, historical artifacts, regional crafts, and cultural exhibits highlighting the heritage of ${stateName}.`;
    tips = [
      'Confirm weekly closing days before traveling, as many Indian museums close on Mondays or gazetted holidays.',
      'Allow extra time for audio guides, archival galleries, or cultural demonstrations.',
    ];
    closures = [
      'Typically closed on Mondays and major national holidays; check local gallery timings before arrival.',
    ];
  }

  const trivia = [
    ...(row.is_unesco ? ['Designated as a UNESCO World Heritage Site.'] : []),
    `Located in ${stateName}, India.`,
    seasonNote,
  ];

  const baseDesc =
    row.short_summary && row.short_summary.trim().length > 45
      ? row.short_summary.trim()
      : `${row.name} is a prominent ${row.primary_category || 'landmark'} attraction in ${stateName}, India, known for its regional significance, visitor appeal, and local heritage.`;

  return {
    description: baseDesc,
    suggestedDuration,
    whatToExpect,
    tips,
    history,
    trivia,
    closures,
    publicTransport,
  };
}

