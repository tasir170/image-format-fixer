export interface FaqItem {
  question: string;
  answer: string;
}

export interface HowToStep {
  title: string;
  description: string;
}

export type ToolId =
  | 'heic-to-jpg'
  | 'heic-to-png'
  | 'webp-to-jpg'
  | 'webp-to-png'
  | 'avif-to-jpg'
  | 'jpg-to-webp'
  | 'png-to-webp'
  | 'compress-image'
  | 'resize-image'
  | 'remove-exif'
  | 'images-to-pdf';

export interface ToolDefinition {
  id: ToolId;
  path: `/${ToolId}`;
  name: string;
  shortName: string;
  footerLabel: string;
  cardBenefit: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  subtitle: string;
  accept: string;
  acceptLabel: string;
  colorClass: string;
  iconBgClass: string;
  category: 'convert' | 'optimize' | 'privacy-pdf';
  howToSteps: [HowToStep, HowToStep, HowToStep];
  faqs: FaqItem[];
}

export interface PageSeoMeta {
  path: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
}

export const SITE_DOMAIN = 'https://imageformatfixer.example';
export const SITE_NAME = 'Image Format Fixer';

export const HOMEPAGE_META: PageSeoMeta = {
  path: '/',
  seoTitle: 'Free Online Image Converter — HEIC to JPG, WebP, Compress & Resize | Image Format Fixer',
  metaDescription:
    'Convert HEIC to JPG, WebP, AVIF, compress images to exact KB, resize dimensions, strip EXIF metadata, and merge to PDF 100% free in your browser. Your files never leave your device.',
  h1: 'Free Online Image Converter — HEIC to JPG, WebP, Compress & Resize',
};

export const HOMEPAGE_FAQS: FaqItem[] = [
  {
    question: 'Is Image Format Fixer completely free to use?',
    answer:
      'Yes. Every converter, compressor, resizer, EXIF remover, and PDF maker on Image Format Fixer is 100% free with no hidden limits, watermarks, or paid tiers.',
  },
  {
    question: 'Are my photos uploaded to a server?',
    answer:
      'No. Your files never leave your device. All image decoding, conversion, compression, resizing, EXIF stripping, and PDF creation run locally inside your browser using client-side WebAssembly and HTML5 Canvas.',
  },
  {
    question: 'Does HEIC to JPG conversion work on Windows and Android?',
    answer:
      'Yes. Because the HEIC decoder runs directly inside your web browser, you can open and convert iPhone HEIC and HEIF photos on Windows PCs, Android phones, Chromebooks, Macs, and Linux without installing codecs.',
  },
  {
    question: 'Will converting or compressing images reduce visual quality?',
    answer:
      'You stay in full control. Formats like PNG are lossless, while JPG and WebP conversions include an adjustable quality slider (from 10% to 100%) so you can balance sharp detail with smaller file size.',
  },
  {
    question: 'Are there limits on how many images I can convert in a batch?',
    answer:
      'There are no artificial file count caps or daily quotas. You can drop dozens of photos at once and download them individually or together in a single ZIP archive, limited only by your device memory.',
  },
  {
    question: 'Do I need to create an account or sign up?',
    answer:
      'No sign-up, email address, or account is needed. Open any tool, drop your images, and download the finished files immediately.',
  },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'heic-to-jpg',
    path: '/heic-to-jpg',
    name: 'HEIC to JPG',
    shortName: 'HEIC to JPG',
    footerLabel: 'HEIC to JPG converter',
    cardBenefit: 'Convert iPhone HEIC photos to universal JPG with quality control and ZIP export.',
    seoTitle: 'HEIC to JPG Converter Online Free — No Upload | Image Format Fixer',
    metaDescription:
      'Convert iPhone HEIC and HEIF photos to standard JPG in seconds. Batch convert multiple files, adjust JPG quality, and download as ZIP. Your files never leave your device.',
    h1: 'HEIC to JPG Converter — Free & Private in Your Browser',
    subtitle:
      'Turn Apple iPhone HEIC photos into universally compatible JPG files locally. No sign-up, no server uploads — your files never leave your device.',
    accept: '.heic,.heif,image/heic,image/heif',
    acceptLabel: 'HEIC or HEIF photos',
    colorClass: 'text-indigo-600 dark:text-indigo-400',
    iconBgClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Drop your HEIC photos',
        description: 'Drag and drop one or multiple .heic or .heif files from your iPhone, Mac, or computer into the drop zone.',
      },
      {
        title: 'Choose JPG quality',
        description: 'Use the quality slider (default 90%) to keep crisp photo detail or trim extra kilobytes.',
      },
      {
        title: 'Download JPGs or ZIP',
        description: 'Save each converted JPG individually or grab the entire batch in one ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'How do I convert HEIC to JPG without uploading my photos?',
        answer:
          'Drop your HEIC files into Image Format Fixer above. Our browser-based decoder converts every photo locally on your CPU and memory, so your files never leave your device.',
      },
      {
        question: 'Does this HEIC to JPG converter work on Windows 10, Windows 11, and Android?',
        answer:
          'Yes. You do not need the Windows HEVC extension or any extra app. Any modern browser on Windows, Android, macOS, or Linux can convert HEIC to JPG right here.',
      },
      {
        question: 'Can I convert multiple iPhone HEIC photos at once?',
        answer:
          'Yes. Select or drop as many HEIC photos as you need and click Download All as ZIP once conversion finishes.',
      },
      {
        question: 'What JPG quality setting should I pick?',
        answer:
          '90% is ideal for everyday sharing and printing because it preserves fine textures while keeping file sizes reasonable. Drop to 75–85% for faster web uploads.',
      },
    ],
  },
  {
    id: 'heic-to-png',
    path: '/heic-to-png',
    name: 'HEIC to PNG',
    shortName: 'HEIC to PNG',
    footerLabel: 'HEIC to PNG converter',
    cardBenefit: 'Convert Apple HEIC images to crisp, lossless PNG files in batches.',
    seoTitle: 'HEIC to PNG Converter Online Free — Lossless & Private | Image Format Fixer',
    metaDescription:
      'Convert iPhone HEIC photos to lossless PNG files right in your browser. Supports batch conversion and one-click ZIP download with zero server uploads.',
    h1: 'HEIC to PNG Converter — Lossless Browser Conversion',
    subtitle:
      'Convert iPhone HEIC images into lossless PNGs without losing pixel fidelity. Runs 100% locally — your files never leave your device.',
    accept: '.heic,.heif,image/heic,image/heif',
    acceptLabel: 'HEIC or HEIF photos',
    colorClass: 'text-sky-600 dark:text-sky-400',
    iconBgClass: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Add HEIC files',
        description: 'Drag and drop your .heic or .heif photos from iPhone, iPad, or desktop folders.',
      },
      {
        title: 'Automatic local decoding',
        description: 'Your browser decodes each HEIC image into an uncompressed lossless PNG automatically.',
      },
      {
        title: 'Save PNGs or batch ZIP',
        description: 'Download individual PNG files or click Download All as ZIP for multi-photo batches.',
      },
    ],
    faqs: [
      {
        question: 'Why convert HEIC to PNG instead of JPG?',
        answer:
          'PNG uses lossless compression, meaning zero compression artifacts around text, graphics, or screenshots. It is ideal when you plan to edit the image further in Photoshop or Figma.',
      },
      {
        question: 'Are my iPhone photos uploaded anywhere during conversion?',
        answer:
          'Never. Decoding and PNG encoding happen strictly inside your browser tab, so your files never leave your device.',
      },
      {
        question: 'Why are PNG files larger than the original HEIC?',
        answer:
          'HEIC uses modern high-efficiency compression, whereas PNG stores lossless pixel data. If you need smaller files for email or web forms, try our HEIC to JPG or Compress Image tool.',
      },
      {
        question: 'Can I batch convert dozens of HEIC files to PNG?',
        answer:
          'Yes. Drop multiple HEIC files at once and download every converted PNG together inside a single ZIP file.',
      },
    ],
  },
  {
    id: 'webp-to-jpg',
    path: '/webp-to-jpg',
    name: 'WebP to JPG',
    shortName: 'WebP to JPG',
    footerLabel: 'WebP to JPG converter',
    cardBenefit: 'Turn downloaded WebP web images into standard JPG files for any app.',
    seoTitle: 'WebP to JPG Converter Online Free — Batch & Instant | Image Format Fixer',
    metaDescription:
      'Convert WebP images to universally supported JPG files instantly in your browser. Batch processing, quality control, and ZIP export. Your files never leave your device.',
    h1: 'WebP to JPG Converter — Instant Local Batch Tool',
    subtitle:
      'Convert modern WebP images saved from the web into standard JPG files ready for Word, email, and older editors. Your files never leave your device.',
    accept: '.webp,image/webp',
    acceptLabel: 'WebP images',
    colorClass: 'text-amber-600 dark:text-amber-400',
    iconBgClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Drop WebP images',
        description: 'Drag one or multiple .webp files onto the upload zone or click to browse your device.',
      },
      {
        title: 'Pick output quality',
        description: 'Adjust the JPG quality slider and note that transparent areas automatically get a clean white background.',
      },
      {
        title: 'Download JPG or ZIP',
        description: 'Save converted JPG files right away or bundle the whole batch into a ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'Why do websites save images as WebP instead of JPG?',
        answer:
          'Browsers favor WebP because it shrinks web page bandwidth. However, many desktop apps, print shops, and upload forms still require standard JPG files.',
      },
      {
        question: 'What happens to transparent backgrounds when converting WebP to JPG?',
        answer:
          'Because JPG does not support transparency, transparent pixels are cleanly filled with solid white before encoding. Use WebP to PNG if you need to keep transparency.',
      },
      {
        question: 'Does WebP to JPG conversion upload my images?',
        answer:
          'No. Your browser renders the WebP file onto a local HTML5 Canvas and exports the JPG locally — your files never leave your device.',
      },
      {
        question: 'Can I convert multiple WebP files to JPG together?',
        answer:
          'Yes. Drop an entire folder selection of WebP images and export them all in one click as a ZIP file.',
      },
    ],
  },
  {
    id: 'webp-to-png',
    path: '/webp-to-png',
    name: 'WebP to PNG',
    shortName: 'WebP to PNG',
    footerLabel: 'WebP to PNG converter',
    cardBenefit: 'Convert WebP graphics to PNG while keeping transparent backgrounds intact.',
    seoTitle: 'WebP to PNG Converter Online Free — Keep Transparency | Image Format Fixer',
    metaDescription:
      'Convert WebP images to lossless PNG files in your browser while preserving alpha transparency. Batch conversion and ZIP download with zero uploads.',
    h1: 'WebP to PNG Converter — Preserve Transparency Locally',
    subtitle:
      'Turn WebP images and transparent stickers into crisp, lossless PNG files directly in your browser. Your files never leave your device.',
    accept: '.webp,image/webp',
    acceptLabel: 'WebP images',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    iconBgClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Select WebP files',
        description: 'Drop your .webp images or transparent web graphics into the browser drop zone.',
      },
      {
        title: 'Lossless local export',
        description: 'Each WebP image is decoded with its full alpha channel intact and saved as PNG.',
      },
      {
        title: 'Download PNGs or ZIP',
        description: 'Save individual transparent PNGs or download every converted file together in a ZIP.',
      },
    ],
    faqs: [
      {
        question: 'Does WebP to PNG preserve transparent backgrounds?',
        answer:
          'Yes. Any transparent or semi-transparent areas in your original WebP file remain completely transparent in the exported PNG.',
      },
      {
        question: 'Is there any quality loss when converting WebP to PNG?',
        answer:
          'No additional loss occurs because PNG is a lossless format. The converted PNG faithfully captures every decoded pixel from the WebP file.',
      },
      {
        question: 'Are my WebP files sent to an external server?',
        answer:
          'No. Every conversion completes locally inside your browser tab, so your files never leave your device.',
      },
      {
        question: 'Can I convert multiple WebP files to PNG at once?',
        answer:
          'Yes. Drop multiple WebP images in one batch and click Download All as ZIP when ready.',
      },
    ],
  },
  {
    id: 'avif-to-jpg',
    path: '/avif-to-jpg',
    name: 'AVIF to JPG',
    shortName: 'AVIF to JPG',
    footerLabel: 'AVIF to JPG converter',
    cardBenefit: 'Convert next-gen AVIF photos to compatible JPG files in one click.',
    seoTitle: 'AVIF to JPG Converter Online Free — Fast & Private | Image Format Fixer',
    metaDescription:
      'Convert AVIF images to widely supported JPG files directly in your browser. Batch processing, quality slider, and ZIP download. Your files never leave your device.',
    h1: 'AVIF to JPG Converter — Fast Client-Side Conversion',
    subtitle:
      'Convert modern .avif images into universally accepted JPG files right inside your browser. No uploads, no sign-up — your files never leave your device.',
    accept: '.avif,image/avif',
    acceptLabel: 'AVIF images',
    colorClass: 'text-rose-600 dark:text-rose-400',
    iconBgClass: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Drop AVIF images',
        description: 'Drag one or more .avif photos into the drop zone or choose them from your device.',
      },
      {
        title: 'Adjust JPG quality',
        description: 'Select your preferred JPG quality level; the converter decodes AVIF locally via your browser engine.',
      },
      {
        title: 'Download JPGs or ZIP',
        description: 'Download converted JPG files individually or export the whole batch as a single ZIP.',
      },
    ],
    faqs: [
      {
        question: 'Why can some apps not open AVIF files?',
        answer:
          'AVIF is a newer image format created for the modern web. Many legacy photo viewers, email clients, and document editors still require JPG instead.',
      },
      {
        question: 'What if my browser cannot decode an AVIF file?',
        answer:
          'Modern Chrome, Edge, Firefox, and Safari (16.4+) decode AVIF natively. If an older browser lacks AVIF support, you will see a clear error message advising which browser to use instead of a broken screen.',
      },
      {
        question: 'Are my AVIF photos uploaded for conversion?',
        answer:
          'Never. Decoding and JPG re-encoding happen strictly on your device inside your browser.',
      },
      {
        question: 'Can I batch convert AVIF images to JPG?',
        answer:
          'Yes. Drop multiple AVIF files at once and download all converted JPGs together as a ZIP archive.',
      },
    ],
  },
  {
    id: 'jpg-to-webp',
    path: '/jpg-to-webp',
    name: 'JPG to WebP',
    shortName: 'JPG to WebP',
    footerLabel: 'JPG to WebP converter',
    cardBenefit: 'Shrink heavy JPEG photos into lightweight WebP files for faster websites.',
    seoTitle: 'JPG to WebP Converter Online Free — Quality Slider & Batch | Image Format Fixer',
    metaDescription:
      'Convert JPG photos to lightweight WebP images in your browser with an adjustable quality slider and batch ZIP download. Your files never leave your device.',
    h1: 'JPG to WebP Converter — Smaller Photos for the Web',
    subtitle:
      'Convert heavy JPG photos into fast-loading WebP images with full quality slider control. Runs 100% locally — your files never leave your device.',
    accept: '.jpg,.jpeg,image/jpeg',
    acceptLabel: 'JPG or JPEG photos',
    colorClass: 'text-violet-600 dark:text-violet-400',
    iconBgClass: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Upload JPG photos locally',
        description: 'Drop one or many .jpg or .jpeg images into the drop zone — nothing leaves your device.',
      },
      {
        title: 'Dial in WebP quality',
        description: 'Slide between 10% and 100% (82% is a great sweet spot) and inspect before/after file sizes.',
      },
      {
        title: 'Download WebP or ZIP',
        description: 'Save individual .webp files or export the entire converted batch in a ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'How much smaller is WebP compared to JPG?',
        answer:
          'At equivalent visual quality, WebP files are typically 25% to 35% smaller than JPGs, helping web pages load faster and improving Core Web Vitals.',
      },
      {
        question: 'What quality setting is best for JPG to WebP?',
        answer:
          'Setting the slider between 80% and 85% usually reduces file size substantially while keeping photography crisp and natural.',
      },
      {
        question: 'Are my photos uploaded to convert from JPG to WebP?',
        answer:
          'No. Your browser encodes WebP locally using Canvas, so your files never leave your device.',
      },
      {
        question: 'Do all modern browsers support WebP?',
        answer:
          'Yes. Chrome, Safari, Firefox, Edge, iOS, and Android all support WebP natively.',
      },
    ],
  },
  {
    id: 'png-to-webp',
    path: '/png-to-webp',
    name: 'PNG to WebP',
    shortName: 'PNG to WebP',
    footerLabel: 'PNG to WebP converter',
    cardBenefit: 'Convert PNG graphics to WebP with transparency and smaller file sizes.',
    seoTitle: 'PNG to WebP Converter Online Free — Keep Alpha Transparency | Image Format Fixer',
    metaDescription:
      'Convert PNG images to compact WebP files with transparency intact and an adjustable quality slider. Batch ZIP download, 100% client-side.',
    h1: 'PNG to WebP Converter — Compact Graphics with Transparency',
    subtitle:
      'Turn large PNG screenshots and transparent UI graphics into compact WebP files right in your browser. Your files never leave your device.',
    accept: '.png,image/png',
    acceptLabel: 'PNG images',
    colorClass: 'text-teal-600 dark:text-teal-400',
    iconBgClass: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    category: 'convert',
    howToSteps: [
      {
        title: 'Drop PNG images',
        description: 'Drag and drop your .png screenshots, logos, or transparent graphics into the drop zone.',
      },
      {
        title: 'Adjust WebP quality',
        description: 'Choose your desired quality percentage while keeping alpha transparency automatically preserved.',
      },
      {
        title: 'Download WebP or ZIP',
        description: 'Compare original vs. WebP byte sizes and download single files or a batch ZIP.',
      },
    ],
    faqs: [
      {
        question: 'Does PNG to WebP preserve transparent backgrounds?',
        answer:
          'Yes. WebP supports full 8-bit alpha transparency just like PNG, while often producing dramatically smaller files.',
      },
      {
        question: 'How much space can I save converting PNG to WebP?',
        answer:
          'For UI screenshots and web graphics, WebP frequently cuts file sizes by 50% to 80% compared to unoptimized PNG.',
      },
      {
        question: 'Are my PNG assets sent over the internet?',
        answer:
          'No. Conversion runs strictly inside your browser, meaning your files never leave your device.',
      },
      {
        question: 'Can I batch convert multiple PNGs to WebP?',
        answer:
          'Yes. Drop multiple PNG files at once and download them all together in a single ZIP archive.',
      },
    ],
  },
  {
    id: 'compress-image',
    path: '/compress-image',
    name: 'Compress Image',
    shortName: 'Compress Image',
    footerLabel: 'Compress image to 100KB',
    cardBenefit: 'Compress photos to an exact KB target (20KB, 50KB, 100KB, 200KB, 500KB, 1MB).',
    seoTitle: 'Compress Image to Exact KB Size (20KB, 50KB, 100KB) | Image Format Fixer',
    metaDescription:
      'Compress JPG, PNG, WebP, or HEIC images to an exact target file size: 20KB, 50KB, 100KB, 200KB, 500KB, 1MB, or custom KB. See before and after sizes. Your files never leave your device.',
    h1: 'Compress Image to Exact Target Size (KB / MB)',
    subtitle:
      'Hit strict upload limits like 20KB, 50KB, 100KB, or 500KB automatically in your browser. Zero server uploads — your files never leave your device.',
    accept: 'image/*,.heic,.heif,.avif,.webp',
    acceptLabel: 'JPG, PNG, WebP, AVIF, or HEIC images',
    colorClass: 'text-fuchsia-600 dark:text-fuchsia-400',
    iconBgClass: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-400',
    category: 'optimize',
    howToSteps: [
      {
        title: 'Pick a target KB size',
        description: 'Choose a preset (20KB, 50KB, 100KB, 200KB, 500KB, 1MB) or enter any custom kilobyte limit.',
      },
      {
        title: 'Drop your image files',
        description: 'Add one or multiple images; the engine searches for the highest visual quality that fits under your target size.',
      },
      {
        title: 'Check before/after size & download',
        description: 'Review exact KB savings and download your compressed photos individually or as a ZIP.',
      },
    ],
    faqs: [
      {
        question: 'How does exact-KB image compression work in the browser?',
        answer:
          'Our compressor runs a fast binary search over encoding quality—and gently scales down oversized dimensions only if minimum quality still exceeds your target—so your file lands cleanly under your KB limit.',
      },
      {
        question: 'What presets are available?',
        answer:
          'You can click 20KB, 50KB, 100KB, 200KB, 500KB, or 1MB presets—common limits for passport portals, job applications, and CMS uploads—or type any custom KB target.',
      },
      {
        question: 'Can I compress PNG images to under 100KB?',
        answer:
          'Yes. For strict KB targets on large photos, exporting as JPG or WebP achieves the target size with much higher sharpness than lossless PNG, and you can choose your preferred output format.',
      },
      {
        question: 'Are my documents or ID photos uploaded to compress them?',
        answer:
          'Never. Compression runs 100% locally inside your browser tab, so sensitive photos and documents never leave your device.',
      },
    ],
  },
  {
    id: 'resize-image',
    path: '/resize-image',
    name: 'Resize Image',
    shortName: 'Resize Image',
    footerLabel: 'Resize image by pixels or %',
    cardBenefit: 'Resize images by exact pixels, percentage, or common presets with aspect lock.',
    seoTitle: 'Resize Image Online Free — Pixels, Percentage & Presets | Image Format Fixer',
    metaDescription:
      'Resize JPG, PNG, WebP, and HEIC images by exact pixel dimensions or percentage with aspect ratio lock and social presets. Your files never leave your device.',
    h1: 'Resize Image by Pixels, Percentage, or Presets',
    subtitle:
      'Scale photos to exact pixel widths, percentages, or HD/social presets cleanly in your browser. Your files never leave your device.',
    accept: 'image/*,.heic,.heif,.avif,.webp',
    acceptLabel: 'JPG, PNG, WebP, AVIF, or HEIC images',
    colorClass: 'text-blue-600 dark:text-blue-400',
    iconBgClass: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    category: 'optimize',
    howToSteps: [
      {
        title: 'Drop your images',
        description: 'Add one or multiple photos to see their original pixel dimensions right away.',
      },
      {
        title: 'Set pixels, %, or preset',
        description: 'Switch between exact Width/Height pixels, percentage scaling (e.g. 50%), or common presets with optional aspect-ratio lock.',
      },
      {
        title: 'Apply & download',
        description: 'Review the new dimensions and download resized images individually or as a ZIP.',
      },
    ],
    faqs: [
      {
        question: 'How do I resize an image without stretching or distorting it?',
        answer:
          'Keep the "Lock aspect ratio" toggle turned on. When you edit either width or height, the other dimension updates proportionally to match your original photo.',
      },
      {
        question: 'Can I resize multiple photos by percentage at once?',
        answer:
          'Yes. Switch to Percentage mode (for example, 50% or 25%) to scale an entire batch proportionally regardless of each photo’s starting dimensions.',
      },
      {
        question: 'What presets are included?',
        answer:
          'Quick presets include Instagram Square (1080×1080), HD (1280×720), Full HD (1920×1080), 4K UHD (3840×2160), Profile (600×600), and Thumbnail (400×400).',
      },
      {
        question: 'Do my photos leave my device when resizing?',
        answer:
          'No. Resizing uses local high-quality Canvas resampling directly on your device.',
      },
    ],
  },
  {
    id: 'remove-exif',
    path: '/remove-exif',
    name: 'Remove EXIF',
    shortName: 'Remove EXIF',
    footerLabel: 'Remove EXIF metadata',
    cardBenefit: 'Inspect hidden GPS location & camera EXIF data, then strip it cleanly.',
    seoTitle: 'Remove EXIF Metadata from Photos Online Free | Image Format Fixer',
    metaDescription:
      'Inspect hidden GPS coordinates, camera model, lens, and capture timestamps inside your photos and strip all EXIF metadata locally. Your files never leave your device.',
    h1: 'Remove EXIF Metadata — Inspect & Strip GPS & Camera Info',
    subtitle:
      'See exactly what GPS coordinates, camera make/model, and hidden tags live inside your photos, then wipe them clean locally. Your files never leave your device.',
    accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.heic,.heif',
    acceptLabel: 'JPG, PNG, WebP, or HEIC photos',
    colorClass: 'text-rose-600 dark:text-rose-400',
    iconBgClass: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    category: 'privacy-pdf',
    howToSteps: [
      {
        title: 'Drop photos to inspect',
        description: 'Add photos to scan locally for GPS coordinates, camera make/model, lens, ISO, and capture timestamps.',
      },
      {
        title: 'Review discovered metadata',
        description: 'Inspect the exact EXIF fields found in each photo before cleaning.',
      },
      {
        title: 'Download clean images',
        description: 'Save freshly re-encoded images with 100% of EXIF, IPTC, and XMP metadata stripped out.',
      },
    ],
    faqs: [
      {
        question: 'What hidden information is stored inside photo EXIF metadata?',
        answer:
          'Smartphone and DSLR photos often embed exact GPS latitude/longitude coordinates, date and time taken, phone or camera model, lens details, exposure settings, and editing software.',
      },
      {
        question: 'How does Image Format Fixer verify the metadata was removed?',
        answer:
          'First we parse and display all EXIF tags discovered in your file. Then we strip metadata by rendering clean pixel data onto a fresh local canvas, eliminating all embedded EXIF, GPS, XMP, and IPTC blocks.',
      },
      {
        question: 'Why inspect and strip EXIF metadata locally instead of uploading?',
        answer:
          'Uploading a photo that contains your home GPS location to an unknown server defeats the purpose of privacy. Here, inspection and stripping run 100% offline-capable inside your browser.',
      },
      {
        question: 'Does removing EXIF metadata keep my photo upright?',
        answer:
          'Yes. Modern browsers apply EXIF orientation before rendering pixels onto the canvas, so portrait photos stay upright even after the orientation tag is stripped.',
      },
    ],
  },
  {
    id: 'images-to-pdf',
    path: '/images-to-pdf',
    name: 'Images to PDF',
    shortName: 'Images to PDF',
    footerLabel: 'Images to PDF converter',
    cardBenefit: 'Combine JPG, PNG, WebP, and HEIC images into one PDF with page reordering.',
    seoTitle: 'Images to PDF Converter Online Free — Reorder & A4/Letter | Image Format Fixer',
    metaDescription:
      'Combine JPG, PNG, WebP, and HEIC images into a single multi-page PDF. Reorder pages, pick A4 or US Letter, and export locally. Your files never leave your device.',
    h1: 'Images to PDF Converter — Merge, Reorder & Export',
    subtitle:
      'Combine JPG, PNG, WebP, and iPhone HEIC photos into one clean PDF document. Reorder pages and choose A4 or Letter locally — your files never leave your device.',
    accept: 'image/*,.heic,.heif,.webp,.avif',
    acceptLabel: 'JPG, PNG, WebP, or HEIC images',
    colorClass: 'text-orange-600 dark:text-orange-400',
    iconBgClass: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
    category: 'privacy-pdf',
    howToSteps: [
      {
        title: 'Add your images',
        description: 'Drop JPG, PNG, WebP, or HEIC photos — HEIC files are decoded automatically in your browser.',
      },
      {
        title: 'Reorder pages & pick paper size',
        description: 'Arrange page order with move controls, and choose A4 or US Letter plus page orientation and margins.',
      },
      {
        title: 'Generate & download PDF',
        description: 'Click Create PDF to build and download a single multi-page PDF directly on your device.',
      },
    ],
    faqs: [
      {
        question: 'Can I mix HEIC, PNG, and JPG photos in the same PDF?',
        answer:
          'Yes. You can add any mix of JPG, PNG, WebP, and iPhone HEIC images; each page is decoded locally and placed cleanly onto its own PDF page.',
      },
      {
        question: 'Can I reorder pages before creating the PDF?',
        answer:
          'Yes. Every uploaded image shows a page number and intuitive Move Up / Move Down controls (and drag-free quick sorting) so you control the exact sequence.',
      },
      {
        question: 'Which paper sizes are supported?',
        answer:
          'You can choose standard international A4 (210 × 297 mm) or US Letter (8.5 × 11 in), along with Auto/Portrait/Landscape orientation and margin padding.',
      },
      {
        question: 'Are scanned documents or receipts uploaded when creating a PDF?',
        answer:
          'Never. Your PDF is assembled completely inside your browser memory, so private documents and receipts never leave your device.',
      },
    ],
  },
];

export const TOOL_BY_ID: Record<ToolId, ToolDefinition> = TOOLS.reduce(
  (acc, tool) => {
    acc[tool.id] = tool;
    return acc;
  },
  {} as Record<ToolId, ToolDefinition>,
);

export const STATIC_PAGES: Record<'/about' | '/privacy' | '/contact', PageSeoMeta> = {
  '/about': {
    path: '/about',
    seoTitle: 'About Image Format Fixer — 100% Client-Side Image Tools',
    metaDescription:
      'Learn how Image Format Fixer converts HEIC, WebP, AVIF, compresses photos, removes EXIF metadata, and builds PDFs locally inside your browser without uploading files.',
    h1: 'About Image Format Fixer',
  },
  '/privacy': {
    path: '/privacy',
    seoTitle: 'Privacy Policy | Image Format Fixer',
    metaDescription:
      'Read the Image Format Fixer privacy policy. All image processing happens locally in your browser — your files never leave your device.',
    h1: 'Privacy Policy',
  },
  '/contact': {
    path: '/contact',
    seoTitle: 'Contact Us | Image Format Fixer',
    metaDescription:
      'Get in touch with Image Format Fixer for bug reports, format requests, feedback, or general questions.',
    h1: 'Contact Image Format Fixer',
  },
};
