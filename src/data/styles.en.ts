// Bản tiếng Anh cho nội dung chi tiết phong cách (src/data/styles.ts). Giữ cùng thứ tự mục với bản tiếng Việt.
import type { StyleDetail } from './styles';

type StyleCopy = Pick<StyleDetail, 'name' | 'headline' | 'intro' | 'story' | 'traits' | 'materials' | 'tips'> & {
  palette: string[];
  galleryAlts: string[];
};

export const STYLE_DETAILS_EN: Record<string, StyleCopy> = {
  'dong-duong': {
    name: 'Indochine',
    headline: 'Dark wood, white voile and *warm brass*',
    intro: 'Where the old Vietnamese house meets French colonial charm: deep-toned wood, restrained carving, brass handles and softly moving voile curtains.',
    story: [
      'Indochine style was born in the Saigon and Hanoi homes of the early twentieth century, where timber frames, patterned tiles, louvred shutters and brassware lived side by side. It needs no heavy carving: its elegance comes from deep wood tones, balanced proportions and a few carefully finished metal details.',
      "At Linh's we keep that spirit but edit it for today's apartments: slimmer table legs, flatter cabinet fronts and round brass handles as the only accent. The result is warm and layered, yet still airy.",
    ],
    traits: [
      { title: 'Deep-toned wood', text: 'Cockroach-wing brown and the reddish tones of padauk and rosewood, in a matte finish that keeps the grain.' },
      { title: 'Brass details', text: 'Round handles, hinges and feet in brass that grow more beautiful as they age.' },
      { title: 'Restrained curves', text: 'Scrolled altar ends, lightly turned legs and softened corners instead of ornate carving.' },
      { title: 'Fabric and light', text: 'Voile curtains, burgundy velvet cushions and blue-glazed ceramic lamps for a warm evening glow.' },
    ],
    palette: ['Cockroach-wing brown', 'Vermilion', 'Brass gold', 'Jade green', 'Ivory'],
    materials: ['Red padauk', 'Rosewood', 'Brass handles', 'Voile', 'Velvet', 'Blue-glazed ceramics'],
    tips: [
      'Choose one dark wood piece as the anchor of the room, such as a four-poster bed or a cabinet with brass handles, and keep walls and floor light.',
      'Low ceilings: favour raised legs and flat cabinet fronts so the room does not feel heavy.',
      'Add one patch of vermilion or jade with a painted cabinet or velvet cushions. One accent is enough.',
      'Warm 2700K bulbs with fabric or ceramic shades bring out the best in dark wood at night.',
    ],
    galleryAlts: [
      'Indochine four-poster bed with voile curtains',
      'Three-door wooden wardrobe with round brass handles',
      'Orange-red painted cabinet with brass handles',
      'Blue-glazed ceramic lamp against a vermilion wall',
      'Rosewood standing altar with scrolled ends',
    ],
  },
  'duong-dai': {
    name: 'Contemporary',
    headline: 'Fewer lines. More character.',
    intro: 'Clear forms and clean surfaces, pairing dark wood with stone, upholstery and abstract art: modern, but never cold.',
    story: ['Let light fall across the wood to bring out the grain. A single bold colour against a neutral palette gives the room its own character.'],
    traits: [
      { title: 'Clear forms', text: 'Square headboards, long low TV consoles, straight edges and neat joinery.' },
      { title: 'Material contrast', text: 'Dark wood, light stone and soft fabric, each surface with its own feel.' },
      { title: 'Art as the accent', text: 'One large abstract painting instead of many small decorations.' },
      { title: 'Neutral palette', text: 'Warm grey, cream and chocolate brown, with a touch of moss green or mustard.' },
    ],
    palette: ['Chocolate brown', 'Stone grey', 'Cream', 'Moss green', 'Mustard'],
    materials: ['Walnut', 'Ironwood (căm xe)', 'Marble', 'Linen upholstery', 'Matte metal'],
    tips: [
      'Keep the floor plan open: pick a long, low TV console and coffee table instead of many tall pieces.',
      'Add one stone-top piece, such as a coffee or side table, to balance the dark wood.',
      'Use warm grey or ivory walls as a backdrop for one large painting per room.',
      'Cream and linen upholstery on headboards and chairs softens the room.',
    ],
    galleryAlts: [
      'Contemporary bedroom with a square-headboard wooden bed and abstract art',
      'Slatted platform bed with a cream upholstered headboard',
      'Stone-top coffee table set with wooden legs in a living room',
      'Dining table with angled legs and clean lines',
      'Contemporary living room with a wooden sofa and a large painting',
    ],
  },
  'moc-mac': {
    name: 'Rustic',
    headline: 'Morning sun, natural wood, bare feet.',
    intro: 'Light wood with visible grain, rattan, rough-woven fabric and plenty of sunlight: a home that feels like a weekend in the countryside.',
    story: ['Sunlight through the window, the grain beneath your fingertips and the softness of fabric give the room a relaxed feel. Let natural wood set the tone.'],
    traits: [
      { title: 'Visible grain', text: 'Oak and ironwood in a matte oil finish, so you can feel the wood.' },
      { title: 'Slats and rattan', text: 'Slatted headboards, rattan seats and seagrass baskets add a gentle rhythm.' },
      { title: 'Low to the ground', text: 'Platform beds, low coffee tables and wooden stools invite relaxed floor seating.' },
      { title: 'Natural fabrics', text: 'Linen and raw cotton in terracotta, turmeric yellow and fresh leaf green.' },
    ],
    palette: ['Oak', 'Terracotta', 'Turmeric', 'Fresh leaf', 'Lime white'],
    materials: ['Oak', 'Ironwood (căm xe)', 'Woven rattan', 'Linen', 'Raw cotton', 'Unglazed ceramics'],
    tips: [
      'Keep windows open and use thin rough-linen curtains instead of heavy blackout drapes.',
      'Choose a low slatted platform bed: a small bedroom looks noticeably larger.',
      'Add a large-leaf plant and a seagrass rug to connect the wood with nature.',
      'Earth-toned cushions and throws (turmeric, brick red) warm the room without clutter.',
    ],
    galleryAlts: [
      'Sunlit rustic bedroom with a low wooden bed',
      'Turmeric and red cushions on a wooden bed',
      'Slatted solid wood platform bed in dappled sunlight',
      'Low wooden bed in a garden courtyard',
      'Oak bed with a striped slatted headboard',
    ],
  },
  'toi-gian': {
    name: 'Minimalist',
    headline: 'Fewer things, *more living*',
    intro: 'Every piece has a reason to be there: true proportions, flat surfaces and empty space planned as part of the design.',
    story: ['Choose pieces you use every day in proportions that suit the room. Space around each piece leaves room to move and lets the wood grain stand out.'],
    traits: [
      { title: 'True proportions', text: 'Sized for the room, leaving walkways of at least 80 cm.' },
      { title: 'Flat surfaces', text: 'Plain fronts, recessed or no handles, hidden joints.' },
      { title: 'Breathing room', text: 'Intentionally bare walls and visible floor beneath furniture give the eye a rest.' },
      { title: 'One wood tone', text: 'Choose one main wood colour for the whole home so it feels continuous.' },
    ],
    palette: ['Walnut', 'Sand beige', 'Ash grey', 'Milk white', 'Ink'],
    materials: ['Walnut', 'Ironwood (căm xe)', 'Oak', 'Plain cotton', 'Matte-glazed ceramics'],
    tips: [
      'Start by removing: keep what you use every day and put away what is only for display.',
      'Have cabinets and shelves made to fit wall alcoves exactly, leaving no dusty dead corners.',
      'Use one wood tone and at most two accent colours across the whole apartment.',
      'Favour tall, slender legs so as much floor as possible stays visible.',
    ],
    galleryAlts: [
      'Minimalist wooden bed with a single-panel headboard',
      'Wooden desk with slender legs',
      'Round solid wood dining table with angled legs',
      'Bedroom with a low slatted platform bed',
      'Square coffee table with a lower shelf',
    ],
  },
};

/** Áp bản tiếng Anh lên chi tiết phong cách (thiếu bản dịch → giữ tiếng Việt). */
export function localizeStyleDetail(d: StyleDetail): StyleDetail {
  const en = STYLE_DETAILS_EN[d.slug];
  if (!en) return d;
  return {
    ...d,
    name: en.name,
    headline: en.headline,
    intro: en.intro,
    story: en.story,
    traits: en.traits,
    materials: en.materials,
    tips: en.tips,
    palette: d.palette.map((p, i) => ({ ...p, name: en.palette[i] ?? p.name })),
    gallery: d.gallery.map((g, i) => ({ ...g, alt: en.galleryAlts[i] ?? g.alt })),
  };
}
