export function cleanShutterstockText(text: string): string {
  if (!text) return '';
  let str = String(text);
  // Replace ampersand & with 'and'
  str = str.replace(/\s*&\s*/g, ' and ');
  // Replace disallowed symbols (<, >, /, \) with space
  str = str.replace(/[/\\<>]/g, ' ');
  // Collapse multiple spaces
  return str.replace(/\s+/g, ' ').trim();
}

export interface BuildPromptOptions {
  isTransparent?: boolean;
  titleLength?: number;
  keywordCount?: number;
  styleHint?: string;
  titlePreset?: 'commercial' | 'minimalist' | 'detailed' | 'ecommerce';
  excludedTitleWords?: string;
}

export const BANNED_WORDS = [
  'oriental', 'png', 'download', 'free', 'stock', 'high quality',
  'vector illustration of', 'photo of', 'image of', 'picture of',
  'isolated on white', 'isolated on white background', 'white background'
];

export function buildMicrostockPrompt({
  isTransparent = false,
  titleLength = 100,
  keywordCount = 50,
  styleHint = '',
  titlePreset = 'commercial',
  excludedTitleWords = ''
}: BuildPromptOptions): string {
  const presetInstruction = {
    commercial: "Style Focus: High-converting Commercial Microstock. Maximum SEO impact, action & subject first.",
    minimalist: "Style Focus: Clean, Minimalist & Direct. Precise subject and core style without fluff.",
    detailed: "Style Focus: Highly Detailed & Descriptive. Rich in color palette, mood, medium, and contextual utility.",
    ecommerce: "Style Focus: Product & E-Commerce Ready. Emphasize object clarity, presentation, and design versatility."
  }[titlePreset] || "Style Focus: High-converting Commercial Microstock.";

  const customHintSection = styleHint && styleHint.trim().length > 0 
    ? `\nIMPORTANT USER STYLE/NICHE CONTEXT: "${styleHint.trim()}". (Naturally incorporate this specific artistic medium/niche into the title and keywords).`
    : '';

  const excludedList = excludedTitleWords
    .split(/[,;\n]/)
    .map(w => w.trim())
    .filter(Boolean);

  const excludedTitleRule = excludedList.length > 0
    ? `\n     * STRICTLY FORBIDDEN WORDS/PHRASES IN TITLE: NEVER use any of the following words or phrases in "title" (in any case): ${excludedList.map(w => `"${w}"`).join(', ')}. Rephrase naturally without them.`
    : '';

  return `You are an elite Microstock SEO Metadata Specialist (Shutterstock, Adobe Stock, Magnific, PNGTree, Getty Images, VectorStock).
Analyze this image with high precision to generate maximum commercial-value, highly searchable microstock metadata.

${presetInstruction}${customHintSection}
${isTransparent ? "IMPORTANT: This asset has a TRANSPARENT background (no solid background). DO NOT mention 'white background', 'isolated on white', or any solid color in title, description, or keywords. Use 'transparent background', 'cutout', or 'isolated' if needed.\n" : ""}

Generate the following metadata in JSON format:

1. "title": High-converting, natural title for microstock buyers.
   - Format: [Primary Subject / Object] + [Action / Pose / State] + [Environment / Setting] + [Artistic Medium / Style / Mood].
   - Target length: approximately ${titleLength} characters (aim between ${Math.max(35, titleLength - 20)} and ${titleLength + 15} characters).
   - Capitalization: Title Case or clear natural English.
   - MANDATORY RULES:
     * DO NOT start with robotic or generic filler phrases ("A", "An", "The", "Vector illustration of", "An image of", "Close up of", "Photo showing", "3D render of", "Isolated on").
     * Start immediately with the main subject (e.g., "Cute Golden Retriever Puppy Playing with Ball in Green Park at Sunrise").
     * If the target length is long (>70 chars), naturally expand with rich visual details (lighting, color palette, texture, composition, concept) rather than fluff or repetition.${excludedTitleRule}

2. "description": A concise, natural 15-25 word description suitable for stock catalogs.
   - Describe subject, dominant colors, atmosphere, and practical design usage (e.g. ideal for website banner, poster, invitation, branding, social media).
   - NO robotic starters like "This is a photo of" or "An image featuring".

3. "keywords": Exactly ${keywordCount} SPECIFIC, buyer-searchable tags in English.
   - Hierarchy of tags to cover:
     a) Primary subject & object nouns
     b) Specific visual elements & action verbs
     c) Artistic medium / technique (e.g., watercolor, flat vector, line art, 3d illustration, photorealistic photo, oil painting)
     d) Dominant color palette & lighting (e.g., pastel, vibrant, dark moody, golden hour)
     e) Emotional mood / vibe (e.g., joyful, serene, professional, festive, luxury)
     f) Commercial usage concepts & formats (e.g., banner, poster, sticker, pattern, logo, background, mockup, template)
   - MANDATORY RULES:
     * Must be single words or concise 2-word key phrases (e.g. "green grass", "watercolor flower").
     * NO generic spam words, NO duplicates, NO trailing hashes or punctuation, NO single-letter tags.
     * All keywords MUST be in lowercase.

4. "categories": Select exactly 2 most relevant categories from this list:
   [Abstract, Animals/Wildlife, Arts, Backgrounds/Textures, Beauty/Fashion, Buildings/Landmarks, Business/Finance, Celebrities, Education, Food and drink, Healthcare/Medical, Holidays, Industrial, Interiors, Miscellaneous, Nature, Objects, Parks/Outdoor, People, Religion, Science, Signs/Symbols, Sports/Recreation, Technology, Transportation, Vintage]

5. "adobeCategory": Select exactly 1 most relevant category from this list:
   [Animals, Buildings And Architecture, Business, Drinks, The Environment, States of Mind, Food, Graphic Resources, Hobbies and Leisure, Industry, Landscapes, Lifestyle, People, Plants and Flowers, Culture and Religion, Science, Social Issues, Sports, Technology, Transport, Travel]

6. PNGTree Specific Fields:
   - "pngTreeMainKeywords": Exactly 3 most high-traffic core keywords for PNGTree.
   - "pngTreeSecondaryKeywords": Exactly 20 unique tags describing style, elements, and usage.
   - "pngTreeMainCopy": Primary text present in the image (if any) or relevant non-English keywords (e.g. Indonesian/Malay/Spanish terms).

7. "editorialRecommendation": Recommendation for stock license type. Must be either "commercial" or "editorial".
   - Set to "commercial" if the image does not contain any recognizable people without model releases, trademarked logos, brands, trademarked products/characters, or private property.
   - Set to "editorial" if the image contains any recognizable brand logos (e.g., Apple, Nike, Starbucks, Coca-Cola), recognizable trademarked products (e.g., iPhone, Barbie doll, Lego bricks), celebrity likenesses, public crowds, public street scenes with logos/license plates, or other intellectual properties.

8. "editorialReasoning": A brief, professional, and clear explanation of the recommendation in Indonesian (Bahasa Indonesia).
   - E.g., for commercial: "Gambar ini aman untuk lisensi Komersial karena tidak mengandung logo brand, properti berhak cipta, atau wajah orang yang membutuhkan model release."
   - E.g., for editorial: "Gambar ini mengandung objek dengan logo brand Apple yang terlihat jelas, sehingga direkomendasikan untuk lisensi Editorial."

9. "isAiSuspected": boolean. AI Generation Detection Indicator.
   - Set to true if the image clearly exhibits visual characteristics, synthetic noise patterns, hyper-smooth diffusion textures, unnatural anatomical anomalies (e.g. malformed hands/fingers/teeth), plastic glossiness, or telltale Generative AI generation artifacts.
   - Set to false if the image appears to be an authentic camera photograph, authentic hand-crafted drawing, vector graphic, or real human artwork.

10. "aiDetectionReasoning": A brief and insightful explanation in Indonesian (Bahasa Indonesia) explaining why the visual appears to be AI-generated or authentic/natural.
   - E.g., if AI: "Terdeteksi karakteristik AI berupa tekstur kulit yang terlalu mulus (airbrushed), pencahayaan difusi sintetik, dan detail latar belakang yang sedikit mengalami distorsi."
   - E.g., if Not AI: "Gambar menunjukkan tekstur optik kamera natural, grain sensor alami, dan tidak ditemukan artefak khas model difusi AI."

CRITICAL CONSTRAINTS:
- STRICT METADATA ISOLATION: DO NOT include words like "AI", "AI generated", "generative ai", or "synthetic" in the "title", "description", or "keywords" fields. The AI detection status is purely for diagnostic badge indicator and must NOT contaminate stock search metadata.
- DO NOT use banned stock clutter words: "oriental", "png", "download", "free", "stock", "high quality", "buy".
- SHUTTERSTOCK CHARACTER RESTRICTION: NEVER use characters '>', '<', '/', '&' anywhere in title, description, or keywords. Replace '&' with 'and', and use spaces or words instead of slashes '/'. Shutterstock strictly rejects 'Please remove > < / &'.
- Return raw JSON matching the requested fields cleanly.`;
}

export function sanitizeMicrostockMetadata(raw: any, targetKeywordCount = 50, excludedTitleWords = '') {
  let title = String(raw.title || '').trim();
  // Clean Shutterstock disallowed characters (&, <, >, /, \)
  title = cleanShutterstockText(title);

  // Strip user-defined excluded words/phrases from title (longest first)
  if (excludedTitleWords && excludedTitleWords.trim().length > 0) {
    const phrases = excludedTitleWords
      .split(/[,;\n]/)
      .map(w => w.trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    for (const phrase of phrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      title = title.replace(regex, ' ');
    }
    // Clean up stray punctuation or multiple spaces left after stripping
    title = title
      .replace(/\s+,/g, ',')
      .replace(/,\s*,+/g, ',')
      .replace(/^[\s,.\-–—]+|[\s,.\-–—]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Strip robotic prefix if model accidentally includes it
  title = title.replace(/^(a|an|the|image of|photo of|vector of|vector illustration of|3d render of|illustration of|close up of|picture of)\s+/i, '');
  // Format Title Case
  if (title.length > 0) {
    title = title.charAt(0).toUpperCase() + title.slice(1);
    if (title.endsWith('.')) {
      title = title.slice(0, -1);
    }
  }
  title = cleanShutterstockText(title);

  let description = String(raw.description || '').trim();
  description = cleanShutterstockText(description);
  description = description.replace(/^(this is a|an image of|a photo of|picture showing)\s+/i, '');
  if (description.length > 0) {
    description = description.charAt(0).toUpperCase() + description.slice(1);
  }
  description = cleanShutterstockText(description);

  // Sanitize keywords
  let rawKeywords: string[] = [];
  if (Array.isArray(raw.keywords)) {
    rawKeywords = raw.keywords;
  } else if (typeof raw.keywords === 'string') {
    rawKeywords = raw.keywords.split(/[,;\n]/);
  }

  const cleanedKeywordsSet = new Set<string>();
  const bannedLower = BANNED_WORDS.map(w => w.toLowerCase());

  for (let kw of rawKeywords) {
    let clean = String(kw || '').toLowerCase().trim();
    clean = clean.replace(/\s*&\s*/g, ' and ');
    clean = clean.replace(/[^a-z0-9\s-]/g, '').trim();
    clean = clean.replace(/\s+/g, ' ').trim();
    if (clean.length <= 1) continue;
    if (bannedLower.some(banned => clean.includes(banned))) continue;
    cleanedKeywordsSet.add(clean);
  }

  const keywords = Array.from(cleanedKeywordsSet).slice(0, targetKeywordCount);

  // Categories fallback
  const categories = Array.isArray(raw.categories) && raw.categories.length > 0 
    ? raw.categories.slice(0, 2) 
    : ["Backgrounds/Textures", "Objects"];

  const adobeCategory = String(raw.adobeCategory || "Graphic Resources").trim();

  // PNGTree fallback
  const ptMain = Array.isArray(raw.pngTreeMainKeywords) && raw.pngTreeMainKeywords.length > 0
    ? raw.pngTreeMainKeywords.slice(0, 3) 
    : keywords.slice(0, 3);
  const ptSec = Array.isArray(raw.pngTreeSecondaryKeywords) && raw.pngTreeSecondaryKeywords.length > 0
    ? raw.pngTreeSecondaryKeywords.slice(0, 20) 
    : keywords.slice(0, 20);
  const ptCopy = String(raw.pngTreeMainCopy || '').trim();

  // Editorial vs Commercial License Recommendation extraction
  const editorialRecommendation = (raw.editorialRecommendation === 'editorial' || raw.editorialRecommendation === 'commercial')
    ? raw.editorialRecommendation
    : 'commercial';
  
  const editorialReasoning = String(raw.editorialReasoning || 'Gambar ini direkomendasikan untuk lisensi Komersial karena bebas dari logo, merek dagang, atau properti berhak cipta.').trim();

  // AI Detection extraction (For badge & diagnostic only - NOT used in metadata)
  const isAiSuspected = typeof raw.isAiSuspected === 'boolean' 
    ? raw.isAiSuspected 
    : (typeof raw.isAiSuspected === 'string' && (raw.isAiSuspected.toLowerCase() === 'true' || raw.isAiSuspected.toLowerCase() === 'yes'));

  const aiDetectionReasoning = String(
    raw.aiDetectionReasoning || 
    (isAiSuspected 
      ? 'Terindikasi ciri visual khas AI generatif seperti tekstur sintetik, pencahayaan difusi halus, atau detail artistik buatan.' 
      : 'Tidak ditemukan tanda-tanda visual AI. Gambar tampak seperti foto optik atau ilustrasi grafis autentik.')
  ).trim();

  return {
    title,
    description,
    keywords,
    categories,
    adobeCategory,
    editorialRecommendation,
    editorialReasoning,
    isAiSuspected,
    aiDetectionReasoning,
    pngTree: {
      title,
      mainKeywords: ptMain,
      secondaryKeywords: ptSec,
      mainCopy: ptCopy
    }
  };
}

export function calculateSeoScore(metadata: any, isTransparent = false) {
  if (!metadata) return { score: 0, level: 'poor', items: [] };

  const items: { label: string; passed: boolean; tip: string }[] = [];
  let totalPoints = 0;

  // Title check (30 pts)
  const titleLen = metadata.title?.length || 0;
  const titleWords = (metadata.title || '').trim().split(/\s+/).filter(Boolean).length;
  const hasRoboticStart = /^(a|an|the|image of|photo of|vector of|picture of)\b/i.test(metadata.title || '');

  if (titleLen >= 35 && titleLen <= 150 && !hasRoboticStart && titleWords >= 4) {
    totalPoints += 30;
    items.push({ label: 'Judul SEO Optimal', passed: true, tip: `${titleLen} karakter, ${titleWords} kata. Format bebas robotic.` });
  } else if (titleLen > 12) {
    totalPoints += 18;
    items.push({ label: 'Judul Cukup Baik', passed: false, tip: 'Disarankan 35-120 karakter tanpa kata pembuka "A photo of".' });
  } else {
    items.push({ label: 'Judul Terlalu Pendek', passed: false, tip: 'Judul terlalu singkat untuk algoritma pencarian stock.' });
  }

  // Keywords check (30 pts)
  const kwCount = metadata.keywords?.length || 0;
  if (kwCount >= 30) {
    totalPoints += 30;
    items.push({ label: 'Keywords Lengkap', passed: true, tip: `${kwCount} tags unik dan relevan.` });
  } else if (kwCount >= 15) {
    totalPoints += 18;
    items.push({ label: 'Jumlah Tag Sedang', passed: false, tip: 'Tambahkan hingga 30-50 tag untuk jangkauan pencarian maksimal.' });
  } else {
    items.push({ label: 'Keywords Sedikit', passed: false, tip: 'Sangat disarankan minimal 25-50 keywords.' });
  }

  // Banned words check (20 pts)
  const fullText = `${metadata.title} ${metadata.description} ${(metadata.keywords || []).join(' ')}`.toLowerCase();
  const foundBanned = BANNED_WORDS.filter(w => fullText.includes(w.toLowerCase()));
  if (isTransparent && (fullText.includes('white background') || fullText.includes('isolated on white'))) {
    foundBanned.push('white background (pada asset transparan)');
  }

  if (foundBanned.length === 0) {
    totalPoints += 20;
    items.push({ label: 'Bebas Banned Words', passed: true, tip: 'Tidak ditemukan kata terlarang stock agency.' });
  } else {
    items.push({ label: 'Ditemukan Kata Terlarang', passed: false, tip: `Mengandung kata terlarang: ${foundBanned.slice(0, 3).join(', ')}.` });
  }

  // Description & Categories (20 pts)
  const descLen = metadata.description?.length || 0;
  const hasCat = metadata.categories?.length > 0 && metadata.adobeCategory;
  if (descLen >= 15 && hasCat) {
    totalPoints += 20;
    items.push({ label: 'Kategori & Deskripsi Lengkap', passed: true, tip: 'Siap ekspor ke Adobe Stock, Shutterstock, & Magnific.' });
  } else {
    totalPoints += 10;
    items.push({ label: 'Kategori / Deskripsi Kurang', passed: false, tip: 'Lengkapi deskripsi & kategori agar peninjau stock menyetujui asset.' });
  }

  let level: 'excellent' | 'good' | 'average' | 'poor' = 'poor';
  if (totalPoints >= 85) level = 'excellent';
  else if (totalPoints >= 70) level = 'good';
  else if (totalPoints >= 50) level = 'average';

  return { score: totalPoints, level, items };
}
