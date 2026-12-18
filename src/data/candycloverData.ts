export interface ArticleTranslationFields {
  title?: string;
  leadHeading?: string;
  excerpt?: string;
  body?: string[];
}

export interface EditorialEntry {
  id: string;
  title: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  image?: string;
  artworkVariant?: 'vinyl' | 'waves' | 'prism' | 'monolith' | 'grid' | 'book';
  accentTone?: string;
  heroBgText?: string;
  leadHeading?: string;
  inlineImage?: string;
  inlineCaption?: string;
  callouts?: { title: string; body: string }[];
  bulletHighlights?: { bold: string; text: string }[];
  excerpt: string;
  body: string[];
  originalLyrics?: { label: string; lines: string[] }[];
  thaiLyrics?: { label: string; lines: string[] }[];
  tags?: string[];
  translations?: Partial<Record<'th' | 'en' | 'zh' | 'ja' | 'ko', ArticleTranslationFields>>;
}

export const LATEST_POSTS: EditorialEntry[] = [
  {
    id: 'latest-dice-fancon-tour',
    title: 'DICE THE ENTERTAINER : THE 1st THAILAND FANCON TOUR — รวมความประทับใจทัวร์แฟนคอนทั่วประเทศ',
    category: 'THE LATEST',
    author: 'PRIZE FOR DICE',
    date: 'November 18, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    heroBgText: 'THE ENTERTAINER',
    leadHeading: '10 หนุ่ม DICE ยกความสนุกและเพอร์ฟอร์แมนซ์เต็มรูปแบบออกเดินทางไปหา PRIZE ทั่วทุกภูมิภาคของไทย',
    excerpt:
      'เก็บตกทุกช่วงเวลาสำคัญจากทัวร์แฟนคอนครั้งแรกของ DICE ที่จัดเต็มทั้งสเตจเพลงฮิต โชว์พิเศษประจำแต่ละจังหวัด และเสียงเชียร์อบอุ่นจาก PRIZE',
    body: [
      'อีกหนึ่งก้าวสำคัญของบอยกรุ๊ป 10 คนจากค่าย SONRAY MUSIC เมื่อ DICE ออกเดินทางพบปะแฟนคลับทั่วประเทศใน DICE THE ENTERTAINER : THE 1st THAILAND FANCON TOUR ตั้งแต่อีสาน เหนือ กลาง ไปจนถึงภาคใต้ ไม่ว่าจะเป็นโคราช พิษณุโลก เชียงใหม่ และหาดใหญ่',
      'ตลอดทุกโชว์ ทั้งมิน อเล็กซ์ เจ อาโป จีซอง โอโบ ชีส แมดด็อก ออตโต้ และเฟรม ต่างพิสูจน์ชื่อคอนเซปต์ The Entertainer ด้วยพลังการแสดงสดที่ไม่มีตก ทั้งไลน์เต้นเฉียบคม เสียงร้องประสานที่มั่นคง และช่วงพูดคุยเกมสนุกๆ ที่ใกล้ชิดกับผู้ชมในฮอลล์',
      'บทความนี้รวบรวมไฮไลต์เซตลิสต์ ความน่ารักของสเตจพิเศษในแต่ละจังหวัด และความในใจที่สมาชิกฝากถึง PRIZE เพื่อบันทึกไว้เป็นความทรงจำสำคัญร่วมกัน'
    ],
    callouts: [
      {
        title: 'ICYMI: จิตวิญญาณของ The Entertainer',
        body: 'ทุกจังหวัดที่ DICE เดินทางไปไม่ได้เป็นเพียงการยกสเตจเดิมไปเล่นซ้ำ แต่คือการตั้งใจสร้างความทรงจำเฉพาะคืนนั้นให้ PRIZE ได้กลับบ้านพร้อมรอยยิ้ม'
      }
    ],
    bulletHighlights: [
      {
        bold: 'สเตจเปิดสุดเร้าใจ:',
        text: 'เรียงร้อยเพลงเปิดตัวและซิงเกิลจังหวะสนุกที่ปลุกพลังทั้งฮอลล์ให้ลุกขึ้นร้องตามตั้งแต่วินาทีแรก'
      },
      {
        bold: 'ช่วงใกล้ชิดกับ PRIZE:',
        text: 'มุกตลก กิจกรรม และคำทักทายภาษาถิ่นที่แสดงถึงความตั้งใจเตรียมตัวของทั้ง 10 คนในทุกเมือง'
      },
      {
        bold: 'โมเมนต์ท้ายโชว์:',
        text: 'ช่วงขอบคุณที่เต็มไปด้วยรอยยิ้มและน้ำตาแห่งความภูมิใจกับการเติบโตเคียงข้างแฟนคลับ'
      }
    ]
  },
  {
    id: 'latest-dice-possibilities',
    title: 'เจาะลึก ‘POSSIBILITIES’ อัลบั้มแรกของ DICE ที่เปิดประตูความเป็นไปได้ไร้ขีดจำกัด',
    category: 'THE LATEST',
    author: 'PRIZE FOR DICE',
    date: 'October 2, 2026',
    readTime: '6 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineImage: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    excerpt:
      'รวบรวมทุกเฉดสีทางดนตรีและแนวคิดการออกแบบของอัลบั้ม POSSIBILITIES ที่สะท้อนความหลากหลายเหมือนหน้าลูกเต๋าของ DICE',
    body: [
      '‘POSSIBILITIES’ คือบทสรุปของความกล้าทดลองและพัฒนาการทางดนตรีของ DICE ภายใต้บ้าน SONRAY MUSIC ถ่ายทอดภาพของเด็กหนุ่มทั้ง 10 คนที่ไม่ยอมถูกจำกัดอยู่ในกรอบสไตล์ใดสไตล์หนึ่ง',
      'จากแนวคิดที่เปรียบวงเหมือนลูกเต๋าซึ่งพลิกออกได้หลากหลายหน้า ทุกแทร็กในโปรเจกต์อัลบั้มนี้จึงพาผู้ฟังสลับอารมณ์ได้อย่างลื่นไหล ตั้งแต่เพลงแดนซ์พลังล้นอย่าง BANG! และ BILLIONAIRE ไปจนถึงโมเมนต์ละมุนอบอุ่นอย่าง y(our) song'
    ]
  },
  {
    id: 'latest-dice-subunits-2026',
    title: 'เมื่อลูกเต๋าทอยได้หลายหน้า: ทำความรู้จักโปรเจกต์ DICEBLUE และ DICERED ในปี 2026',
    category: 'THE LATEST',
    author: 'PRIZE FOR DICE',
    date: 'August 24, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'grid',
    accentTone: '#A78BFA',
    excerpt:
      'เปิดมุมมองใหม่ของสมาชิก DICE ผ่านสองเฉดสีที่แตกต่างอย่างชัดเจน ทั้งความนุ่มลึกของ DICEBLUE และความร้อนแรงเฉียบคมของ DICERED',
    body: [
      'หนึ่งในสีสันที่ทำให้ปี 2026 ของ DICE น่าตื่นเต้นเป็นพิเศษ คือการแตกไลน์ซับยูนิต DICEBLUE และ DICERED ที่เปิดพื้นที่ให้สมาชิกได้โชว์เสน่ห์เฉพาะตัวและเคมีคู่ใหม่ๆ อย่างเต็มที่',
      'ฝั่ง DICEBLUE ถ่ายทอดอารมณ์เท่ ลุ่มลึก และชวนหลงใหลผ่านผลงานอย่าง ลองกอด (smoke) และ รอ SIS (TER) ขณะที่ฝั่ง DICERED จุดประกายพลังจัดจ้านเฉียบคมใน ล็อกเป้า (LOCK PAO) ตอกย้ำว่าเมื่อรวมกัน 10 คนก็แข็งแกร่ง และเมื่อแยกยูนิตก็เปล่งประกายไม่แพ้กัน'
    ]
  },
  {
    id: 'latest-dice-teach-me',
    title: '‘สอนที (Teach Me)’ DICE feat. GALCHANIE — เสน่ห์ความขี้เล่นและเคมีทางเสียงที่ลงตัว',
    category: 'THE LATEST',
    author: 'PRIZE FOR DICE',
    date: 'July 14, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineImage: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'prism',
    accentTone: '#C084FC',
    excerpt:
      'การโคจรมาร่วมงานกันระหว่าง DICE และ GALCHANIE ในซิงเกิลฟังสบายที่ผสานความสดใสเข้ากับโทนเสียงอาร์แอนด์บีได้อย่างน่าประทับใจ',
    body: [
      '‘สอนที (Teach Me)’ พาผู้ฟังไปสัมผัสอีกหนึ่งด้านที่โตขึ้นและชวนยิ้มของ DICE โดยมีเสียงร้องอันเป็นเอกลักษณ์ของ GALCHANIE เข้ามาเติมเต็มมิติและสีสันให้กับท่วงทำนอง',
      'จังหวะที่โยกตามได้ง่ายบวกกับการรับส่งท่อนร้องอย่างเป็นธรรมชาติ ทำให้เพลงนี้กลายเป็นอีกหนึ่งแทร็กโปรดที่ PRIZE หยิบมาเปิดฟังซ้ำได้ในทุกช่วงเวลาของวัน'
    ]
  },
  {
    id: 'latest-dice-anniversary-2026',
    title: 'ครบรอบ 2 ปี ‘Mona Lisa’ — ย้อนรอยก้าวสำคัญของทั้ง 10 หนุ่ม DICE จากวันเดบิวต์สู่วันนี้',
    category: 'THE LATEST',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2026',
    readTime: '6 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineImage: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    excerpt:
      'นับตั้งแต่ 19 มีนาคม 2024 จนถึงวันนี้ 10 หนุ่มจาก 789TRAINEE เติบโตผ่านบทเพลง เวที และความทรงจำร่วมกับ PRIZE มามากมายแค่ไหน',
    body: [
      'ย้อนกลับไปวันที่ 19 มีนาคม 2024 วันแรกที่โลก T-POP ได้รู้จักชื่อของ DICE พร้อมซิงเกิลเปิดตัว Mona Lisa ไม่มีใครปฏิเสธได้ถึงแววตาที่เปี่ยมความมุ่งมั่นและพลังความสดใหม่ของสมาชิกทั้ง 10 คน',
      'ตลอดสองปีที่ผ่านมา พวกเขาปล่อยผลงานหลากแนวอย่างต่อเนื่อง สร้างฐานแฟนคลับ PRIZE ที่อบอุ่นและเหนียวแน่น และยังคงยึดมั่นในคำทักทายเดิมที่ทุกคนคุ้นเคยอย่าง “7 8 9 LET’S ROLL สวัสดีครับพวกเรา DICE”'
    ]
  }
];

export const ARIRANG_LYRICS: EditorialEntry[] = [
  {
    id: 'lyric-dice-mona-lisa',
    title: 'DICE – Mona Lisa [Debut Single]',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2024',
    readTime: '4 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    tags: ['#DICE', '#DebutSingle', '#MonaLisa'],
    excerpt: 'บันทึกความหมายและคอนเซปต์ซิงเกิลเดบิวต์อย่างเป็นทางการของ DICE ที่เปิดตัวทั้ง 10 คนสู่วงการ T-POP',
    body: [
      '‘Mona Lisa’ คือบทเปิดฉากที่แนะนำตัวตนของ DICE ด้วยซาวด์ป็อปร่วมสมัยจังหวะจัดจ้านและคอนเซปต์งานศิลปะอันน่าค้นหา ถ่ายทอดความหลงใหลต่อเสน่ห์ที่ละสายตาไม่ได้เหมือนภาพวาดโมนาลิซ่า',
      'ความโดดเด่นของเพลงอยู่ที่การแบ่งท่อนให้สมาชิกทั้ง 10 คนได้เปล่งประกายทั้งโวคอล แร็ป และเบรกแดนซ์อันทรงพลังบนเวทีเดบิวต์โชว์เคส'
    ],
    originalLyrics: [
      {
        label: 'Song Profile',
        lines: [
          'Artist: DICE (SONRAY MUSIC)',
          'Release: 19 March 2024 (Debut Single)',
          'Mood: Confident · Conceptual Pop · High-Energy'
        ]
      }
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'เปรียบเสน่ห์ของคนที่ชวนหลงใหลดั่งผลงานศิลปะชิ้นเอกอย่างโมนาลิซ่า',
          'สื่อถึงความมั่นใจและความพร้อมของเด็กหนุ่มทั้ง 10 คนในการก้าวขึ้นสู่เวทีแรก',
          'จังหวะสนุกชวนโยก พร้อมท่อนจำที่ทำให้แฟนคลับส่งเสียงเชียร์ได้ตั้งแต่ครั้งแรกที่ฟัง'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-hey-i-like-u',
    title: 'DICE – โคตรชอบเลยอ่ะ (Hey! I Like U)',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'June 26, 2024',
    readTime: '3 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'prism',
    accentTone: '#BA86FB',
    tags: ['#DICE', '#HeyILikeU'],
    excerpt: 'ซิงเกิลที่ 2 สุดสดใสที่ปลดปล่อยมุมขี้เล่น ขี้อ้อน และพลังทีนป็อปแบบเต็มพิกัด',
    body: [
      'หลังจากโชว์ความเท่ในซิงเกิลแรก DICE พลิกมู้ดมาสู่ความสดใสน่ารักด้วย ‘โคตรชอบเลยอ่ะ (Hey! I Like U)’ เพลงป็อปจังหวะร่าเริงที่บอกเล่าอาการตกหลุมรักแบบเก็บไม่อยู่ของวัยรุ่น',
      'ท่าเต้นที่จำง่ายและจังหวะติดหูทำให้เพลงนี้กลายเป็นขวัญใจในทุกเวทีงานอีเวนต์และเฟสติวัล'
    ],
    originalLyrics: [
      {
        label: 'Song Profile',
        lines: [
          'Artist: DICE (SONRAY MUSIC)',
          'Release: 26 June 2024 (2nd Single)',
          'Mood: Playful · Bright · Teen Pop'
        ]
      }
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ถ่ายทอดความรู้สึกแอบปลื้มที่ตรงไปตรงมา สดใส และเปี่ยมพลังบวก',
          'ดนตรีจังหวะกระฉับกระเฉง ชวนให้เผลอยิ้มและโยกตามไปพร้อมกับทั้ง 10 หนุ่ม'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-trap-u',
    title: 'DICE – TRAP U',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'August 28, 2024',
    readTime: '3 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#A855F7',
    tags: ['#DICE', '#TRAPU'],
    excerpt: 'การพลิกโฉมสู่ภาพลักษณ์ดุดันเฉียบคม พร้อมซาวด์ฮิปฮอป-เออร์เบินและไลน์เต้นทรงพลัง',
    body: [
      '‘TRAP U’ ซิงเกิลที่ 3 ที่ยกระดับเพอร์ฟอร์แมนซ์ของ DICE ให้คมเข้มขึ้นอย่างเห็นได้ชัด โดดเด่นด้วยบีตหนักแน่น ไดนามิกท่อนแร็ปอันดุเดือด และสายตาสะกดเวที',
      'เป็นอีกหนึ่งเพลงสำคัญที่พิสูจน์ว่า DICE สามารถสลับขั้วอารมณ์จากความสดใสมาสู่ความเท่ได้อย่างสมบูรณ์แบบ'
    ],
    originalLyrics: [
      {
        label: 'Song Profile',
        lines: [
          'Artist: DICE (SONRAY MUSIC)',
          'Release: 28 August 2024 (3rd Single)',
          'Mood: Fierce · Urban Hip-Hop · Sharp Performance'
        ]
      }
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'เล่าถึงเสน่ห์ที่ชวนดึงดูดและเกมความรู้สึกที่ยากจะถอนตัว',
          'เสริมอารมณ์ด้วยท่วงท่าการเต้นพร้อมเพรียงและเบรกแดนซ์สุดเดือด'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-yes-man',
    title: 'DICE – YES MAN',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'October 12, 2024',
    readTime: '3 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'waves',
    accentTone: '#8B5CF6',
    tags: ['#DICE', '#YESMAN'],
    excerpt: 'ซิงเกิลที่ 4 ที่ผสานป็อปเข้ากับกลิ่นอายบูมแบปสุดกวนและจังหวะชวนแดนซ์',
    body: [
      '‘YES MAN’ นำเสนอกรูฟป็อปผสมบูมแบปที่มีเอกลักษณ์ สนุก กวน และมีเสน่ห์เฉพาะตัวในแบบของ DICE พร้อมเรื่องราวของคนที่พร้อมตอบตกลงให้เธอเสมอไม่ว่าจะขออะไร',
      'เป็นอีกหนึ่งเพลงที่โชว์ความเข้าขากันของจังหวะการร้องและเอนเนอร์จี้อันล้นเหลือบนเวทีสด'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'พร้อมเซย์เยสให้ทุกคำขอด้วยความเต็มใจในสไตล์ขี้เล่นแต่จริงใจ',
          'จังหวะกรูฟชวนขยับ ผสมผสานความเท่ของโอลด์สคูลฮิปฮอปเข้ากับความป็อป'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-comeback-no-comeback',
    title: 'DICE – พูดไม่ฟัง (Comeback No Comeback)',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'December 5, 2024',
    readTime: '4 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'vinyl',
    accentTone: '#BA86FB',
    tags: ['#DICE', '#พูดไม่ฟัง'],
    excerpt: 'เพลงอารมณ์ช้ำแต่ติดหูที่สะท้อนความขัดแย้งระหว่างเหตุผลกับหัวใจที่ไม่ยอมตัดใจ',
    body: [
      'ปิดท้ายปีแรกอย่างน่าจดจำด้วย ‘พูดไม่ฟัง (Comeback No Comeback)’ เพลงที่ชวนคนฟังอินไปกับความรู้สึกของคนที่รู้ตัวดีว่าไม่ควรกลับไป แต่หัวใจก็ยังดื้อดึงไม่ยอมฟังเหตุผล'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ถ่ายทอดความย้อนแย้งในใจเมื่อความคิดถึงชนะเหตุผลทุกครั้ง',
          'เปิดโอกาสให้โวคอลไลน์ได้โชว์อารมณ์เศร้าที่โตและลึกซึ้งขึ้นกว่าเดิม'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-bang',
    title: 'DICE – BANG! [POSSIBILITIES]',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'February 20, 2025',
    readTime: '3 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'grid',
    accentTone: '#C084FC',
    tags: ['#DICE', '#POSSIBILITIES', '#BANG'],
    excerpt: 'ระเบิดพลังความมั่นใจและซาวด์สุดเดือดที่ออกแบบมาเพื่อเขย่าทุกสเตจ',
    body: [
      '‘BANG!’ โดดเด่นด้วยพลังเสียงและจังหวะที่พุ่งทะยานเหมือนการประกาศศักดาบทใหม่ของ DICE ในปี 2025 เต็มไปด้วยแรงปะทะและความเร้าใจตั้งแต่ต้นจนจบเพลง'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'พลังแห่งความกล้าและความมั่นใจที่พร้อมจะสร้างแรงสั่นสะเทือนทุกครั้งที่ก้าวขึ้นเวที',
          'หนึ่งในแทร็กไฮไลต์ที่เร่งอะดรีนาลีนสูงสุดในโชว์คอนเสิร์ตของ DICE'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-why',
    title: 'DICE – ยิ่งคบยิ่งไม่รัก (Why?)',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'May 12, 2025',
    readTime: '4 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#9333EA',
    tags: ['#DICE', '#Why', '#ยิ่งคบยิ่งไม่รัก'],
    excerpt: 'คำถามเจ็บปวดของความสัมพันธ์ที่ค่อยๆ จางหาย ผ่านการถ่ายทอดอารมณ์ที่อ่อนโยนและเข้าถึงใจ',
    body: [
      '‘ยิ่งคบยิ่งไม่รัก (Why?)’ เผยอีกด้านที่เปราะบางและละเมียดละไมของ DICE ด้วยเมโลดี้ที่ขับเน้นความรู้สึกโหยหาและคำถามเงียบๆ ที่ค้างคาอยู่ในความสัมพันธ์'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ตั้งคำถามถึงระยะห่างที่ค่อยๆ ก่อตัวขึ้นทั้งที่ยังอยู่ข้างกัน',
          'โดดเด่นด้วยการไล่ระดับอารมณ์เสียงร้องและท่อนประสานสุดบาดใจ'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-your-song',
    title: 'DICE – y(our) song (อยากแชร์เพลงรักทุกเพลงให้เธอ)',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'August 15, 2025',
    readTime: '4 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    tags: ['#DICE', '#yoursong', '#PRIZE'],
    excerpt: 'บทเพลงรักแสนอบอุ่นที่ชวนให้อยากส่งต่อทุกท่วงทำนองดีๆ ให้คนสำคัญในทุกวัน',
    body: [
      'แค่ชื่อเพลงก็สัมผัสได้ถึงความอบอุ่นแล้วสำหรับ ‘อยากแชร์เพลงรักทุกเพลงให้เธอ อยากแชร์เพลงรักให้เธอทุกวัน y(our) song’ ที่ถ่ายทอดความรู้สึกอยากแบ่งปันช่วงเวลาเล็กๆ ในแต่ละวันกับคนที่รัก ราวกับเป็นเพลงแทนใจระหว่าง DICE และ PRIZE'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'การส่งเพลงรักให้ใครสักคนคือวิธีบอกคิดถึงที่เรียบง่ายและอ่อนโยนที่สุด',
          'เมโลดี้อบอุ่นฟังสบาย ชวนเปิดคลอในวันที่อยากเติมรอยยิ้มให้หัวใจ'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-billionaire',
    title: 'DICE – BILLIONAIRE [POSSIBILITIES]',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'November 8, 2025',
    readTime: '3 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'prism',
    accentTone: '#A78BFA',
    tags: ['#DICE', '#POSSIBILITIES', '#BILLIONAIRE'],
    excerpt: 'ซาวด์สุดเท่ที่เล่นกับความทะเยอทะยาน จังหวะสนุก และความมั่นใจเกินร้อย',
    body: [
      '‘BILLIONAIRE’ เติมสีสันความหรูหราและขี้เล่นให้กับจักรวาลเพลงของ DICE ด้วยกรูฟที่ติดหูและแอดลิบที่ชวนให้ทั้งฮอลล์ร้องตามไปพร้อมกัน'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'เสน่ห์แห่งความมั่นใจและความรู้สึกมั่งคั่งเมื่อมีพลังใจดีๆ อยู่รอบตัว',
          'บีตชวนโยกที่ลงตัวทั้งตอนเปิดฟังเดี่ยวและชมเพอร์ฟอร์แมนซ์บนเวที'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-swipe-up',
    title: 'DICE – SWIPE UP',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'February 10, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'grid',
    accentTone: '#BA86FB',
    tags: ['#DICE', '#SWIPEUP'],
    excerpt: 'แทร็กจังหวะร่วมสมัยปี 2026 ที่หยิบภาษายุคดิจิทัลมาเล่าเรื่องความสนใจได้อย่างมีสีสัน',
    body: [
      '‘SWIPE UP’ เปิดปี 2026 ด้วยซาวด์โมเดิร์นสดใหม่ จังหวะสนุกฉับไว สะท้อนตัวตนคนรุ่นใหม่ของ DICE ที่เข้าถึงง่ายและเต็มไปด้วยเสน่ห์เฉพาะตัว'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ชวนปัดขึ้นเพื่อเข้ามาทำความรู้จักโลกที่เต็มไปด้วยสีสันของ DICE',
          'จังหวะสนุกทันสมัย เหมาะกับเพลย์ลิสต์เพิ่มพลังระหว่างวัน'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-not-that-bad',
    title: 'DICE – แค่อกยังไม่เท่าไหล่ (Not That Bad)',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'April 18, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'vinyl',
    accentTone: '#C084FC',
    tags: ['#DICE', '#NotThatBad'],
    excerpt: 'ชื่อเพลงกวนๆ ชวนจำกับมุมมองความรักอารมณ์ดีที่ยิ้มรับได้แม้ยังไม่เพอร์เฟกต์',
    body: [
      '‘แค่อกยังไม่เท่าไหล่ (Not That Bad)’ โดดเด่นตั้งแต่ชื่อเพลงที่หยิบอารมณ์ขันแบบไทยมาผสมผสานกับซาวด์ป็อปฟังเพลิน ถ่ายทอดเสน่ห์ความน่ารักเป็นกันเองของสมาชิกทั้ง 10 คน'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ถึงจะยังไม่สมบูรณ์แบบหรือยังมีเรื่องให้เขิน แต่ก็ไม่ได้แย่ขนาดนั้นสักหน่อย',
          'ความสดใสอารมณ์ดีที่ช่วยคลายเครียดและทำให้ยิ้มได้ทุกครั้งที่ฟัง'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-season',
    title: 'DICE – SEASON',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'May 29, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#8B5CF6',
    tags: ['#DICE', '#SEASON'],
    excerpt: 'บทเพลงแห่งการเปลี่ยนผ่านของฤดูกาลและความทรงจำที่ยังคงงดงามเสมอ',
    body: [
      '‘SEASON’ เปรียบช่วงเวลาและการเติบโตเข้ากับการหมุนเวียนของฤดูกาล นำเสนอท่วงทำนองละมุนละไมที่ชวนให้หยุดพักและนึกถึงใครบางคนที่เดินผ่านแต่ละฤดูมาด้วยกัน'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ไม่ว่าฤดูกาลจะหมุนเปลี่ยนไปกี่ครั้ง ความทรงจำที่มีร่วมกันยังคงชัดเสมอ',
          'บรรยากาศอบอุ่นปนความคิดถึงที่เหมาะกับการเปิดฟังยามเย็น'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-so-dern',
    title: 'DICE – โซ๊ะ เดิ้น (SO DERN)',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'June 30, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'waves',
    accentTone: '#A855F7',
    tags: ['#DICE', '#SODERN'],
    excerpt: 'ความจัดจ้านสไตล์ T-POP ที่สนุก สด และสร้างสีสันเกินต้านในทุกท่อน',
    body: [
      '‘โซ๊ะ เดิ้น (SO DERN)’ กล้าหยิบกลิ่นอายภาษาและจังหวะอันมีชีวิตชีวามาร้อยเรียงเป็นซาวด์ป็อปสมัยใหม่ที่ทั้งเท่และสนุกสุดเหวี่ยง'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'ความโดดเด่นแบบไม่ต้องพยายามและอารมณ์สนุกแบบจัดเต็มในสไตล์ DICE',
          'เพิ่มจังหวะคึกคักให้กับเพลย์ลิสต์และสเตจโชว์สดได้อย่างลงตัว'
        ]
      }
    ]
  },
  {
    id: 'lyric-dice-teach-me',
    title: 'DICE – สอนที (Teach Me) feat. GALCHANIE',
    category: 'LYRICS',
    author: 'PRIZE FOR DICE',
    date: 'July 14, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'prism',
    accentTone: '#BA86FB',
    tags: ['#DICE', '#GALCHANIE', '#TeachMe'],
    excerpt: 'ซิงเกิลร่วมงานสุดพิเศษที่ผสานความนุ่มนวลและขี้เล่นระหว่าง DICE กับ GALCHANIE',
    body: [
      '‘สอนที (Teach Me)’ ถ่ายทอดความรู้สึกของคนที่อยากเรียนรู้วิธีเข้าไปอยู่ในใจเธอ ผ่านการประสานเสียงอันลงตัวระหว่างทั้ง 10 หนุ่ม DICE และ GALCHANIE'
    ],
    thaiLyrics: [
      {
        label: 'โน้ตความหมาย & บรรยากาศเพลง',
        lines: [
          'คำอ้อนน่ารักๆ ขอให้เธอช่วยสอนวิธีเอาชนะใจในแบบที่ไม่เก้อเขิน',
          'โทนเพลงละมุนฟังสบาย พร้อมเคมีเสียงร้องที่ชวนตกหลุมรักตั้งแต่ครั้งแรก'
        ]
      }
    ]
  }
];

export const STORY_CARDS: EditorialEntry[] = [
  {
    id: 'story-dice-789-journey',
    title: 'จากห้องซ้อม 789TRAINEE สู่แสงไฟเวที: เรื่องราวการเดินทางของ DICE ทั้ง 10 คน',
    category: 'THE STORY',
    author: 'PRIZE Editorial',
    date: 'April 12, 2025',
    readTime: '6 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    heroBgText: '789 TO DICE',
    leadHeading: 'ทุกหยาดเหงื่อในห้องซ้อมและการไม่ยอมแพ้ต่อความฝัน คือจุดเริ่มต้นของบอยกรุ๊ป 10 คนที่ชื่อว่า DICE',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt:
      'ย้อนมองมิตรภาพ ความพยายาม และวินาทีที่อดีตผู้เข้าแข่งขัน 789 SURVIVAL กลับมารวมตัวกันเป็นหนึ่งเดียวภายใต้ชื่อ DICE',
    body: [
      'ก่อนจะก้าวขึ้นมาจับไมค์และเปล่งเสียงแนะนำตัวพร้อมกันในฐานะ DICE สมาชิกทั้ง 10 คน — มิน อเล็กซ์ เจ อาโป จีซอง โอโบ ชีส แมดด็อก ออตโต้ และเฟรม — ต่างผ่านเส้นทางการฝึกฝนอันเข้มข้นและบททดสอบทางอารมณ์มากมายจากรายการ 789 SURVIVAL ในฐานะ 789TRAINEE',
      'ช่วงเวลาหลังจากรายการจบลงคือบทพิสูจน์หัวใจที่แท้จริง พวกเขายังคงเดินเข้าห้องซ้อมทุกวัน ฝึกฝนทั้งการร้อง การเต้น การแร็ป และการสื่อสารบนเวที เพื่อรอวันที่โอกาสครั้งสำคัญจะเดินทางมาถึง',
      'เมื่อค่าย SONRAY MUSIC ประกาศเปิดตัววง DICE อย่างเป็นทางการ เรื่องราวของทั้ง 10 คนจึงไม่ใช่แค่การเดบิวต์ของบอยกรุ๊ปหน้าใหม่ หากแต่เป็นเครื่องยืนยันว่าความพยายามที่ไม่เคยหยุดยั้งจะพาเรามาพบกับเวทีที่เป็นของเราเสมอ',
      'และเพราะทุกคนเติบโตเคียงข้างกันมาตั้งแต่ยังเป็นเด็กฝึก ความเข้าใจและเคมีระหว่างสมาชิกจึงกลายเป็นเสน่ห์สำคัญที่แฟนคลับ PRIZE สัมผัสได้ทันทีทั้งบนเวทีและหลังกล้อง'
    ],
    callouts: [
      {
        title: 'ICYMI: เพราะเราไม่มีช้อยส์ไม่สำเร็จ',
        body: 'ความมุ่งมั่นที่จะทำให้เต็มที่ในทุกโอกาสคือแรงผลักดันที่ทำให้ DICE กล้าลองสิ่งใหม่ๆ และเติบโตขึ้นในทุกคัมแบ็กอย่างน่าภาคภูมิใจ'
      }
    ],
    bulletHighlights: [
      {
        bold: 'พื้นฐานจาก 789TRAINEE:',
        text: 'ประสบการณ์การฝึกร่วมกันทำให้ทั้ง 10 คนมีจังหวะการเต้นที่พร้อมเพรียงและรู้ใจกันบนเวที'
      },
      {
        bold: '10 คาแรกเตอร์ที่แตกต่าง:',
        text: 'แต่ละคนมีสีสันเฉพาะตัว ทั้งโวคอล แร็ป แดนซ์ และวาไรตี้ ที่หลอมรวมกันอย่างลงตัว'
      },
      {
        bold: 'แรงใจจาก PRIZE:',
        text: 'แฟนคลับที่เฝ้ารอตั้งแต่วันแรกจนถึงวันนี้คือรางวัลล้ำค่าที่สุดในการเดินทางของวง'
      }
    ]
  },
  {
    id: 'story-dice-your-song',
    title: 'y(our) song — บทเพลงรักที่อยากแชร์ให้ PRIZE ฟังซ้ำในทุกๆ วัน',
    category: 'THE STORY',
    author: 'dice.note',
    date: 'September 3, 2025',
    readTime: '5 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    heroBgText: 'Y(OUR) SONG',
    leadHeading: 'เมื่อบทเพลงรักไม่ได้เป็นแค่ของคนคนเดียว แต่กลายเป็นพื้นที่แห่งความทรงจำร่วมกันของ DICE และ PRIZE',
    inlineImage: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt:
      'ความเรียงเล็กๆ ว่าด้วยความอบอุ่นของเพลง y(our) song และการเชื่อมต่อหัวใจผ่านท่วงทำนองที่เรียบง่าย',
    body: [
      'ในวันที่ชีวิตหมุนเร็วและเต็มไปด้วยเรื่องให้กังวล การได้กดส่งเพลงโปรดให้ใครสักคนฟังพร้อมข้อความสั้นๆ คือความห่วงใยที่เรียบง่ายแต่มีความหมายอย่างไม่น่าเชื่อ',
      'y(our) song ของ DICE จับความรู้สึกนั้นมาถ่ายทอดด้วยเสียงร้องที่นุ่มนวลและจริงใจ จนไม่ว่าใครที่เปิดฟังต่างก็รู้สึกเหมือนมีเพื่อนสนิทคอยส่งรอยยิ้มและกำลังใจให้ในทุกเช้า',
      'จากคำว่า your song ที่กลายเป็น our song สะท้อนสายสัมพันธ์ที่ DICE และ PRIZE คอยเติมเต็มให้กันและกันเสมอมา'
    ],
    callouts: [
      {
        title: 'ICYMI: เพลงแทนใจในทุกวันธรรมดา',
        body: 'บางครั้งกำลังใจที่ดีที่สุดไม่ได้มาในรูปแบบของถ้อยคำยิ่งใหญ่ แต่อยู่ในเพลงรักหนึ่งเพลงที่เรารู้ว่าอีกฝ่ายตั้งใจมอบให้'
      }
    ]
  },
  {
    id: 'story-dice-rotating-leader',
    title: 'ระบบลีดเดอร์หมุนเวียน — เสน่ห์ของการเติบโตและพึ่งพากันในแบบฉบับ DICE',
    category: 'THE STORY',
    author: 'rollwithdice',
    date: 'June 20, 2025',
    readTime: '5 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    artworkVariant: 'prism',
    accentTone: '#C084FC',
    heroBgText: 'TEAMWORK',
    leadHeading: 'จากมินสู่เจ — มองแนวคิดการผลัดเปลี่ยนบทบาทลีดเดอร์ที่เปิดโอกาสให้ทุกคนได้เรียนรู้และรับผิดชอบร่วมกัน',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt:
      'ทำความเข้าใจระบบลีดเดอร์หมุนเวียนของ DICE ที่สะท้อนความเชื่อใจ การรับฟัง และความเป็นทีมเดียวกันของสมาชิกทั้ง 10 คน',
    body: [
      'หนึ่งในเอกลักษณ์ที่น่าสนใจของ DICE คือการเลือกใช้ระบบลีดเดอร์หมุนเวียน โดยเริ่มต้นที่มินในช่วงแรกก่อนส่งต่อหน้าที่ให้เจ แนวคิดนี้สะท้อนภาพการทำงานเป็นทีมที่ไม่ได้ผลักภาระไว้ที่ใครเพียงคนเดียว',
      'การได้สลับกันทำหน้าที่ผู้นำและผู้สนับสนุนช่วยให้สมาชิกแต่ละคนเข้าใจมุมมองของกันและกันมากขึ้น พร้อมทั้งเปิดพื้นที่ให้ทุกคนได้พัฒนาศักยภาพในจังหวะเวลาที่เหมาะสม',
      'ท้ายที่สุด ไม่ว่าใครจะรับตำแหน่งลีดเดอร์ในแต่ละช่วงเวลา สิ่งที่ไม่เคยเปลี่ยนคือสายตาที่คอยประคองและเดินเคียงข้างกันของทั้ง 10 คนเสมอ'
    ]
  },
  {
    id: 'story-dice-debut-night',
    title: 'ค่ำคืน 19 มีนาคม 2024: วินาทีแรกที่เสียง “7 8 9 LET’S ROLL สวัสดีครับพวกเรา DICE” ดังขึ้น',
    category: 'THE STORY',
    author: 'PRIZE Editorial',
    date: 'March 22, 2024',
    readTime: '5 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    artworkVariant: 'monolith',
    accentTone: '#A78BFA',
    heroBgText: 'DEBUT DAY',
    leadHeading: 'ย้อนบันทึกความตื่นเต้น รอยยิ้ม และเสียงกรี๊ดในงานเดบิวต์โชว์เคสของ DICE',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt:
      'ความทรงจำแห่งวันแรกที่ลูกเต๋าทั้ง 10 หน้าเริ่มหมุนอย่างเป็นทางการต่อหน้าแฟนคลับที่เฝ้ารอคอย',
    body: [
      'วินาทีที่แสงไฟในงานเดบิวต์โชว์เคสสว่างขึ้นและทั้ง 10 หนุ่มปรากฏตัวพร้อมซิงเกิล Mona Lisa เสียงปรบมือและเสียงเชียร์จากผู้ชมได้กลายเป็นคำตอบที่งดงามที่สุดสำหรับการรอคอยอันยาวนาน',
      'วันที่ 19 มีนาคม 2024 จึงไม่ได้เป็นเพียงวันปล่อยเพลงแรก แต่คือจุดเริ่มต้นของคำสัญญาที่จะเดินหน้าสร้างความทรงจำบทใหม่ร่วมกันระหว่าง DICE และ PRIZE ต่อไปเรื่อยๆ'
    ]
  }
];

export const STORY_ARCHIVE_LIST: EditorialEntry[] = [
  {
    id: 'list-story-mona-lisa-era',
    title: 'ย้อนฟัง ‘Mona Lisa’ ในวันนี้: รอยยิ้มแรกที่พาเรามาตกหลุมรัก DICE',
    category: 'THE STORY',
    author: 'dice.note',
    date: 'March 19, 2025',
    readTime: '4 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    heroBgText: 'MONA LISA',
    leadHeading: 'กลับไปเปิดเพลงเดบิวต์อีกครั้งแล้วมองดูระยะทางที่ DICE เติบโตขึ้นมาด้วยหัวใจที่ภูมิใจ',
    inlineImage: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'กลับไปเปิดเพลงเดบิวต์อีกครั้งแล้วมองดูระยะทางที่ DICE เติบโตขึ้นมาด้วยหัวใจที่ภูมิใจ',
    body: [
      'ทุกครั้งที่อินโทรของ Mona Lisa ดังขึ้น ภาพความสดใหม่และความมุ่งมั่นของเด็กหนุ่ม 10 คนในวันเดบิวต์ก็หวนกลับมาชัดเจนเสมอ',
      'แม้เวลาจะผ่านไปและวงจะมีเพลงใหม่หลากหลายสไตล์มากขึ้น แต่ Mona Lisa ก็ยังคงเป็นหมุดหมายแรกที่ชวนให้ PRIZE ระลึกถึงเหตุผลที่เริ่มต้นรักวงนี้'
    ]
  },
  {
    id: 'list-story-10-colors',
    title: '10 หน้าของลูกเต๋า: รวมเสน่ห์และบทบาทที่เติมเต็มกันของสมาชิก DICE ทั้ง 10 คน',
    category: 'THE STORY',
    author: 'PRIZE Editorial',
    date: 'January 18, 2026',
    readTime: '7 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    heroBgText: '10 MEMBERS',
    leadHeading: 'มิน อเล็กซ์ เจ อาโป จีซอง โอโบ ชีส แมดด็อก ออตโต้ และเฟรม — ความต่างที่ลงตัว',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'มิน อเล็กซ์ เจ อาโป จีซอง โอโบ ชีส แมดด็อก ออตโต้ และเฟรม — ความต่างที่ลงตัว',
    body: [
      'ความสนุกของการติดตาม DICE คือการได้ค้นพบว่าสมาชิกทั้ง 10 คนมีเสน่ห์เฉพาะตัวที่ไม่มีใครซ้ำใคร ทั้งด้านน้ำเสียง ทักษะการเต้น จังหวะแร็ป ไปจนถึงอารมณ์ขันในคอนเทนต์วาไรตี้',
      'เมื่อทั้งมิน อเล็กซ์ เจ อาโป จีซอง โอโบ ชีส แมดด็อก ออตโต้ และเฟรม มายืนเรียงกันบนเวที ความหลากหลายเหล่านั้นกลับผสานกันเป็นพลังงานที่กลมกล่อมและยากจะละสายตา'
    ]
  },
  {
    id: 'list-story-trap-u-shift',
    title: 'เมื่อความสดใสพลิกสู่ความดุดัน: ช่วงเวลาเปลี่ยนผ่านในยุค ‘TRAP U’',
    category: 'THE STORY',
    author: 'rollwithdice',
    date: 'September 10, 2024',
    readTime: '5 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    artworkVariant: 'waves',
    accentTone: '#60A5FA',
    heroBgText: 'TRAP U',
    leadHeading: 'ก้าวกระโดดทางคอนเซปต์และเพอร์ฟอร์แมนซ์ที่ทำให้แฟนเพลงต้องหันมามอง DICE อีกรอบ',
    inlineImage: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ก้าวกระโดดทางคอนเซปต์และเพอร์ฟอร์แมนซ์ที่ทำให้แฟนเพลงต้องหันมามอง DICE อีกรอบ',
    body: [
      'หลังจากพาทุกคนยิ้มแก้มปริใน Hey! I Like U การกลับมาด้วย TRAP U ในเวลาไล่เลี่ยกันแสดงให้เห็นถึงความยืดหยุ่นและความพร้อมของ DICE ในการรับมือกับคอนเซปต์ที่เข้มข้นและท้าทาย'
    ]
  },
  {
    id: 'list-story-why-ballad',
    title: '‘ยิ่งคบยิ่งไม่รัก (Why?)’ — พื้นที่ของความอ่อนไหวและพลังเสียงร้องที่ชวนอิน',
    category: 'THE STORY',
    author: 'dice.note',
    date: 'May 28, 2025',
    readTime: '5 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    heroBgText: 'WHY?',
    leadHeading: 'บทพิสูจน์ว่า DICE ไม่ได้เก่งแค่เพลงเต้นสนุก แต่ยังถ่ายทอดเพลงเศร้าได้บาดลึกไม่แพ้กัน',
    inlineImage: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'บทพิสูจน์ว่า DICE ไม่ได้เก่งแค่เพลงเต้นสนุก แต่ยังถ่ายทอดเพลงเศร้าได้บาดลึกไม่แพ้กัน',
    body: [
      'ในบทเพลงช้าที่ลดจังหวะลง เสียงร้องและการสื่อสารอารมณ์ของสมาชิกถูกวางไว้ตรงกลางอย่างชัดเจน ทำให้ผู้ฟังได้ซึมซับความละเมียดละไมของทักษะโวคอลในแบบฉบับ DICE'
    ]
  },
  {
    id: 'list-story-prize-bond',
    title: 'PRIZE — ของขวัญล้ำค่าที่สุดในทุกย่างก้าวของ DICE',
    category: 'THE STORY',
    author: 'PRIZE Editorial',
    date: 'December 1, 2025',
    readTime: '4 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    artworkVariant: 'prism',
    accentTone: '#A78BFA',
    heroBgText: 'PRIZE',
    leadHeading: 'ความหมายเบื้องหลังชื่อแฟนด้อม PRIZE และเรื่องราวความอบอุ่นที่เกิดขึ้นรอบตัววง',
    inlineImage: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ความหมายเบื้องหลังชื่อแฟนด้อม PRIZE และเรื่องราวความอบอุ่นที่เกิดขึ้นรอบตัววง',
    body: [
      'ชื่อแฟนด้อม PRIZE (ไพรซ์) มีความหมายถึงรางวัลอันล้ำค่า แทนความรู้สึกของ DICE ที่มีต่อแฟนคลับทุกคนซึ่งเป็นกำลังใจสำคัญในทุกก้าวของการเดินทาง',
      'ในขณะเดียวกัน สำหรับ PRIZE ทุกคน รอยยิ้มและเสียงเพลงของ DICE ก็คือรางวัลดีๆ ที่ช่วยเติมพลังให้ทุกวันเช่นเดียวกัน'
    ]
  }
];

export const CRITIC_FEATURE: EditorialEntry = {
  id: 'critic-dice-possibilities',
  title: 'จาก ‘Mona Lisa’ ถึง ‘POSSIBILITIES’ — DICE ขยายขอบเขตดนตรีในวงการ T-POP อย่างไร',
  category: 'THE CRITIC',
  author: 'PRIZE FOR DICE',
  date: 'October 14, 2026',
  readTime: '7 min read',
  image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
  inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
  excerpt:
    'บทวิเคราะห์เส้นทางดนตรีของ DICE ที่กล้าทดลองหลากแนวดนตรีตั้งแต่ทีนป็อป บูมแบป ไปจนถึงเพลงช้าอาร์แอนด์บีและซับยูนิต',
  body: [
    'ท่ามกลางการแข่งขันที่คึกคักของอุตสาหกรรม T-POP ยุคใหม่ DICE เลือกสร้างจุดยืนที่ชัดเจนผ่านคำว่า “ความหลากหลาย” ตามความหมายของชื่อวงที่เปรียบเสมือนลูกเต๋า',
    'เมื่อไล่เรียงผลงานตั้งแต่ Mona Lisa, โคตรชอบเลยอ่ะ (Hey! I Like U), TRAP U, YES MAN เรื่อยมาจนถึงโปรเจกต์อัลบั้ม POSSIBILITIES เราจะเห็นเส้นกราฟการทดลองที่ไม่เคยหยุดนิ่ง ทั้งโครงสร้างจังหวะ การสลับโทนอารมณ์ และวิธีกระจายบทบาทให้สมาชิกทั้ง 10 คนได้อย่างสมดุล',
    'ความกล้าที่จะไม่ยึดติดกับสูตรสำเร็จเดิมทำให้ทุกครั้งที่ DICE ประกาศคัมแบ็ก ผู้ฟังต่างเฝ้ารออย่างตื่นเต้นว่าคราวนี้ “ลูกเต๋าจะทอยออกมาเป็นหน้าไหน”'
  ]
};

export const CRITIC_INTERVIEW_ITEMS: EditorialEntry[] = [
  CRITIC_FEATURE,
  {
    id: 'critic-dice-stage-craft',
    title: '10 คนบนเวทีเดียวกัน: ศิลปะการจัดบล็อกกิ้งและพลังเพอร์ฟอร์แมนซ์ของ DICE',
    category: 'THE CRITIC',
    author: 'PRIZE FOR DICE',
    date: 'September 28, 2026',
    readTime: '6 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    excerpt:
      'การออกแบบฟอร์เมชันสำหรับวงที่มีสมาชิก 10 คนไม่ใช่เรื่องง่าย แต่ DICE กลับเปลี่ยนจำนวนคนให้กลายเป็นพลังอันยิ่งใหญ่บนเวที',
    body: [
      'ในวงการเพลงป็อป การจัดการพื้นที่ให้สมาชิก 10 คนเคลื่อนไหวได้อย่างลื่นไหลและทุกคนได้รับแสงสปอตไลต์อย่างทั่วถึงต้องอาศัยวินัยการซ้อมและความเข้าใจจังหวะร่วมกันสูงมาก ซึ่ง DICE แสดงให้เห็นความเฉียบคมนี้ในทุกสเตจแสดงสด'
    ]
  },
  {
    id: 'interview-dice-debut-dream',
    title: '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ” — ย้อนอ่านแนวคิดเบื้องหลังความมุ่งมั่นของ DICE',
    category: 'THE INTERVIEW',
    author: 'PRIZE FOR DICE',
    date: 'March 25, 2025',
    readTime: '6 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt:
      'บทสนทนาว่าด้วยความฝัน ความอดทน และการส่งต่อแรงใจให้กันของสมาชิกทั้ง 10 คนในวันที่ต้องพิสูจน์ตัวเอง',
    body: [
      'เบื้องหลังรอยยิ้มและเสียงหัวเราะที่แฟนคลับคุ้นเคย คือความคิดที่จริงจังต่ออาชีพศิลปินและความตั้งใจที่จะพัฒนาตัวเองให้ดียิ่งขึ้นในทุกๆ วัน เพื่อไม่ให้คนที่เชื่อมั่นในตัวพวกเขาต้องผิดหวัง'
    ]
  },
  {
    id: 'critic-dice-genre-fluid',
    title: 'ไม่ยึดติดกรอบเดียว: อ่านตัวตนทางดนตรีผ่าน ‘Hey! I Like U’, ‘TRAP U’ และ ‘YES MAN’',
    category: 'THE CRITIC',
    author: 'PRIZE FOR DICE',
    date: 'November 15, 2024',
    readTime: '5 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'grid',
    accentTone: '#A855F7',
    excerpt:
      'สามซิงเกิล สามอารมณ์ในปีแรก ที่ช่วยปูภาพจำอันแข็งแรงให้กับความสามารถรอบด้านของ DICE',
    body: [
      'ความสามารถในการสลับจากความสดใสแบบทีนป็อป ไปสู่ความดุดันของเออร์เบินฮิปฮอป และความกวนของบูมแบปภายในปีเดียวกัน แสดงให้เห็นถึงความพร้อมของทั้งตัวศิลปินและทีมโปรดักชันเบื้องหลัง'
    ]
  },
  {
    id: 'interview-dice-vocal-rap',
    title: 'เบื้องหลังห้องอัด: เมื่อโทนเสียงร้อง โฟลว์แร็ป และเสียงประสานของ 10 หนุ่มหลอมรวมกัน',
    category: 'THE INTERVIEW',
    author: 'PRIZE FOR DICE',
    date: 'July 22, 2025',
    readTime: '5 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'waves',
    accentTone: '#C084FC',
    excerpt:
      'มุมมองการทำงานในสตูดิโอที่ทำให้เนื้อเสียงอันแตกต่างของทั้ง 10 คนกลายเป็นเอกลักษณ์หนึ่งเดียวของวง',
    body: [
      'การบันทึกเสียงสำหรับวง 10 คนคือศิลปะแห่งการรับฟัง เมื่อโทนเสียงทุ้ม เสียงใส และจังหวะแร็ปที่แตกต่างกันถูกจัดวางอย่างพอเหมาะ เพลงทุกเพลงจึงมีมิติและมีชีวิตชีวา'
    ]
  },
  {
    id: 'critic-dice-units',
    title: 'DICEBLUE & DICERED — การทดลองซับยูนิตที่เผยเฉดสีใหม่ของสมาชิกแต่ละคน',
    category: 'THE CRITIC',
    author: 'PRIZE FOR DICE',
    date: 'September 5, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'prism',
    accentTone: '#BA86FB',
    excerpt:
      'วิเคราะห์ความแตกต่างของโทนสี ดนตรี และเสน่ห์การเล่าเรื่องในสองโปรเจกต์ซับยูนิตปี 2026',
    body: [
      'การแบ่งยูนิตช่วยเปิดพื้นที่ให้แฟนเพลงได้เห็นศักยภาพของสมาชิกในมุมที่ชัดและลึกขึ้น ทั้งด้านอารมณ์เพลงแบบ DICEBLUE และความดุดันร้อนแรงแบบ DICERED'
    ]
  },
  {
    id: 'critic-dice-entertainer',
    title: 'บทบาท ‘The Entertainer’ บนเวทีแฟนคอนที่เปลี่ยนคนดูธรรมดาให้กลายเป็น PRIZE',
    category: 'THE CRITIC',
    author: 'PRIZE FOR DICE',
    date: 'November 25, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#8B5CF6',
    excerpt:
      'เหตุใดเสน่ห์การเอนเตอร์เทนและความเป็นธรรมชาติบนเวทีจึงเป็นอาวุธลับสำคัญของ DICE',
    body: [
      'นอกจากฝีมือการร้องและเต้นแล้ว สิ่งที่ทำให้ผู้ชมประทับใจทุกครั้งที่ได้ดู DICE แบบสดๆ คือความจริงใจ อารมณ์ขัน และความตั้งใจดูแลความรู้สึกของคนดูตั้งแต่แถวหน้าจนถึงแถวหลังสุด'
    ]
  },
  {
    id: 'interview-dice-to-prize',
    title: '“ขอบคุณที่อยู่ด้วยกันในทุกการทอยลูกเต๋า” — ความในใจจาก DICE ถึง PRIZE',
    category: 'THE INTERVIEW',
    author: 'PRIZE FOR DICE',
    date: 'March 20, 2026',
    readTime: '6 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt:
      'รวมถ้อยคำอบอุ่นและความทรงจำที่สมาชิกอยากฝากไว้ให้แฟนคลับทุกคนในโอกาสครบรอบ 2 ปี',
    body: [
      'ไม่ว่าจะผ่านมากี่ซิงเกิลหรือกี่เวที สมาชิกทุกคนต่างพูดตรงกันว่าเสียงเชียร์และข้อความให้กำลังใจจาก PRIZE คือเหตุผลที่ทำให้พวกเขายิ้มได้กว้างที่สุดในทุกค่ำคืน'
    ]
  }
];

export const ALL_THINGS_BTS_ITEMS: EditorialEntry[] = [
  {
    id: 'all-dice-newbie-guide',
    title: 'คู่มือเริ่มต้นสำหรับ PRIZE มือใหม่: ทำความรู้จัก DICE ทั้ง 10 คนใน 5 นาที',
    category: 'HOW TO',
    author: 'PRIZE FOR DICE',
    date: 'April 5, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'grid',
    accentTone: '#BA86FB',
    excerpt: 'สรุปข้อมูลเบื้องต้น ชื่อเล่นสมาชิก ค่ายต้นสังกัด วันเดบิวต์ และเพลงแนะนำสำหรับคนที่เพิ่งโดน DICE ตก',
    body: [
      'DICE (ไดซ์) คือบอยกรุ๊ป 10 คนภายใต้ค่าย SONRAY MUSIC เดบิวต์เมื่อวันที่ 19 มีนาคม 2024 ประกอบด้วย มิน อเล็กซ์ เจ อาโป จีซอง โอโบ ชีส แมดด็อก ออตโต้ และเฟรม พร้อมชื่อแฟนคลับอย่างเป็นทางการว่า PRIZE (ไพรซ์)',
      'สำหรับคนที่อยากเริ่มฟังเพลง แนะนำให้เริ่มจาก Mona Lisa, โคตรชอบเลยอ่ะ (Hey! I Like U), TRAP U, y(our) song และ สอนที (Teach Me) เพื่อสัมผัสหลากหลายสไตล์ของวงอย่างครบถ้วน'
    ]
  },
  {
    id: 'all-dice-official-channels',
    title: 'รวมช่องทางติดตามผลงาน วาไรตี้ และสตรีมมิงทางการของ DICE (SONRAY MUSIC)',
    category: 'HOW TO',
    author: 'PRIZE FOR DICE',
    date: 'January 12, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'waves',
    accentTone: '#A78BFA',
    excerpt: 'ลิงก์และแอ็กเคานต์ทางการครบทุกแพลตฟอร์ม ทั้ง X, Instagram, Facebook และช่องทางฟังเพลงออนไลน์',
    body: [
      'อัปเดตข่าวสาร ตารางงาน และคอนเทนต์เบื้องหลังแบบไม่พลาดผ่านช่องทางทางการของวง ได้แก่ X: @DICE_SONRAY, Instagram: @dice.sonray และ Facebook: DICE.SONRAY รวมถึงช่อง YouTube และแพลตฟอร์มสตรีมมิงหลักอย่าง Spotify และ Apple Music'
    ]
  },
  {
    id: 'all-dice-fancon-checklist',
    title: 'เช็กลิสต์เตรียมตัวไปงานแฟนคอนและอีเวนต์ของ DICE ให้สนุกเต็มที่',
    category: 'HOW TO',
    author: 'PRIZE FOR DICE',
    date: 'October 28, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'prism',
    accentTone: '#C084FC',
    excerpt: 'ของที่ควรพก การเตรียมเสียงร้องแฟนแชนต์ และข้อควรรู้เรื่องเวลาลงทะเบียนก่อนเข้าชมโชว์',
    body: [
      'ไม่ว่าจะเป็นงานแฟนคอนครั้งแรกหรืออีเวนต์ตามศูนย์การค้า การเตรียมบัตรเข้างาน พาวเวอร์แบงก์ น้ำดื่ม ป้ายเชียร์ขนาดเหมาะสม และการเช็กกฎของสถานที่ล่วงหน้าจะช่วยให้วันนั้นเป็นวันที่ราบรื่นและเต็มไปด้วยความสุข'
    ]
  },
  {
    id: 'all-dice-letter-anniv',
    title: 'จดหมายจาก PRIZE ถึง DICE: ขอบคุณที่ไม่เคยหยุดหมุนลูกเต๋าแห่งความฝัน',
    category: 'THE LETTER',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    excerpt: 'บันทึกข้อความขอบคุณและคำอวยพรจากแฟนคลับถึงสมาชิกทั้ง 10 คนในวันครบรอบเดบิวต์',
    body: [
      'ถึง DICE ทั้ง 10 คน ขอบคุณสำหรับทุกบทเพลง ทุกรอยยิ้ม และความตั้งใจที่ทุ่มเทให้กับทุกเวทีเสมอมา ไม่ว่าเส้นทางข้างหน้าจะเป็นอย่างไร PRIZE จะยังคงเป็นกำลังใจและเดินเคียงข้างพวกเธอเสมอ'
    ]
  },
  {
    id: 'all-dice-letter-after-show',
    title: 'ความรู้สึกหลังม่านปิด: จดหมายจากคืนจบโชว์ THE ENTERTAINER',
    category: 'THE LETTER',
    author: 'dice.note',
    date: 'November 29, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ถ้อยคำอบอุ่นจากแฟนคลับที่ได้ร่วมร้องเพลงและเก็บความทรงจำร่วมกับ DICE ในทัวร์แฟนคอน',
    body: [
      'แม้แสงไฟในฮอลล์จะค่อยๆ หรี่ลง แต่เสียงเพลงและพลังบวกที่ได้รับจากทั้ง 10 คนยังคงดังก้องอยู่ในใจ ขอบคุณที่ทำให้ค่ำคืนธรรมดากลายเป็นวันที่พิเศษที่สุดวันหนึ่งของปี'
    ]
  },
  {
    id: 'all-dice-letter-trainee-days',
    title: 'ถึงเด็กฝึก 789TRAINEE ในวันวาน — วันนี้พวกเธอทำสำเร็จแล้วนะ',
    category: 'THE LETTER',
    author: 'rollwithdice',
    date: 'May 1, 2025',
    readTime: '4 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ย้อนส่งข้อความกอดปลอบและชื่นชมความพยายามของเด็กหนุ่มทั้ง 10 คนตั้งแต่ก้าวแรกในห้องซ้อม',
    body: [
      'ทุกวันที่เหนื่อยล้าและทุกคำถามที่เคยกังวลในอดีต ล้วนกลายเป็นแรงส่งที่พาพวกเธอมายืนอยู่ตรงนี้ด้วยความสง่างาม ขอบคุณที่เชื่อมั่นในตัวเองและไม่ปล่อยมือจากความฝัน'
    ]
  },
  {
    id: 'all-dice-anniv-2024',
    title: '19 มีนาคม 2024: บันทึกวันเกิดของวง DICE และความทรงจำยุคเดบิวต์',
    category: 'DICE ANNIVERSARY',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2024',
    readTime: '5 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'vinyl',
    accentTone: '#A855F7',
    excerpt: 'รวมไทม์ไลน์การเปิดตัวทีเซอร์ ภาพคอนเซปต์ และซิงเกิลแรก Mona Lisa',
    body: [
      'ย้อนเก็บทุกโมเมนต์สำคัญตั้งแต่วันประกาศชื่อวง การปล่อยภาพสมาชิกทีละคน ไปจนถึงวันเดบิวต์อย่างเป็นทางการ 19 มีนาคม 2024'
    ]
  },
  {
    id: 'all-dice-anniv-1st',
    title: 'ครบ 1 ปี DICE: สรุปซิงเกิล สเตจพิเศษ และก้าวเติบโตที่น่าภาคภูมิใจ',
    category: 'DICE ANNIVERSARY',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2025',
    readTime: '6 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ทบทวนขวบปีแรกที่เต็มไปด้วยผลงานคุณภาพและการเติบโตเคียงข้าง PRIZE',
    body: [
      'ตลอดปีแรกของการเดบิวต์ DICE ปล่อยซิงเกิลหลากหลายสไตล์ตั้งแต่ Mona Lisa จนถึง BANG! และสร้างฐานแฟนคลับที่เติบโตอย่างต่อเนื่องทั่วประเทศ'
    ]
  },
  {
    id: 'all-dice-anniv-2nd',
    title: 'DICE 2nd Anniversary: ก้าวเข้าสู่ปีที่สองพร้อมอัลบั้มและเรื่องราวบทใหม่',
    category: 'DICE ANNIVERSARY',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ฉลองครบรอบ 2 ปีแห่งการเดินทาง พร้อมชวนมองไปข้างหน้าสู่โปรเจกต์ใหม่ในปี 2026',
    body: [
      'สองปีอาจเป็นเพียงจุดเริ่มต้น แต่เต็มไปด้วยความทรงจำอันล้ำค่าทั้งเพลง อัลบั้ม POSSIBILITIES ซับยูนิต และทัวร์แฟนคอนที่รอให้ทุกคนได้ร่วมบันทึกต่อไป'
    ]
  },
  {
    id: 'all-tpop-performance',
    title: 'กระแส T-POP รุ่นใหม่กับพลังของบอยกรุ๊ปสายเพอร์ฟอร์แมนซ์',
    category: 'IN T-POP SCENE',
    author: 'PRIZE FOR DICE',
    date: 'August 10, 2025',
    readTime: '5 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    artworkVariant: 'grid',
    accentTone: '#8B5CF6',
    excerpt: 'การยกระดับมาตรฐานงานเต้น แสงสีเสียง และโชว์สดของศิลปินไทยรุ่นใหม่ที่ดึงดูดผู้ฟังทั้งในและต่างประเทศ',
    body: [
      'วงการ T-POP เติบโตอย่างก้าวกระโดดด้วยการลงทุนด้านการฝึกฝนและโปรดักชันระดับสากล โดยมีวงอย่าง DICE เป็นหนึ่งในตัวแทนที่นำเสนอเพอร์ฟอร์แมนซ์คุณภาพสูงอย่างสม่ำเสมอ'
    ]
  },
  {
    id: 'all-tpop-sonray',
    title: 'SONRAY MUSIC กับการสร้างสรรค์จักรวาลศิลปินและคอนเทนต์ยุคใหม่',
    category: 'IN T-POP SCENE',
    author: 'PRIZE FOR DICE',
    date: 'February 18, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'มุมมองต่อแนวทางการพัฒนาศิลปิน คอนเซปต์เพลง และการเล่าเรื่องที่เชื่อมโยงแฟนคลับเข้ากับวง',
    body: [
      'จากจุดเริ่มต้นของโปรเจกต์ 789 SURVIVAL สู่การต่อยอดเป็นค่าย SONRAY MUSIC ที่เปิดพื้นที่ให้ศิลปินรุ่นใหม่ได้แสดงเอกลักษณ์ทางดนตรีและตัวตนอย่างเต็มที่'
    ]
  },
  {
    id: 'all-tpop-festivals',
    title: 'จากเวทีเซอร์ไววัล 789 SURVIVAL สู่เวทีเทศกาลดนตรีและแฟนคอนทั่วไทย',
    category: 'IN T-POP SCENE',
    author: 'PRIZE FOR DICE',
    date: 'October 1, 2026',
    readTime: '5 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'เส้นทางการขยายฐานผู้ฟังของ DICE นอกกรุงเทพฯ และพลังของวัฒนธรรมคอนเสิร์ต T-POP ในภูมิภาค',
    body: [
      'การจัดทัวร์แฟนคอนในหลายจังหวัดและการขึ้นเวทีเฟสติวัลทั่วไทยไม่เพียงเปิดโอกาสให้แฟนคลับต่างจังหวัดได้พบศิลปินใกล้ชิด แต่ยังช่วยขยายระบบนิเวศของ T-POP ให้แข็งแรงยิ่งขึ้น'
    ]
  }
];

export const LITERATURE_ITEMS: EditorialEntry[] = [
  {
    id: 'lit-dice-possibilities-archive',
    title: 'POSSIBILITIES: บันทึกเบื้องหลังภาพคอนเซปต์และเรื่องราวอัลบั้มแรกของ DICE',
    category: 'DICE Archive',
    author: 'PRIZE FOR DICE',
    date: 'Edition Archive',
    readTime: 'Feature',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    tags: ['DICE', 'POSSIBILITIES'],
    excerpt: 'รวบรวมแนวคิดงานภาพ การออกแบบสไตล์ และอารมณ์ของแต่ละแทร็กในอัลบั้ม POSSIBILITIES',
    body: [
      'เจาะลึกรายละเอียดงานศิลป์และคอนเซปต์โฟโต้ที่สะท้อนภาพลักษณ์การเติบโตของทั้ง 10 หนุ่ม DICE'
    ]
  },
  {
    id: 'lit-dice-stage-notes',
    title: 'เบื้องหลังสเตจ T-POP: จากห้องซ้อมสู่แสงไฟคอนเสิร์ต',
    category: 'Documentary',
    author: 'PRIZE Editorial',
    date: 'Edition Archive',
    readTime: 'Feature',
    artworkVariant: 'monolith',
    accentTone: '#A78BFA',
    tags: ['T-POP', 'Documentary'],
    excerpt: 'มุมมองการทำงานของทีมงานเบื้องหลัง ผู้ออกแบบท่าเต้น และโปรดิวเซอร์เพลงไทยยุคใหม่',
    body: [
      'เปิดม่านการทำงานร่วมกันระหว่างศิลปินและทีมครีเอทีฟที่ช่วยเนรมิตทุกโชว์ให้สมบูรณ์แบบ'
    ]
  }
];

export const BTS_SPEECHES: EditorialEntry[] = [
  {
    id: 'speech-dice-debut-2024',
    title: 'คำกล่าวเปิดตัวของ DICE ในวันเดบิวต์โชว์เคส (19 มีนาคม 2024)',
    category: 'สุนทรพจน์ DICE',
    author: 'DICE · PRIZE FOR DICE Archive',
    date: 'March 19, 2024',
    readTime: '4 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    heroBgText: 'DEBUT 2024',
    leadHeading: '“7 8 9 LET’S ROLL สวัสดีครับพวกเรา DICE” — ก้าวแรกที่รอคอยของทั้ง 10 คน',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'บันทึกคำขอบคุณและความรู้สึกจากใจในค่ำคืนแรกที่ทั้ง 10 หนุ่มได้ยืนบนเวทีในฐานะ DICE',
    body: [
      'ในค่ำคืนเดบิวต์โชว์เคส สมาชิกทั้ง 10 คนได้กล่าวขอบคุณครอบครัว ทีมงาน SONRAY MUSIC เพื่อนร่วมทาง และแฟนคลับทุกคนที่เฝ้ารอและให้กำลังใจกันมาตลอดตั้งแต่ช่วงฝึกซ้อม'
    ]
  },
  {
    id: 'speech-dice-fandom-prize',
    title: 'ความหมายของชื่อ ‘PRIZE’ — ถ้อยคำจากใจ DICE ถึงแฟนคลับ',
    category: 'สุนทรพจน์ DICE',
    author: 'DICE · PRIZE FOR DICE Archive',
    date: 'July 10, 2024',
    readTime: '3 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    heroBgText: 'PRIZE',
    leadHeading: 'เพราะแฟนคลับคือรางวัลที่มีค่าที่สุดในทุกย่างก้าวของพวกเรา',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'เรื่องราวเบื้องหลังการมอบชื่อ PRIZE ให้กับแฟนคลับของวง DICE',
    body: [
      'ชื่อ PRIZE แทนความหมายของรางวัลอันล้ำค่า เพื่อบอกเล่าว่าทุกครั้งที่ DICE ก้าวเดินไปข้างหน้า การมีแฟนคลับคอยอยู่เคียงข้างคือสิ่งที่งดงามและมีความหมายที่สุด'
    ]
  },
  {
    id: 'speech-dice-fancon-2026',
    title: 'คำขอบคุณท้ายเวที DICE THE ENTERTAINER : THE 1st THAILAND FANCON TOUR',
    category: 'สุนทรพจน์ DICE',
    author: 'DICE · PRIZE FOR DICE Archive',
    date: 'November 20, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    heroBgText: 'THANK YOU',
    leadHeading: 'บันทึกความรู้สึกอบอุ่นและคำสัญญาที่จะกลับมาเจอกันอีกในเวทีที่ใหญ่กว่าเดิม',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. DICE / PRIZE FOR DICE',
    excerpt: 'ช่วงเวลาซึ้งๆ ที่สมาชิกทั้ง 10 คนขอบคุณ PRIZE ในทุกจังหวัดตลอดทัวร์แฟนคอน',
    body: [
      'ตลอดการเดินทางในทัวร์แฟนคอนทั่วประเทศ สมาชิก DICE ได้ฝากคำสัญญาว่าจะยังคงตั้งใจพัฒนาผลงานและกลับมาสร้างความสุขให้ทุกคนอีกครั้งอย่างแน่นอน'
    ]
  }
];
