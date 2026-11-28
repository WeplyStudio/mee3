import { Language } from '../types';

export interface NoteSpecRow {
  label: string;
  value: string;
}

export interface NoteParagraph {
  text: string;
  linkLabel?: string;
  linkHref?: string;
  afterLink?: string;
}

export interface NoteTableData {
  headers: string[];
  rows: string[][];
}

export interface NoteBulletItem {
  label: string;
  detail: string;
}

export type NoteDiagramType = 'spacing-feel' | 'average-cluster' | 'public-reps' | 'hold-to-confirm';

export interface NoteSection {
  id: string;
  heading: string;
  paragraphs: NoteParagraph[];
  table?: NoteTableData;
  bullets?: NoteBulletItem[];
  bulletsCaption?: string;
  diagram?: NoteDiagramType;
  diagramCaption?: string;
  afterParagraphs?: NoteParagraph[];
}

export interface NoteFaqItem {
  question: string;
  answer: string;
}

export interface LocalizedNoteContent {
  stampTitle: [string, string];
  title: string;
  subtitle: string;
  dateLabel: string;
  readTime: string;
  tags: string[];
  inShortHeading: string;
  inShortSummary: string;
  specs: NoteSpecRow[];
  sections: NoteSection[];
  faqHeading: string;
  faqs: NoteFaqItem[];
  askPlaceholder: string;
  colophon: string;
  posterCaption: string;
}

export type StampArtworkId =
  | 'horizon-ridge'
  | 'sunlit-arch'
  | 'signal-peak'
  | 'studio-sphere'
  | 'cliff-bridge'
  | 'dune-cabin'
  | 'pink-valley'
  | 'pine-house';

export interface BlogNote {
  slug: string;
  stampNumber: string;
  stampDate: string;
  publishedAt: string;
  inkColor: string;
  tintColor: string;
  midColor: string;
  artworkId: StampArtworkId;
  accentHue: 'sky' | 'emerald' | 'zinc';
  content: {
    en: LocalizedNoteContent;
    id: LocalizedNoteContent;
  };
}

export const BLOG_NOTES: BlogNote[] = [
  {
    slug: 'constraints-are-a-filter',
    stampNumber: '01',
    stampDate: '2026-11',
    publishedAt: '2026-11-27',
    inkColor: '#0099FF',
    midColor: '#66C2FF',
    tintColor: '#D6EFFF',
    artworkId: 'horizon-ridge',
    accentHue: 'sky',
    content: {
      en: {
        stampTitle: ['Constraints', 'are a filter'],
        title: 'Constraints are a filter',
        subtitle:
          "Templates and boilerplates can put a page together in minutes, but they can't decide which choices are worth keeping. Filtering is a habit. I train it by breaking down work that makes me stop scrolling, naming why it works in specific terms, rebuilding it from scratch, and publishing the process.",
        dateLabel: '27 November 2026',
        readTime: '4 min read',
        tags: [],
        inShortHeading: 'In short',
        inShortSummary:
          "Templates and generators can assemble almost any structure fast, but they don't know what actually fits the context—so the difference comes down to decisions: what you ask for, which version you throw away, and when you stop. Filtering is a habit. I train it by surrounding myself with strong work, naming the mechanism, rebuilding it, and posting the reps.",
        specs: [
          { label: 'Definition', value: 'A filtering habit you train every day' },
          { label: 'The practice', value: 'Study great work, name why it works, rebuild it' },
          { label: 'My addition', value: 'Post the reps in public' },
          { label: 'Where it stays out', value: 'Screens already locked in by the system' },
        ],
        sections: [
          {
            id: 'twenty-pixels',
            heading: 'Twenty pixels that changed the feel',
            paragraphs: [
              {
                text: "A teammate looked at a layout I'd just finished and asked one question: *is the spacing between these blocks intentionally off the standard grid, or was that accidental?* At first, I didn't notice anything wrong. Everything aligned, the contrast was readable, and the page worked.",
              },
              {
                text: 'Once I adjusted the spacing to give each section room to breathe, the page stopped feeling like a stack of boxes glued together. Another teammate said that functionally nothing changed—the buttons still clicked, the text was still legible.',
              },
              {
                text: "He's right, it works. Both versions do. Here is an exaggerated comparison so the difference stands out.",
              },
            ],
            table: {
              headers: ['Version', 'Behavior', 'How it feels'],
              rows: [
                [
                  '**Just works**',
                  'Uniform `16px` padding, linear `350ms` transition, no visual pause',
                  'Everything crowds together; your eyes have to work harder to separate headings from notes',
                ],
                [
                  '**Feels right**',
                  'Stepped spacing rhythm, `ease-out` `180ms`, subtle visual breaks between blocks',
                  'Elements settle cleanly into place and your eyes immediately know where to read first',
                ],
              ],
            },
            diagram: 'spacing-feel',
            diagramCaption: 'The same layout, approached two ways.',
            afterParagraphs: [
              {
                text: 'The first moves at one flat speed for 350 milliseconds with uniform gaps. The second starts closer to its final position, moves fast upfront, slows smoothly into place over 180 milliseconds, and gives each block enough breathing room to feel cohesive.',
              },
              {
                text: "Every number has a reason. In the physical world, objects that stop abruptly feel stiff, while the first response to a tap should feel instant. If someone uses a component dozens of times a day, they don't have time to wait on a slow animation.",
              },
            ],
          },
          {
            id: 'good-enough-average',
            heading: '"Good enough" is the average',
            paragraphs: [
              {
                text: "The easiest trap is calling everything personal preference. You like open spacing, I like it dense, nobody's wrong. The problem is that if it's all just preference, everyone's judgment is already as good as it gets and there's nothing left to learn.",
              },
              {
                text: 'The quieter trap happens when an instant draft looks clean on the surface and you accept it. If you just settle for the midpoint of every existing reference, the result will be safe—and safe looks exactly like what everyone else is shipping.',
              },
            ],
            diagram: 'average-cluster',
            diagramCaption:
              'One version breaks away from the center. Every dot in the cluster represents a rough first draft. The version you keep only leaves that cluster because you reviewed it multiple times and called out what was still off each time.',
          },
          {
            id: 'why-gap-widens',
            heading: 'Why the gap will only widen',
            paragraphs: [
              {
                text: 'Getting a system to simply work used to take all your energy because the bottleneck was basic execution. As tools get faster and cheaper, shipping something that *functions* is no longer the finish line.',
              },
              {
                text: "When anyone can assemble a working product over a weekend, the difference between two products shifts to judgment: what you choose to include, what you're willing to cut, and which small details you refuse to compromise on.",
              },
            ],
          },
          {
            id: 'habit-practice-it',
            heading: 'A habit, so practice it',
            paragraphs: [
              {
                text: 'People often ask how you build this kind of eye. It never comes from a single tutorial. It builds up over years of taking projects apart, recreating small pieces of other people\'s work, talking to people with more mileage than you, and getting things wrong repeatedly.',
              },
              {
                text: 'The pattern is almost always three steps: collect work that makes you pause, write down why it works, then rebuild it.',
              },
              {
                text: 'The first step is noticing small details in everyday things—from coffee bag typography and price tags in small shops to how street signs are laid out.',
              },
            ],
            bullets: [
              {
                label: 'Roast date as a postmark',
                detail: 'Functional info woven directly into the visual identity',
              },
              {
                label: 'Six uppercase letters spelling the name',
                detail: 'Letter-spacing rhythm that gives a short word weight',
              },
              {
                label: 'Two words sharing one letter',
                detail: 'Saving space without sacrificing readability',
              },
              {
                label: 'A sketch drawn for one cup',
                detail: 'Proportions tailored to a specific need, not a generic template',
              },
            ],
            bulletsCaption: 'Four small finds from everyday life.',
            afterParagraphs: [
              {
                text: 'The real rep is the short line under each find. Saying *"it\'s clean"* is just a reaction; saying *"the roast date sits where a postmark goes so function and identity merge"* is a mechanism you can reuse.',
              },
              {
                text: 'The same applies when directing tools. Saying *"make it look better"* gives no direction, while *"this panel slides in too slowly and makes the transition feel disconnected"* gives a specific problem to fix.',
              },
              {
                text: 'After that, rebuild it. Record the motion, scrub through it frame by frame, and code it from scratch. The first attempt will be messy; the next one will be less messy.',
              },
            ],
          },
          {
            id: 'dont-practice-in-private',
            heading: "Don't practice in private",
            paragraphs: [
              {
                text: "There's one step I always add: post the reps. I share my notes and experiments in public while I'm still working on them.",
              },
              {
                text: 'Writing an explanation to publish forces you to finish the sentence about *why* a decision works—instead of stopping at a vague feeling. On top of that, people who are sharper than you will point out what you missed.',
              },
              {
                text: 'Small experiments also find their way back into real projects. A texture technique or micro-component you built just for fun can resurface months later in production work, simply because you already solved the pattern once.',
              },
            ],
            diagram: 'public-reps',
            diagramCaption: 'Posted experiments → Shipped work → Old reps coming back into play.',
          },
          {
            id: 'where-to-leave-it-alone',
            heading: 'Where to leave it alone',
            paragraphs: [
              {
                text: 'Not every screen needs a custom touch from scratch. In a product with an established design system and clear rules, settings pages or standard forms work best when they strictly follow existing patterns.',
              },
              {
                text: 'If every screen gets reinvented for the sake of style, the product fractures into disconnected pieces. Sharp judgment belongs in the system itself and in the first screen of any new pattern—because every screen after that inherits it.',
              },
              {
                text: "I don't know how long this edge will last as models keep improving every few months. For now, knowing what to keep is still the core job.",
              },
            ],
          },
          {
            id: 'deciding-whats-worth-keeping',
            heading: "Deciding what's worth keeping",
            paragraphs: [
              {
                text: "Tools can hand you five versions in seconds. Deciding which one actually deserves to ship is the real work now—and that's what I keep training.",
              },
            ],
          },
        ],
        faqHeading: 'Questions people ask',
        faqs: [
          {
            question: 'What does judgment or *taste* mean in building products?',
            answer:
              'The ability to evaluate quality, proportion, and small details beyond whether something simply works.',
          },
          {
            question: "Isn't it just personal preference?",
            answer:
              'Preference plays a role, but reducing it to pure opinion stops you from ever getting better.',
          },
          {
            question: 'Why does it matter more now that code is faster to produce?',
            answer:
              'Because when execution becomes easy, curation and decision-making become the main differentiator.',
          },
          {
            question: 'How do you train it every day?',
            answer:
              "Study strong work, name the exact mechanism behind it, rebuild it, and critique what's missing in each iteration.",
          },
          {
            question: 'Why share experiments in public?',
            answer:
              "It forces clearer thinking and invites feedback from people who spot things you don't.",
          },
          {
            question: 'When should you hold back on custom judgment?',
            answer:
              'On routine components already defined by a design system, so the product stays consistent.',
          },
        ],
        askPlaceholder: 'Ask about this note',
        colophon: 'Written in Indonesia · Notes on taste, constraints, and product craft at jayss.id.',
        posterCaption: 'Constraints are a filter',
      },
      id: {
        stampTitle: ['Batasan adalah', 'sebuah filter'],
        title: 'Batasan adalah sebuah filter',
        subtitle:
          'Template dan boilerplate bisa menyusun satu halaman dalam hitungan menit, tetapi tidak bisa menentukan pilihan mana yang layak dipertahankan. Menyaring adalah kebiasaan. Saya melatihnya dengan membedah karya yang membuat saya berhenti menggulir, menamai alasan kerjanya secara spesifik, membangunnya ulang dari nol, lalu memublikasikan prosesnya.',
        dateLabel: '27 November 2026',
        readTime: '4 mnt baca',
        tags: [],
        inShortHeading: 'Ringkasnya',
        inShortSummary:
          'Template dan generator bisa merangkai hampir semua struktur dengan cepat, tetapi tidak tahu mana yang benar-benar cocok dengan konteks—sehingga pembedanya kembali pada keputusan: apa yang Anda minta, versi mana yang Anda buang, dan kapan Anda berhenti. Menyaring adalah kebiasaan. Saya melatihnya dengan mengelilingi diri dengan karya kuat, menamai mekanismenya, membangunnya ulang, dan memublikasikan latihannya.',
        specs: [
          { label: 'Definisi', value: 'Kebiasaan menyaring yang dilatih setiap hari' },
          { label: 'Praktiknya', value: 'Pelajari karya bagus, namai alasannya, bangun ulang' },
          { label: 'Tambahan saya', value: 'Publikasikan latihannya secara terbuka' },
          { label: 'Kapan menahan diri', value: 'Layar yang sudah dikunci oleh design system' },
        ],
        sections: [
          {
            id: 'twenty-pixels',
            heading: 'Dua puluh piksel yang mengubah rasa',
            paragraphs: [
              {
                text: 'Seorang rekan melihat tata letak yang baru saya selesaikan dan melontarkan satu pertanyaan: *apakah jarak antar blok ini sengaja keluar dari grid standar, atau tidak sengaja?* Awalnya saya tidak merasa ada yang salah. Semuanya sejajar, kontrasnya terbaca, dan halamannya berfungsi.',
              },
              {
                text: 'Begitu jaraknya saya sesuaikan agar setiap bagian punya ruang bernapas, halaman itu berhenti terasa seperti tumpukan kotak yang ditempel paksa. Rekan lain berkomentar bahwa secara fungsional tidak ada yang berubah—tombol tetap bisa diklik, teks tetap terbaca.',
              },
              {
                text: 'Ia benar, keduanya bekerja. Ini perbandingan yang sedikit dilebihkan agar bedanya langsung terasa.',
              },
            ],
            table: {
              headers: ['Versi', 'Perilaku', 'Bagaimana rasanya'],
              rows: [
                [
                  '**Sekadar jalan**',
                  'Padding seragam `16px`, transisi linear `350ms`, tanpa jeda visual',
                  'Semuanya berdesakan; mata harus bekerja ekstra memisahkan judul dari isi catatan',
                ],
                [
                  '**Terasa tepat**',
                  'Ritme jarak bertahap, `ease-out` `180ms`, jeda visual halus antar blok',
                  'Elemen mendarat bersih pada tempatnya dan mata langsung tahu harus membaca dari mana dulu',
                ],
              ],
            },
            diagram: 'spacing-feel',
            diagramCaption: 'Tata letak yang sama, didekati dengan dua cara.',
            afterParagraphs: [
              {
                text: 'Yang pertama bergerak dengan satu kecepatan datar selama 350 milidetik dan jarak yang seragam. Yang kedua dimulai lebih dekat ke posisi akhir, melaju cepat di awal, melambat mulus selama 180 milidetik, dan memberi setiap blok ruang bernapas yang utuh.',
              },
              {
                text: 'Setiap angka punya alasan. Di dunia fisik, benda yang berhenti mendadak terasa kaku, sementara respons pertama terhadap sentuhan harus terasa instan. Jika seseorang memakai komponen yang sama puluhan kali sehari, ia tidak punya waktu menunggu animasi yang lamban.',
              },
            ],
          },
          {
            id: 'good-enough-average',
            heading: '"Cukup bagus" adalah nilai rata-rata',
            paragraphs: [
              {
                text: 'Jebakan paling mudah adalah menyebut semuanya selera pribadi. Anda suka jarak lega, saya suka padat, tidak ada yang salah. Masalahnya, jika semuanya sekadar preferensi, penilaian semua orang dianggap sudah mentok dan tak ada lagi yang bisa dipelajari.',
              },
              {
                text: 'Jebakan yang lebih sunyi terjadi ketika draf instan terlihat rapi di permukaan lalu langsung kita terima. Jika Anda hanya mengambil titik tengah dari semua referensi yang sudah ada, hasilnya akan aman—dan yang aman selalu terlihat persis seperti yang dirilis semua orang.',
              },
            ],
            diagram: 'average-cluster',
            diagramCaption:
              'Satu versi keluar dari kerumunan tengah. Setiap titik di dalam klaster mewakili draf awal yang mentah. Versi yang Anda pertahankan hanya bisa keluar dari klaster itu karena Anda meninjau ulang berkali-kali dan menyebut dengan jelas apa yang masih janggal.',
          },
          {
            id: 'why-gap-widens',
            heading: 'Mengapa jaraknya akan makin melebar',
            paragraphs: [
              {
                text: 'Dulu membuat sistem sekadar berjalan saja sudah menguras energi karena hambatannya ada di eksekusi dasar. Saat alat makin cepat dan murah, merilis sesuatu yang *berfungsi* bukan lagi garis finis.',
              },
              {
                text: 'Ketika siapa pun bisa merakit produk yang berjalan dalam satu akhir pekan, pembeda antara dua produk bergeser ke penilaian: apa yang Anda pilih untuk dimasukkan, apa yang berani Anda potong, dan detail kecil mana yang tidak mau Anda kompromikan.',
              },
            ],
          },
          {
            id: 'habit-practice-it',
            heading: 'Sebuah kebiasaan, jadi latih terus',
            paragraphs: [
              {
                text: 'Orang sering bertanya bagaimana membangun kepekaan seperti ini. Itu tidak pernah datang dari satu tutorial. Ia terbentuk bertahun-tahun dari membongkar proyek, membuat ulang potongan kecil karya orang lain, berdiskusi dengan orang yang jam terbangnya lebih tinggi, dan berkali-kali salah.',
              },
              {
                text: 'Polanya hampir selalu tiga langkah: kumpulkan karya yang membuat Anda berhenti, tuliskan mengapa itu berhasil, lalu bangun ulang.',
              },
              {
                text: 'Langkah pertama adalah memperhatikan detail kecil dalam hal sehari-hari—mulai dari tipografi kemasan kopi dan label harga toko kecil hingga tata letak rambu jalan.',
              },
            ],
            bullets: [
              {
                label: 'Tanggal sangrai seperti cap pos',
                detail: 'Informasi fungsional yang menyatu langsung ke identitas visual',
              },
              {
                label: 'Enam huruf kapital mengeja nama',
                detail: 'Ritme jarak antar huruf yang memberi bobot pada kata pendek',
              },
              {
                label: 'Dua kata berbagi satu huruf',
                detail: 'Menghemat ruang tanpa mengorbankan keterbacaan',
              },
              {
                label: 'Sketsa yang digambar khusus satu cangkir',
                detail: 'Proporsi yang dirancang untuk kebutuhan spesifik, bukan template umum',
              },
            ],
            bulletsCaption: 'Empat temuan kecil dari kehidupan sehari-hari.',
            afterParagraphs: [
              {
                text: 'Latihan sebenarnya ada di kalimat pendek di bawah setiap temuan. Mengatakan *"ini rapi"* hanyalah reaksi; mengatakan *"tanggal sangrai diletakkan di posisi cap pos sehingga fungsi dan identitas menyatu"* adalah mekanisme yang bisa dipakai ulang.',
              },
              {
                text: 'Hal yang sama berlaku saat mengarahkan alat bantu. Mengatakan *"buat lebih bagus"* tidak memberi arah, sedangkan *"panel ini meluncur terlalu lambat sehingga transisinya terasa terputus"* memberi masalah konkret untuk diperbaiki.',
              },
              {
                text: 'Setelah itu, bangun ulang. Rekam geraknya, geser frame demi frame, lalu tulis kodenya dari awal. Percobaan pertama pasti berantakan; percobaan berikutnya akan sedikit lebih rapi.',
              },
            ],
          },
          {
            id: 'dont-practice-in-private',
            heading: 'Jangan berlatih di ruang tertutup',
            paragraphs: [
              {
                text: 'Ada satu langkah yang selalu saya tambahkan: publikasikan latihannya. Saya membagikan catatan dan eksperimen di ruang publik selagi masih mengerjakannya.',
              },
              {
                text: 'Menulis penjelasan untuk dipublikasikan memaksa Anda menuntaskan kalimat tentang *mengapa* sebuah keputusan bekerja—bukan berhenti pada perasaan samar. Selain itu, orang yang matanya lebih tajam akan menunjukkan hal yang luput dari perhatian Anda.',
              },
              {
                text: 'Eksperimen kecil juga sering menemukan jalan kembali ke proyek nyata. Teknik tekstur atau komponen mikro yang Anda buat sekadar iseng bisa muncul lagi berbulan-bulan kemudian di pekerjaan produksi, semata karena polanya sudah pernah Anda pecahkan.',
              },
            ],
            diagram: 'public-reps',
            diagramCaption: 'Eksperimen dipublikasikan → Karya yang dirilis → Latihan lama kembali terpakai.',
          },
          {
            id: 'where-to-leave-it-alone',
            heading: 'Kapan sebaiknya dibiarkan saja',
            paragraphs: [
              {
                text: 'Tidak setiap layar butuh sentuhan kustom dari nol. Di produk dengan design system mapan dan aturan jelas, halaman pengaturan atau formulir standar bekerja paling baik saat mengikuti pola yang sudah ada secara disiplin.',
              },
              {
                text: 'Jika setiap layar dirombak ulang demi gaya, produk akan terpecah menjadi bagian-bagian yang tidak saling terhubung. Penilaian tajam tempatnya ada di sistem itu sendiri dan di layar pertama dari setiap pola baru—karena layar-layar berikutnya akan mewarisinya.',
              },
              {
                text: 'Saya tidak tahu berapa lama keunggulan ini bertahan seiring model yang terus membaik tiap beberapa bulan. Untuk sekarang, tahu apa yang layak dipertahankan tetap menjadi pekerjaan inti.',
              },
            ],
          },
          {
            id: 'deciding-whats-worth-keeping',
            heading: 'Menentukan apa yang layak disimpan',
            paragraphs: [
              {
                text: 'Alat bisa menyodorkan lima versi dalam hitungan detik. Memutuskan versi mana yang benar-benar pantas dirilis adalah pekerjaan utamanya sekarang—dan itulah yang terus saya latih.',
              },
            ],
          },
        ],
        faqHeading: 'Pertanyaan yang sering diajukan',
        faqs: [
          {
            question: 'Apa arti penilaian atau *taste* dalam membangun produk?',
            answer:
              'Kemampuan menilai kualitas, proporsi, dan detail kecil melampaui sekadar apakah sesuatu bisa berjalan.',
          },
          {
            question: 'Bukankah itu hanya selera pribadi?',
            answer:
              'Preferensi memang berperan, tetapi mereduksinya menjadi opini semata membuat kita berhenti berkembang.',
          },
          {
            question: 'Mengapa ini makin penting saat kode bisa dibuat jauh lebih cepat?',
            answer:
              'Karena ketika eksekusi menjadi mudah, kurasi dan pengambilan keputusan menjadi pembeda utama.',
          },
          {
            question: 'Bagaimana cara melatihnya setiap hari?',
            answer:
              'Pelajari karya kuat, namai mekanisme persis di baliknya, bangun ulang, dan kritik apa yang masih kurang di setiap iterasi.',
          },
          {
            question: 'Mengapa membagikan eksperimen secara publik?',
            answer:
              'Itu memaksa cara berpikir lebih jernih dan mengundang masukan dari orang-orang yang melihat celah yang tidak kita sadari.',
          },
          {
            question: 'Kapan sebaiknya menahan diri dari sentuhan kustom?',
            answer:
              'Pada komponen rutin yang sudah ditetapkan design system, agar produk tetap konsisten.',
          },
        ],
        askPlaceholder: 'Tanyakan sesuatu tentang catatan ini',
        colophon: 'Ditulis di Indonesia · Catatan tentang selera, batasan, dan kualitas produk di jayss.id.',
        posterCaption: 'Batasan adalah filter',
      },
    },
  },
  {
    slug: 'friction-isnt-always-the-enemy',
    stampNumber: '02',
    stampDate: '2026-11',
    publishedAt: '2026-11-28',
    inkColor: '#F08A14',
    midColor: '#F7B764',
    tintColor: '#FDE8CC',
    artworkId: 'sunlit-arch',
    accentHue: 'zinc',
    content: {
      en: {
        stampTitle: ["Friction isn't", 'always the enemy'],
        title: "Friction isn't always the enemy",
        subtitle:
          "Every UX playbook tells you to remove clicks until nothing is left. Sometimes a half-second pause is the only thing standing between a user and a mistake they can't undo. Good friction isn't a bug—it's a guardrail.",
        dateLabel: '28 November 2026',
        readTime: '4 min read',
        tags: [],
        inShortHeading: 'In short',
        inShortSummary:
          "Removing every obstacle makes an interface feel fast, right up until it makes a user feel unsafe. The job isn't to eliminate friction everywhere; it's to put it in the exact places where a mistake costs more than a second of time. Good friction slows you down just enough to make the action feel intentional.",
        specs: [
          { label: 'Definition', value: 'Deliberate resistance placed before high-stakes actions' },
          { label: 'The rule', value: 'Match the effort of the interaction to the weight of the consequence' },
          { label: 'My addition', value: 'Use physical or visual tension instead of lazy "Are you sure?" popups' },
          { label: 'Where it stays out', value: 'High-frequency actions like navigating, searching, and saving drafts' },
        ],
        sections: [
          {
            id: 'button-worked-too-well',
            heading: 'A button that worked too well',
            paragraphs: [
              {
                text: 'I once shipped a clean one-click button to revoke an active key. No modal, no confirmation, just a crisp click and a toast notification saying it was done. In the demo, it felt fast and modern.',
              },
              {
                text: 'Two days later, someone brushed it by accident on a trackpad and killed a live connection in 80 milliseconds. The button did exactly what it was supposed to do. That was the problem.',
              },
              {
                text: 'I replaced the single click with a 600-millisecond hold-to-confirm interaction. As you press down, a subtle red fill sweeps across the button. If you let go early, it snaps back and nothing happens.',
              },
            ],
            table: {
              headers: ['Version', 'Behavior', 'How it feels'],
              rows: [
                [
                  '**Frictionless**',
                  'Fires immediately on `onClick`, zero delay, no secondary check',
                  'Fast in a demo; reckless the moment your cursor slips',
                ],
                [
                  '**Intentional friction**',
                  '`600ms` press-and-hold with a filling progress bar and release-to-cancel',
                  'Deliberate, calm, and almost impossible to trigger by accident',
                ],
              ],
            },
            diagram: 'hold-to-confirm',
            diagramCaption: 'The same action, two levels of resistance.',
            afterParagraphs: [
              {
                text: 'Both versions revoke the key. The first one treats a destructive action the same way it treats toggling dark mode. The second one costs half a second and buys complete peace of mind.',
              },
              {
                text: "Every detail of that pause has a reason. Six hundred milliseconds is short enough that it never feels broken, yet long enough for your brain to register *wait, wrong one* and lift your finger. You don't need to read a paragraph in a modal. Your hand does the confirming.",
              },
            ],
          },
          {
            id: 'zero-clicks-lazy-goal',
            heading: '"Zero clicks" is a lazy goal',
            paragraphs: [
              {
                text: 'The default instinct in product design is to treat every extra step as a failure. Fewer clicks equals better UX. More speed equals happier users.',
              },
              {
                text: "That's true for checkout flows and search bars. It falls apart the moment an action is irreversible, expensive, or public. When everything happens with a feather-light tap, users stop trusting the interface. They start hovering nervously over buttons, wondering what will fire if they click.",
              },
              {
                text: 'A little resistance actually makes a product feel *more* solid. A heavy car door that takes a firm push to close feels safer than a flimsy one that slams at the slightest breeze. Software works the same way.',
              },
            ],
          },
          {
            id: 'why-good-friction-matters',
            heading: 'Why good friction matters more now',
            paragraphs: [
              {
                text: 'Interfaces are getting faster, and automated actions are doing more on our behalf. One click can now trigger a bulk email, deploy a change to production, or charge a card.',
              },
              {
                text: "When the blast radius of a single click grows, speed without a checkpoint stops feeling like convenience and starts feeling like a hazard. The products that feel trustworthy in 2026 aren't the ones that let you break things the fastest—they're the ones that know when to make you pause.",
              },
            ],
          },
          {
            id: 'four-ways-friction-right',
            heading: 'Four ways to do friction right',
            paragraphs: [
              {
                text: 'Bad friction is a generic browser alert asking *"Are you sure you want to continue?"* Nobody reads those. People click "OK" out of muscle memory and regret it two seconds later.',
              },
              {
                text: 'Good friction breaks the autopilot without feeling annoying. Here are four patterns that actually work:',
              },
            ],
            bullets: [
              {
                label: 'Type the name to delete',
                detail: "Forces your eyes to read the exact project or database you're about to wipe.",
              },
              {
                label: 'Hold to confirm',
                detail: "Uses a half-second of physical tension so you can't trigger it with a stray tap.",
              },
              {
                label: 'The five-second undo window',
                detail: "Doesn't block you upfront, just holds the door open briefly before the action becomes final.",
              },
              {
                label: 'A slight hover delay on menus',
                detail: "Adds 150ms before a dropdown closes, so it doesn't vanish when your cursor slips two pixels off the edge.",
              },
            ],
            afterParagraphs: [
              {
                text: "Notice that none of these feel slow. They feel considerate. The friction isn't getting in the way of your goal—it's protecting it.",
              },
            ],
          },
          {
            id: 'where-friction-stays-out',
            heading: 'Where friction should stay out',
            paragraphs: [
              {
                text: "Friction only earns its place when the cost of an error is high. Everywhere else, it's just clutter.",
              },
              {
                text: 'Opening a menu, switching tabs, filtering a list, or saving a draft should happen instantly. If someone does an action fifty times a day, even a 200-millisecond delay adds up to quiet frustration. Save the guardrails for the edges of the road, not the middle of the highway.',
              },
            ],
          },
          {
            id: 'designing-the-pause',
            heading: 'Designing the pause',
            paragraphs: [
              {
                text: 'Making something one-click is easy. Knowing when to make someone pause for half a second is the real craft.',
              },
            ],
          },
        ],
        faqHeading: 'Questions people ask',
        faqs: [
          {
            question: 'What is "good friction" in UX?',
            answer:
              'Intentional resistance—like a short hold, a typed confirmation, or a brief delay—that prevents costly mistakes or builds trust.',
          },
          {
            question: "Doesn't adding friction hurt usability?",
            answer:
              "Only when it's placed on routine, reversible actions. On destructive or high-stakes actions, it improves usability by preventing regret.",
          },
          {
            question: 'Why aren\'t "Are you sure?" modals enough?',
            answer:
              'Users develop muscle memory and click through them without reading. Patterns like hold-to-confirm or typing a name force real attention.',
          },
          {
            question: 'When should an interface be completely frictionless?',
            answer:
              'On high-frequency, low-risk tasks like navigation, search, reading, and reversible edits.',
          },
          {
            question: 'How much friction is too much?',
            answer:
              "If the effort to complete the action feels heavier than the consequence of getting it wrong, you've added too much.",
          },
        ],
        askPlaceholder: 'Ask about this note',
        colophon: 'Written in Indonesia · Notes on interaction craft, intentional friction, and calm UX at jayss.id.',
        posterCaption: "Friction isn't always the enemy",
      },
      id: {
        stampTitle: ['Friksi bukan', 'selalu musuh'],
        title: 'Friksi bukan selalu musuh',
        subtitle:
          'Setiap panduan UX menyuruh kita memangkas klik sampai habis. Kadang jeda setengah detik adalah satu-satunya hal yang memisahkan pengguna dari kesalahan yang tak bisa dibatalkan. Friksi yang baik bukan bug—ia adalah pagar pengaman.',
        dateLabel: '28 November 2026',
        readTime: '4 mnt baca',
        tags: [],
        inShortHeading: 'Ringkasnya',
        inShortSummary:
          'Menghapus setiap hambatan membuat antarmuka terasa cepat, sampai suatu saat pengguna justru merasa tidak aman. Tugas kita bukan melenyapkan friksi di mana-mana, melainkan meletakkannya persis di titik ketika sebuah kesalahan jauh lebih mahal daripada waktu satu detik. Friksi yang baik memperlambat secukupnya agar aksi terasa disengaja.',
        specs: [
          { label: 'Definisi', value: 'Hambatan disengaja sebelum aksi berisiko tinggi' },
          { label: 'Aturannya', value: 'Sesuaikan usaha interaksi dengan bobot konsekuensinya' },
          { label: 'Tambahan saya', value: 'Gunakan ketegangan fisik atau visual alih-alih popup "Yakin?" yang malas' },
          { label: 'Di mana harus absen', value: 'Aksi rutin seperti navigasi, pencarian, dan menyimpan draf' },
        ],
        sections: [
          {
            id: 'button-worked-too-well',
            heading: 'Tombol yang bekerja terlalu baik',
            paragraphs: [
              {
                text: 'Saya pernah merilis tombol satu klik yang rapi untuk mencabut kunci API aktif. Tanpa modal, tanpa konfirmasi, hanya satu klik bersih dan notifikasi toast yang memberi tahu bahwa proses selesai. Di demo, rasanya cepat dan modern.',
              },
              {
                text: 'Dua hari kemudian, seseorang tak sengaja menyentuhnya di trackpad dan memutus koneksi produksi dalam 80 milidetik. Tombol itu melakukan persis apa yang diperintahkan. Justru itu masalahnya.',
              },
              {
                text: 'Saya mengganti klik tunggal itu dengan interaksi tahan-untuk-konfirmasi selama 600 milidetik. Saat Anda menekan dan menahan, isian merah halus menyapu permukaan tombol. Jika dilepas lebih awal, ia memantul kembali dan tidak terjadi apa-apa.',
              },
            ],
            table: {
              headers: ['Versi', 'Perilaku', 'Bagaimana rasanya'],
              rows: [
                [
                  '**Tanpa friksi**',
                  'Langsung mengeksekusi `onClick`, tanpa jeda, tanpa pemeriksaan kedua',
                  'Cepat saat demo; sembrono begitu kursor sedikit meleset',
                ],
                [
                  '**Friksi terukur**',
                  'Tekan-dan-tahan `600ms` dengan bilah progres terisi dan lepas-untuk-batal',
                  'Disengaja, tenang, dan hampir mustahil terpicu secara tidak sengaja',
                ],
              ],
            },
            diagram: 'hold-to-confirm',
            diagramCaption: 'Aksi yang sama, dua tingkat resistensi.',
            afterParagraphs: [
              {
                text: 'Kedua versi sama-sama mencabut kunci. Yang pertama memperlakukan aksi destruktif sama seperti mengganti mode gelap. Yang kedua meminta setengah detik dan membeli ketenangan pikiran sepenuhnya.',
              },
              {
                text: 'Setiap detail dari jeda itu punya alasan. Enam ratus milidetik cukup singkat sehingga tak pernah terasa rusak, namun cukup panjang bagi otak untuk sadar *tunggu, salah tombol* dan mengangkat jari. Anda tidak perlu membaca satu paragraf di dalam modal. Tangan Anda sendiri yang mengonfirmasi.',
              },
            ],
          },
          {
            id: 'zero-clicks-lazy-goal',
            heading: '"Nol klik" adalah target yang malas',
            paragraphs: [
              {
                text: 'Insting bawaan dalam desain produk adalah memandang setiap langkah tambahan sebagai kegagalan. Lebih sedikit klik berarti UX lebih baik. Lebih cepat berarti pengguna lebih senang.',
              },
              {
                text: 'Itu benar untuk alur checkout dan kolom pencarian. Ia runtuh begitu sebuah aksi bersifat permanen, mahal, atau publik. Saat semuanya terjadi hanya dengan sentuhan ringan, pengguna berhenti memercayai antarmuka. Mereka mulai mengarahkan kursor dengan cemas, khawatir sesuatu langsung berjalan jika terklik.',
              },
              {
                text: 'Sedikit resistensi justru membuat produk terasa *lebih* kokoh. Pintu mobil berat yang butuh dorongan mantap untuk ditutup terasa lebih aman daripada pintu ringkih yang membanting tertiup angin pelan. Perangkat lunak bekerja dengan cara yang sama.',
              },
            ],
          },
          {
            id: 'why-good-friction-matters',
            heading: 'Mengapa friksi yang baik makin penting sekarang',
            paragraphs: [
              {
                text: 'Antarmuka semakin cepat, dan aksi otomatis semakin banyak bekerja atas nama kita. Satu klik kini bisa mengirim email massal, men-deploy perubahan ke produksi, atau menagih kartu.',
              },
              {
                text: 'Ketika dampak dari satu klik makin luas, kecepatan tanpa pos pemeriksaan berhenti terasa seperti kemudahan dan mulai terasa seperti bahaya. Produk yang terasa dapat dipercaya pada 2026 bukan yang membiarkan Anda merusak sesuatu paling cepat—melainkan yang tahu kapan harus membuat Anda berhenti sejenak.',
              },
            ],
          },
          {
            id: 'four-ways-friction-right',
            heading: 'Empat cara menerapkan friksi dengan tepat',
            paragraphs: [
              {
                text: 'Friksi yang buruk adalah alert browser generik yang bertanya *"Apakah Anda yakin ingin melanjutkan?"* Tidak ada yang membacanya. Orang mengeklik "OK" karena refleks lalu menyesal dua detik kemudian.',
              },
              {
                text: 'Friksi yang baik memutus autopilot tanpa terasa menyebalkan. Berikut empat pola yang benar-benar berhasil:',
              },
            ],
            bullets: [
              {
                label: 'Ketik nama untuk menghapus',
                detail: 'Memaksa mata membaca persis nama proyek atau basis data yang hendak dihapus.',
              },
              {
                label: 'Tahan untuk konfirmasi',
                detail: 'Memakai ketegangan fisik setengah detik sehingga tidak bisa terpicu ketukan nyasar.',
              },
              {
                label: 'Jendela batal lima detik',
                detail: 'Tidak menghalangi di awal, hanya menahan pintu terbuka sebentar sebelum aksi menjadi permanen.',
              },
              {
                label: 'Jeda hover tipis pada menu',
                detail: 'Menambah 150ms sebelum dropdown menutup, agar tidak lenyap saat kursor meleset dua piksel dari tepi.',
              },
            ],
            afterParagraphs: [
              {
                text: 'Perhatikan bahwa tak satu pun dari pola ini terasa lambat. Semuanya terasa penuh perhatian. Friksi tidak menghalangi tujuan Anda—ia melindunginya.',
              },
            ],
          },
          {
            id: 'where-friction-stays-out',
            heading: 'Di mana friksi sebaiknya disingkirkan',
            paragraphs: [
              {
                text: 'Friksi hanya pantas hadir ketika biaya kesalahan tinggi. Di tempat lain, ia hanya menjadi gangguan.',
              },
              {
                text: 'Membuka menu, berpindah tab, menyaring daftar, atau menyimpan draf harus terjadi seketika. Jika seseorang melakukan aksi yang sama lima puluh kali sehari, jeda 200 milidetik saja menumpuk menjadi frustrasi diam-diam. Simpan pagar pengaman untuk tepi jalan, bukan di tengah jalan tol.',
              },
            ],
          },
          {
            id: 'designing-the-pause',
            heading: 'Merancang sebuah jeda',
            paragraphs: [
              {
                text: 'Membuat sesuatu menjadi satu klik itu mudah. Mengetahui kapan harus membuat seseorang berhenti selama setengah detik adalah keahlian yang sesungguhnya.',
              },
            ],
          },
        ],
        faqHeading: 'Pertanyaan yang sering diajukan',
        faqs: [
          {
            question: 'Apa itu "friksi yang baik" dalam UX?',
            answer:
              'Resistensi yang disengaja—seperti menahan tombol singkat, konfirmasi ketik, atau jeda singkat—yang mencegah kesalahan mahal sekaligus membangun kepercayaan.',
          },
          {
            question: 'Bukankah menambah friksi menurunkan kemudahan pakai?',
            answer:
              'Hanya jika diletakkan pada aksi rutin yang bisa dibatalkan. Pada aksi destruktif atau berisiko tinggi, ia justru meningkatkan kualitas pemakaian dengan mencegah penyesalan.',
          },
          {
            question: 'Mengapa modal "Apakah Anda yakin?" tidak cukup?',
            answer:
              'Pengguna membentuk refleks otot dan langsung mengeklik tanpa membaca. Pola seperti tahan-untuk-konfirmasi atau mengetik nama memaksa perhatian penuh.',
          },
          {
            question: 'Kapan antarmuka harus benar-benar tanpa friksi?',
            answer:
              'Pada tugas berfrekuensi tinggi dan berisiko rendah seperti navigasi, pencarian, membaca, dan suntingan yang mudah dibatalkan.',
          },
          {
            question: 'Seberapa banyak friksi yang dianggap berlebihan?',
            answer:
              'Jika usaha menyelesaikan aksi terasa lebih berat daripada konsekuensi bila salah, berarti friksinya sudah terlalu banyak.',
          },
        ],
        askPlaceholder: 'Tanyakan sesuatu tentang catatan ini',
        colophon: 'Ditulis di Indonesia · Catatan tentang interaksi, friksi terukur, dan ketenangan UX di jayss.id.',
        posterCaption: 'Friksi bukan selalu musuh',
      },
    },
  },
];

export function getNoteBySlug(slug?: string | null): BlogNote {
  if (!slug) return BLOG_NOTES[0];
  const clean = slug.toLowerCase().trim();
  return BLOG_NOTES.find((n) => n.slug === clean) || BLOG_NOTES[0];
}

export function getLocalizedNote(note: BlogNote, lang: Language): LocalizedNoteContent {
  return lang === 'id' ? note.content.id : note.content.en;
}
