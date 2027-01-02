import { Project, PhilosophyItem, ServiceItem, StatItem, FAQItem, Language } from '../types';

export const PROJECTS_BY_LANG: Record<Language, Project[]> = {
  id: [
    {
      id: 'zylo',
      title: 'zylo | platform cloud & website hosting berkinerja tinggi',
      client: 'zylo hosting (founder)',
      company: 'zylo inc.',
      category: 'Infrastruktur Cloud & Web Hosting',
      year: '2025',
      description: 'Platform web hosting dan deployment cloud generasi terbaru dengan uptime 99.99%, edge caching global, propagasi DNS instan, dan dashboard pengembang ultra-intuitif.',
      summary: 'mendirikan, merekayasa, dan merancang arsitektur web hosting full-stack serta konsol manajemen pelanggan untuk zylo. dilengkapi telemetri server kustom, provisi ssl otomatis, dan deployment git 1-klik yang mulus.',
      role: 'founder & lead architect',
      type: 'cloud web hosting & infrastruktur server',
      tech: 'react, next.js, typescript, tailwind css, node.js, docker, edge cdn, figma',
      deliverables: ['Konsol Cloud Hosting', 'Mesin Deployment Git 1-Klik', 'Pengelola Domain & DNS', 'Telemetri Kesehatan Server & CDN'],
      problem: 'Banyaknya layanan web hosting di pasaran mematok harga yang sangat mahal, terutama bagi developer pemula yang baru merintis karya. Penyedia tradisional juga kerap menyulitkan pengguna dengan cPanel yang rumit dan biaya perpanjangan tak terduga.',
      decisions: 'Saya mulai membangun Zylo sejak 3 tahun terakhir (saat kelas 2 SMP) dengan bekerja sama bersama perusahaan penyedia infrastruktur untuk menghadirkan platform website hosting berkinerja tinggi dengan harga terjangkau, lengkap dengan SSD berkecepatan tinggi, alur deployment nir-henti, dan pusat kendali yang intuitif.',
      challenge: 'Salah satu kesulitan terbesar saat itu adalah bagaimana cara membuat fitur pencarian dan pengecekan ketersediaan domain secara mandiri. Penyedia pencari domain pihak ketiga mematok harga API yang sangat mahal. Dari situ saya mencari alternatif dan berhasil merekayasa fitur ketersediaan domain sendiri dengan memanfaatkan public API dari protokol RDAP (Registration Data Access Protocol).',
      impact: 'Zylo sukses dipercaya dan memberdayakan lebih dari 10.000 situs web aktif di seluruh dunia dengan rekam jejak uptime 99.99% dan waktu respons TTFB global di bawah 180ms.',
      achievements: [
        {
          number: '99.99%',
          title: 'keandalan uptime server',
          description: 'menjaga ketersediaan tinggi dengan failover multi-wilayah terdistribusi dan mitigasi DDoS otomatis.'
        },
        {
          number: '< 180ms',
          title: 'waktu respons ttfb global',
          description: 'optimalisasi distribusi aset statis dan caching edge di seluruh datacenter global untuk pemuatan secepat kilat.'
        },
        {
          number: '10k+',
          title: 'situs web aktif di-hosting',
          description: 'menskalakan platform dari prototipe awal hingga dipercaya oleh ribuan developer, agensi, dan bisnis online.'
        }
      ],
      screens: [
        { id: 'zylo-01', title: 'Cari & Cek Nama Domain', caption: 'Temukan nama domain sempurna Anda dengan saran cerdas instan', type: 'domain', imageUrl: '/zylo1.png' },
        { id: 'zylo-02', title: 'Paket Hosting Fleksibel', caption: 'Paket bulanan dan tahunan hemat dengan jaminan uang kembali 30 hari', type: 'pricing', imageUrl: '/zylo2.png' },
        { id: 'zylo-03', title: 'Pusat Konversi & Peluncuran', caption: 'Bikin online makin keren dengan setup instan dan navigasi terpadu', type: 'cta', imageUrl: '/zylo3.png' },
        { id: 'zylo-04', title: 'Dasbor Infrastruktur Cloud', caption: 'Status kluster server live, pemantau kapasitas, dan throughput', type: 'console', imageUrl: '/zylo.webp' },
        { id: 'zylo-05', title: 'Perisai Jaringan Edge Global', caption: 'Distribusi aset POP global dengan latensi respons sub-180ms', type: 'network', imageUrl: '/zylo.webp' }
      ],
      screenImages: ['/zylo1.png', '/zylo2.png', '/zylo3.png', '/zylo.webp', '/zylo.webp'],
      metrics: [
        { label: 'SLA Uptime', value: '99.99%' },
        { label: 'TTFB Global', value: '< 180ms' },
        { label: 'Situs Aktif', value: '10,000+' }
      ],
      imageType: 'zylo',
      imageUrl: '/zylo.webp',
      liveUrl: 'https://weplystudio.my.id',
      accentColor: '#0d8bf2',
      nextProjectId: 'trufin',
      nextProjectTitle: 'trufin | platform verifikasi instansi keuangan & pinjol'
    },
    {
      id: 'trufin',
      title: 'trufin | platform verifikasi instansi keuangan & pinjol',
      client: 'trufin verification',
      company: 'trufin verification',
      category: 'Keamanan Fintech & Verifikasi Institusi',
      year: '2025',
      description: 'Platform intelijen publik komprehensif untuk memverifikasi keaslian, legalitas izin resmi, dan status risiko institusi keuangan, pinjol (fintech lending), serta entitas investasi.',
      summary: 'merancang dan mengembangkan portal verifikasi keuangan resmi dan mesin pendeteksi penipuan. memberdayakan masyarakat dan institusi untuk memverifikasi aplikasi pinjaman legal vs ilegal secara instan.',
      role: 'lead product designer & frontend engineer',
      type: 'platform web keamanan fintech & verifikasi',
      tech: 'react, typescript, tailwind css, rest api, search indexer, figma',
      deliverables: ['Mesin Verifikasi Institusi', 'Pengecek Pinjol & Fintech', 'Radar Lisensi Resmi', 'Pusat Pelaporan Penipuan Komunitas'],
      problem: 'Banyak masyarakat masih terjebak menggunakan pinjaman online ilegal tanpa sadar. Data pribadi mereka disalahgunakan oleh pihak tidak bertanggung jawab demi mengambil keuntungan sepihak.',
      decisions: 'Saya membangun Trufin untuk mengedukasi masyarakat mengenai platform pinjaman mana yang benar-benar aman dan mana yang ilegal. Pipeline pengambilan data ditangani secara semi-otomatis: data diperbarui berkala oleh sistem dan diverifikasi/di-approve manual oleh tim agar akurat. Trufin juga menyediakan Open Source API yang bisa digunakan developer tanpa batasan limit.',
      challenge: 'Tantangan terbesar saat membangun Trufin adalah membuat AI yang bisa mengecek dan memvalidasi semua data pinjaman online ilegal secara real-time, mengingat saat awal pengembangan sistem kecerdasan buatan masih sangat minim dan tidak seleluasa saat ini.',
      impact: 'Trufin berhasil mengindeks dan memverifikasi silang ribuan entitas keuangan, menandai lebih dari 50.000 tautan/aplikasi penipuan, dan memberikan kepastian perlindungan finansial bagi masyarakat luas.',
      achievements: [
        {
          number: '100%',
          title: 'registri regulator terverifikasi',
          description: 'terhubung dengan registri keuangan berwenang dan audit database untuk konfirmasi legalitas instan.'
        },
        {
          number: '< 0.2s',
          title: 'pencarian verifikasi instan',
          description: 'mesin pencari fuzzy ultra-cepat yang memeriksa nomor izin, nama aplikasi, dan identitas perusahaan.'
        },
        {
          number: '50k+',
          title: 'entitas penipuan & ilegal ditandai',
          description: 'melindungi masyarakat dengan mengkatalogkan klon pinjol tanpa izin, situs phishing, dan pialang ilegal.'
        }
      ],
      screens: [
        { id: 'trufin-01', title: 'Pusat Verifikasi Institusi', caption: 'Pencarian instan nama/izin, lencana resmi regulator, dan indikator tingkat risiko', type: 'terminal' },
        { id: 'trufin-02', title: 'Radar Fintech & Pinjol', caption: 'Perbandingan langsung fintech berizin resmi vs entitas berisiko tinggi tanpa izin', type: 'chart' },
        { id: 'trufin-03', title: 'Inspektur Keaslian Lisensi', caption: 'Audit sertifikat izin terperinci, alamat perusahaan valid, dan status badan pengawas', type: 'multisig' },
        { id: 'trufin-04', title: 'Pemeriksa Cepat Seluler', caption: 'Pengecek web seluler ringan dengan validasi instan kode QR & paket APK', type: 'mobile' },
        { id: 'trufin-05', title: 'Telemetri & Daftar Hitam Penipuan', caption: 'Peringatan penipuan berbasis komunitas, umpan blacklist, dan deteksi pola mencurigakan', type: 'risk' }
      ],
      metrics: [
        { label: 'Akurasi Database', value: '100%' },
        { label: 'Kecepatan Pencarian', value: '< 0.2s' },
        { label: 'Entitas Ditandai', value: '50k+' }
      ],
      imageType: 'trufin',
      imageUrl: '/trufin.webp',
      liveUrl: 'https://trufin.my.id',
      accentColor: '#10b981',
      nextProjectId: 'krigstudio',
      nextProjectTitle: 'krigstudio | pembuat undangan digital & website acara'
    },
    {
      id: 'krigstudio',
      title: 'krigstudio | pembuat undangan digital & website acara',
      client: 'krigstudio',
      company: 'krigstudio',
      category: 'Pembuat Web Acara & Undangan Digital',
      year: '2024',
      description: 'Platform pembuatan undangan digital interaktif dan elegan yang memungkinkan pasangan dan perencana acara membuat website pernikahan kustom dengan RSVP mulus, amplop digital, dan musik terkurasi.',
      summary: 'menciptakan platform undangan digital menyeluruh dan sistem desain editorial. menampilkan tata letak dinamis, buku tamu RSVP real-time, transfer amplop digital, dan audio latar berkesan mendalam.',
      role: 'creator & lead frontend developer',
      type: 'pembuat undangan digital & platform event',
      tech: 'react, next.js, typescript, tailwind css, framer motion, web audio api, figma',
      deliverables: ['Penyusun Undangan Digital', 'Pusat RSVP & Ucapan Interaktif', 'Amplop Digital & Transfer QR', 'Galeri Foto & Musik Spasial'],
      problem: 'Banyaknya platform jasa undangan digital yang ada saat ini masih berbasis template monoton, sehingga sering membuat jenuh melihat banyaknya undangan digital yang sama persis bahkan antar sesama platform.',
      decisions: 'Saya mendirikan Krigstudio sebagai jasa pembuatan undangan digital berbasis kustomisasi penuh, di mana setiap klien bebas menentukan desain web mereka sendiri beserta fitur-fitur spesifik yang mereka inginkan.',
      challenge: 'Tantangan terbesar dari membangun Krigstudio adalah lamanya waktu yang dibutuhkan untuk membangun sistem dashboard dan pem-publish-an web undangan secara otomatis, terutama saat merancang dashboard klien yang memungkinkan drag-and-drop dan mengkustom desain web sesuai keinginan mereka.',
      impact: 'Krigstudio telah melayani undangan untuk lebih dari 500 pernikahan dan perayaan, mempertahankan tingkat konfirmasi RSVP 95% dan dipuji karena estetika kustomnya yang berkelas.',
      achievements: [
        {
          number: '95%',
          title: 'tingkat konfirmasi rsvp',
          description: 'alur konfirmasi digital yang memudahkan tamu merespons dan mengirimkan doa ucapan dalam hitungan detik.'
        },
        {
          number: '60fps',
          title: 'animasi & audio yang mulus',
          description: 'melodi latar berkesan dan transisi album foto cair yang dioptimalkan untuk layar ponsel pintar.'
        },
        {
          number: '500+',
          title: 'acara & pernikahan didukung',
          description: 'dipercaya oleh pasangan dan penyelenggara acara untuk memberikan kesan pertama yang abadi dan indah.'
        }
      ],
      screens: [
        { id: 'krig-01', title: 'Kanvas Undangan Interaktif', caption: 'Pembuka sampul khusus, linimasa cerita pasangan animasi, dan hitung mundur acara langsung', type: 'hero3d' },
        { id: 'krig-02', title: 'Umpan RSVP & Ucapan Dinamis', caption: 'Konfirmasi kehadiran instan, buku tamu doa ucapan, dan penghitungan jumlah tamu', type: 'reel' },
        { id: 'krig-03', title: 'Palet Tema Editorial', caption: 'Tata letak tipografi minimalis, palet warna mewah, dan penggeser galeri foto', type: 'grid' },
        { id: 'krig-04', title: 'Audio & Navigasi Spasial', caption: 'Pemutar musik latar terkurasi dipadukan dengan panduan rute langsung Google Maps', type: 'sound' },
        { id: 'krig-05', title: 'Amplop & Hadiah Digital', caption: 'Integrasi transfer bank & dompet digital, pembuat QR pembayaran, dan daftar kado', type: 'archive' }
      ],
      metrics: [
        { label: 'Tingkat RSVP', value: '95%' },
        { label: 'Frame Rate', value: '60 FPS' },
        { label: 'Acara Terlaksana', value: '500+' }
      ],
      imageType: 'krigstudio',
      imageUrl: '/krigstudio.webp',
      liveUrl: 'https://krigstudio.my.id',
      accentColor: '#09090b',
      nextProjectId: 'waynx',
      nextProjectTitle: 'waynx | platform realtime translator & glosarium multibahasa'
    },
    {
      id: 'waynx',
      title: 'waynx | platform realtime translator & glosarium multibahasa',
      client: 'waynx',
      company: 'waynx',
      category: 'Realtime Translator & Komunikasi Multibahasa',
      year: '2026',
      description: 'Platform penerjemah real-time untuk suara langsung, teks, dan subtitle multibahasa dengan fitur glosarium khusus agar siapa saja dapat berkomunikasi lintas bahasa tanpa hambatan — baik online maupun offline.',
      summary: 'merancang dan membangun waynx, platform penerjemah real-time yang menerjemahkan ucapan langsung menjadi teks dan suara seketika. dilengkapi glosarium khusus, deteksi bahasa otomatis, mode offline untuk area terpencil, serta ruang pendengar multibahasa.',
      role: 'creator & product engineer',
      type: 'platform realtime translator & glosarium',
      tech: 'react, typescript, tailwind css, web speech api, realtime audio, offline pack, figma',
      deliverables: ['Penerjemah Suara & Teks Real-Time', 'Glosarium Istilah Khusus', 'Ruang Pendengar Multibahasa', 'Paket Frasa Offline & Riwayat Transkrip'],
      problem: 'Komunikasi antarorang dengan bahasa berbeda sering terhambat saat rapat, perjalanan internasional, acara, maupun layanan publik. Penerjemah konvensional kerap salah menerjemahkan istilah teknis atau merek tertentu dan sulit dipakai tanpa koneksi internet yang stabil.',
      decisions: 'Saya membangun Waynx sebagai ekosistem komunikasi lintas bahasa terpadu dengan fitur glosarium khusus untuk menjaga akurasi istilah penting, mode Waynx Live di mana setiap pendengar bebas memilih bahasa pilihannya sendiri dari satu sesi, serta paket bahasa offline untuk area terpencil.',
      challenge: 'Tantangan utama dalam membangun Waynx adalah menyelaraskan latensi deteksi suara real-time dengan pemetaan glosarium kustom dan pemutaran suara (TTS) ke beberapa bahasa target secara bersamaan tanpa membuat percakapan terasa terputus.',
      impact: 'Waynx membantu pembicara dan pendengar lintas negara saling memahami dalam hitungan milidetik di berbagai skenario — mulai dari perjalanan, rapat tim global, konferensi, hingga pelatihan.',
      achievements: [
        {
          number: '< 300ms',
          title: 'latensi subtitle & suara langsung',
          description: 'menerjemahkan ucapan menjadi teks dan pemutaran suara secara real-time saat pembicara masih berbicara.'
        },
        {
          number: '100%',
          title: 'konsistensi istilah glosarium',
          description: 'glosarium khusus menjaga nama produk, istilah teknis, dan kosakata spesifik tetap akurat di setiap bahasa.'
        },
        {
          number: 'Offline',
          title: 'dukungan paket bahasa luring',
          description: 'paket frasa regional lengkap dengan panduan fonetik tetap siap digunakan saat bepergian tanpa sinyal.'
        }
      ],
      screens: [
        { id: 'waynx-01', title: 'Workspace Live Interpreter', caption: 'Antarmuka Waynx Live dengan deteksi bahasa otomatis, input suara langsung, dan tampilan percakapan', type: 'waynx', imageUrl: '/waynx1.png' },
        { id: 'waynx-02', title: 'Subtitle Langsung & Paket Offline', caption: 'Tampilan terjemahan suara real-time, persona suara, paket frasa offline, dan riwayat transkrip', type: 'waynx', imageUrl: '/waynx2.png' },
        { id: 'waynx-03', title: 'Skenario Komunikasi Multibahasa', caption: 'Mode khusus untuk perjalanan internasional, rapat tim, konferensi, layanan pelanggan, dan kelas', type: 'waynx', imageUrl: '/waynx3.png' },
        { id: 'waynx-04', title: 'Ruang Pendengar Multibahasa', caption: 'Satu pembicara berbicara sekali, dan setiap pendengar memilih bahasa pilihannya di ponsel masing-masing', type: 'waynx', imageUrl: '/waynx4.png' },
        { id: 'waynx-05', title: 'Ekosistem & Sesi Penerjemah Instan', caption: 'Akses langsung sesi penerjemahan online maupun offline serta integrasi rapat & API', type: 'waynx', imageUrl: '/waynx5.png' }
      ],
      screenImages: ['/waynx1.png', '/waynx2.png', '/waynx3.png', '/waynx4.png', '/waynx5.png'],
      metrics: [
        { label: 'Latensi Live', value: '< 300ms' },
        { label: 'Mode Akses', value: 'Online & Offline' },
        { label: 'Fitur Inti', value: 'Custom Glossary' }
      ],
      imageType: 'waynx',
      imageUrl: '/waynx.webp',
      liveUrl: 'https://waynx.jayss.id',
      accentColor: '#171717',
      nextProjectId: 'prolab',
      nextProjectTitle: 'prolab | platform buat proyek & rekrut talenta pengembangan'
    },
    {
      id: 'prolab',
      title: 'prolab | platform buat proyek & rekrut talenta pengembangan',
      client: 'prolab',
      company: 'prolab',
      category: 'Pembuatan Proyek & Rekrutmen Talenta',
      year: '2026',
      description: 'Platform terpadu untuk membuat proyek teknologi maupun desain dan mencari serta merekrut talenta terbaik melalui open bidding, kontrol tarif per jam, sistem rekening bersama (escrow) bertahap, serta portal freelancer ProJob.',
      summary: 'merancang dan membangun prolab, platform kolaborasi pembuatan proyek dan rekrutmen tim pengembangan. pemilik proyek dapat menyusun peran dan batas gaji bid, memilih sistem open bidding atau rekrut langsung, serta mengamankan pembayaran milestone via escrow otomatis.',
      role: 'creator & full-stack engineer',
      type: 'platform manajemen proyek & rekrutmen tim',
      tech: 'react, next.js, typescript, tailwind css, escrow system, oauth, figma',
      deliverables: ['Pembuat Proyek Multi-Role', 'Sistem Open Bidding & Rekrut Langsung', 'Brankas Escrow 3-Tahap Milestone', 'Portal Freelancer ProJob & Verifikasi PRO/VIP'],
      problem: 'Pemilik ide dan startup sering kesulitan menyusun kebutuhan tim secara terstruktur, mengontrol anggaran tarif per peran, serta memastikan keamanan dana dan kualitas talenta saat merekrut developer atau desainer lepas.',
      decisions: 'Saya membangun Prolab dengan kontrol penuh atas batas tarif per peran (mulai Rp 20K hingga 500K/jam), opsi open bidding maupun undangan langsung, lencana talenta terverifikasi (PRO & VIP), serta pilihan pembayaran Escrow otomatis (fee 0,75%) atau Manual (0%) lengkap dengan jaminan 100% hak milik source code.',
      challenge: 'Tantangan teknis terbesar adalah merancang alur transaksi rekening bersama (Escrow) dengan pencairan bertahap 3 milestone (30% · 45% · 25%), mekanisme arbitrase kode dalam 48 jam, serta pemindaian moderasi keamanan otomatis untuk menjaga ekosistem tetap profesional.',
      impact: 'Prolab menjembatani pemilik proyek dan talenta teknologi melalui satu ruang kerja yang transparan — mempercepat pembentukan tim pengembangan sekaligus menyediakan portal tender aktif melalui ProJob.',
      achievements: [
        {
          number: '3-Tahap',
          title: 'pencairan escrow terukur',
          description: 'dana diamankan di virtual account terpisah dan dicairkan otomatis per milestone (30%, 45%, 25%) saat deliverable disetujui.'
        },
        {
          number: '0% / 0,75%',
          title: 'fleksibilitas pembayaran transparan',
          description: 'dukung proteksi penuh lewat rekening bersama escrow 0,75% atau pembayaran langsung manual 0% fee.'
        },
        {
          number: '100%',
          title: 'hak milik source code',
          description: 'dilengkapi audit kode independen, arbitrase 48 jam, dan pengalihan penuh hak cipta kode ke pemilik proyek.'
        }
      ],
      screens: [
        { id: 'prolab-01', title: 'Hero & Kontrol Bidding Proyek', caption: 'Buat proyek teknologi atau desain, atur batas gaji bid per jam, dan pilih proteksi Escrow', type: 'prolab', imageUrl: '/prolab1.png' },
        { id: 'prolab-02', title: 'Fitur Rekrutmen & Moderasi Terukur', caption: 'Rekrut multi-role, open bidding atau rekrut langsung, badge PRO & VIP, dan moderasi otomatis', type: 'prolab', imageUrl: '/prolab2.png' },
        { id: 'prolab-03', title: 'Brankas Escrow & Pelacak Milestone', caption: 'Rekening bersama otomatis, pencairan 3 tahap milestone, dan arbitrase lisensi kode', type: 'prolab', imageUrl: '/prolab3.png' },
        { id: 'prolab-04', title: 'Pusat Dokumentasi & FAQ Interaktif', caption: 'Panduan kategori Proyek, Escrow, ProJob, dan Keamanan bagi pemilik proyek maupun talenta', type: 'prolab', imageUrl: '/prolab4.png' },
        { id: 'prolab-05', title: 'Portal Ganda Pemilik & ProJob', caption: 'Mulai bangun proyek bersama tim terbaik atau temukan tender aktif di ProJob', type: 'prolab', imageUrl: '/prolab5.png' }
      ],
      screenImages: ['/prolab1.png', '/prolab2.png', '/prolab3.png', '/prolab4.png', '/prolab5.png'],
      metrics: [
        { label: 'Batas Tarif Bid', value: 'Rp 20K–500K/jam' },
        { label: 'Biaya Escrow / Manual', value: '0,75% / 0%' },
        { label: 'Hak Milik Kode', value: '100%' }
      ],
      imageType: 'prolab',
      imageUrl: '/prolab.webp',
      liveUrl: 'https://prolab.jayss.id',
      accentColor: '#111111',
      nextProjectId: 'scotchy',
      nextProjectTitle: 'scotchy | platform menu digital & pemesanan qr kafe'
    },
    {
      id: 'scotchy',
      title: 'scotchy | platform menu digital & pemesanan qr kafe',
      client: 'scotchy',
      company: 'scotchy',
      category: 'Menu Digital F&B & Pemesanan QR',
      year: '2026',
      description: 'Platform terpadu untuk membuat menu digital interaktif dan sistem pemesanan QR di meja bagi kafe maupun restoran — lengkap dengan studio kustomisasi tema, integrasi QRIS otomatis, sinkronisasi kasir & dapur, serta REST API POS.',
      summary: 'merancang dan membangun scotchy, platform pembuatan menu digital untuk kafe dan restoran tanpa perlu instalasi aplikasi. pemilik usaha dapat memilih tema menu, mengelola meja serta ketersediaan stok 1-klik, dan menghubungkan webhook pesanan langsung ke printer dapur maupun sistem POS.',
      role: 'creator & full-stack engineer',
      type: 'platform menu digital & qr ordering f&b',
      tech: 'react, next.js, typescript, tailwind css, qris webhook, openapi, figma',
      deliverables: ['Studio Tema Menu Interaktif', 'Menu QR & Kustomisasi Varian', 'Dasbor Barista & Kontrol Stok', 'Webhook Real-Time & REST API POS'],
      problem: 'Banyak kafe dan restoran masih bergantung pada menu cetak yang mahal diperbarui saat harga atau stok berubah, sementara sistem pemesanan digital yang tersedia kerap kaku secara visual, mewajibkan aplikasi tambahan, dan sulit disinkronkan dengan printer dapur atau POS.',
      decisions: 'Saya membangun Scotchy dengan pendekatan dua ekosistem dalam satu fondasi data: pelanggan cukup scan QR meja untuk memilih varian minuman dan membayar via QRIS atau e-wallet tanpa aplikasi, sementara pemilik dan barista mendapat studio tema menu, sakelar stok habis 1-klik, dan webhook order.created untuk printer thermal maupun POS.',
      challenge: 'Tantangan teknis utamanya adalah menjaga sinkronisasi real-time antara perubahan tema/menu di studio, status ketersediaan item dari bar, serta pengiriman tiket pesanan meja yang terverifikasi HMAC ke printer dapur Bluetooth/LAN dalam hitungan milidetik.',
      impact: 'Scotchy memungkinkan kafe dan restoran meluncurkan menu digital berdomain sendiri dalam hitungan menit — mulai dari kedai kopi rintisan hingga jaringan multi-outlet.',
      achievements: [
        {
          number: '< 5 Menit',
          title: 'setup menu qr & custom domain',
          description: 'kafe dapat memilih preset tema, menyusun daftar varian, dan menerbitkan menu di domain sendiri dengan cepat.'
        },
        {
          number: '1-Klik',
          title: 'kontrol stok & sinkronisasi dapur',
          description: 'barista dapat menonaktifkan item habis seketika sementara tiket pesanan otomatis masuk ke kasir dan dapur.'
        },
        {
          number: 'OpenAPI',
          title: 'webhook hmac & integrasi pos',
          description: 'dilengkapi webhook order.created real-time, printer thermal Bluetooth/LAN, dan endpoint REST API untuk POS.'
        }
      ],
      screens: [
        { id: 'scotchy-01', title: 'Studio Tema Menu & Pesan Meja', caption: 'Pilih preset tema kafe, pratinjau menu QR di ponsel, dan sinkronisasi tiket pesanan meja real-time', type: 'scotchy', imageUrl: '/scotchy6.webp' },
        { id: 'scotchy-02', title: 'Ekosistem Pelanggan & Barista', caption: 'Menu digital tanpa aplikasi dengan kustomisasi varian & QRIS serta kontrol stok 1-klik', type: 'scotchy', imageUrl: '/scotchy2.png' },
        { id: 'scotchy-03', title: 'Integrasi Webhook, Printer & API POS', caption: 'Webhook HMAC real-time, cetak struk thermal Bluetooth/LAN otomatis, dan REST API OpenAPI', type: 'scotchy', imageUrl: '/scotchy3.png' },
        { id: 'scotchy-04', title: 'Paket Harga Kafe hingga Multi-Outlet', caption: 'Starter gratis hingga Scale multi-cabang dengan custom domain dan split bill', type: 'scotchy', imageUrl: '/scotchy4.png' },
        { id: 'scotchy-05', title: 'Pusat FAQ & Peluncuran Studio', caption: 'Panduan domain kustom, integrasi printer dapur, dan alur onboarding instan', type: 'scotchy', imageUrl: '/scotchy5.webp' }
      ],
      screenImages: ['/scotchy6.webp', '/scotchy2.png', '/scotchy3.png', '/scotchy4.png', '/scotchy5.webp'],
      metrics: [
        { label: 'Pembayaran', value: 'QRIS & E-Wallet' },
        { label: 'Integrasi', value: 'POS & Printer LAN' },
        { label: 'Setup Menu', value: '< 5 Menit' }
      ],
      imageType: 'scotchy',
      imageUrl: '/scotchy.webp',
      liveUrl: 'https://scotchy.jayss.id',
      accentColor: '#18181b',
      nextProjectId: 'zylo',
      nextProjectTitle: 'zylo | platform cloud & website hosting berkinerja tinggi'
    }
  ],
  en: [
    {
      id: 'zylo',
      title: 'zylo | high-performance website hosting & cloud platform',
      client: 'zylo hosting (founder)',
      company: 'zylo inc.',
      category: 'Web Hosting & Cloud Infrastructure',
      year: '2025',
      description: 'A next-generation web hosting and cloud deployment platform delivering 99.99% uptime, global edge caching, instant DNS propagation, and an ultra-intuitive developer dashboard.',
      summary: 'founded, engineered, and designed the full-stack web hosting architecture and customer management console for zylo. built with custom server telemetry, automated ssl provisioning, and seamless 1-click git deployments.',
      role: 'founder & lead architect',
      type: 'cloud web hosting & server infrastructure',
      tech: 'react, next.js, typescript, tailwind css, node.js, docker, edge cdn, figma',
      deliverables: ['Cloud Hosting Console', '1-Click Git Deployment Engine', 'DNS & Domain Manager', 'Server Health & CDN Telemetry'],
      problem: 'Many commercial web hosting services charge prohibitively high prices, creating steep barriers for beginner developers looking to publish their first projects. Existing platforms were also burdened with convoluted cPanels and hidden renewal charges.',
      decisions: 'I started building Zylo over the last 3 years (starting in 8th grade / middle school) in partnership with infrastructure provider companies to deliver high-performance, developer-friendly cloud web hosting at an accessible price point: NVMe SSD storage, zero-downtime deployment pipelines, and a tactile control center.',
      challenge: 'One of the hardest hurdles was building an independent domain search and availability verification engine. Commercial 3P domain search APIs demanded expensive subscription fees. I solved this by researching the RDAP (Registration Data Access Protocol) specifications and engineering a custom lookup module utilizing public RDAP endpoints directly with zero external API fees.',
      impact: 'Zylo has successfully hosted and powered over 10,000 active websites globally with a 99.99% uptime track record and sub-180ms global Time-To-First-Byte (TTFB) response rates.',
      achievements: [
        {
          number: '99.99%',
          title: 'server uptime reliability',
          description: 'maintained rock-solid high availability with distributed multi-region failover and automated DDoS mitigation.'
        },
        {
          number: '< 180ms',
          title: 'global ttfb response time',
          description: 'optimized static asset distribution and edge caching across global POP datacenters for instantaneous web loading.'
        },
        {
          number: '10k+',
          title: 'active websites hosted',
          description: 'scaled the platform from initial prototype to empowering thousands of developers, agencies, and online businesses.'
        }
      ],
      screens: [
        { id: 'zylo-01', title: 'Domain Search & Availability', caption: 'Find and check domain availability with real-time smart suggestions', type: 'domain', imageUrl: '/zylo1.png' },
        { id: 'zylo-02', title: 'Hosting Plans & Pricing Matrix', caption: 'Flexible monthly & annual plans with SSD storage & bandwidth gauges', type: 'pricing', imageUrl: '/zylo2.png' },
        { id: 'zylo-03', title: 'Conversion & Launch Center', caption: 'Seamless onboarding CTA, customer quick links, and platform SLA', type: 'cta', imageUrl: '/zylo3.png' },
        { id: 'zylo-04', title: 'High-Performance Cloud Console', caption: 'Live server cluster instances, CPU telemetry, and throughput', type: 'console', imageUrl: '/zylo.webp' },
        { id: 'zylo-05', title: 'Global Edge Shield & Routing', caption: 'Global POP datacenter routing with sub-180ms TTFB response', type: 'network', imageUrl: '/zylo.webp' }
      ],
      screenImages: ['/zylo1.png', '/zylo2.png', '/zylo3.png', '/zylo.webp', '/zylo.webp'],
      metrics: [
        { label: 'Uptime SLA', value: '99.99%' },
        { label: 'Global TTFB', value: '< 180ms' },
        { label: 'Active Sites', value: '10,000+' }
      ],
      imageType: 'zylo',
      imageUrl: '/zylo.webp',
      liveUrl: 'https://weplystudio.my.id',
      accentColor: '#0d8bf2',
      nextProjectId: 'trufin',
      nextProjectTitle: 'trufin | financial institution & pinjol verification platform'
    },
    {
      id: 'trufin',
      title: 'trufin | financial institution & pinjol verification platform',
      client: 'trufin verification',
      company: 'trufin verification',
      category: 'Fintech Security & Institution Verification',
      year: '2025',
      description: 'A comprehensive public intelligence platform to verify the authenticity, official regulatory licensing, and risk status of financial institutions, fintech lenders (pinjol), and investment entities.',
      summary: 'designed and developed the official financial verification portal and fraud detection engine. empowers everyday consumers and institutions to instantly verify legal vs illegal loan apps and suspicious financial entities.',
      role: 'lead product designer & frontend engineer',
      type: 'fintech security & verification web platform',
      tech: 'react, typescript, tailwind css, rest api, search indexer, figma',
      deliverables: ['Institution Verification Engine', 'Pinjol & Fintech Checker', 'Official License Radar', 'Community Fraud Reporting Hub'],
      problem: 'Countless individuals unknowingly fall victim to predatory, illegal online lending apps (pinjol ilegal). Their sensitive personal data is frequently stolen and exploited by rogue entities for malicious financial gain.',
      decisions: 'I initiated Trufin to educate and protect the public with an authoritative directory distinguishing licensed financial institutions from dangerous scam operations. Data ingestion is handled semi-automatically: our pipeline continuously crawls data, which is then manually reviewed and approved by our team for absolute accuracy. Trufin also provides an unrestricted, open-source public API for developers.',
      challenge: 'The most daunting engineering challenge was creating an AI verification engine capable of analyzing and flagging fraudulent loan entities in real-time. When Trufin was first built, modern AI ecosystems and LLMs were not readily accessible, requiring us to design specialized pattern-matching heuristics and automated regulatory rule scrapers.',
      impact: 'Trufin indexed and cross-verified thousands of financial entities, flagged over 50,000 fraudulent links/apps, and provided hundreds of thousands of users with immediate financial safety clarity.',
      achievements: [
        {
          number: '100%',
          title: 'verified regulatory registry',
          description: 'connected authoritative financial registries and database audits for instantaneous legality confirmation.'
        },
        {
          number: '< 0.2s',
          title: 'instant verification lookup',
          description: 'engineered an ultra-fast fuzzy search engine querying license numbers, app names, and corporate identities.'
        },
        {
          number: '50k+',
          title: 'scam & illegal entities flagged',
          description: 'protected users by cataloging unverified pinjol clones, phishing websites, and unauthorized brokerages.'
        }
      ],
      screens: [
        { id: 'trufin-01', title: 'Institution Verification Hub', caption: 'Instant name/license search, official regulatory badge, and risk tier indicator', type: 'terminal' },
        { id: 'trufin-02', title: 'Fintech & Pinjol Radar', caption: 'Direct comparison of licensed fintech versus unauthorized high-risk entities', type: 'chart' },
        { id: 'trufin-03', title: 'License Authenticity Inspector', caption: 'Detailed license certificate audit, valid company address, and regulator status', type: 'multisig' },
        { id: 'trufin-04', title: 'Mobile Quick Checker', caption: 'Lightweight mobile web checker with instant QR & APK package validation', type: 'mobile' },
        { id: 'trufin-05', title: 'Fraud Telemetry & Blacklist', caption: 'Community-driven scam warnings, blacklist feeds, and suspicious pattern alerts', type: 'risk' }
      ],
      metrics: [
        { label: 'Database Accuracy', value: '100%' },
        { label: 'Search Speed', value: '< 0.2s' },
        { label: 'Flagged Entities', value: '50k+' }
      ],
      imageType: 'trufin',
      imageUrl: '/trufin.webp',
      liveUrl: 'https://trufin.my.id',
      accentColor: '#10b981',
      nextProjectId: 'krigstudio',
      nextProjectTitle: 'krigstudio | digital invitation creator & event website builder'
    },
    {
      id: 'krigstudio',
      title: 'krigstudio | digital invitation creator & event website builder',
      client: 'krigstudio',
      company: 'krigstudio',
      category: 'Digital Invitation & Event Web Builder',
      year: '2024',
      description: 'An elegant, interactive digital invitation creator allowing couples and event planners to build bespoke wedding and celebration websites with seamless RSVP, digital gifts, and curated music.',
      summary: 'crafted the complete end-to-end digital invitation platform and design system. featuring customizable editorial layouts, real-time RSVP guestbook tracking, digital envelope transfers, and sensory background audio.',
      role: 'creator & lead frontend developer',
      type: 'digital invitation creator & event platform',
      tech: 'react, next.js, typescript, tailwind css, framer motion, web audio api, figma',
      deliverables: ['Digital Invitation Builder', 'Interactive RSVP & Wishes Hub', 'Digital Envelope & QR Transfer', 'Spatial Photo & Music Gallery'],
      problem: 'Most prevailing digital wedding invitation platforms rely on rigid, repetitive templates. This resulted in an uninspiring landscape where nearly every couple had identical invitations across platforms.',
      decisions: 'I founded Krigstudio to provide genuinely custom-tailored digital invitations, empowering couples to handpick their own bespoke aesthetic, personalized typography, interactive timelines, and custom features.',
      challenge: 'The most demanding undertaking was developing the automated publishing pipeline and interactive client dashboard. Engineering a drag-and-drop client interface that allowed couples to personalize visual elements dynamically without breaking responsiveness required extensive frontend architecture exploration.',
      impact: 'Krigstudio has delivered invitations for over 500 weddings and celebrations, maintaining a 95% RSVP confirmation rate and praised for its minimalist, memorable aesthetic.',
      achievements: [
        {
          number: '95%',
          title: 'rsvp response completion',
          description: 'streamlined digital confirmation flows enabling guests to respond and send personalized prayers in seconds.'
        },
        {
          number: '60fps',
          title: 'smooth animations & audio',
          description: 'engineered sensory background melodies and fluid photo book transitions optimized for mobile screens.'
        },
        {
          number: '500+',
          title: 'events & weddings powered',
          description: 'trusted by couples and event organizers to create lasting, beautiful first impressions for their guests.'
        }
      ],
      screens: [
        { id: 'krig-01', title: 'Interactive Invitation Canvas', caption: 'Custom cover reveal, animated couple story timeline, and live event countdown', type: 'hero3d' },
        { id: 'krig-02', title: 'Dynamic RSVP & Wishes Feed', caption: 'Instant attendance confirmation, guest wishes guestbook, and headcount tally', type: 'reel' },
        { id: 'krig-03', title: 'Editorial Theme Palette', caption: 'Minimalist typography layouts, luxury color palettes, and gallery sliders', type: 'grid' },
        { id: 'krig-04', title: 'Sensory Audio & Navigation', caption: 'Curated background music player paired with direct Google Maps route guidance', type: 'sound' },
        { id: 'krig-05', title: 'Digital Envelope & Gifts', caption: 'Bank transfer & e-wallet integration, QR payment generator, and gift registry', type: 'archive' }
      ],
      metrics: [
        { label: 'RSVP Rate', value: '95%' },
        { label: 'Frame Rate', value: '60 FPS' },
        { label: 'Events Hosted', value: '500+' }
      ],
      imageType: 'krigstudio',
      imageUrl: '/krigstudio.webp',
      liveUrl: 'https://krigstudio.my.id',
      accentColor: '#09090b',
      nextProjectId: 'waynx',
      nextProjectTitle: 'waynx | realtime translator & custom glossary platform'
    },
    {
      id: 'waynx',
      title: 'waynx | realtime translator & custom glossary platform',
      client: 'waynx',
      company: 'waynx',
      category: 'Realtime Translator & Multilingual Communication',
      year: '2026',
      description: 'A real-time translation platform for live speech, text, and multi-language captions featuring a custom glossary so people speaking different languages can communicate effortlessly — online or offline.',
      summary: 'designed and built waynx, a real-time speech and text translator platform that turns live conversation into instant captions and voice playback. equipped with a custom glossary, automatic language detection, offline packs, and per-listener language selection.',
      role: 'creator & product engineer',
      type: 'realtime translator & glossary platform',
      tech: 'react, typescript, tailwind css, web speech api, realtime audio, offline pack, figma',
      deliverables: ['Real-Time Speech & Text Translator', 'Custom Terminology Glossary', 'Per-Listener Language Rooms', 'Offline Phrasebooks & Transcript History'],
      problem: 'Cross-language conversations break down quickly during international travel, team meetings, live events, and customer support. Generic translators frequently mistranslate domain-specific terminology and fail when internet connectivity drops.',
      decisions: 'I built Waynx as an end-to-end multilingual communication platform with a custom glossary to lock domain terminology, Waynx Live rooms where every listener picks their own preferred language from a single stream, and downloadable offline phrasebooks for remote areas.',
      challenge: 'The core engineering challenge was keeping real-time speech detection, custom glossary term matching, and multi-target voice playback synchronized at low latency without interrupting the natural flow of conversation.',
      impact: 'Waynx enables speakers and listeners across different languages to understand one another immediately across travel transit, meetings, conferences, customer support, and training sessions.',
      achievements: [
        {
          number: '< 300ms',
          title: 'live speech-to-caption latency',
          description: 'translates spoken sentences into live captions and voice playback while the speaker is still talking.'
        },
        {
          number: '100%',
          title: 'custom glossary consistency',
          description: 'keeps brand names, technical vocabulary, and preferred phrasing accurate across every target language.'
        },
        {
          number: 'Offline',
          title: 'remote-ready language packs',
          description: 'compact regional phrasebooks with phonetic guides work seamlessly even without mobile signal.'
        }
      ],
      screens: [
        { id: 'waynx-01', title: 'Live Interpreter Workspace', caption: 'Waynx Live hero interface with auto-detect language pairing, live audio, and conversation view', type: 'waynx', imageUrl: '/waynx1.png' },
        { id: 'waynx-02', title: 'Live Captions & Offline Packs', caption: 'Instant listener captions, voice persona playback, offline phrasebooks, and saved transcripts', type: 'waynx', imageUrl: '/waynx2.png' },
        { id: 'waynx-03', title: 'Multilingual Communication Modes', caption: 'Dedicated setups for international travel, meetings, conferences, support, and classes', type: 'waynx', imageUrl: '/waynx3.png' },
        { id: 'waynx-04', title: 'Per-Listener Language Companion', caption: 'Host speaks once while each listener chooses Indonesian, Spanish, French, or Japanese on mobile', type: 'waynx', imageUrl: '/waynx4.png' },
        { id: 'waynx-05', title: 'Instant Session & API Ecosystem', caption: 'Start live online or offline translation sessions seamlessly across devices', type: 'waynx', imageUrl: '/waynx5.png' }
      ],
      screenImages: ['/waynx1.png', '/waynx2.png', '/waynx3.png', '/waynx4.png', '/waynx5.png'],
      metrics: [
        { label: 'Live Latency', value: '< 300ms' },
        { label: 'Availability', value: 'Online & Offline' },
        { label: 'Core Feature', value: 'Custom Glossary' }
      ],
      imageType: 'waynx',
      imageUrl: '/waynx.webp',
      liveUrl: 'https://waynx.jayss.id',
      accentColor: '#171717',
      nextProjectId: 'prolab',
      nextProjectTitle: 'prolab | project builder & talent recruitment platform'
    },
    {
      id: 'prolab',
      title: 'prolab | project builder & talent recruitment platform',
      client: 'prolab',
      company: 'prolab',
      category: 'Project Creation & Talent Recruitment',
      year: '2026',
      description: 'An end-to-end platform to create tech or design projects and recruit verified collaborators through role-based hourly bid caps, open bidding or direct invites, staged escrow protection, and the ProJob freelancer portal.',
      summary: 'designed and engineered prolab, a collaborative platform for scoping projects and recruiting development teams. project owners define custom roles and hourly bid caps, hire via open tenders or direct invites, and protect milestones with automated escrow.',
      role: 'creator & full-stack engineer',
      type: 'project creation & talent hiring platform',
      tech: 'react, next.js, typescript, tailwind css, escrow system, oauth, figma',
      deliverables: ['Multi-Role Project Scoping', 'Open Bidding & Direct Recruitment', '3-Stage Milestone Escrow Vault', 'ProJob Freelancer Portal & PRO/VIP Verification'],
      problem: 'Founders and project leads often struggle to structure multi-role team requirements, keep hourly contractor budgets predictable, and ensure payment safety and verified talent quality when recruiting outside agencies.',
      decisions: 'I built Prolab with granular role and hourly bid caps (Rp 20K to 500K/hr), dual Open Bidding and Direct Hire workflows, verified PRO & VIP talent badges based on track record, and flexible 0.75% Automated Escrow or 0% Manual settlement backed by 100% source code ownership.',
      challenge: 'The primary engineering challenge was designing a reliable 3-stage escrow ledger (30% · 45% · 25% milestone releases), independent 48-hour code arbitration workflows, and automated content moderation to keep the marketplace safe and trustworthy.',
      impact: 'Prolab streamlines how builders assemble product teams and kick off execution in one place while empowering freelancers to discover vetted project tenders through ProJob.',
      achievements: [
        {
          number: '3-Stage',
          title: 'milestone escrow protection',
          description: 'locks project funds in an isolated virtual account and releases payouts in 30%, 45%, and 25% stages upon approval.'
        },
        {
          number: '0% / 0.75%',
          title: 'transparent fee structure',
          description: 'supports automated escrow vault protection at 0.75% or zero-fee direct manual agreements.'
        },
        {
          number: '100%',
          title: 'source code ownership',
          description: 'includes 48-hour independent code review arbitration and full intellectual property transfer.'
        }
      ],
      screens: [
        { id: 'prolab-01', title: 'Project Creation & Bid Controls', caption: 'Launch tech or design projects, configure hourly bid caps, and choose Escrow or Manual settlement', type: 'prolab', imageUrl: '/prolab1.png' },
        { id: 'prolab-02', title: 'Multi-Role Hiring & Moderation', caption: 'Recruit multi-role teams, run open tenders or direct invites, verify PRO & VIP talent, and auto-moderate', type: 'prolab', imageUrl: '/prolab2.png' },
        { id: 'prolab-03', title: 'Automated Escrow & Milestone Tracker', caption: 'Virtual account escrow, 3-stage milestone releases (30%/45%/25%), and 48h code arbitration', type: 'prolab', imageUrl: '/prolab3.png' },
        { id: 'prolab-04', title: 'Categorized Governance & FAQ', caption: 'Filterable documentation across Projects, Escrow, ProJob, and Security rules', type: 'prolab', imageUrl: '/prolab4.png' },
        { id: 'prolab-05', title: 'Dual Owner & ProJob Portal', caption: 'Create a project with your ideal team or browse active tenders on ProJob', type: 'prolab', imageUrl: '/prolab5.png' }
      ],
      screenImages: ['/prolab1.png', '/prolab2.png', '/prolab3.png', '/prolab4.png', '/prolab5.png'],
      metrics: [
        { label: 'Hourly Bid Cap', value: 'Rp 20K–500K/hr' },
        { label: 'Escrow / Manual Fee', value: '0.75% / 0%' },
        { label: 'Code Ownership', value: '100%' }
      ],
      imageType: 'prolab',
      imageUrl: '/prolab.webp',
      liveUrl: 'https://prolab.jayss.id',
      accentColor: '#111111',
      nextProjectId: 'scotchy',
      nextProjectTitle: 'scotchy | digital menu & qr ordering platform for cafes'
    },
    {
      id: 'scotchy',
      title: 'scotchy | digital menu & qr ordering platform for cafes',
      client: 'scotchy',
      company: 'scotchy',
      category: 'F&B Digital Menu & QR Ordering',
      year: '2026',
      description: 'An all-in-one digital menu builder and table QR ordering platform for cafes and restaurants — featuring a live theme studio, instant QRIS & e-wallet checkout, barista stock sync, and POS webhooks.',
      summary: 'designed and engineered scotchy, an app-free digital menu and ordering platform tailored for cafes and restaurants. owners customize branded menu themes, toggle item stock in one click, and route verified table orders straight to thermal kitchen printers and POS APIs.',
      role: 'creator & full-stack engineer',
      type: 'digital menu & qr ordering platform',
      tech: 'react, next.js, typescript, tailwind css, qris webhook, openapi, figma',
      deliverables: ['Interactive Menu Theme Studio', 'App-Free QR Menu & Modifiers', 'Barista Order & Stock Console', 'Real-Time Webhooks & POS REST API'],
      problem: 'Cafes and restaurants often rely on static paper menus that are costly to reprint when prices or stock change, while legacy digital menu tools feel visually generic, require app downloads, and fail to sync cleanly with kitchen printers or POS workflows.',
      decisions: 'I architected Scotchy around two synchronized surfaces on one data foundation: guests scan a table QR to customize size, sugar, ice, and add-ons and pay via QRIS or e-wallets without installing an app, while baristas control availability in one click alongside custom domain publishing and HMAC-signed order webhooks.',
      challenge: 'The key engineering challenge was keeping live menu theme presets, real-time stock toggles from the counter, and low-latency HMAC-signed order.created webhook payloads cleanly synchronized across mobile clients and Bluetooth/LAN thermal kitchen printers.',
      impact: 'Scotchy empowers independent coffee shops and multi-outlet hospitality brands to launch branded QR menus and automated table ordering in minutes.',
      achievements: [
        {
          number: '< 5 Min',
          title: 'instant qr menu & domain setup',
          description: 'cafes can pick curated themes, configure modifiers, and publish on their own custom domain effortlessly.'
        },
        {
          number: '1-Click',
          title: 'live stock & kitchen ticket sync',
          description: 'baristas toggle sold-out items instantly while verified table orders dispatch straight to the kitchen.'
        },
        {
          number: 'OpenAPI',
          title: 'hmac webhooks & pos integration',
          description: 'ships with real-time order.created events, Bluetooth/LAN thermal printing, and OpenAPI REST endpoints.'
        }
      ],
      screens: [
        { id: 'scotchy-01', title: 'Menu Theme Studio & Table Preview', caption: 'Switch cafe themes live, preview customer QR menus, and sync table orders directly to the kitchen', type: 'scotchy', imageUrl: '/scotchy6.webp' },
        { id: 'scotchy-02', title: 'Customer QR & Barista Control', caption: 'App-free QR menu with modifiers & QRIS checkout paired with 1-click stock toggles and daily analytics', type: 'scotchy', imageUrl: '/scotchy2.png' },
        { id: 'scotchy-03', title: 'Real-Time Webhooks & POS API', caption: 'Signed HMAC order.created webhooks, Bluetooth/LAN thermal receipt printing, and OpenAPI REST docs', type: 'scotchy', imageUrl: '/scotchy3.png' },
        { id: 'scotchy-04', title: 'Transparent Multi-Outlet Pricing', caption: 'Starter free tier through Scale multi-branch plans with custom domains and split billing', type: 'scotchy', imageUrl: '/scotchy4.png' },
        { id: 'scotchy-05', title: 'Onboarding FAQ & Studio Launch', caption: 'Guidance on custom cafe domains, kitchen POS setup, and immediate studio onboarding', type: 'scotchy', imageUrl: '/scotchy5.webp' }
      ],
      screenImages: ['/scotchy6.webp', '/scotchy2.png', '/scotchy3.png', '/scotchy4.png', '/scotchy5.webp'],
      metrics: [
        { label: 'Checkout', value: 'QRIS & E-Wallet' },
        { label: 'Integration', value: 'POS & LAN Printer' },
        { label: 'Launch Time', value: '< 5 Minutes' }
      ],
      imageType: 'scotchy',
      imageUrl: '/scotchy.webp',
      liveUrl: 'https://scotchy.jayss.id',
      accentColor: '#18181b',
      nextProjectId: 'zylo',
      nextProjectTitle: 'zylo | high-performance website hosting & cloud platform'
    }
  ],
  de: [
    {
      id: 'zylo',
      title: 'zylo | hochperformantes web-hosting & cloud-plattform',
      client: 'zylo hosting (gründer)',
      company: 'zylo inc.',
      category: 'Web-Hosting & Cloud-Infrastruktur',
      year: '2025',
      description: 'Eine Web-Hosting- und Cloud-Deployment-Plattform der nächsten Generation mit 99,99% Uptime, globalem Edge-Caching, sofortiger DNS-Verbreitung und einem intuitiven Entwickler-Dashboard.',
      summary: 'Gründung, Konzeption und Entwicklung der Full-Stack-Architektur und Kundenmanagement-Konsole für zylo. Mit Server-Telemetrie, automatisierter SSL-Bereitstellung und 1-Klick-Git-Deployments.',
      role: 'founder & lead architect',
      type: 'cloud web-hosting & server-infrastruktur',
      tech: 'react, next.js, typescript, tailwind css, node.js, docker, edge cdn, figma',
      deliverables: ['Cloud-Hosting-Konsole', '1-Klick Git-Deployment-Engine', 'DNS- & Domain-Manager', 'Server-Health- & CDN-Telemetrie'],
      problem: 'Viele kommerzielle Webhosting-Dienste verlangen überhöhte Preise, was insbesondere für Einsteiger-Entwickler eine enorme Hürde darstellt. Zudem waren bestehende Plattformen mit unübersichtlichen cPanels und versteckten Verlängerungsgebühren belastet.',
      decisions: 'Ich habe Zylo in den letzten 3 Jahren (ab der 8. Klasse / Middle School) in Zusammenarbeit mit Infrastruktur-Partnerunternehmen aufgebaut, um Entwicklern hochperformantes, preiswertes Cloud-Webhosting mit vollem Leistungsumfang zu bieten: blitzschnelle NVMe-SSDs, automatisierte Zero-Downtime-Pipelines und ein intuitives Kontrollzentrum.',
      challenge: 'Eine der größten technischen Hürden war die Entwicklung einer unabhängigen Domain-Suche und -Verfügbarkeitsprüfung. Kommerzielle Drittanbieter-APIs waren extrem kostspielig. Ich löste dies durch den Einsatz der öffentlichen RDAP-API (Registration Data Access Protocol), wodurch eine eigenständige Abfrage ohne teure API-Gebühren realisiert wurde.',
      impact: 'zylo hostet erfolgreich über 10.000 aktive Websites weltweit mit einer 99,99% Uptime-Erfolgsquote und weltweiten TTFB-Antwortzeiten von unter 180 ms.',
      achievements: [
        {
          number: '99.99%',
          title: 'server-uptime-zuverlässigkeit',
          description: 'Höchste Hochverfügbarkeit durch verteiltes Multi-Region-Failover und automatisierte DDoS-Abwehr.'
        },
        {
          number: '< 180ms',
          title: 'globale ttfb-antwortzeit',
          description: 'Optimierte Verteilung statischer Assets und Edge-Caching über weltweite POP-Rechenzentren.'
        },
        {
          number: '10k+',
          title: 'gehostete aktive websites',
          description: 'Erfolgreiche Skalierung vom ersten Prototyp zu einer etablierten Plattform für Tausende von Entwicklern.'
        }
      ],
      screens: [
        { id: 'zylo-01', title: 'Hosting Control Hub', caption: 'Live-Cluster-Status, aktive Server-Instanzen und CDN-Durchsatz', type: 'canvas' },
        { id: 'zylo-02', title: 'Telemetrie & CDN-Flow', caption: 'Echtzeit-CPU/RAM-Auslastung, Anfrageraten und Edge-Latenzmonitore', type: 'analytics' },
        { id: 'zylo-03', title: 'DNS & Domain-Manager', caption: 'Sofortiges Record-Routing, automatisierte SSL-Zertifikate und Wildcard-Aliase', type: 'console' },
        { id: 'zylo-04', title: 'High-Speed Edge Shield', caption: 'Status globaler Edge-Knoten, intelligente Caching-Regeln und DDoS-Schutz', type: 'darkmode' },
        { id: 'zylo-05', title: '1-Klick-Deploy & Webhooks', caption: 'Git-Repository-Webhooks, Build-Logs und automatische Rollback-Punkte', type: 'hub' }
      ],
      screenImages: ['/zylo1.png', '/zylo2.png', '/zylo3.png', '/zylo.webp', '/zylo.webp'],
      metrics: [
        { label: 'Uptime SLA', value: '99.99%' },
        { label: 'Global TTFB', value: '< 180ms' },
        { label: 'Aktive Sites', value: '10,000+' }
      ],
      imageType: 'zylo',
      imageUrl: '/zylo.webp',
      liveUrl: 'https://weplystudio.my.id',
      accentColor: '#0d8bf2',
      nextProjectId: 'trufin',
      nextProjectTitle: 'trufin | verifizierungsplattform für finanzinstitute & online-kredite'
    },
    {
      id: 'trufin',
      title: 'trufin | verifizierungsplattform für finanzinstitute & online-kredite',
      client: 'trufin verification',
      company: 'trufin verification',
      category: 'Fintech-Sicherheit & Institutsverifizierung',
      year: '2025',
      description: 'Eine umfassende öffentliche Plattform zur Verifizierung von Authentizität, behördlicher Lizenzierung und Risikostatus von Finanzinstituten, Fintech-Kreditgebern und Investment-Entitäten.',
      summary: 'Konzeption und Entwicklung des offiziellen Finanzprüfungsportals und der Betrugserkennungs-Engine zur sofortigen Unterscheidung legaler von illegalen Finanz-Apps.',
      role: 'lead product designer & frontend engineer',
      type: 'fintech-sicherheits- & verifizierungsplattform',
      tech: 'react, typescript, tailwind css, rest api, search indexer, figma',
      deliverables: ['Instituts-Verifizierungs-Engine', 'Fintech- & Kredit-Checker', 'Offizieller Lizenz-Radar', 'Community-Betrugs-Meldeportal'],
      problem: 'Unzählige Menschen geraten ahnungslos an illegale Online-Kredit-Apps (Pinjol Ilegal). Ihre sensiblen persönlichen Daten werden gestohlen und von skrupellosen Akteuren zur illegalen Bereicherung missbraucht.',
      decisions: 'Ich habe Trufin ins Leben gerufen, um die Öffentlichkeit aufzuklären und eine verlässliche Plattform zu schaffen, die lizenzierte Finanzinstitute von betrügerischen Apps unterscheidet. Die Datenerfassung erfolgt halbautomatisch: Unser System aktualisiert Daten fortlaufend, woraufhin jede Information vor Veröffentlichung manuell durch unser Team verifiziert wird. Zudem bietet Trufin eine unbegrenzte Open-Source-API für Entwickler.',
      challenge: 'Die größte technische Herausforderung bestand in der Entwicklung einer KI zur Echtzeit-Erkennung und Validierung illegaler Kredit-Apps, da zum Entstehungszeitpunkt von Trufin moderne KI- und LLM-Ökosysteme noch stark limitiert und kaum zugänglich waren.',
      impact: 'trufin hat Tausende Finanzunternehmen abgeglichen, über 50.000 betrügerische Links markiert und Hunderttausenden Nutzern finanzielle Sicherheit verschafft.',
      achievements: [
        {
          number: '100%',
          title: 'geprüftes behördenregister',
          description: 'Direkte Anbindung an behördliche Finanzregister für sofortige Legalitätsbestätigung.'
        },
        {
          number: '< 0.2s',
          title: 'sofortige verifizierungsabfrage',
          description: 'Entwicklung einer extrem schnellen Fuzzy-Suchmaschine für Lizenznummern und Firmennamen.'
        },
        {
          number: '50k+',
          title: 'erkannte betrugs- & illegale apps',
          description: 'Schutz der Verbraucher durch Katalogisierung unlizenzierter Klone und Phishing-Websites.'
        }
      ],
      screens: [
        { id: 'trufin-01', title: 'Instituts-Verifizierungs-Hub', caption: 'Sofortige Namens-/Lizenzsuche, offizielles Behördensiegel und Risikostufe', type: 'terminal' },
        { id: 'trufin-02', title: 'Fintech & Kredit-Radar', caption: 'Direkter Vergleich lizenzierter Fintechs gegenüber unbefugten Entitäten', type: 'chart' },
        { id: 'trufin-03', title: 'Lizenzprüfer', caption: 'Detaillierte Lizenzprüfung, gültige Firmenadresse und Regulierungsstatus', type: 'multisig' },
        { id: 'trufin-04', title: 'Mobiler Schnellprüfer', caption: 'Leichtgewichtige Web-App mit sofortiger QR- & APK-Paket-Validierung', type: 'mobile' },
        { id: 'trufin-05', title: 'Betrugs-Telemetrie & Blacklist', caption: 'Community-Warnungen, Sperrlisten und Erkennung verdächtiger Muster', type: 'risk' }
      ],
      metrics: [
        { label: 'Datenbank-Genauigkeit', value: '100%' },
        { label: 'Suchgeschwindigkeit', value: '< 0.2s' },
        { label: 'Geflaggte Entitäten', value: '50k+' }
      ],
      imageType: 'trufin',
      imageUrl: '/trufin.webp',
      liveUrl: 'https://trufin.my.id',
      accentColor: '#10b981',
      nextProjectId: 'krigstudio',
      nextProjectTitle: 'krigstudio | plattform für digitale einladungen & event-websites'
    },
    {
      id: 'krigstudio',
      title: 'krigstudio | plattform für digitale einladungen & event-websites',
      client: 'krigstudio',
      company: 'krigstudio',
      category: 'Digitale Einladungen & Event-Web-Builder',
      year: '2024',
      description: 'Ein eleganter, interaktiver Builder für digitale Einladungen, mit dem Paare und Eventplaner maßgeschneiderte Hochzeitswebsites mit RSVP, digitalen Geschenken und kuratierter Musik erstellen können.',
      summary: 'Ganzheitliche Entwicklung der Einladungsplattform und des Designsystems mit anpassbaren redaktionellen Layouts, Echtzeit-RSVP-Tracking und stimmungsvollem Hintergrundsound.',
      role: 'creator & lead frontend developer',
      type: 'plattform für digitale einladungen & events',
      tech: 'react, next.js, typescript, tailwind css, framer motion, web audio api, figma',
      deliverables: ['Digitaler Einladungs-Builder', 'Interaktiver RSVP- & Gästebuch-Hub', 'Digitaler Umschlag & QR-Transfer', 'Foto- & Musik-Galerie'],
      problem: 'Die meisten Plattformen für digitale Einladungen basieren auf starren, sich ständig wiederholenden Vorlagen. Dies führte zu einer monotonen Landschaft identischer Einladungen über verschiedene Anbieter hinweg.',
      decisions: 'Ich habe Krigstudio gegründet, um vollständig maßgeschneiderte digitale Einladungen anzubieten, bei denen Kunden das Webdesign und individuelle Wunschfunktionen exakt nach ihren Vorstellungen selbst bestimmen können.',
      challenge: 'Die größte technische Herausforderung war die langwierige Entwicklung des Dashboards und der automatisierten Veröffentlichungspipeline – insbesondere ein responsives Drag-and-Drop-System für Kunden ohne Programmierkenntnisse zu konzipieren.',
      impact: 'krigstudio hat bereits Einladungen für über 500 Hochzeiten bereitgestellt, bei einer 95% RSVP-Rückmeldequote und herausragendem Feedback.',
      achievements: [
        {
          number: '95%',
          title: 'rsvp-rückmeldequote',
          description: 'Optimierte digitale Bestätigungsabläufe für sekundenschnelle Rückmeldungen der Gäste.'
        },
        {
          number: '60fps',
          title: 'flüssige animationen & audio',
          description: 'Sensory-Hintergrundmusik und flüssige Fotobuch-Übergänge, optimiert für Mobilgeräte.'
        },
        {
          number: '500+',
          title: 'begleitete events & hochzeiten',
          description: 'Geschätzt von Paaren und Veranstaltern für einen unvergesslichen ersten Eindruck.'
        }
      ],
      screens: [
        { id: 'krig-01', title: 'Interaktive Einladungs-Leinwand', caption: 'Individuelle Cover-Enthüllung, animierte Love-Story und Live-Countdown', type: 'hero3d' },
        { id: 'krig-02', title: 'Dynamischer RSVP- & Wunsch-Feed', caption: 'Sofortige Teilnahmebestätigung, Gästebuch und Besucherzählung', type: 'reel' },
        { id: 'krig-03', title: 'Redaktionelle Farb- & Themenpalette', caption: 'Minimalistische Typografie, exklusive Farbpaletten und Foto-Slider', type: 'grid' },
        { id: 'krig-04', title: 'Sensory Audio & Navigation', caption: 'Kuratierte Hintergrundmusik kombiniert mit direkter Google-Maps-Navigation', type: 'sound' },
        { id: 'krig-05', title: 'Digitaler Umschlag & Geschenke', caption: 'Banküberweisung & E-Wallet-Integration, QR-Zahlung und Wunschliste', type: 'archive' }
      ],
      metrics: [
        { label: 'RSVP-Quote', value: '95%' },
        { label: 'Bildwiederholrate', value: '60 FPS' },
        { label: 'Events Gehostet', value: '500+' }
      ],
      imageType: 'krigstudio',
      imageUrl: '/krigstudio.webp',
      liveUrl: 'https://krigstudio.my.id',
      accentColor: '#09090b',
      nextProjectId: 'waynx',
      nextProjectTitle: 'waynx | echtzeit-übersetzer & benutzerdefiniertes glossar'
    },
    {
      id: 'waynx',
      title: 'waynx | echtzeit-übersetzer & benutzerdefiniertes glossar',
      client: 'waynx',
      company: 'waynx',
      category: 'Echtzeit-Übersetzung & Mehrsprachige Kommunikation',
      year: '2026',
      description: 'Eine Echtzeit-Übersetzungsplattform für Live-Sprache, Text und mehrsprachige Untertitel mit benutzerdefiniertem Glossar für barrierefreie Kommunikation – online wie offline.',
      summary: 'Konzeption und Entwicklung von Waynx: Echtzeit-Sprach- und Textübersetzung mit eigenem Glossar, automatischer Spracherkennung, Offline-Sprachpaketen und individueller Sprachwahl pro Zuhörer.',
      role: 'creator & product engineer',
      type: 'echtzeit-übersetzer & glossar-plattform',
      tech: 'react, typescript, tailwind css, web speech api, realtime audio, offline pack, figma',
      deliverables: ['Echtzeit-Sprach- & Textübersetzer', 'Benutzerdefiniertes Glossar', 'Mehrsprachige Zuhörerräume', 'Offline-Sprachführer & Transkript-Verlauf'],
      problem: 'Gespräche über Sprachgrenzen hinweg geraten auf Reisen, in Meetings oder bei Events schnell ins Stocken. Standard-Übersetzer verfälschen oft Fachbegriffe und funktionieren ohne stabiles Internet nicht.',
      decisions: 'Mit Waynx habe ich eine Plattform entwickelt, die Fachbegriffe über ein eigenes Glossar absichert, Live-Räume mit freier Sprachauswahl je Teilnehmer bietet und Offline-Pakete für unterwegs bereithält.',
      challenge: 'Die größte technische Herausforderung lag darin, Live-Spracherkennung, Glossar-Abgleich und mehrsprachige Sprachausgabe (TTS) mit minimaler Latenz flüssig zu synchronisieren.',
      impact: 'Waynx ermöglicht reibungslose Echtzeit-Kommunikation für internationale Reisen, Meetings, Konferenzen, Kundensupport und Schulungen.',
      achievements: [
        {
          number: '< 300ms',
          title: 'live-untertitel- & sprachlatenz',
          description: 'Übersetzt gesprochene Sätze in Echtzeit noch während des Sprechens in Text und Audio.'
        },
        {
          number: '100%',
          title: 'glossar-termkonsistenz',
          description: 'Hält Markennamen und Fachvokabular über jede Zielsprache hinweg konsistent.'
        },
        {
          number: 'Offline',
          title: 'offline-sprachpakete',
          description: 'Kompakte regionale Sprachpakete mit Lautschrift funktionieren auch ohne Netzempfang.'
        }
      ],
      screens: [
        { id: 'waynx-01', title: 'Live-Interpreter-Arbeitsbereich', caption: 'Waynx Live mit automatischer Spracherkennung, Live-Audio und Gesprächsansicht', type: 'waynx', imageUrl: '/waynx1.png' },
        { id: 'waynx-02', title: 'Live-Untertitel & Offline-Pakete', caption: 'Echtzeit-Untertitel, Stimmwiedergabe, Offline-Sprachführer und Transkript-Verlauf', type: 'waynx', imageUrl: '/waynx2.png' },
        { id: 'waynx-03', title: 'Kommunikationsszenarien', caption: 'Spezielle Modi für Reisen, Meetings, Konferenzen, Support und Schulungen', type: 'waynx', imageUrl: '/waynx3.png' },
        { id: 'waynx-04', title: 'Individuelle Zuhörersprache', caption: 'Der Sprecher spricht einmal, jeder Zuhörer wählt seine eigene Sprache auf dem Smartphone', type: 'waynx', imageUrl: '/waynx4.png' },
        { id: 'waynx-05', title: 'Sofortige Live-Sessions', caption: 'Nahtloser Start von Online- und Offline-Übersetzungssitzungen auf jedem Gerät', type: 'waynx', imageUrl: '/waynx5.png' }
      ],
      screenImages: ['/waynx1.png', '/waynx2.png', '/waynx3.png', '/waynx4.png', '/waynx5.png'],
      metrics: [
        { label: 'Live-Latenz', value: '< 300ms' },
        { label: 'Verfügbarkeit', value: 'Online & Offline' },
        { label: 'Kernfunktion', value: 'Custom Glossary' }
      ],
      imageType: 'waynx',
      imageUrl: '/waynx.webp',
      liveUrl: 'https://waynx.jayss.id',
      accentColor: '#171717',
      nextProjectId: 'prolab',
      nextProjectTitle: 'prolab | projekt- & talent-rekrutierungsplattform'
    },
    {
      id: 'prolab',
      title: 'prolab | projekt- & talent-rekrutierungsplattform',
      client: 'prolab',
      company: 'prolab',
      category: 'Projekterstellung & Talentrekrutierung',
      year: '2026',
      description: 'Eine integrierte Plattform zum Aufsetzen von Tech- und Designprojekten sowie zur Rekrutierung geprüfter Entwickler über Open Bidding, Stundensatz-Limits, 3-stufiges Escrow und das Freelancer-Portal ProJob.',
      summary: 'Konzeption und Full-Stack-Entwicklung von Prolab: Projektinhaber definieren Rollen und Stundensatz-Limits, rekrutieren per Ausschreibung oder Direkteinladung und sichern Meilensteine per automatisiertem Escrow ab.',
      role: 'creator & full-stack engineer',
      type: 'projekt- & rekrutierungsplattform',
      tech: 'react, next.js, typescript, tailwind css, escrow system, oauth, figma',
      deliverables: ['Multi-Rollen-Projekt-Builder', 'Open Bidding & Direkteinladung', '3-Stufen-Meilenstein-Escrow', 'ProJob-Portal & PRO/VIP-Verifizierung'],
      problem: 'Projektgründer stehen oft vor der Herausforderung, Rollenanforderungen klar zu strukturieren, Stundensätze im Budget zu halten und Zahlungssicherheit sowie Talentqualität zu gewährleisten.',
      decisions: 'Prolab kombiniert Stundensatz-Obergrenzen (20K–500K IDR/Std.), Open Bidding oder Direktrekrutierung, verifizierte PRO- & VIP-Badges sowie automatisches Escrow (0,75%) oder manuelle Abrechnung (0%) mit 100% Source-Code-Eigentum.',
      challenge: 'Die größte technische Herausforderung war der Aufbau des 3-stufigen Escrow-Systems (30% · 45% · 25% Auszahlung), einer 48-Stunden-Code-Schlichtung und automatischer Sicherheitsmoderation.',
      impact: 'Prolab verbindet Projektgründer und Tech-Talente auf einer transparenten Plattform – beschleunigt den Teamaufbau und eröffnet Freelancern über ProJob geprüfte Ausschreibungen.',
      achievements: [
        {
          number: '3-Stufen',
          title: 'meilenstein-escrow-schutz',
          description: 'Sichert Projektgelder auf separaten Treuhandkonten und gibt sie in 30%, 45% und 25% Schritten frei.'
        },
        {
          number: '0% / 0,75%',
          title: 'transparente gebühren',
          description: 'Wahlweise automatisierter Escrow-Schutz für 0,75% oder kostenfreie direkte Vereinbarungen.'
        },
        {
          number: '100%',
          title: 'source-code-eigentum',
          description: 'Inklusive unabhängiger 48h-Code-Prüfung und vollständiger Rechteübertragung.'
        }
      ],
      screens: [
        { id: 'prolab-01', title: 'Projekt-Setup & Bid-Kontrolle', caption: 'Projekte anlegen, Stundensatz-Limits setzen und Escrow- oder Manual-Zahlung wählen', type: 'prolab', imageUrl: '/prolab1.png' },
        { id: 'prolab-02', title: 'Multi-Rollen-Recruiting & Moderation', caption: 'Spezialisten oder ganze Teams über Open Bidding, PRO/VIP-Filter und Auto-Moderation finden', type: 'prolab', imageUrl: '/prolab2.png' },
        { id: 'prolab-03', title: 'Escrow-Tresor & Meilenstein-Tracker', caption: 'Getrenntes Treuhandkonto mit 3-Phasen-Freigabe (30%/45%/25%) und Code-Arbitrage', type: 'prolab', imageUrl: '/prolab3.png' },
        { id: 'prolab-04', title: 'Kategorisierte FAQ & Regeln', caption: 'Strukturierte Dokumentation für Projekte, Escrow, ProJob und Sicherheit', type: 'prolab', imageUrl: '/prolab4.png' },
        { id: 'prolab-05', title: 'Duales Projekt- & ProJob-Portal', caption: 'Direkter Einstieg für Auftraggeber und Freelancer auf der Suche nach Ausschreibungen', type: 'prolab', imageUrl: '/prolab5.png' }
      ],
      screenImages: ['/prolab1.png', '/prolab2.png', '/prolab3.png', '/prolab4.png', '/prolab5.png'],
      metrics: [
        { label: 'Stundensatz-Limit', value: 'Rp 20K–500K/Std' },
        { label: 'Escrow / Manual', value: '0,75% / 0%' },
        { label: 'Code-Eigentum', value: '100%' }
      ],
      imageType: 'prolab',
      imageUrl: '/prolab.webp',
      liveUrl: 'https://prolab.jayss.id',
      accentColor: '#111111',
      nextProjectId: 'scotchy',
      nextProjectTitle: 'scotchy | digitale speisekarte & qr-bestellplattform'
    },
    {
      id: 'scotchy',
      title: 'scotchy | digitale speisekarte & qr-bestellplattform',
      client: 'scotchy',
      company: 'scotchy',
      category: 'Digitale Speisekarte & QR-Bestellung',
      year: '2026',
      description: 'Eine integrierte Plattform für digitale Speisekarten und Tisch-QR-Bestellungen in Cafés und Restaurants – mit Live-Theme-Studio, QRIS- & E-Wallet-Zahlung, Barista-Bestandskontrolle und POS-Webhooks.',
      summary: 'Konzeption und Entwicklung von Scotchy: Gäste scannen den Tisch-QR ohne App-Installation, während Cafés individuelle Menü-Themes gestalten, Lagerbestände per 1-Klick verwalten und Küchenbons sowie POS-Systeme per Webhook anbinden.',
      role: 'creator & full-stack engineer',
      type: 'digitale speisekarte & qr-bestellsystem',
      tech: 'react, next.js, typescript, tailwind css, qris webhook, openapi, figma',
      deliverables: ['Interaktives Menü-Theme-Studio', 'App-freies QR-Menü & Varianten', 'Barista-Order- & Lagerkonsole', 'Echtzeit-Webhooks & POS-REST-API'],
      problem: 'Cafés und Restaurants kämpfen oft mit teuren gedruckten Karten und unflexiblen Bestelltools, die App-Downloads verlangen und sich nicht sauber mit Küchendruckern oder Kassensystemen synchronisieren.',
      decisions: 'Scotchy vereint zwei Oberflächen auf einer Datenbasis: intuitive QR-Menüs mit Getränkevarianten und Direktzahlung für Gäste sowie ein Studio-Dashboard mit 1-Klick-Ausverkauft-Schalter und HMAC-signierten Webhooks für Personal und Küche.',
      challenge: 'Die größte Herausforderung war die latenzfreie Synchronisation zwischen Theme-Studio, Echtzeit-Lagerstatus und dem automatischen Druck verifizierter Bestellungen auf Bluetooth-/LAN-Thermodruckern.',
      impact: 'Ermöglicht es unabhängigen Coffee-Shops und Multi-Standort-Gastronomen, in wenigen Minuten eigene digitale Bestellerlebnisse mit Custom Domain zu starten.',
      achievements: [
        {
          number: '< 5 Min',
          title: 'sofortiges qr-menü & custom domain',
          description: 'Cafés wählen kuratierte Themen-Presets und veröffentlichen ihr Menü direkt unter eigener Domain.'
        },
        {
          number: '1-Klick',
          title: 'live-bestand & küchen-sync',
          description: 'Baristas schalten ausverkaufte Artikel sofort stumm, während bezahlte Bestellungen direkt an die Küche gehen.'
        },
        {
          number: 'OpenAPI',
          title: 'hmac-webhooks & pos-anbindung',
          description: 'Echtzeit-Events (order.created), Bluetooth/LAN-Thermodruck und dokumentierte REST-Endpunkte.'
        }
      ],
      screens: [
        { id: 'scotchy-01', title: 'Menü-Theme-Studio & Tischvorschau', caption: 'Themes live wechseln, mobile QR-Karten prüfen und Tischbestellungen an die Küche senden', type: 'scotchy', imageUrl: '/scotchy6.webp' },
        { id: 'scotchy-02', title: 'Gäste-QR & Barista-Steuerung', caption: 'App-freies QR-Menü mit Variantenwahl neben 1-Klick-Lagerkontrolle und Tagesumsatz', type: 'scotchy', imageUrl: '/scotchy2.png' },
        { id: 'scotchy-03', title: 'Echtzeit-Webhooks & POS-API', caption: 'HMAC-signierte Webhooks, automatischer Thermodruck und OpenAPI-Schnittstelle', type: 'scotchy', imageUrl: '/scotchy3.png' },
        { id: 'scotchy-04', title: 'Transparente Multi-Outlet-Preise', caption: 'Vom kostenlosen Starter-Paket bis zum Scale-Tarif für Café-Ketten', type: 'scotchy', imageUrl: '/scotchy4.png' },
        { id: 'scotchy-05', title: 'FAQ & Studio-Start', caption: 'Antworten zu eigenen Domains, Küchendruckern und direktem Launch-Einstieg', type: 'scotchy', imageUrl: '/scotchy5.webp' }
      ],
      screenImages: ['/scotchy6.webp', '/scotchy2.png', '/scotchy3.png', '/scotchy4.png', '/scotchy5.webp'],
      metrics: [
        { label: 'Zahlung', value: 'QRIS & E-Wallet' },
        { label: 'Anbindung', value: 'POS & LAN-Drucker' },
        { label: 'Setup-Zeit', value: '< 5 Minuten' }
      ],
      imageType: 'scotchy',
      imageUrl: '/scotchy.webp',
      liveUrl: 'https://scotchy.jayss.id',
      accentColor: '#18181b',
      nextProjectId: 'zylo',
      nextProjectTitle: 'zylo | hochperformantes web-hosting & cloud-plattform'
    }
  ],
  ja: [
    {
      id: 'zylo',
      title: 'zylo | 高性能Webホスティング & クラウドプラットフォーム',
      client: 'zylo hosting (ファウンダー)',
      company: 'zylo inc.',
      category: 'Webホスティング & クラウド基盤',
      year: '2025',
      description: '稼働率99.99%、グローバルエッジキャッシュ、即時DNS伝播、直感的な開発者向けダッシュボードを備えた次世代クラウドホスティングプラットフォーム。',
      summary: 'zyloのフルスタックWebホスティングアーキテクチャおよび管理コンソールを創業・設計・実装。カスタムサーバー監視、自動SSLプロビジョニング、シームレスなGit 1クリックデプロイを実現。',
      role: 'founder & lead architect',
      type: 'クラウドWebホスティング & サーバー基盤',
      tech: 'react, next.js, typescript, tailwind css, node.js, docker, edge cdn, figma',
      deliverables: ['クラウドホスティング管理コンソール', '1クリックGitデプロイエンジン', 'DNS & ドメイン管理機能', 'サーバーヘルス & CDNテレメトリ'],
      problem: '多くの商用Webホスティングは価格が高額で、特に初学者の開発者が最初のWebサイトを公開する際の大きな経済的障壁となっていました。また、複雑なcPanelや不透明な更新費用も課題でした。',
      decisions: '3年前の中学2年生（8th grade）の時からインフラ提供企業と提携してZyloを構築し、手頃な価格設定でありながらNVMe SSDストレージ、ダウンタイムなしの自動デプロイ、直感的な管理コンソールを備えた高品質なクラウドホスティングを実現しました。',
      challenge: '最大の難関は、独立したドメイン検索・空き状況確認機能の実装でした。商用の外部ドメイン検索APIは利用料が非常に高価だったため、公開RDAP（Registration Data Access Protocol）APIを活用した独自検証エンジンを研究・開発し、外部費用ゼロでの即時判定を実現しました。',
      impact: '世界中で10,000件以上のアクティブなWebサイトを安定運用し、稼働率99.99%、グローバルTTFB応答時間180ms未満を達成。',
      achievements: [
        {
          number: '99.99%',
          title: 'サーバー稼働率の信頼性',
          description: '分散型マルチリージョンフェイルオーバーと自動DDoS緩和により最高水準の可用性を維持。'
        },
        {
          number: '< 180ms',
          title: 'グローバルTTFB応答速度',
          description: '世界各地のPOPデータセンターによる静的アセット最適化とエッジキャッシュで超高速ロードを実現。'
        },
        {
          number: '10k+',
          title: 'ホスティング中のWebサイト数',
          description: '初期プロトタイプから数千の開発者や企業に利用される基盤へとスケール。'
        }
      ],
      screens: [
        { id: 'zylo-01', title: 'ホスティング統合コンソール', caption: 'クラスタのリアルタイム稼働状況、アクティブサーバー、CDNスループット', type: 'canvas' },
        { id: 'zylo-02', title: 'テレメトリ & CDNモニタリング', caption: 'CPU/RAM使用率、リクエストレート、エッジレイテンシの可視化', type: 'analytics' },
        { id: 'zylo-03', title: 'DNS & ドメインマネージャー', caption: '即時レコード反映、自動SSL発行、ワイルドカードエイリアス設定', type: 'console' },
        { id: 'zylo-04', title: '高速エッジシールド', caption: 'グローバルエッジノード状態、インテリジェントキャッシュポリシー、DDoS防御', type: 'darkmode' },
        { id: 'zylo-05', title: '1クリックデプロイ & Webhook', caption: 'Gitリポジトリ連携、ビルドログ、自動ロールバックポイント', type: 'hub' }
      ],
      screenImages: ['/zylo1.png', '/zylo2.png', '/zylo3.png', '/zylo.webp', '/zylo.webp'],
      metrics: [
        { label: '稼働率 SLA', value: '99.99%' },
        { label: 'グローバル TTFB', value: '< 180ms' },
        { label: '稼働サイト数', value: '10,000+' }
      ],
      imageType: 'zylo',
      imageUrl: '/zylo.webp',
      liveUrl: 'https://weplystudio.my.id',
      accentColor: '#0d8bf2',
      nextProjectId: 'trufin',
      nextProjectTitle: 'trufin | 金融機関・融資事業者検証プラットフォーム'
    },
    {
      id: 'trufin',
      title: 'trufin | 金融機関・融資事業者検証プラットフォーム',
      client: 'trufin verification',
      company: 'trufin verification',
      category: 'Fintechセキュリティ & 機関認証',
      year: '2025',
      description: '金融機関、Fintech融資事業者、投資ファンドの公式認可情報、正当性、およびリスクステータスを即座に確認できる公共検証インテリジェンスプラットフォーム。',
      summary: '公式金融検証ポータルおよび不正検知エンジンのUI設計と開発を担当。一般消費者や企業が悪質・違法な金融アプリを即座に判別できる仕組みを提供。',
      role: 'lead product designer & frontend engineer',
      type: 'Fintechセキュリティ & 検証Webプラットフォーム',
      tech: 'react, typescript, tailwind css, rest api, search indexer, figma',
      deliverables: ['機関検証エンジン', '融資・Fintechチェッカー', '公式ライセンスレーダー', 'コミュニティ不正通報ハブ'],
      problem: '多くの人々が未認可の違法融資アプリ（違法オンラインローン/pinjol）の被害に遭い、気付かぬうちに個人情報を不正利用され悪質な搾取を受けている実態がありました。どの金融プラットフォームが安全で適法かを啓発する必要がありました。',
      decisions: '合法な認可金融機関と違法融資アプリを即座に判別できるTrufinを設立しました。データ収集は半自動化パイプラインで行われ、システムが定期更新したデータをチームが目視確認・手動承認することで100%の正確性を維持。さらに開発者向けに無制限のオープンソースAPIも提供しています。',
      challenge: 'Trufin開発当初は現代のように柔軟な生成AIやLLMが存在しなかったため、悪質・違法な融資業者の特徴やパターンをリアルタイムで自動検知・検証するAI判定エンジンの構築が極めて困難でした。',
      impact: '数千社におよぶ金融事業者のクロス照合を実施し、5万件以上の不正アプリ・リンクを検知・警告。数十万人のユーザーの資産安全に貢献。',
      achievements: [
        {
          number: '100%',
          title: '規制当局データベース完全照合',
          description: '公的金融機関のレジストリと直接連携し、瞬時に適法性を確認。'
        },
        {
          number: '< 0.2s',
          title: '超高速な照合レスポンス',
          description: '認可番号、アプリ名、法人名を一括検索できるファジー検索エンジンを実装。'
        },
        {
          number: '50k+',
          title: '違法・詐欺事業者の検知・警告',
          description: '無許可のクローンアプリやフィッシングサイトを網羅的にカタログ化し被害を防止。'
        }
      ],
      screens: [
        { id: 'trufin-01', title: '機関検証ポータル', caption: '事業者名・ライセンス番号の即時照合、公式認証バッジ、リスク度判定', type: 'terminal' },
        { id: 'trufin-02', title: 'Fintech & 融資レーダー', caption: '認可済み正規事業者と未認可ハイリスク業者の直接比較表示', type: 'chart' },
        { id: 'trufin-03', title: 'ライセンス真正性インスペクター', caption: '認可証書の詳細監査、法人所在地照合、管轄官庁ステータス', type: 'multisig' },
        { id: 'trufin-04', title: 'モバイルクイックチェッカー', caption: 'QRコードやAPKパッケージを瞬時に解析する軽量モバイルUI', type: 'mobile' },
        { id: 'trufin-05', title: '不正テレメトリ & ブラックリスト', caption: 'ユーザー通報に基づく不審パターン検知とリアルタイムブラックリスト', type: 'risk' }
      ],
      metrics: [
        { label: 'DB照合精度', value: '100%' },
        { label: '検索応答速度', value: '< 0.2s' },
        { label: '検知事業者数', value: '50k+' }
      ],
      imageType: 'trufin',
      imageUrl: '/trufin.webp',
      liveUrl: 'https://trufin.my.id',
      accentColor: '#10b981',
      nextProjectId: 'krigstudio',
      nextProjectTitle: 'krigstudio | デジタル招待状クリエイター & イベントWebビルダー'
    },
    {
      id: 'krigstudio',
      title: 'krigstudio | デジタル招待状クリエイター & イベントWebビルダー',
      client: 'krigstudio',
      company: 'krigstudio',
      category: 'デジタル招待状 & イベントWebプラットフォーム',
      year: '2024',
      description: '結婚式や特別なイベントのためのインタラクティブな招待状制作プラットフォーム。出欠確認（RSVP）、ご祝儀送金、BGM再生を美しく統合。',
      summary: 'エンドツーエンドの招待状作成システムとエディトリアルデザインシステムを構築。滑らかなスクロール演出、リアルタイムゲストブック、空間オーディオを搭載。',
      role: 'creator & lead frontend developer',
      type: 'デジタル招待状制作 & イベントプラットフォーム',
      tech: 'react, next.js, typescript, tailwind css, framer motion, web audio api, figma',
      deliverables: ['招待状ビルダー', 'インタラクティブRSVP & 芳名録ハブ', 'デジタルご祝儀 & QR送金', 'フォト & BGMギャラリー'],
      problem: '多くのデジタル招待状サービスは画一的なテンプレートに依存しており、どのプラットフォームを使っても似たような招待状ばかりでオリジナリティが失われていました。',
      decisions: 'テンプレートの枠を超え、新郎新婦やイベント主催者がWebデザインや必要な機能を自由にオーダーメイド・カスタマイズできるデジタル招待状制作サービスとしてKrigstudioを創設しました。',
      challenge: '最大の挑戦は、ドラッグ＆ドロップで直感的にデザインをカスタマイズでき、完成した招待状Webサイトを瞬時に自動公開できる専用クライアントダッシュボードの設計とパイプライン構築でした。',
      impact: '500件以上の結婚式やイベントで導入され、95%の高いRSVP回答率を維持。洗練されたミニマルな美学で高い評価を獲得。',
      achievements: [
        {
          number: '95%',
          title: '出欠確認（RSVP）回答率',
          description: '数秒で回答と温かいメッセージを送信できる直感的な回答フロー。'
        },
        {
          number: '60fps',
          title: '滑らかなアニメーション & 音響',
          description: 'モバイルに最適化された心地よいBGMと写真アルバムの流麗なトランジション。'
        },
        {
          number: '500+',
          title: '開催されたイベント・挙式実績',
          description: '新郎新婦やイベント主催者から選ばれる、記憶に残る第一印象を演出。'
        }
      ],
      screens: [
        { id: 'krig-01', title: 'インタラクティブ招待状キャンバス', caption: '表紙のアニメーション、ふたりのストーリー年表、当日カウントダウン', type: 'hero3d' },
        { id: 'krig-02', title: '動的RSVP & お祝いメッセージ', caption: '即時出席確認、オンライン芳名録、リアルタイム人数集計', type: 'reel' },
        { id: 'krig-03', title: 'エディトリアルテーマパレット', caption: '洗練されたタイポグラフィ、上質なカラーパレット、フォトスライダー', type: 'grid' },
        { id: 'krig-04', title: '空間音響 & ルート案内', caption: '厳選されたBGMプレイヤーとGoogleマップ連動の会場ルート案内', type: 'sound' },
        { id: 'krig-05', title: 'デジタルご祝儀 & ギフト', caption: '銀行・電子マネー送金連携、決済QRコード自動生成、ギフトリスト', type: 'archive' }
      ],
      metrics: [
        { label: 'RSVP回答率', value: '95%' },
        { label: 'フレームレート', value: '60 FPS' },
        { label: 'サポート実績', value: '500+' }
      ],
      imageType: 'krigstudio',
      imageUrl: '/krigstudio.webp',
      liveUrl: 'https://krigstudio.my.id',
      accentColor: '#09090b',
      nextProjectId: 'waynx',
      nextProjectTitle: 'waynx | リアルタイム翻訳 & カスタム用語集プラットフォーム'
    },
    {
      id: 'waynx',
      title: 'waynx | リアルタイム翻訳 & カスタム用語集プラットフォーム',
      client: 'waynx',
      company: 'waynx',
      category: 'リアルタイム翻訳 & 多言語コミュニケーション',
      year: '2026',
      description: 'ライブ音声、テキスト、多言語字幕をリアルタイムで翻訳し、カスタム用語集によって異なる言語を話す人々同士が障壁なく意思疎通できるオンライン／オフライン対応プラットフォーム。',
      summary: 'カスタム用語集、自動言語検出、オフライン言語パック、参加者ごとの言語選択を備えたリアルタイム翻訳プラットフォームWaynxを設計・開発。',
      role: 'creator & product engineer',
      type: 'リアルタイム翻訳 & 用語集プラットフォーム',
      tech: 'react, typescript, tailwind css, web speech api, realtime audio, offline pack, figma',
      deliverables: ['リアルタイム音声・テキスト翻訳', 'カスタム専門用語集（グロッサリー）', '多言語リスナールーム', 'オフライン会話パック & 履歴管理'],
      problem: '国際移動や会議、イベントでは言語の壁が円滑なコミュニケーションを妨げます。一般的な翻訳ツールでは専門用語の誤訳が多く、通信環境が不安定な場所では利用できませんでした。',
      decisions: '固有名詞や専門用語を正確に保つカスタム用語集機能、1つの発言を各自の希望言語で読めるWaynx Liveルーム、オフライン環境でも使える会話パックを統合設計しました。',
      challenge: 'リアルタイム音声認識とカスタム用語集の照合、複数ターゲット言語への音声合成（TTS）再生を会話のテンポを損なわない低遅延で同期させることが最大の課題でした。',
      impact: '海外旅行、グローバル会議、カンファレンス、カスタマーサポート、研修など多様な場面で、言語の壁を越えた即時コミュニケーションを実現しています。',
      achievements: [
        {
          number: '< 300ms',
          title: 'リアルタイム字幕・音声遅延',
          description: '話している最中から即座に字幕生成と音声再生を実行。'
        },
        {
          number: '100%',
          title: '用語集の一貫性保持',
          description: '製品名や専門用語を登録したグロッサリー通り正確に翻訳。'
        },
        {
          number: 'Offline',
          title: 'オフライン会話パック対応',
          description: '発音ガイド付きの地域別フレーズパックにより圏外でも利用可能。'
        }
      ],
      screens: [
        { id: 'waynx-01', title: 'ライブ通訳ワークスペース', caption: '自動言語検出、ライブ音声入力、会話ビューを備えたWaynx Live画面', type: 'waynx', imageUrl: '/waynx1.png' },
        { id: 'waynx-02', title: 'ライブ字幕 & オフラインパック', caption: 'リアルタイム字幕表示、音声再生、オフラインフレーズブック、履歴保存', type: 'waynx', imageUrl: '/waynx2.png' },
        { id: 'waynx-03', title: '多様な利用シーン対応', caption: '国際旅行、会議、カンファレンス、サポート、授業向けの専用モード', type: 'waynx', imageUrl: '/waynx3.png' },
        { id: 'waynx-04', title: 'リスナー別言語選択', caption: '話者が一度話すだけで、聴講者は各自のスマホで好みの言語を選択可能', type: 'waynx', imageUrl: '/waynx4.png' },
        { id: 'waynx-05', title: '即時翻訳セッション基盤', caption: 'オンライン・オフライン双方で即座に開始できるシームレスな翻訳体験', type: 'waynx', imageUrl: '/waynx5.png' }
      ],
      screenImages: ['/waynx1.png', '/waynx2.png', '/waynx3.png', '/waynx4.png', '/waynx5.png'],
      metrics: [
        { label: 'ライブ遅延', value: '< 300ms' },
        { label: '対応環境', value: 'Online & Offline' },
        { label: '主要機能', value: 'Custom Glossary' }
      ],
      imageType: 'waynx',
      imageUrl: '/waynx.webp',
      liveUrl: 'https://waynx.jayss.id',
      accentColor: '#171717',
      nextProjectId: 'prolab',
      nextProjectTitle: 'prolab | プロジェクト構築 & 人材採用プラットフォーム'
    },
    {
      id: 'prolab',
      title: 'prolab | プロジェクト構築 & 人材採用プラットフォーム',
      client: 'prolab',
      company: 'prolab',
      category: 'プロジェクト構築 & 開発人材採用',
      year: '2026',
      description: '開発・デザインプロジェクトを立ち上げ、公開入札（オープンビッド）や時給上限設定、3段階エスクロー保護、フリーランス向けProJobポータルを通じて最適なチーム人材を採用できる統合プラットフォーム。',
      summary: '役割ごとの時給上限管理、公開入札・直接スカウト、PRO/VIP認証バッジ、自動エスクローによるマイルストーン決済を備えたプロジェクト構築＆採用基盤Prolabを設計・開発。',
      role: 'creator & full-stack engineer',
      type: 'プロジェクト管理 & 人材採用プラットフォーム',
      tech: 'react, next.js, typescript, tailwind css, escrow system, oauth, figma',
      deliverables: ['マルチロール募集ビルダー', '公開入札 & 直接スカウト', '3段階マイルストーンエスクロー', 'ProJobポータル & PRO/VIP認証'],
      problem: 'プロジェクトオーナーは開発体制の設計、役割別の予算管理、そして外部人材を採用する際の品質保証と決済の安全性確保に課題を抱えていました。',
      decisions: '役割・時給上限設定（2万〜50万ルピア/時）、公開入札と直接スカウトの両立、実績に基づくPRO/VIP認証、0.75%自動エスクローまたは0%手動決済と100%ソースコード所有権を統合しました。',
      challenge: '3段階（30%・45%・25%）の自動エスクロー資金管理、48時間コード仲裁フロー、およびプラットフォームの安全性を保つ自動モデレーションの設計が最大の技術課題でした。',
      impact: 'プロジェクト立ち上げから開発チーム編成までを一元化し、開発者はProJobを通じて透明性の高い案件を迅速に見つけられる環境を実現しました。',
      achievements: [
        {
          number: '3段階',
          title: 'エスクロー・マイルストーン保護',
          description: '独立した仮想口座で資金を保護し、成果承認に応じて30%・45%・25%で段階的に支払います。'
        },
        {
          number: '0% / 0.75%',
          title: '透明性の高い手数料体系',
          description: '0.75%の自動エスクロー保護と手数料0%の直接決済を柔軟に選択可能。'
        },
        {
          number: '100%',
          title: 'ソースコード完全所有権',
          description: '48時間以内の独立コード監査・仲裁と100%の権利譲渡を標準保証。'
        }
      ],
      screens: [
        { id: 'prolab-01', title: 'プロジェクト作成 & 入札管理', caption: '役割・時給上限を設定し、エスクローまたは手動決済でプロジェクトを開始', type: 'prolab', imageUrl: '/prolab1.png' },
        { id: 'prolab-02', title: 'マルチロール採用 & 自動審査', caption: '複数ポジション募集、公開入札・直接招待、PRO/VIP認証、自動モデレーション', type: 'prolab', imageUrl: '/prolab2.png' },
        { id: 'prolab-03', title: '自動エスクロー & 進捗管理', caption: '仮想口座保護、3段階支払いトラッカー（30%/45%/25%）、コード仲裁', type: 'prolab', imageUrl: '/prolab3.png' },
        { id: 'prolab-04', title: 'カテゴリ別FAQ & ガイド', caption: 'プロジェクト・エスクロー・ProJob・安全性に関する対話型ドキュメント', type: 'prolab', imageUrl: '/prolab4.png' },
        { id: 'prolab-05', title: 'オーナー & ProJobデュアル導線', caption: '新規プロジェクト作成とフリーランス向け案件検索を一つの画面からシームレスに案内', type: 'prolab', imageUrl: '/prolab5.png' }
      ],
      screenImages: ['/prolab1.png', '/prolab2.png', '/prolab3.png', '/prolab4.png', '/prolab5.png'],
      metrics: [
        { label: '時給入札上限', value: 'Rp 20K–500K/h' },
        { label: '手数料', value: '0.75% / 0%' },
        { label: 'コード所有権', value: '100%' }
      ],
      imageType: 'prolab',
      imageUrl: '/prolab.webp',
      liveUrl: 'https://prolab.jayss.id',
      accentColor: '#111111',
      nextProjectId: 'scotchy',
      nextProjectTitle: 'scotchy | カフェ・飲食店向けデジタルメニュー基盤'
    },
    {
      id: 'scotchy',
      title: 'scotchy | カフェ・飲食店向けデジタルメニュー基盤',
      client: 'scotchy',
      company: 'scotchy',
      category: '飲食向けデジタルメニュー & QR注文',
      year: '2026',
      description: 'カフェやレストラン向けにインタラクティブなデジタルメニューとテーブルQR注文を構築できる統合プラットフォーム。テーマスタジオ、QRIS即時決済、バリスタ在庫同期、POS連携APIを備えています。',
      summary: 'アプリ不要のテーブルQR注文と店舗運営管理をひとつの基盤に統合したScotchyを設計・開発。テーマカスタム、ワンクリック在庫切替、キッチンプリンター・POS向けWebhook配信に対応。',
      role: 'creator & full-stack engineer',
      type: 'デジタルメニュー & QR注文プラットフォーム',
      tech: 'react, next.js, typescript, tailwind css, qris webhook, openapi, figma',
      deliverables: ['メニューテーマスタジオ', 'アプリ不要QRメニュー & カスタマイズ', 'バリスタ注文・在庫コンソール', 'リアルタイムWebhook & POS REST API'],
      problem: '多くのカフェや飲食店では紙メニューの刷り直しコストや欠品対応が負担となっており、既存のデジタル注文ツールもアプリDLが必要だったりキッチン連携が困難なケースが多くありました。',
      decisions: '顧客用QRメニューと店舗側コンソールを単一データ基盤で統合。サイズや甘さ調整・QRIS決済をアプリ不要で完結させつつ、スタッフ側の1クリック売切設定とHMAC署名付きWebhookを実装しました。',
      challenge: 'スタジオでのテーマ変更、カウンターでのリアルタイム在庫切替、Bluetooth/LANサーマルプリンターへの低遅延な注文チケット送信を破綻なく同期させる点が最大の技術的課題でした。',
      impact: '個人経営のコーヒーショップから複数店舗展開のカフェまで、数分で独自ドメインのデジタル注文体験を立ち上げられるようになりました。',
      achievements: [
        {
          number: '< 5分',
          title: 'QRメニュー & 独自ドメイン構築',
          description: '豊富なテーマプリセットから選ぶだけで、店舗独自のデジタルメニューを即座に公開。'
        },
        {
          number: '1クリック',
          title: '在庫切替 & キッチン伝票同期',
          description: '売り切れ商品の即時非表示と、決済完了後のキッチンへの自動伝票送信を両立。'
        },
        {
          number: 'OpenAPI',
          title: 'HMAC Webhook & POS連携',
          description: 'order.createdイベント配信、Bluetooth/LANプリンター対応、OpenAPI準拠REST APIを提供。'
        }
      ],
      screens: [
        { id: 'scotchy-01', title: 'テーマスタジオ & テーブル注文プレビュー', caption: '店舗テーマのライブ切替、スマホQRプレビュー、キッチン伝票のリアルタイム同期', type: 'scotchy', imageUrl: '/scotchy6.webp' },
        { id: 'scotchy-02', title: '顧客QR & バリスタ管理画面', caption: 'カスタム注文・QRIS決済と、1クリック在庫管理・日次売上グラフを左右に配置', type: 'scotchy', imageUrl: '/scotchy2.png' },
        { id: 'scotchy-03', title: 'Webhook & POSシステム連携', caption: 'HMAC署名付きWebhook、Bluetooth/LANレシート印字、OpenAPIドキュメント', type: 'scotchy', imageUrl: '/scotchy3.png' },
        { id: 'scotchy-04', title: '店舗規模に応じた料金プラン', caption: '無料のStarterから複数店舗・スプリット会計対応のScaleプランまで網羅', type: 'scotchy', imageUrl: '/scotchy4.png' },
        { id: 'scotchy-05', title: '導入FAQ & スタジオ開始導線', caption: '独自ドメインやキッチンプリンター設定に関する案内と即時開始CTA', type: 'scotchy', imageUrl: '/scotchy5.webp' }
      ],
      screenImages: ['/scotchy6.webp', '/scotchy2.png', '/scotchy3.png', '/scotchy4.png', '/scotchy5.webp'],
      metrics: [
        { label: '決済手段', value: 'QRIS & 電子マネー' },
        { label: '外部連携', value: 'POS & LAN印刷' },
        { label: '導入時間', value: '5分未満' }
      ],
      imageType: 'scotchy',
      imageUrl: '/scotchy.webp',
      liveUrl: 'https://scotchy.jayss.id',
      accentColor: '#18181b',
      nextProjectId: 'zylo',
      nextProjectTitle: 'zylo | 高性能Webホスティング & クラウドプラットフォーム'
    }
  ]
};

export const PROJECTS_DATA = PROJECTS_BY_LANG.en;

export const getProjectsData = (lang: Language): Project[] => {
  return PROJECTS_BY_LANG[lang] || PROJECTS_BY_LANG.en;
};

export const PRINCIPLES_BY_LANG: Record<Language, string[]> = {
  id: [
    'sedikit bicara, lebih banyak bermakna',
    'kesederhanaan adalah kerja terkeras',
    'setiap detail adalah niat',
    'konsistensi membangun kepercayaan',
    'ketergesaan merusak keindahan'
  ],
  en: [
    'say less, tell more',
    'simplicity is the hardest work',
    'every detail is an intention',
    'consistency builds trust',
    'haste ruins the beautiful'
  ],
  de: [
    'weniger sagen, mehr erzählen',
    'einfachheit ist die härteste arbeit',
    'jedes detail ist eine absicht',
    'konsistenz schafft vertrauen',
    'eile ruiniert das schöne'
  ],
  ja: [
    '多くを語らず、深く伝える',
    'シンプルさは最も困難な仕事である',
    'すべてのディテールに意図を宿す',
    '一貫性が信頼を築く',
    '焦りは美しさを損なう'
  ]
};

export const PRINCIPLES_LIST = PRINCIPLES_BY_LANG.en;

export const getPrinciplesList = (lang: Language): string[] => {
  return PRINCIPLES_BY_LANG[lang] || PRINCIPLES_BY_LANG.en;
};

export const PHILOSOPHY_BY_LANG: Record<Language, PhilosophyItem[]> = {
  id: [
    {
      number: '01',
      title: 'estetika',
      headline: 'keindahan lahir bukan dari menambah, melainkan dari membuang. biarkan hanya yang dibutuhkan yang tersisa.',
      content: 'Kita sering keliru mengira ornamen adalah kualitas. Kejelasan visual sejati muncul ketika setiap komponen yang tidak penting disingkirkan hingga hanya niat utama yang bersinar. Bentuk tidak hanya mengikuti fungsi—ia mengangkat fungsi menjadi pengalaman yang tenang dan tanpa beban.'
    },
    {
      number: '02',
      title: 'entropi',
      headline: 'kekacauan adalah kondisi bawaan. keteraturan membutuhkan disiplin arsitektur yang disengaja.',
      content: 'Perangkat lunak dan sistem desain secara alami mengalami penurunan seiring waktu jika tidak diikat oleh aksioma dasar yang kuat. Dengan menciptakan struktur modular yang selaras secara matematis, kita menjaga kecepatan, konsistensi, dan ketenangan selama bertahun-tahun.'
    },
    {
      number: '03',
      title: 'rasionalitas',
      headline: 'setiap piksel dan baris kode harus membenarkan keberadaannya dengan tujuan.',
      content: 'Intuisi subjektif memicu hipotesis kreatif, namun logika yang ketat membuktikannya. Jika sebuah animasi memperlambat pengguna, buanglah. Jika sebuah elemen visual mengalihkan perhatian dari pesan, lepaskan. Tujuan adalah estetika tertinggi.'
    }
  ],
  en: [
    {
      number: '01',
      title: 'aesthetics',
      headline: 'beauty comes not from adding, but from taking away. let only what is needed remain.',
      content: 'We often conflate ornamentation with quality. True visual clarity emerges when every non-essential component is removed until only the core intention shines. Form should not only follow function—it should elevate function into an effortless, quiet experience.'
    },
    {
      number: '02',
      title: 'entropy',
      headline: 'chaos is the default state. order requires deliberate architectural discipline.',
      content: 'Software and design systems naturally deteriorate over time if not held together by strong foundational axioms. By creating modular, mathematically harmonious structures, we preserve speed, consistency, and sanity for decades.'
    },
    {
      number: '03',
      title: 'rationality',
      headline: 'every pixel and line of code must justify its existence with purpose.',
      content: 'Subjective intuition sparks the creative hypothesis, but rigorous logic proves it. If an animation delays the user, it is discarded. If a visual element distracts from the message, it is stripped. Purpose is the ultimate aesthetic.'
    }
  ],
  de: [
    {
      number: '01',
      title: 'ästhetik',
      headline: 'schönheit entsteht nicht durch hinzufügen, sondern durch weglassen. nur das wesentliche soll bleiben.',
      content: 'Wir verwechseln oft Dekoration mit Qualität. Wahre visuelle Klarheit entsteht, wenn jede unwesentliche Komponente entfernt wird, bis nur die Kernintention strahlt. Form folgt nicht nur der Funktion – sie erhebt die Funktion zu einer mühelosen, ruhigen Erfahrung.'
    },
    {
      number: '02',
      title: 'entropie',
      headline: 'chaos ist der standardzustand. ordnung erfordert bewusste architektonische disziplin.',
      content: 'Software und Designsysteme verfallen mit der Zeit, wenn sie nicht durch starke Fundamente zusammengehalten werden. Durch modulare, mathematisch harmonische Strukturen bewahren wir Geschwindigkeit, Konsistenz und Struktur.'
    },
    {
      number: '03',
      title: 'rationalität',
      headline: 'jeder pixel und jede zeile code muss seine existenz durch einen zweck rechtfertigen.',
      content: 'Subjektive Intuition entfacht die kreative Hypothese, doch strenge Logik beweist sie. Wenn eine Animation den Nutzer bremst, wird sie verworfen. Wenn ein Element ablenkt, wird es entfernt. Zweck ist die ultimative Ästhetik.'
    }
  ],
  ja: [
    {
      number: '01',
      title: '美意識',
      headline: '美しさは付け足すことではなく、削ぎ落とすことから生まれます。必要なものだけを残します。',
      content: '私たちはしばしば装飾を品質と混同します。真の視覚的明快さは、本質的な意図だけが輝くまで不要な要素を削ぎ落とした時に現れます。形態は機能に従うだけでなく、機能を静かで心地よい体験へと高めます。'
    },
    {
      number: '02',
      title: 'エントロピー',
      headline: '混沌こそが初期状態です。秩序には綿密な設計規律が求められます。',
      content: '強固な基盤がなければ、ソフトウェアやデザインシステムは時間の経過とともに劣化します。モジュール化され調和の取れた構造を築くことで、長期にわたる速度と一貫性を担保します。'
    },
    {
      number: '03',
      title: '合理性',
      headline: 'すべてのピクセルとコードの一行一行が、明確な目的を持って存在しなければなりません。',
      content: '直感はクリエイティブな仮説を生み出しますが、それを証明するのは論理です。体験を遅らせるアニメーションは排除され、メッセージを濁す装飾は削ぎ落とされます。目的こそが至高の美学です。'
    }
  ]
};

export const PHILOSOPHY_DATA = PHILOSOPHY_BY_LANG.en;

export const getPhilosophyData = (lang: Language): PhilosophyItem[] => {
  return PHILOSOPHY_BY_LANG[lang] || PHILOSOPHY_BY_LANG.en;
};

export const SERVICES_BY_LANG: Record<Language, ServiceItem[]> = {
  id: [
    {
      number: '01',
      title: 'desain produk & ui/ux',
      category: 'Desain & Strategi',
      description: 'Menerjemahkan alur kerja rumit menjadi antarmuka yang intuitif dan berpusat pada manusia dengan hierarki tipografi teliti, ritme spasial, dan tata letak responsif.',
      deliverables: ['Wireframing & Alur Pengguna', 'Design System Figma', 'Prototipe Interaktif', 'Audit Desain']
    },
    {
      number: '02',
      title: 'rekayasa frontend',
      category: 'Rekayasa',
      description: 'Membangun aplikasi sisi klien yang tangguh dan secepat kilat dengan React, TypeScript, dan perkakas modern. Arsitektur bersih yang dirancang untuk umur panjang.',
      deliverables: ['Arsitektur React & Next.js', 'Basis Kode TypeScript', 'Tailwind & Motion UI', 'Optimalisasi Kinerja']
    },
    {
      number: '03',
      title: 'design system & tokenisasi',
      category: 'Sistem & Skalabilitas',
      description: 'Merancang pustaka komponen modular dan mudah diakses yang menjembatani desain dan teknik, memungkinkan tim membangun lebih cepat dengan konsistensi matematis.',
      deliverables: ['Pustaka Komponen Atomik', 'Token Desain & Tema', 'Aksesibilitas (WCAG)', 'Dokumentasi Interaktif']
    },
    {
      number: '04',
      title: 'identitas merek digital & mikro-interaksi',
      category: 'Gerak & Identitas',
      description: 'Memberikan kepribadian unik pada produk melalui tipografi khusus, mikro-animasi ekspresif, umpan balik taktil, dan desain interaksi khas.',
      deliverables: ['Panduan Identitas Visual', 'Ikonografi Kustom', 'Mikro-animasi Halus', 'Penyempurnaan Interaktif']
    }
  ],
  en: [
    {
      number: '01',
      title: 'product & ui/ux design',
      category: 'Design & Strategy',
      description: 'Translating complex workflows into intuitive, human-centered interfaces with meticulous typographic hierarchy, spatial rhythm, and responsive layouts.',
      deliverables: ['Wireframing & User Flows', 'Figma Design Systems', 'Interactive Prototyping', 'Design Audits']
    },
    {
      number: '02',
      title: 'frontend engineering',
      category: 'Engineering',
      description: 'Building robust, blazingly fast client-side applications with React, TypeScript, and modern tooling. Clean, maintainable architecture engineered for longevity.',
      deliverables: ['React & Next.js Architecture', 'TypeScript Codebases', 'Tailwind & Motion UI', 'Performance Optimization']
    },
    {
      number: '03',
      title: 'design systems & tokenization',
      category: 'Systems & Scalability',
      description: 'Crafting modular, accessible component libraries that bridge design and engineering, allowing teams to build faster with mathematical consistency.',
      deliverables: ['Atomic Component Libraries', 'Design Tokens & Theming', 'Accessibility (WCAG)', 'Interactive Documentation']
    },
    {
      number: '04',
      title: 'digital brand identity & micro-interactions',
      category: 'Motion & Identity',
      description: 'Giving products an unmistakable personality through bespoke typography, expressive micro-animations, tactile feedback, and signature interaction design.',
      deliverables: ['Visual Identity Guidelines', 'Bespoke Iconography', 'Fluid Micro-animations', 'Interactive Polish']
    }
  ],
  de: [
    {
      number: '01',
      title: 'produkt- & ui/ux-design',
      category: 'Design & Strategie',
      description: 'Übersetzung komplexer Arbeitsabläufe in intuitive, benutzerzentrierte Interfaces mit präziser typografischer Hierarchie und responsiven Layouts.',
      deliverables: ['Wireframing & User Flows', 'Figma Design-Systeme', 'Interaktives Prototyping', 'Design-Audits']
    },
    {
      number: '02',
      title: 'frontend-engineering',
      category: 'Entwicklung',
      description: 'Entwicklung robuster, blitzschneller Client-Anwendungen mit React, TypeScript und modernen Tools. Saubere Architektur für Langlebigkeit.',
      deliverables: ['React & Next.js Architektur', 'TypeScript Codebases', 'Tailwind & Motion UI', 'Performance-Optimierung']
    },
    {
      number: '03',
      title: 'design-systeme & tokenisierung',
      category: 'Systeme & Skalierbarkeit',
      description: 'Modulare, barrierefreie Komponentenbibliotheken, die Design und Engineering mit mathematischer Konsistenz verbinden.',
      deliverables: ['Atomare Komponenten-Bibliotheken', 'Design-Tokens & Theming', 'Barrierefreiheit (WCAG)', 'Interaktive Dokumentation']
    },
    {
      number: '04',
      title: 'digitale markenidentität & mikro-interaktionen',
      category: 'Motion & Identität',
      description: 'Unverwechselbare Produktpersönlichkeit durch individuelle Typografie, ausdrucksstarke Mikro-Animationen und haptisches Feedback.',
      deliverables: ['Visuelle Identitätsrichtlinien', 'Individuelle Ikonografie', 'Flüssige Mikro-Animationen', 'Interaktiver Feinschliff']
    }
  ],
  ja: [
    {
      number: '01',
      title: 'プロダクト & UI/UX デザイン',
      category: 'デザイン & 戦略',
      description: '緻密なタイポグラフィとレスポンシブなレイアウトにより、複雑なワークフローを直感的で人間中心のUIへと翻訳します。',
      deliverables: ['ワイヤーフレーム & ユーザーフロー', 'Figmaデザインシステム', 'インタラクティブプロトタイプ', 'デザイン監査']
    },
    {
      number: '02',
      title: 'フロントエンドエンジニアリング',
      category: 'エンジニアリング',
      description: 'React、TypeScript、モダンツールを駆使し、堅牢で高速なクライアントアプリケーションを構築します。',
      deliverables: ['React & Next.js アーキテクチャ', 'TypeScriptコードベース', 'Tailwind & Motion UI', 'パフォーマンス最適化']
    },
    {
      number: '03',
      title: 'デザインシステム & トークン設計',
      category: 'システム & 拡張性',
      description: 'デザインとエンジニアリングを架橋するモジュール式コンポーネントライブラリを構築します。',
      deliverables: ['Atomicデザインライブラリ', 'デザイントークン & テーマ設定', 'アクセシビリティ (WCAG)', '対話型ドキュメント']
    },
    {
      number: '04',
      title: 'デジタルブランド & マイクロインタラクション',
      category: 'モーション & アイデンティティ',
      description: '独自のタイポグラフィ、繊細なアニメーション、心地よい触覚フィードバックでプロダクトの魅力を引き出します。',
      deliverables: ['ビジュアルアイデンティティ', 'カスタムアイコン制作', '流麗なマイクロアニメーション', 'インタラクションの磨き込み']
    }
  ]
};

export const SERVICES_DATA = SERVICES_BY_LANG.en;

export const getServicesData = (lang: Language): ServiceItem[] => {
  return SERVICES_BY_LANG[lang] || SERVICES_BY_LANG.en;
};

export const STATS_BY_LANG: Record<Language, StatItem[]> = {
  id: [
    {
      number: '05',
      suffix: '+',
      label: 'tahun berkarya',
      sublabel: 'mendesain & mengkodekan antarmuka digital yang tangguh'
    },
    {
      number: '30',
      suffix: '+',
      label: 'rilis terkirim',
      sublabel: 'dari portal publik hingga platform industri iot'
    },
    {
      number: '100',
      suffix: 'k+',
      label: 'pengguna aktif',
      sublabel: 'berinteraksi dengan perangkat lunak setiap hari'
    },
    {
      number: '99',
      suffix: '.9%',
      label: 'skor kinerja',
      sublabel: 'ringan, aksesibel & bebas dari kode berlebih'
    }
  ],
  en: [
    {
      number: '05',
      suffix: '+',
      label: 'years of craft',
      sublabel: 'designing & coding resilient digital interfaces'
    },
    {
      number: '30',
      suffix: '+',
      label: 'shipped releases',
      sublabel: 'from municipal portals to iot industrial platforms'
    },
    {
      number: '100',
      suffix: 'k+',
      label: 'active citizens & users',
      sublabel: 'interfacing with delivered software daily'
    },
    {
      number: '99',
      suffix: '.9%',
      label: 'performance score',
      sublabel: 'lightweight, accessible & zero bloat engineering'
    }
  ],
  de: [
    {
      number: '05',
      suffix: '+',
      label: 'jahre erfahrung',
      sublabel: 'gestaltung & entwicklung robuster digitaler interfaces'
    },
    {
      number: '30',
      suffix: '+',
      label: 'veröffentlichte projekte',
      sublabel: 'von stadtportalen bis zu iot-industrieplattformen'
    },
    {
      number: '100',
      suffix: 'k+',
      label: 'aktive nutzer',
      sublabel: 'die täglich mit den lösungen interagieren'
    },
    {
      number: '99',
      suffix: '.9%',
      label: 'performance-score',
      sublabel: 'schlank, barrierefrei und kompromisslos optimiert'
    }
  ],
  ja: [
    {
      number: '05',
      suffix: '+',
      label: '年の制作実績',
      sublabel: '堅牢で美しいデジタルインターフェースの設計と実装'
    },
    {
      number: '30',
      suffix: '+',
      label: 'リリース実績',
      sublabel: '公共ポータルからIoT産業プラットフォームまで'
    },
    {
      number: '100',
      suffix: 'k+',
      label: 'アクティブユーザー',
      sublabel: '日々開発したプロダクトを利用するユーザー数'
    },
    {
      number: '99',
      suffix: '.9%',
      label: 'パフォーマンススコア',
      sublabel: '軽量・アクセシブル・無駄のないエンジニアリング'
    }
  ]
};

export const STATS_DATA = STATS_BY_LANG.en;

export const getStatsData = (lang: Language): StatItem[] => {
  return STATS_BY_LANG[lang] || STATS_BY_LANG.en;
};

export const FAQ_BY_LANG: Record<Language, FAQItem[]> = {
  id: [
    {
      number: '01',
      question: 'bagaimana alur kerja umum anda dari konsep hingga kode?',
      answer: 'Saya memulai dengan analisis mendalam untuk membedah kebutuhan inti dan batasan produk. Dari situ, saya membuat prototipe komponen berpresisi tinggi di Figma, menyempurnakan gerak/tipografi, lalu menerjemahkannya ke dalam kode TypeScript/React siap produksi dengan konsistensi tata letak matematis.',
      tags: ['alur-kerja', 'proses', 'rekayasa']
    },
    {
      number: '02',
      question: 'bagaimana kita berkolaborasi dan berkomunikasi selama proyek?',
      answer: 'Transparansi dan kejelasan asinkron adalah hal mendasar. Kita berkomunikasi via Slack/Discord, membagikan prototipe Figma interaktif untuk umpan balik awal, dan menyediakan link staging pratinjau berkelanjutan di setiap pencapaian agar Anda dapat menguji kemajuan nyata secara langsung.',
      tags: ['komunikasi', 'jarak-jauh', 'staging']
    },
    {
      number: '03',
      question: 'apakah anda bisa mengerjakan hanya lingkup desain atau hanya teknik?',
      answer: 'Ya. Meskipun kekuatan utama saya adalah menggabungkan kedua bidang sebagai Desainer Rekayasa hibrida, saya rutin menerima kontrak desain sistem UI/UX independen atau bertindak sebagai insinyur frontend senior untuk tim yang membutuhkan eksekusi berkualitas tinggi.',
      tags: ['lingkup', 'fleksibilitas', 'hibrida']
    },
    {
      number: '04',
      question: 'berapa lama estimasi waktu pengerjaan untuk sebuah proyek?',
      answer: 'Sprint desain produk komprehensif atau MVP frontend biasanya memakan waktu 3 hingga 6 minggu tergantung kompleksitas. Untuk design system enterprise atau platform full-stack, durasi umumnya 2 hingga 3 bulan dengan target dua mingguan yang terstruktur.',
      tags: ['jadwal', 'pengiriman', 'sprint']
    },
    {
      number: '05',
      question: 'apakah anda menyediakan dukungan pasca peluncuran dan dokumentasi?',
      answer: 'Setiap proyek diselesaikan dengan dokumentasi arsitektur lengkap, panduan token desain, riwayat commit yang bersih, dan masa garansi paska peluncuran untuk menjamin serah terima tim yang mulus dan tanpa kendala.',
      tags: ['dokumentasi', 'dukungan', 'garansi']
    }
  ],
  en: [
    {
      number: '01',
      question: 'what is your typical workflow from concept to code?',
      answer: 'I start with rigorous discovery to dissect the core product requirements and constraints. From there, I prototype directly in high-fidelity Figma components, refine motion/typography, and translate designs into production-ready TypeScript/React code with mathematical layout consistency.',
      tags: ['workflow', 'process', 'engineering']
    },
    {
      number: '02',
      question: 'how do we collaborate and communicate during a project?',
      answer: 'Transparency and asynchronous clarity are foundational. We sync via Slack/Discord, share interactive Figma prototypes for early feedback, and deploy continuous preview staging links with every codebase milestone so you can test real-time progress.',
      tags: ['communication', 'remote', 'staging']
    },
    {
      number: '03',
      question: 'can you work on design-only or engineering-only scopes?',
      answer: 'Yes. While my core strength lies in bridging both worlds as a hybrid Design Engineer, I regularly take on standalone UI/UX system design contracts or step in as a senior frontend engineer for existing teams needing high-touch execution.',
      tags: ['scope', 'hybrid', 'flexibility']
    },
    {
      number: '04',
      question: 'what is your typical turnaround timeline for a project?',
      answer: 'A comprehensive product design sprint or MVP frontend usually spans 3 to 6 weeks depending on domain complexity. For enterprise design systems or full-stack platforms, engagements typically run 2 to 3 months with structured bi-weekly milestones.',
      tags: ['timeline', 'delivery', 'sprints']
    },
    {
      number: '05',
      question: 'do you provide post-launch support and handoff documentation?',
      answer: 'Every project concludes with comprehensive architectural documentation, design token guidelines, clean commit history, and a dedicated post-launch warranty period to guarantee seamless team handoff and zero downtime.',
      tags: ['handoff', 'docs', 'support']
    }
  ],
  de: [
    {
      number: '01',
      question: 'wie sieht ihr typischer workflow von der idee zum code aus?',
      answer: 'Ich beginne mit einer gründlichen Analyse der Kernanforderungen. Anschließend erstelle ich High-Fidelity-Prototypen in Figma, verfeinere Typografie und Animationen und übersetze diese in produktionsreifen TypeScript/React-Code mit mathematischer Präzision.',
      tags: ['workflow', 'prozess', 'entwicklung']
    },
    {
      number: '02',
      question: 'wie arbeiten und kommunizieren wir während des projekts?',
      answer: 'Transparenz und asynchrone Klarheit stehen an erster Stelle. Wir nutzen Slack/Discord, teilen Figma-Prototypen und stellen kontinuierliche Staging-Links bereit, damit Sie den Fortschritt jederzeit live testen können.',
      tags: ['kommunikation', 'remote', 'staging']
    },
    {
      number: '03',
      question: 'übernehmen sie auch reine design- oder entwicklungsaufträge?',
      answer: 'Ja. Obwohl meine größte Stärke als Design-Engineer in der Schnittstelle beider Welten liegt, übernehme ich regelmäßig eigenständige UI/UX-Aufträge oder unterstütze Teams als Senior Frontend Engineer.',
      tags: ['flexibilität', 'design', 'frontend']
    },
    {
      number: '04',
      question: 'wie lange dauert ein typisches projekt?',
      answer: 'Ein umfassender Produkt-Design-Sprint oder ein Frontend-MVP dauert meist 3 bis 6 Wochen. Bei größeren Unternehmenssystemen liegt der Zeitrahmen typischerweise bei 2 bis 3 Monaten mit zweiwöchigen Meilensteinen.',
      tags: ['zeitplan', 'meilensteine', 'sprints']
    },
    {
      number: '05',
      question: 'bieten sie support nach dem launch und dokumentation?',
      answer: 'Jedes Projekt schließt mit einer detaillierten Dokumentation, Design-Token-Richtlinien, sauberer Git-Historie und einer Post-Launch-Garantiephase ab.',
      tags: ['dokumentation', 'support', 'übergabe']
    }
  ],
  ja: [
    {
      number: '01',
      question: 'コンセプトからコードへの開発プロセスはどのようになっていますか？',
      answer: '本質的な要件と制約を洗い出すリサーチから始めます。Figmaで高精度なプロトタイプを作成し、タイポグラフィやモーションを調整した後、ピクセル単位で正確なTypeScript/Reactコードへと実装します。',
      tags: ['ワークフロー', 'プロセス', '開発']
    },
    {
      number: '02',
      question: 'プロジェクト期間中のコミュニケーション体制はどうなりますか？',
      answer: '透明性と非同期での明快な共有を重視しています。SlackやDiscordでの連絡、Figmaでのレビュー、定期的なステージング環境へのデプロイにより、常にリアルタイムで進捗をご確認いただけます。',
      tags: ['コミュニケーション', 'リモート', 'ステージング']
    },
    {
      number: '03',
      question: 'デザインのみ、またはフロントエンド開発のみの依頼は可能ですか？',
      answer: 'はい、可能です。デザインエンジニアとして両領域を繋ぐことを得意としていますが、UI/UXデザイン単体のご依頼や、シニアフロントエンドエンジニアとしての開発支援も柔軟に承っております。',
      tags: ['柔軟性', 'デザイン', 'エンジニアリング']
    },
    {
      number: '04',
      question: '標準的な制作期間はどのくらいですか？',
      answer: 'プロダクトデザインやMVPフロントエンド開発は通常3〜6週間程度です。大規模なデザインシステムやフルスタック基盤の構築は、2週間ごとのマイルストーンを設定し2〜3ヶ月程度で進行します。',
      tags: ['スケジュール', 'マイルストーン', '納期']
    },
    {
      number: '05',
      question: '納品後のサポートやドキュメント作成は含まれますか？',
      answer: '全プロジェクトにおいて、詳細な設計ドキュメント、デザイントークン仕様、クリーンなコミット履歴、および円滑な引き継ぎのためのローンチ後サポート期間を提供しています。',
      tags: ['ドキュメント', 'サポート', '納品']
    }
  ]
};

export const FAQ_DATA = FAQ_BY_LANG.en;

export const getFaqData = (lang: Language): FAQItem[] => {
  return FAQ_BY_LANG[lang] || FAQ_BY_LANG.en;
};

export const TRANSLATIONS = {
  id: {
    getInTouch: 'hubungi saya',
    menu: 'menu',
    close: 'tutup',
    lendAnEar: 'dengarkan suasana',
    playingAmbient: 'suara ambient aktif',
    heyIm: 'halo, saya',
    nameBracket: '[steward jason liuwindra]',
    introRole: 'saya mendesain, dan saya menulis kode. yang saya pedulikan adalah membuat yang rumit menjadi sederhana — dan yang sederhana menjadi bermakna.',
    quoteCenter:
      'saya tidak terburu-buru. saya membiarkan setiap garis dan setiap ruang kosong seolah akan bertahan bertahun-tahun.',
    quoteSub: 'terkadang saya menunggu sampai momennya telah berlalu.',
    myStory: 'cerita saya',
    storyScrollHint: 'scroll perlahan untuk membaca keseluruhan cerita ↓',
    storyScrollContinue: 'lanjut scroll ke karya pilihan ↓',
    principlesLabel: '[prinsip]',
    thoughtLabel: '[pemikiran]',
    thoughtIntro: 'sebuah antarmuka lahir bukan dari piksel, tetapi dari keputusan. saya melepaskan yang tidak perlu dan hanya menyisakan makna.',
    readHowIThink: 'baca cara saya berpikir',
    servicesLabel: '[layanan]',
    servicesIntro: 'dari desain antarmuka konseptual hingga rekayasa frontend berkinerja tinggi, saya membantu mengubah ide kompleks menjadi produk digital yang matang dan bermakna.',
    discussProject: 'diskusikan proyek',
    videoStoriesLabel: '[jenis kegiatan & video]',
    videoStoriesTitle: 'apa yang kami lakukan',
    videoStoriesIntro: 'kami bangga dengan kemampuan kami menciptakan produk digital dan video cerita yang tidak hanya memenuhi tetapi melampaui ekspektasi.',
    statsLabel: '[dampak & angka]',
    statsIntro: 'metrik dan pencapaian terukur selama bertahun-tahun merancang dan membangun arsitektur digital.',
    faqLabel: '[tanya jawab / faq]',
    faqIntro: 'jawaban lugas seputar proses kerja sama, alur pengembangan, dan standar kualitas.',
    buildTag: '[belum selesai]',
    buildBrand: 'jason',
    buildFullName: 'steward jason liuwindra',
    buildHeading: 'apa yang anda lihat sejauh ini adalah versi yang saya pilih.',
    buildSub: 'sisanya belum dirancang.',
    contactLabel: '[kontak]',
    linksLabel: '[tautan]',
    connectLabel: '[terhubung]',
    home: 'beranda',
    aboutme: 'tentang saya',
    manifest: 'manifesto',
    projects: 'proyek',
    services: 'layanan',
    faq: 'faq',
    instagram: 'instagram',
    github: 'github',
    designedBy: `designed by jason © ${new Date().getFullYear()}`,
    works: 'karya',
    all: 'semua',
    filterWeb: 'website hosting & cloud',
    filterFintech: 'verifikasi instansi & pinjol',
    filterInvitation: 'pembuat undangan digital',
    filterTranslator: 'realtime translator & glosarium',
    filterRecruitment: 'buat proyek & rekrut tim',
    filterMenu: 'menu digital kafe & resto',
    noProjects: 'tidak ada proyek yang cocok dengan filter ini',
    contactHeadline: 'silakan hubungi saya untuk menjadwalkan pertemuan daring atau mengajukan pertanyaan apapun.',
    contactSub: 'senang berbicara tentang ide baru, pengembangan produk, atau arsitektur sistem antarmuka pengguna.',
    letsTalk: "[mari bicara]",
    nameSurname: 'nama lengkap',
    company: 'perusahaan / instansi',
    email: 'email',
    phone: 'nomor telepon (opsional)',
    subject: 'subjek pesan',
    message: 'pesan anda',
    sendMessage: 'kirim pesan',
    messageSent: 'pesan anda berhasil terkirim!',
    messageSentDesc: 'saya akan segera menghubungi anda kembali. terima kasih atas waktunya.',
    sendAnother: 'kirim pesan baru',
    allRights: 'hak cipta dilindungi undang-undang',
    notFoundTitle: 'i’m not here.',
    notFoundDesc: 'halaman ini tidak ada. mungkin memang tidak pernah ada.',
    backHome: 'kembali ke beranda',
    backToStart: 'kembali ke awal',
    backToWorks: '• kembali ke karya',
    clickToZoom: 'klik untuk memperbesar',
    nextWork: 'karya selanjutnya •',
    marqueeWord: 'obsesi • kesempurnaan • obsesi • kesempurnaan • obsesi • kesempurnaan • obsesi • kesempurnaan • '
  },
  en: {
    getInTouch: 'get in touch',
    menu: 'menu',
    close: 'close',
    lendAnEar: 'lend an ear',
    playingAmbient: 'ambient sound playing',
    heyIm: "hey, i'm",
    nameBracket: '[steward jason liuwindra]',
    introRole: 'i design, and i write code. what i care about is making the complex simple — and the simple meaningful.',
    quoteCenter:
      "i don't rush. i leave every line and every empty space as if it will stay for years.",
    quoteSub: 'sometimes i wait until the moment has already passed.',
    myStory: 'my story',
    storyScrollHint: 'scroll slowly to read the full story ↓',
    storyScrollContinue: 'continue scrolling to selected works ↓',
    principlesLabel: '[principles]',
    thoughtLabel: '[thought]',
    thoughtIntro: 'an interface is born not from pixels, but from decisions. i let go of the needless and leave only meaning behind.',
    readHowIThink: 'read how i think',
    servicesLabel: '[services]',
    servicesIntro: 'from conceptual interface design to high-performance frontend engineering, i help turn ambiguous ideas into polished digital products with purpose.',
    discussProject: 'discuss a project',
    statsLabel: '[impact & metrics]',
    statsIntro: 'measurable milestones across years of bridging design and software architecture.',
    faqLabel: '[faq / inquiries]',
    faqIntro: 'honest answers to frequent questions regarding collaboration, tooling, and execution.',
    buildTag: '[not the end]',
    buildBrand: 'jason',
    buildFullName: 'steward jason liuwindra',
    buildHeading: 'what you have seen so far was the version i chose.',
    buildSub: 'the rest has not been designed yet.',
    contactLabel: '[contact]',
    linksLabel: '[links]',
    connectLabel: '[connect]',
    home: 'home',
    aboutme: 'about me',
    manifest: 'manifest',
    projects: 'projects',
    services: 'services',
    faq: 'faq',
    instagram: 'instagram',
    github: 'github',
    designedBy: `designed by jason © ${new Date().getFullYear()}`,
    works: 'works',
    all: 'all',
    filterWeb: 'web hosting & cloud',
    filterFintech: 'fintech & loan verification',
    filterInvitation: 'digital invitation builder',
    filterTranslator: 'realtime translator & glossary',
    filterRecruitment: 'project & talent recruitment',
    filterMenu: 'digital cafe & resto menu',
    noProjects: 'no projects match this filter',
    contactHeadline: 'please contact me to set up an online meeting or ask any questions you have.',
    contactSub: 'happy to discuss new ideas, product engineering, or interface design systems.',
    letsTalk: "[let's talk]",
    nameSurname: 'name, surname',
    company: 'company',
    email: 'email',
    phone: 'phone (optional)',
    subject: 'subject',
    message: 'message',
    sendMessage: 'send message',
    messageSent: 'message sent successfully!',
    messageSentDesc: 'i will get back to you as soon as possible. thank you for reaching out.',
    sendAnother: 'send another message',
    allRights: 'all rights reserved',
    notFoundTitle: 'i’m not here.',
    notFoundDesc: "this page doesn't exist. maybe it never did.",
    backHome: 'back to home',
    backToStart: 'back to start',
    backToWorks: '• back to works',
    clickToZoom: 'click to zoom screen',
    nextWork: 'next work •',
    marqueeWord: 'obsession • perfection • obsession • perfection • obsession • perfection • obsession • perfection • '
  },
  de: {
    getInTouch: 'kontakt aufnehmen',
    menu: 'menü',
    close: 'schließen',
    lendAnEar: 'hintergrundsound',
    playingAmbient: 'ambient-sound aktiv',
    heyIm: 'hallo, ich bin',
    nameBracket: '[steward jason liuwindra]',
    introRole: 'ich gestalte und schreibe code. mir geht es darum, komplexes einfach zu machen – und einfaches bedeutungsvoll.',
    quoteCenter:
      'ich eile nicht. ich lasse jede linie und jeden leeren raum so, als würde er jahrelang bleiben.',
    quoteSub: 'manchmal warte ich, bis der moment bereits vergangen ist.',
    myStory: 'meine geschichte',
    storyScrollHint: 'langsam scrollen, um die ganze geschichte zu lesen ↓',
    storyScrollContinue: 'weiter scrollen zu ausgewählten werken ↓',
    principlesLabel: '[prinzipien]',
    thoughtLabel: '[gedanken]',
    thoughtIntro: 'ein interface entsteht nicht aus pixelraster, sondern aus entscheidungen. ich reduziere das unnötige und lasse nur das wesentliche.',
    readHowIThink: 'meine denkweise lesen',
    servicesLabel: '[leistungen]',
    servicesIntro: 'von konzeptionellem interface-design bis hin zu hochperformantem frontend-engineering – ich verwandle vage ideen in ausgereifte digitale produkte.',
    discussProject: 'projekt besprechen',
    statsLabel: '[wirkung & kennzahlen]',
    statsIntro: 'messbare meilensteine aus jahren der verbindung von design und software-architektur.',
    faqLabel: '[faq / fragen]',
    faqIntro: 'ehrliche antworten zu zusammenarbeit, werkzeugen und umsetzung.',
    buildTag: '[nicht das ende]',
    buildBrand: 'jason',
    buildFullName: 'steward jason liuwindra',
    buildHeading: 'was sie bisher gesehen haben, war die version, die ich gewählt habe.',
    buildSub: 'der rest wurde noch nicht entworfen.',
    contactLabel: '[kontakt]',
    linksLabel: '[links]',
    connectLabel: '[verbinden]',
    home: 'startseite',
    aboutme: 'über mich',
    manifest: 'manifest',
    projects: 'projekte',
    services: 'leistungen',
    faq: 'faq',
    instagram: 'instagram',
    github: 'github',
    designedBy: `designed by jason © ${new Date().getFullYear()}`,
    works: 'arbeiten',
    all: 'alle',
    filterWeb: 'web-hosting & cloud',
    filterFintech: 'fintech & kreditverifizierung',
    filterInvitation: 'digitale einladungen',
    filterTranslator: 'echtzeit-übersetzer & glossar',
    filterRecruitment: 'projekt & talentrekrutierung',
    filterMenu: 'digitale speisekarte',
    noProjects: 'keine projekte entsprechen diesem filter',
    contactHeadline: 'kontaktieren sie mich gerne, um ein online-meeting zu vereinbaren oder fragen zu stellen.',
    contactSub: 'ich freue mich auf den austausch über neue ideen, produktentwicklung oder designsysteme.',
    letsTalk: '[lassen sie uns sprechen]',
    nameSurname: 'name, vorname',
    company: 'unternehmen',
    email: 'e-mail',
    phone: 'telefon (optional)',
    subject: 'betreff',
    message: 'nachricht',
    sendMessage: 'nachricht senden',
    messageSent: 'nachricht erfolgreich gesendet!',
    messageSentDesc: 'ich werde mich so schnell wie möglich bei ihnen melden. vielen dank!',
    sendAnother: 'weitere nachricht senden',
    allRights: 'alle rechte vorbehalten',
    notFoundTitle: 'i’m not here.',
    notFoundDesc: 'diese seite existiert nicht. vielleicht hat sie nie existiert.',
    backHome: 'zurück zur startseite',
    backToStart: 'zurück zum anfang',
    backToWorks: '• zurück zu den werken',
    clickToZoom: 'klicken zum vergrößern',
    nextWork: 'nächstes werk •',
    marqueeWord: 'besessenheit • perfektion • besessenheit • perfektion • besessenheit • perfektion • besessenheit • perfektion • '
  },
  ja: {
    getInTouch: 'お問い合わせ',
    menu: 'メニュー',
    close: '閉じる',
    lendAnEar: '環境音を聴く',
    playingAmbient: '環境音を再生中',
    heyIm: 'こんにちは、',
    nameBracket: '[steward jason liuwindra]',
    introRole: '私はデザインし、コードを書きます。複雑なものをシンプルにし、シンプルなものに意味を持たせることを大切にしています。',
    quoteCenter:
      '私は急ぎません。すべての線とすべての余白を、何年も残るかのように置いておきます。',
    quoteSub: '時には、その瞬間がすでに過ぎ去るまで待つこともあります。',
    myStory: '自己紹介',
    storyScrollHint: 'ゆっくりスクロールして全文を読む ↓',
    storyScrollContinue: 'このままスクロールして実績を見る ↓',
    principlesLabel: '[原則]',
    thoughtLabel: '[思考]',
    thoughtIntro: 'インターフェースはピクセルからではなく、決断から生まれます。不要なものを削ぎ落とし、本質的な意味だけを残します。',
    readHowIThink: '思考のプロセスを読む',
    servicesLabel: '[サービス]',
    servicesIntro: '概念的なUI/UX設計から高性能なフロントエンド開発まで、曖昧なアイデアを目的を持ったデジタルプロダクトへ昇華させます。',
    discussProject: 'プロジェクトを相談する',
    statsLabel: '[実績と指標]',
    statsIntro: 'デザインとソフトウェア設計の架け橋として積み重ねてきた確かなマイルストーン。',
    faqLabel: '[よくある質問]',
    faqIntro: 'コラボレーション体制、使用ツール、納期に関する実践的な回答。',
    buildTag: '[終わりではない]',
    buildBrand: 'jason',
    buildFullName: 'steward jason liuwindra',
    buildHeading: 'これまでに目にしたものは、私が選んだバージョンです。',
    buildSub: '残りはまだデザインされていません。',
    contactLabel: '[連絡先]',
    linksLabel: '[リンク]',
    connectLabel: '[ソーシャル]',
    home: 'ホーム',
    aboutme: 'プロフィール',
    manifest: 'マニフェスト',
    projects: 'プロジェクト',
    services: 'サービス',
    faq: 'よくある質問',
    instagram: 'instagram',
    github: 'github',
    designedBy: `designed by jason © ${new Date().getFullYear()}`,
    works: '実績',
    all: 'すべて',
    filterWeb: 'Webホスティング & クラウド',
    filterFintech: '金融・融資検証',
    filterInvitation: 'デジタル招待状',
    filterTranslator: 'リアルタイム翻訳 & 用語集',
    filterRecruitment: 'プロジェクト & 人材採用',
    filterMenu: 'デジタルメニュー基盤',
    noProjects: '条件に一致するプロジェクトがありません',
    contactHeadline: 'オンラインミーティングのご相談やご質問など、どうぞお気軽にお問い合わせください。',
    contactSub: '新規プロダクト開発、UI/UX設計、デザインシステム構築など、あらゆるご相談を歓迎します。',
    letsTalk: '[ご相談・お問い合わせ]',
    nameSurname: 'お名前',
    company: '会社名・組織名',
    email: 'メールアドレス',
    phone: 'お電話番号（任意）',
    subject: '件名',
    message: 'お問い合わせ内容',
    sendMessage: 'メッセージを送信',
    messageSent: 'メッセージが正常に送信されました！',
    messageSentDesc: '確認次第、折り返しご連絡いたします。お問い合わせありがとうございます。',
    sendAnother: '別のメッセージを送信する',
    allRights: 'all rights reserved',
    notFoundTitle: 'i’m not here.',
    notFoundDesc: 'お探しのページは見つかりませんでした。',
    backHome: 'ホームに戻る',
    backToStart: '最初に戻る',
    backToWorks: '• 実績一覧へ戻る',
    clickToZoom: 'クリックして拡大',
    nextWork: '次の実績 •',
    marqueeWord: '執着 • 完璧 • 執着 • 完璧 • 執着 • 完璧 • 執着 • 完璧 • '
  }
};
