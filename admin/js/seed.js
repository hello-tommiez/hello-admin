import { BLOCK_TYPES, BLOCK_SIZES, typeOf, sizeOf } from '../../assets/site/research-blocks.js';

/** Tên website — đuôi chung của mọi tiêu đề tab: "[Tên trang] · Tommiez's Portfolio". */
export const DEFAULT_SITE_NAME = "Tommiez's Portfolio";

// Dữ liệu mặc định (lấy từ thiết kế). Dùng khi repo chưa có file content/*.json
// và làm khuôn cho các mục mới.

export const PROJECT_COLORS = [
  { id: 'red', label: 'Đỏ', soft: '#fdeaea', strong: '#b42318' },
  { id: 'orange', label: 'Cam', soft: '#fff0e0', strong: '#c2410c' },
  { id: 'yellow', label: 'Vàng', soft: '#fef6d3', strong: '#9a6d19' },
  { id: 'green', label: 'Xanh lá', soft: '#dcfce7', strong: '#0f7b55' },
  { id: 'blue', label: 'Xanh dương', soft: '#e0ecff', strong: '#1d4ed8' },
  { id: 'purple', label: 'Tím', soft: '#efe6ff', strong: '#7c3aed' },
];

export const ROW_TEMPLATES = [
  { id: '2', label: '2 cột đều', size: '592 × H mỗi ô', cols: 2 },
  { id: '2-1', label: '2 cột lệch (2-1)', size: '792 + 392 × H', cols: 2 },
  { id: '3', label: '3 cột', size: '389 × H mỗi ô', cols: 3 },
];

export const newRow = (template = '2', captions = []) => {
  const t = ROW_TEMPLATES.find((x) => x.id === template) || ROW_TEMPLATES[0];
  return {
    template: t.id,
    device: 'laptop',
    cells: Array.from({ length: t.cols }, (_, i) => ({ image: '', caption: captions[i] || '' })),
  };
};

// ---------- Hàng demo = Kind × UI (Figma: Spec · Demo row) ----------
// Mỗi hàng demo lưu kind + ui. Vẫn ghi kèm template/device (tên cũ) để dữ liệu cũ và website đọc được.
export const DEMO_KINDS = [
  { id: 'equal', label: '2 cột đều', description: '2 ô bằng nhau', template: '2' },
  { id: 'split', label: '2 cột lệch', description: 'Ô lớn + ô nhỏ', template: '2-1' },
  { id: 'three', label: '3 cột', description: '3 ô bằng nhau', template: '3' },
];
export const DEMO_UIS = [
  { id: 'desktop', label: 'Desktop', description: 'Ảnh desktop · ngang', device: 'laptop' },
  { id: 'mobile', label: 'Mobile', description: 'Ảnh điện thoại · dọc', device: 'mobile' },
];
/** height = chiều cao hàng (px); slots = [rộng, cao, tỷ lệ] mỗi ô (1x); upload = slot × 2. */
export const DEMO_TEMPLATES = {
  'equal-desktop': { height: 369, slots: [[528, 297, '16:9'], [528, 297, '16:9']] },
  'equal-mobile': { height: 632, slots: [[528, 528, '1:1'], [528, 528, '1:1']] },
  'split-desktop': { height: 481, slots: [[728, 409, '16:9'], [327, 409, '4:5']] },
  'split-mobile': { height: 513, slots: [[728, 409, '16:9'], [327, 409, '4:5']] },
  'three-desktop': { height: 255, slots: [[325, 183, '16:9'], [325, 183, '16:9'], [325, 183, '16:9']] },
  'three-mobile': { height: 513, slots: [[327, 409, '4:5'], [327, 409, '4:5'], [327, 409, '4:5']] },
};
const KIND_BY_TEMPLATE = { 1: 'equal', 2: 'equal', '2-1': 'split', '1-2': 'split', 3: 'three' };

/** Đọc kind/ui của 1 hàng demo (hàng cũ chỉ có template/device thì suy ra). */
export function demoSpec(row) {
  const kind = DEMO_KINDS.some((k) => k.id === row.kind) ? row.kind : KIND_BY_TEMPLATE[row.template] || 'equal';
  const ui = row.ui === 'mobile' || row.ui === 'desktop' ? row.ui : row.device === 'mobile' ? 'mobile' : 'desktop';
  return { kind, ui, key: `${kind}-${ui}`, spec: DEMO_TEMPLATES[`${kind}-${ui}`] };
}

/** Đặt kind/ui cho hàng (giữ ảnh đã có, thêm/bớt ô cho đủ số cột). */
export function setDemoRow(row, kind, ui) {
  const k = DEMO_KINDS.find((x) => x.id === kind);
  const u = DEMO_UIS.find((x) => x.id === ui);
  const cols = DEMO_TEMPLATES[`${kind}-${ui}`].slots.length;
  row.kind = kind;
  row.ui = ui;
  row.template = k.template;
  row.device = u.device;
  row.cells = row.cells || [];
  while (row.cells.length < cols) row.cells.push({ image: '', caption: '' });
  if (row.cells.length > cols) row.cells.length = cols;
  return row;
}

export const newDemoRow = (kind = 'split', ui = 'desktop') => setDemoRow({ cells: [] }, kind, ui);

// ---------- Research blocks (Figma: CMS · Blocks) ----------
// Thư viện block (projects.json · blocks): tên, badge mặc định, vị trí cột cho phép của từng loại.
// Giao diện mỗi loại do code dựng (assets/site/research-blocks.js) — CMS chỉ chỉnh các mặc định này.
export { BLOCK_TYPES, BLOCK_SIZES, typeOf, sizeOf };
export const defaultLibrary = () => BLOCK_TYPES.map((t) => ({ type: t.id, name: t.name, badge: t.badge, sizes: [...t.sizes] }));

/** Mục thư viện của 1 loại (bổ sung mặc định nếu thiếu). */
export function libraryOf(library = [], type) {
  const t = typeOf(type) || BLOCK_TYPES[0];
  const lib = library.find((l) => l.type === t.id) || {};
  const sizes = BLOCK_SIZES.map((s) => s.id).filter((id) => (lib.sizes || t.sizes).includes(id));
  return { type: t.id, name: lib.name || t.name, badge: lib.badge ?? t.badge, sizes: sizes.length ? sizes : [...t.sizes] };
}

/** Block mới trong tab Research của project. */
export function newBlock(library, type, size) {
  const lib = libraryOf(library, type);
  return { type: lib.type, size: lib.sizes.includes(size) ? size : lib.sizes[0], badge: lib.badge, ...typeOf(lib.type).fields() };
}

/** Đổi loại block: giữ vị trí cột nếu loại mới cho phép, badge đổi theo mặc định nếu chưa sửa tay. */
export function changeBlockType(block, library, type) {
  const prev = libraryOf(library, block.type);
  const next = newBlock(library, type, block.size);
  if (block.badge && block.badge !== prev.badge) next.badge = block.badge;
  if (block.neutral) next.neutral = true;
  Object.keys(block).forEach((k) => delete block[k]);
  Object.assign(block, next);
}

/** Bổ sung field còn thiếu (dữ liệu cũ, hoặc JSON sửa tay). */
export function normalizeBlock(b) {
  const t = typeOf(b.type) || BLOCK_TYPES[0];
  const base = t.fields();
  b.type = t.id;
  if (!BLOCK_SIZES.some((s) => s.id === b.size)) b.size = t.sizes[0];
  Object.keys(base).forEach((k) => {
    if (b[k] === undefined) b[k] = base[k];
    else if (Array.isArray(base[k])) while (b[k].length < base[k].length) b[k].push(base[k][b[k].length]);
  });
  return b;
}

export const newProject = (slug, name) => ({
  slug,
  color: 'yellow',
  eyebrow: '',
  name,
  summary: '',
  company: '',
  role: '',
  timeline: '',
  tools: '',
  heroDesktop: '',
  heroMobile: '',
  cover: '',
  category: '',
  link: '',
  external: false,
  howItWorks: { title: '', steps: [] },
  brief: { text: '', audience: [], challengeStat: '', challengeText: '', challengeSteps: ['', '', ''] },
  research: { enabled: false, badge: 'Research', title: '', methods: [], stats: [], blocks: [], rows: [] },
  demo: {
    sections: [],
    outcome: { badge: 'Outcome', title: '', description: '', image: '' },
  },
});

const project = (o) => {
  const base = newProject(o.slug, o.name);
  return {
    ...base,
    ...o,
    howItWorks: { ...base.howItWorks, ...(o.howItWorks || {}) },
    brief: { ...base.brief, ...(o.brief || {}) },
    research: { ...base.research, ...(o.research || {}) },
    demo: { ...base.demo, ...(o.demo || {}) },
  };
};

export const seed = {
  site: {
    general: {
      email: 'hello.tommiez@gmail.com',
      linkedin: 'https://linkedin.com/in/hogggtamm/',
      menu: ['About', 'Portfolio'],
      headerButton: 'Download CV',
      copyright: '© 2026 tm studio. All rights reserved.',
    },
    seo: {
      siteName: DEFAULT_SITE_NAME,
      title: 'Tam Nguyen Hong · Product Designer',
      description:
        'Portfolio and resume of Tam Nguyen Hong (TM Studio) — product design, design systems and AI-assisted UI.',
      ogImage: '',
      favicon: '',
      appIcon: '',
    },
  },

  about: {
    hero: {
      showBadge: true,
      badge: 'Open to new opportunities',
      name: 'Tam Nguyen Hong',
      title: 'Product Designer (UI/UX) | Design Systems',
      intro:
        'Product designer, 5 years. Built design systems and led a 5-person team across a 124-module HRMS; now sole designer on QVID, an AI video product. I design from logic: challenge flows that cost users effort, back it with numbers, and keep systems consistent at scale.',
      portrait: '',
      primary: {
        label: 'Download CV',
        href: 'https://drive.google.com/file/d/1eGDQ2d-rOMRSDDbNGnFFDOh0oFwHhLI8/view?usp=drive_link',
      },
      secondary: {
        label: 'Get in touch',
        href: 'https://mail.google.com/mail/?view=cm&fs=1&to=hello.tommiez@gmail.com',
      },
    },
    experiences: {
      title: 'Experience',
      subtitle: '5+ years across outsourcing, enterprise and startup teams.',
      items: [
        {
          role: 'Product Designer',
          company: 'OceanLabs JSC',
          period: '10/2025 – Now',
          description:
            'QVID: AI video platform for non-editors (30+ modules).\n• Sole designer for QVID, an AI video tool for non-editors, working with 1 BA and 3 devs.\n• Co-designed clip stitching to pass the 4–10s limit, then fixed character drift with per-character prompts.\n• Simplified inputs for non-editors: story plus style, or a UGC ad from 3 inputs (character, product, script).',
          projects: ['qvid'],
          skills: ['Product Design', 'Problem Framing', 'Artificial Intelligence', 'Prototyping', 'ProtoPie', 'Claude Skills'],
        },
        {
          role: 'Design Lead',
          company: 'Paydaes HRMS',
          period: '06/2024 – 10/2025',
          description:
            'HRMS and payroll platform for a Malaysian corporate group (124 modules).\n• Led up to 5 designers: set design rules, onboarded them to the design system, and reviewed every module before client handoff.\n• Built the design system at kickoff, so one change syncs across 124 modules instead of editing screens one by one.\n• Persuaded client to replace Payslip drag-and-drop with multi-select and bulk swap, cutting steps 40% and requests 5 to 1.',
          projects: ['paydaes'],
          skills: ['Design Systems', 'Design Leadership', 'Stakeholder Management', 'Interaction Design', 'Design Review', 'Design Tokens', 'Team Leadership', 'Enterprise Software'],
        },
        {
          role: 'UI/UX Designer',
          company: 'Designveloper',
          period: '11/2023 – 06/2024',
          description:
            "Internal HRM web app for HR, PMs and POs; joined mid-build.\n• Owned design for an assessment platform: candidates take tests, HR reviews results on a dashboard.\n• Designed the Final Coding Task screen based on a survey of devs' workspace habits: requirement left, code and test right.\n• Rebuilt the design system (40+ components) to replace inconsistent legacy styles.",
          projects: ['hrm'],
          skills: ['Design Systems', 'Dashboards', 'Data-heavy UI', 'User Research', 'UI/UX Design'],
        },
        {
          role: 'UI/UX Designer',
          company: 'AMIT GROUP JSC',
          period: '01/2021 – 06/2023',
          description:
            "Outsourcing agency: web, mobile, SaaS, ERP for E-commerce, Healthcare, Education.\n• Designed BuyMed's payment flow with trust-building wording and clear step and success/failure feedback.\n• Mentored design interns on real client tasks, reviewing their work before handoff.",
          projects: [],
          skills: ['Interaction Design', 'Mentoring', 'UX Writing', 'UI/UX Design'],
        },
      ],
    },
    skills: {
      title: 'Skills',
      groups: [
        { name: 'Product & Strategy', tags: ['Product Thinking', 'Problem Framing', 'Competitive Analysis', 'Stakeholder Persuasion', 'Design Leadership'] },
        { name: 'Design Execution', tags: ['System Thinking', 'UX Writing', 'Design System & Tokens', 'Interaction Design / HCI', 'Data-heavy UI & Dashboard', 'Prototyping in Code'] },
        { name: 'Tools', tags: ['Figma', 'Claude', 'ProtoPie', 'Google Analytics', 'Jira', 'Google Sheet', 'Antigravity', 'HTML/CSS'] },
      ],
    },
    education: {
      title: 'Education & Certificates',
      items: [
        {
          name: 'Bachelor of Science in Information Technology (Software Engineering)',
          short: 'B.S. Information Technology',
          issuer: 'HUFLIT University',
          period: '2017 – 2021',
          details: '• Degree: Bachelor of Science (B.S.)\n• Major: Information Technology\n• Specialization: Software Engineering\n• Grade: 7.33/10',
          credential: '',
          tags: ['CSS3', 'C#', 'HTML5', 'Python', 'Software Engineering Practices'],
        },
        {
          name: 'Comprehensive UI/UX Design',
          short: '',
          issuer: 'colorME Sài Gòn',
          period: 'Issued 09/2022',
          details: '• Credential ID 101535',
          credential: '',
          tags: ['Interaction Design', 'Figma', 'UI/UX Design', 'Wireframing'],
        },
        {
          name: 'Google UX Design Certificate',
          short: '',
          issuer: 'Coursera',
          period: '2026',
          details: '',
          credential: '',
          tags: [],
        },
      ],
    },
    contact: {
      title: 'Let’s work together',
      email: 'hello.tommiez@gmail.com',
      phone: '(+84) 389 297 320',
      address: 'Ho Chi Minh City',
      primary: { label: 'Email me', href: 'https://mail.google.com/mail/?view=cm&fs=1&to=hello.tommiez@gmail.com' },
      secondary: { label: 'View portfolio', href: '/portfolio' },
    },
  },

  portfolio: {
    intro: {
      title: 'Portfolio',
      description: "Products I've designed end to end from AI-powered finance and gamified HR to fashion e-commerce.",
    },
    featured: {
      title: 'Featured projects',
      description: 'The three projects that best show how I think, design and ship.',
      projects: ['perfima'],
    },
    banner: { imageDesktop: '', imageMobile: '', link: 'playground/' },
    more: {
      title: 'More projects',
      description: "Other personal projects and work I'm able to share.",
      projects: ['kamito-zma', 'kamito-nfc', 'kamito-b2b', 'qvid', 'paydaes', 'hrm'],
    },
  },

  projects: {
    blocks: defaultLibrary(),
    items: [
      project({
        slug: 'kamito-zma',
        color: 'red',
        name: 'Kamito - Zalo Mini App',
        category: 'E-COMMERCE · ZMA · MIDOMAX',
        summary: 'A sportswear store inside Zalo for Kamito: browse, add to cart and check out without leaving the chat app.',
      }),
      project({
        slug: 'kamito-nfc',
        color: 'red',
        name: 'Kamito - NFC Warranty',
        category: 'WARRANTY · NFC & ADMIN · MIDOMAX',
        summary: "Tap the NFC tag or scan the QR on a Kamito product to check it's genuine and activate its e-warranty, with an admin site behind it.",
      }),
      project({
        slug: 'kamito-b2b',
        color: 'red',
        name: 'Kamito - B2B Quote App',
        category: 'B2B · MOBILE WEB APP · MIDOMAX',
        summary: "A mobile web app for Kamito's sales team and dealers: check wholesale prices and stock, build a quote and send it in minutes.",
      }),
      project({
        slug: 'qvid',
        color: 'green',
        eyebrow: 'AI · Video · 2025',
        name: 'QVID - AI Video Generator',
        summary: 'An AI platform for creating and editing videos, built on one idea: “No skill, no problem.”',
        company: 'OceanLabs',
        role: 'Product Designer',
        timeline: 'Oct 2025 – Sep 2026',
        tools: 'Figma, Antigravity, v0',
        category: 'AI · VIDEO · OCEANLABS',
        howItWorks: {
          title: 'One guided flow',
          steps: [
            { name: 'Idea', description: 'Start from a prompt or a script' },
            { name: 'Generate', description: 'AI writes, voices and builds the video' },
            { name: 'Refine', description: 'Tweak text, media and audio on a timeline' },
            { name: 'Export', description: 'Ready for TikTok, Reels and Shorts' },
          ],
        },
        brief: {
          text: 'Let anyone turn an idea into a finished short video - script, voice, visuals and edits.',
          audience: ['Creators', 'Marketers', 'Small businesses'],
          challengeStat: '3 min',
          challengeText:
            'The longest clip AI models could generate. Longer videos meant stitching generations, so I chained the prompts and added consistency checks at every step.',
          challengeSteps: ['Clip 1', 'Clip 2', 'Clip 3'],
        },
        demo: {
          sections: [
            {
              badge: 'Process',
              title: 'From AI benchmarks to a shipped product.',
              tags: ['Benchmarked video & voice AI', 'User analysis with BA', 'Design system', 'Landing page + web app', 'Prototyped in Antigravity & v0', 'Dev handoff & QA'],
              rows: [
                newRow('2-1', ['Timeline editor', 'Mobile web']),
                newRow('3', ['Dashboard', 'My Voices', 'Asset Library']),
                newRow('2', ['Media panel', 'My Videos']),
              ],
            },
          ],
          outcome: {
            badge: 'Outcome',
            title: 'Shipped to real users.',
            description:
              'From idea to an export-ready video for TikTok, Reels and Shorts. QVID is no longer active, but it changed how I work: AI in my process, building fast with the team.',
            image: '',
          },
        },
      }),
      project({
        slug: 'paydaes',
        color: 'purple',
        name: 'Paydaes - HRMS+ Web App',
        category: 'HR TECH · ERP · PAYDAES',
        summary: 'An all-in-one HR platform for Malaysian businesses: payroll, leave, attendance and claims in one place.',
      }),
      project({
        slug: 'perfima',
        color: 'yellow',
        name: 'Perfima - AI Finance Companion',
        category: 'FINTECH · AI',
        summary: 'A finance app for people who never track. Say what you spent, and Permi, the AI companion, does the rest.',
        research: {
          enabled: true,
          badge: 'Research',
          title: 'Why money apps lose people by day 30.',
          methods: ['Desk research', 'Competitor audit', 'Proto-personas', 'How might we', 'Insight → decision', 'IA'],
          stats: [
            { value: '4–5%', description: 'still active on day 30', source: 'AppsFlyer, Business of Apps' },
            { value: '14%', description: 'finish onboarding in 30 days', source: 'Business of Apps' },
            { value: '77%', description: 'of VN Gen Z say saving is hard', source: 'UOB ASEAN Sentiment 2025' },
            { value: '79%', description: 'rank scams the top digital risk', source: 'Vero & Kadence, 2026' },
          ],
          blocks: [
            { type: 'persona', size: 'medium', badge: '3 proto-personas', ...typeOf('persona').sample() },
            { type: 'hmw', size: 'tiny', badge: 'How might we', ...typeOf('hmw').sample() },
            { type: 'barrier', size: 'small', badge: 'Barrier → Pillar', ...typeOf('barrier').sample() },
            { type: 'ia', size: 'small', badge: 'Information Architecture', image: '', alt: '' },
          ],
          rows: [],
        },
      }),
      project({
        slug: 'hrm',
        color: 'orange',
        name: 'HRM - HR & Project Management Web App',
        category: 'HRTECH · DESIGNVELOPER',
        summary: 'A suite of modules that helps users manage human resources.',
      }),
    ],
  },
};
