<script>
  import { onMount } from 'svelte';
  // import relatif: tidak bergantung pada alias $lib / #lib
  // (kalau yang kamu pakai supabaseClient.js, ganti jadi '../lib/supabaseClient.js')
  import { supabase } from '../lib/supabase.js';

  // GANTI dengan nomor WhatsApp toko (awali 62, tanpa +, spasi, atau 0)
  const NOMOR_WA = '6285271106448';
  const IG = 'https://instagram.com/dekorasihafiz';
  const FB = 'https://facebook.com/anis.khoerunisa.16';

  // SQL database ada di file supabase.sql

  const KATEGORI = ['Ulang Tahun', 'Perpisahan', 'Aqiqah', 'Wisuda', 'Pengajian', 'Panggung', 'Bakket'];
  const PENANDA = '/storage/v1/object/public/produk-images/';
  const kosong = () => ({ nama: '', harga: '', rating: 0, kategori: 'Ulang Tahun', deskripsi: '' });
  const orderKosong = () => ({ nama: '', tanggal: '', alamat: '', catatan: '' });
  const bookingKosong = () => ({ nama: '', tanggal_acara: '', produk_nama: '', harga: '', alamat: '' });

  const kode = (p) => '#' + String(p.nomor).padStart(3, '0');
  const PUTUS = 'Tidak bisa terhubung ke server. Cek internet, matikan VPN/AdBlock, lalu coba lagi.';
  const jelas = (e) => (/failed to fetch|network/i.test(e?.message) ? PUTUS : e?.message);
  const rupiah = (n) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0);
  const linkWA = (teks) => `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(teks)}`;

  let produk = $state([]);
  let memuat = $state(true);
  let cari = $state('');
  let aktif = $state('Semua');
  let tab = $state('Dekorasi');
  let slide = $state(0);
  let sambutan = $state(true);
  let dipilih = $state(null);
  let order = $state(orderKosong());
  let hariIni = $state('');
  let menu = $state(false);

  let user = $state(null);
  let isAdmin = $state(false);
  let modal = $state(''); // '', 'login', 'produk', 'lihat', 'pesan', 'jual'
  let email = $state('');
  let sandi = $state('');
  let modeDaftar = $state(false);
  let pesanAuth = $state('');
  let sibuk = $state(false);
  let galat = $state('');
  let info = $state('');

  let form = $state(kosong());
  let editId = $state(null);
  let fotoLama = $state('');
  let fileFoto = $state(null);
  let preview = $state('');

  let jual = $state([]);
  let booking = $state(bookingKosong());

  const selesai = $derived(jual.filter((j) => j.status === 'Selesai'));
  const menunggu = $derived(jual.filter((j) => j.status !== 'Selesai' && j.status !== 'Batal'));
  const pendapatan = $derived(selesai.reduce((t, j) => t + Number(j.harga), 0));

  const diTab = $derived(produk.filter((p) => (p.kategori === 'Bakket') === (tab === 'Bakket')));
  const daftarKategori = $derived(['Semua', ...KATEGORI.filter((k) => k !== 'Bakket')]);
  const tampil = $derived(
    diTab.filter(
      (p) =>
        (p.nama || '').toLowerCase().includes(cari.trim().toLowerCase()) &&
        (aktif === 'Semua' || p.kategori === aktif)
    )
  );
  const iklan = $derived(produk.filter((p) => p.gambar_url).slice(0, 5));
  const kini = $derived(iklan.length ? iklan[slide % iklan.length] : null);

  async function catat(e) {
    e.preventDefault();
    if (sibuk) return;
    sibuk = true;
    galat = '';
    const { data, error } = await supabase
      .from('penjualan')
      .insert({ ...booking, harga: Number(booking.harga), alamat: booking.alamat.trim() || '-' })
      .select()
      .single();
    if (error) galat = jelas(error);
    else {
      jual = [data, ...jual];
      booking = bookingKosong();
    }
    sibuk = false;
  }

  function approve(j) {
    if (!(Number(j.harga) > 0)) galat = `Isi dulu harga untuk ${j.nama}.`;
    else if (confirm(`Approve selesai: ${j.nama}, ${rupiah(j.harga)}?`)) ubahJual(j, { status: 'Selesai' });
  }

  async function bukaJual() {
    galat = '';
    modal = 'jual';
    const { data, error } = await supabase.from('penjualan').select('*').order('id', { ascending: false });
    if (error) galat = jelas(error);
    else jual = data ?? [];
  }

  async function ubahJual(j, isi) {
    galat = '';
    const { error } = await supabase.from('penjualan').update(isi).eq('id', j.id).select().single();
    if (error) galat = jelas(error);
    else Object.assign(j, isi);
  }

  async function hapusJual(j) {
    if (!confirm(`Hapus pesanan ${j.nama}?`)) return;
    const { error } = await supabase.from('penjualan').delete().eq('id', j.id).select().single();
    if (error) galat = jelas(error);
    else jual = jual.filter((x) => x.id !== j.id);
  }

  function unduhCSV() {
    const kolom = ['created_at', 'nama', 'tanggal_acara', 'alamat', 'catatan', 'produk_nomor', 'produk_nama', 'harga', 'status'];
    const aman = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const csv = [kolom.join(','), ...jual.map((j) => kolom.map((k) => aman(j[k])).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'penjualan.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // perkecil foto sebelum diunggah (sisi terpanjang maks. 1200px)
  async function kecilkan(file) {
    const img = await createImageBitmap(file);
    const skala = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * skala);
    c.height = Math.round(img.height * skala);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  }

  function lihat(p) {
    dipilih = p;
    galat = '';
    modal = 'lihat';
  }

  function bukaPesan(p = null) {
    dipilih = p;
    galat = '';
    modal = 'pesan';
  }

  function kirimPesanan(e) {
    e.preventDefault();
    if (!order.nama.trim() || !order.alamat.trim()) {
      galat = 'Isi nama dan alamat dengan lengkap.';
      return;
    }
    const barang = dipilih
      ? `${kode(dipilih)} - ${dipilih.nama} (${rupiah(dipilih.harga)})${dipilih.gambar_url ? '\nFoto: ' + dipilih.gambar_url : ''}`
      : 'Custom Dekorasi';
    const tanggal = order.tanggal.split('-').reverse().join('-');
    const teks = `Halo Projeck Hafiz, saya mau pesan.\n\nPesanan: ${barang}\nNama lengkap: ${order.nama.trim()}\nTanggal acara: ${tanggal}\nAlamat lengkap: ${order.alamat.trim()}\nCatatan: ${order.catatan.trim() || '-'}`;
    window.open(linkWA(teks), '_blank', 'noopener');
    supabase
      .from('penjualan')
      .insert({
        nama: order.nama.trim(),
        tanggal_acara: order.tanggal,
        alamat: order.alamat.trim(),
        catatan: order.catatan.trim(),
        produk_nomor: dipilih?.nomor ?? null,
        produk_nama: dipilih?.nama ?? 'Custom Dekorasi',
        harga: Number(dipilih?.harga) || 0
      })
      .then(({ error }) => error && console.warn('Pesanan tidak tersimpan:', error.message));
    order = orderKosong();
    modal = '';
  }

  onMount(() => {
    hariIni = new Date().toLocaleDateString('sv-SE');
    const timer = setInterval(() => slide++, 4000);
    mulai();
    return () => clearInterval(timer);
  });

  async function mulai() {
    muatProduk();
    const { data } = await supabase.auth.getSession();
    if (data.session) await cekAdmin(data.session.user);

    // kembali dari link konfirmasi di Gmail
    if (new URLSearchParams(location.search).has('konfirmasi')) {
      if (isAdmin) info = 'Email terkonfirmasi. Kamu masuk sebagai admin.';
      else {
        bukaLogin();
        pesanAuth = 'Silakan masuk. Jika link sudah kedaluwarsa, daftar ulang.';
      }
      history.replaceState(history.state, '', location.pathname);
    }
  }

  async function cekAdmin(u) {
    user = u;
    const { data, error } = await supabase.from('profiles').select('role').eq('id', u.id).maybeSingle();
    if (error) console.error(error);
    isAdmin = data?.role === 'admin';
    return !error;
  }

  async function muatProduk() {
    memuat = true;
    galat = '';
    const { data, error } = await supabase
      .from('produk')
      .select('id, nama, harga, kategori, deskripsi, gambar_url, rating, nomor')
      .order('id', { ascending: false });
    if (error) galat = 'Produk gagal dimuat: ' + jelas(error);
    else produk = data ?? [];
    memuat = false;
  }

  async function masuk(e) {
    e.preventDefault();
    sibuk = true;
    galat = '';
    pesanAuth = '';
    if (modeDaftar) return daftar();
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: sandi });
    if (error)
      galat = error.code === 'email_not_confirmed'
        ? 'Email belum dikonfirmasi. Cek Gmail kamu.'
        : 'Gagal masuk: ' + jelas(error);
    else {
      const ok = await cekAdmin(data.user);
      if (isAdmin) {
        modal = '';
        sandi = '';
        info = 'Kamu masuk sebagai admin.';
      } else if (!ok) {
        galat = PUTUS;
      } else {
        await keluar();
        galat = 'Akun ini bukan admin.';
      }
    }
    sibuk = false;
  }

  async function daftar() {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password: sandi,
      options: { emailRedirectTo: `${location.origin}/?konfirmasi=1` }
    });
    if (error) galat = 'Gagal daftar: ' + jelas(error);
    else {
      modeDaftar = false;
      sandi = '';
      pesanAuth = 'Cek Gmail (termasuk folder Spam), klik link konfirmasi, lalu masuk.';
    }
    sibuk = false;
  }

  async function keluar() {
    await supabase.auth.signOut();
    user = null;
    isAdmin = false;
    info = '';
  }

  function bukaLogin() {
    galat = '';
    pesanAuth = '';
    modeDaftar = false;
    modal = 'login';
  }

  function bukaForm(p = null) {
    editId = p?.id ?? null;
    form = p
      ? { nama: p.nama || '', harga: p.harga ?? '', rating: p.rating ?? 0, kategori: p.kategori || 'Ulang Tahun', deskripsi: p.deskripsi || '' }
      : kosong();
    fotoLama = p?.gambar_url || '';
    preview = fotoLama;
    fileFoto = null;
    galat = '';
    info = '';
    modal = 'produk';
  }

  function tutup() {
    if (sibuk) return;
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    modal = '';
    galat = '';
  }

  function pilihFoto(e) {
    const f = e.currentTarget.files?.[0];
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024) {
      galat = 'Foto harus JPG, PNG, atau WEBP, maksimal 5 MB.';
      e.currentTarget.value = '';
      return;
    }
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    fileFoto = f;
    preview = URL.createObjectURL(f);
    galat = '';
  }

  async function hapusFoto(url) {
    const path = url?.split(PENANDA)[1];
    if (path) await supabase.storage.from('produk-images').remove([decodeURIComponent(path)]);
  }

  async function simpan(e) {
    e.preventDefault();
    if (sibuk) return;
    if (!form.nama.trim() || form.harga === '' || form.harga == null || Number(form.harga) < 0) {
      galat = 'Isi nama dan harga dengan benar.';
      return;
    }
    if (Number(form.rating) < 0 || Number(form.rating) > 5) {
      galat = 'Rating harus antara 0 sampai 5.';
      return;
    }
    sibuk = true;
    galat = '';
    let pathBaru = null;
    try {
      let gambar_url = fotoLama || null;
      if (fileFoto) {
        const berkas = await kecilkan(fileFoto);
        pathBaru = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
        const { error } = await supabase.storage.from('produk-images').upload(pathBaru, berkas);
        if (error) throw error;
        gambar_url = supabase.storage.from('produk-images').getPublicUrl(pathBaru).data.publicUrl;
      }
      const isi = {
        nama: form.nama.trim(),
        harga: Number(form.harga),
        rating: Number(form.rating) || 0,
        kategori: form.kategori,
        deskripsi: form.deskripsi.trim(),
        gambar_url
      };
      const query = editId
        ? supabase.from('produk').update(isi).eq('id', editId)
        : supabase.from('produk').insert(isi);
      const { error } = await query.select().single();
      if (error) throw error;

      if (fileFoto) await hapusFoto(fotoLama);
      info = editId ? 'Perubahan disimpan.' : 'Barang ditambahkan.';
      sibuk = false;
      tutup();
      await muatProduk();
    } catch (err) {
      if (pathBaru) await supabase.storage.from('produk-images').remove([pathBaru]);
      galat = 'Gagal menyimpan: ' + jelas(err);
    } finally {
      sibuk = false;
    }
  }

  async function hapus(p) {
    if (!confirm(`Hapus "${p.nama}"?`)) return;
    info = '';
    galat = '';
    const { data, error } = await supabase.from('produk').delete().eq('id', p.id).select();
    if (error || !data?.length) {
      galat = 'Gagal menghapus: ' + (error?.message || 'akun tidak punya izin.');
      return;
    }
    produk = produk.filter((x) => x.id !== p.id);
    await hapusFoto(p.gambar_url);
    info = 'Barang dihapus.';
  }
</script>

<svelte:head>
  <title>Projeck Hafiz - Dekorasi &amp; Bakket Cantik</title>
  <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;700&family=Nunito:wght@400;600;700&display=swap" rel="stylesheet" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta name="theme-color" content="#ec0a6f" />
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menu ? (menu = false) : modal && tutup())} />

<div class="layout" id="atas">
  {#if menu}<button class="tirai" onclick={() => (menu = false)} aria-label="Tutup menu"></button>{/if}
  <aside class:buka={menu}>
    <div class="profil">
      <span class="logo">HP<img src="/logo.png" alt="" onerror={(e) => e.currentTarget.remove()} /></span>
      <div><strong>Projeck Hafiz</strong><small>Dekorasi &amp; Bakket Cantik</small></div>
    </div>
    <nav onclickcapture={() => (menu = false)}>
      <a href="#atas">🏠 Beranda</a>
      <a href="#produk">🎈 Lihat produk</a>
      <a href={IG} target="_blank" rel="noopener">📷 dekorasihafiz</a>
      <a href={FB} target="_blank" rel="noopener">💙 anis.khoerunisa.16</a>
      <a href="https://maps.google.com/?q=Kota+Batam" target="_blank" rel="noopener">📍 Lokasi Kota Batam</a>
      <button onclick={() => bukaPesan()}>🎨 Custom Dekorasi</button>
    </nav>
    <small class="hak">© 2026 Projeck Hafiz</small>
  </aside>

  <main>
    <header>
      <button class="burger" onclick={() => (menu = !menu)} aria-label="Menu">☰</button>
      <strong>Projeck Hafiz</strong>
      <div class="kelola">
        {#if isAdmin}
          <button class="btn" onclick={() => bukaForm()}>＋ Barang</button>
          <button class="btn" onclick={bukaJual}>📊 Penjualan</button>
          <button class="btn garis" onclick={keluar}>Keluar</button>
        {:else}
          <button class="btn garis" onclick={bukaLogin}>👤 Admin</button>
        {/if}
      </div>
    </header>

    <section class="iklan" aria-label="Iklan produk">
      {#if kini}
        <button class="gambar" onclick={() => bukaPesan(kini)}>
          <img src={kini.gambar_url} alt={kini.nama} />
          <span><b>{kini.nama}</b>Momen spesial, dekor yang berkesan</span>
        </button>
        <div class="titik">
          {#each iklan as item, i (item.id)}
            <button class:on={slide % iklan.length === i} onclick={() => (slide = i)} aria-label={`Iklan ${i + 1}`}></button>
          {/each}
        </div>
      {:else}
        <p class="kosong">🎈 Momen spesial, dekor yang berkesan</p>
      {/if}
    </section>

    <ol class="cara">
      <li><b>1. Pilih</b> dekorasi atau bakket</li>
      <li><b>2. Isi</b> data acara</li>
      <li><b>3. Kirim</b> lewat WhatsApp</li>
    </ol>

    <div class="tabs" id="produk">
      {#each [['Dekorasi', '🎈 Dekorasi'], ['Bakket', '🎁 Bakket/asset']] as [id, label] (id)}
        <button class="pil" class:on={tab === id} onclick={() => { tab = id; aktif = 'Semua'; }}>{label}</button>
      {/each}
    </div>

    <div class="filter">
      <input type="search" placeholder="🔍 Cari produk..." aria-label="Cari produk" bind:value={cari} />
      {#if tab === 'Dekorasi'}
        <div class="chips">
          {#each daftarKategori as k (k)}
            <button class="pil" class:on={aktif === k} onclick={() => (aktif = k)}>{k}</button>
          {/each}
        </div>
      {/if}
    </div>

    {#if info}<p class="notif">{info}</p>{/if}
    {#if galat && !modal}
      <p class="notif salah">{galat} <button class="btn" onclick={muatProduk}>Coba lagi</button></p>
    {/if}

    {#if memuat}
      <p class="kosong">Memuat produk...</p>
    {:else if !tampil.length}
      <p class="kosong">Belum ada produk di sini.</p>
    {:else}
      <div class="grid">
        {#each tampil as p (p.id)}
          <article>
            <button class="foto" onclick={() => lihat(p)} aria-label={`Lihat ${p.nama}`}>
              {#if p.gambar_url}<img src={p.gambar_url} alt={p.nama} loading="lazy" />{:else}🎈{/if}
              <span>{p.kategori}</span>
              <em>{kode(p)}</em>
            </button>
            <div class="isi">
              <h2>{p.nama}</h2>
              {#if Number(p.rating) > 0}<span class="rating">★ {Number(p.rating).toFixed(1)}</span>{/if}
              <p>{p.deskripsi}</p>
              <b class="harga">{rupiah(p.harga)}</b>
              <div class="kelola">
                <button class="btn garis" onclick={() => lihat(p)}>👀 Lihat</button>
                <button class="btn" onclick={() => bukaPesan(p)}>Pesan 💕</button>
              </div>
              {#if isAdmin}
                <div class="kelola">
                  <button class="btn garis" onclick={() => bukaForm(p)}>Edit</button>
                  <button class="btn garis" onclick={() => hapus(p)}>Hapus</button>
                </div>
              {/if}
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </main>
</div>

{#if sambutan}
  <div class="sambutan">
    <button class="x" onclick={() => (sambutan = false)} aria-label="Tutup">×</button>
    <h3>Selamat Datang 👋</h3>
    <p>Terima kasih sudah mengunjungi Projeck Hafiz. Silakan pilih produk dekorasi atau bakket.</p>
    <button class="btn" onclick={() => (sambutan = false)}>Mulai Belanja</button>
  </div>
{/if}

<div class="bawah">
  <a href="#atas">🏠<span>Beranda</span></a>
  <a href="#produk">🎈<span>Produk</span></a>
  <button onclick={() => bukaPesan()}>🎨<span>Custom</span></button>
  <a href={linkWA('Halo Projeck Hafiz, saya mau tanya.')} target="_blank" rel="noopener">💬<span>Chat</span></a>
</div>

<a class="melayang" href={linkWA('Halo Projeck Hafiz, saya mau tanya.')} target="_blank" rel="noopener" aria-label="Chat WhatsApp">💬</a>

{#if modal}
  <div class="overlay">
    <div class="kotak" class:lebar={modal === 'jual'} role="dialog" aria-modal="true" tabindex="-1">
      {#if modal === 'lihat' && dipilih}
        <div class="detail">
          {#if dipilih.gambar_url}<img src={dipilih.gambar_url} alt={dipilih.nama} />{/if}
          <small>Produk {kode(dipilih)} · {dipilih.kategori}</small>
          <h3>{dipilih.nama}</h3>
          {#if Number(dipilih.rating) > 0}<span class="rating">★ {Number(dipilih.rating).toFixed(1)}</span>{/if}
          <p>{dipilih.deskripsi}</p>
          <b class="harga">{rupiah(dipilih.harga)}</b>
          <div class="kelola">
            <button class="btn garis" onclick={tutup}>Tutup</button>
            <button class="btn" onclick={() => bukaPesan(dipilih)}>Pesan 💕</button>
          </div>
        </div>
      {:else if modal === 'pesan'}
        <form onsubmit={kirimPesanan}>
          <h3>Pesan {dipilih ? kode(dipilih) + ' ' + dipilih.nama : 'Custom Dekorasi'}</h3>
          <label>Nama lengkap <input bind:value={order.nama} required /></label>
          <label>Tanggal acara <input type="date" min={hariIni} bind:value={order.tanggal} required /></label>
          <label>Alamat lengkap <textarea rows="3" bind:value={order.alamat} required></textarea></label>
          <label>Catatan tambahan <textarea rows="2" bind:value={order.catatan} placeholder="Tema, warna, jam acara..."></textarea></label>
          {#if galat}<p class="notif salah">{galat}</p>{/if}
          <div class="kelola">
            <button type="button" class="btn garis" onclick={tutup}>Batal</button>
            <button class="btn wa">Kirim ke WhatsApp</button>
          </div>
          <small>Data pesanan ini disimpan untuk keperluan admin toko.</small>
        </form>
      {:else if modal === 'jual' && isAdmin}
        <div class="detail">
          <h3>Booking &amp; penjualan</h3>
          <div class="ringkas">
            <div>Hasil penjualan<b>{rupiah(pendapatan)}</b></div>
            <div>Total booking<b>{menunggu.length + selesai.length}</b></div>
            <div>Menunggu<b>{menunggu.length}</b></div>
            <div>Selesai<b>{selesai.length}</b></div>
          </div>
          <div class="kelola">
            <button class="btn garis" onclick={tutup}>Tutup</button>
            <button class="btn garis" onclick={bukaJual}>Muat ulang</button>
            <button class="btn" onclick={unduhCSV} disabled={!jual.length}>Unduh CSV</button>
          </div>
          {#if galat}<p class="notif salah">{galat}</p>{/if}

          <details>
            <summary>＋ Catat booking manual</summary>
            <form onsubmit={catat}>
              <label>Nama pembooking <input bind:value={booking.nama} required maxlength="100" /></label>
              <label>Tanggal acara <input type="date" bind:value={booking.tanggal_acara} required /></label>
              <label>Dekorasi / barang <input bind:value={booking.produk_nama} required /></label>
              <label>Harga (Rp) <input type="number" min="0" bind:value={booking.harga} required /></label>
              <label>Alamat (boleh kosong) <input bind:value={booking.alamat} maxlength="500" /></label>
              <button class="btn" disabled={sibuk}>{sibuk ? 'Menyimpan...' : 'Simpan booking'}</button>
            </form>
          </details>

          {#each jual as j (j.id)}
            <div class="pesanan" class:beres={j.status === 'Selesai'}>
              <b>{j.nama} · {j.status === 'Baru' || j.status === 'Diproses' ? 'Menunggu' : j.status}</b>
              <span>{j.produk_nomor ? kode({ nomor: j.produk_nomor }) : ''} {j.produk_nama}</span>
              <span>📍 {j.alamat}</span>
              {#if j.catatan}<span>📝 {j.catatan}</span>{/if}
              <label>Tanggal acara <input type="date" value={j.tanggal_acara} disabled={j.status === 'Selesai'} onchange={(e) => e.currentTarget.value && ubahJual(j, { tanggal_acara: e.currentTarget.value })} /></label>
              <label>Harga (Rp) <input type="number" min="0" value={j.harga} disabled={j.status === 'Selesai'} onchange={(e) => ubahJual(j, { harga: Number(e.currentTarget.value) })} /></label>
              <div class="kelola">
                {#if j.status === 'Selesai'}
                  <button class="btn garis" onclick={() => ubahJual(j, { status: 'Baru' })}>Batalkan approve</button>
                {:else}
                  <button class="btn wa" onclick={() => approve(j)}>✅ Approve selesai</button>
                {/if}
                <button class="btn garis" onclick={() => hapusJual(j)}>Hapus</button>
              </div>
            </div>
          {:else}
            <p>Belum ada booking.</p>
          {/each}
        </div>
      {:else if modal === 'login'}
        <form onsubmit={masuk}>
          <h3>{modeDaftar ? 'Daftar admin' : 'Masuk admin'}</h3>
          <label>Email <input type="email" bind:value={email} required /></label>
          <label>Kata sandi <input type="password" bind:value={sandi} required minlength="6" /></label>
          {#if galat}<p class="notif salah">{galat}</p>{/if}
          <div class="kelola">
            <button type="button" class="btn garis" onclick={tutup}>Batal</button>
            <button class="btn" disabled={sibuk}>{sibuk ? 'Memproses...' : modeDaftar ? 'Daftar' : 'Masuk'}</button>
          </div>
          {#if pesanAuth}<p class="notif">{pesanAuth}</p>{/if}
          <button type="button" class="btn garis" disabled={sibuk} onclick={() => { modeDaftar = !modeDaftar; galat = ''; pesanAuth = ''; }}>
            {modeDaftar ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          </button>
        </form>
      {:else if modal === 'produk' && isAdmin}
        <form onsubmit={simpan}>
          <h3>{editId ? 'Edit barang' : 'Tambah barang'}</h3>
          <label>Nama <input bind:value={form.nama} required maxlength="120" /></label>
          <label>Harga (Rp) <input type="number" min="0" bind:value={form.harga} required /></label>
          <label>Rating (0 - 5) <input type="number" min="0" max="5" step="0.1" bind:value={form.rating} /></label>
          <label>Kategori
            <select bind:value={form.kategori}>
              {#each KATEGORI as k (k)}<option>{k}</option>{/each}
            </select>
          </label>
          <label>Deskripsi <textarea rows="3" bind:value={form.deskripsi}></textarea></label>
          <label>Foto (maks. 5 MB) <input type="file" accept="image/jpeg,image/png,image/webp" onchange={pilihFoto} /></label>
          {#if preview}<img class="pratinjau" src={preview} alt="Pratinjau" />{/if}
          {#if galat}<p class="notif salah">{galat}</p>{/if}
          <div class="kelola">
            <button type="button" class="btn garis" onclick={tutup}>Batal</button>
            <button class="btn" disabled={sibuk}>{sibuk ? 'Menyimpan...' : 'Simpan'}</button>
          </div>
        </form>
      {/if}
    </div>
  </div>
{/if}

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) { margin: 0; background: #fff5f9; color: #4a2438; font-family: 'Nunito', system-ui, sans-serif; }
  button, input, select, textarea { font: inherit; }
  button { cursor: pointer; color: inherit; }
  .layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); }
  aside { position: sticky; top: 0; height: 100dvh; display: flex; flex-direction: column; gap: 22px; padding: 24px 18px; overflow-y: auto; color: #fff; background: linear-gradient(#ec0a6f, #ff7ab8); }
  .profil { display: flex; align-items: center; gap: 12px; }
  .profil strong { font-size: 20px; }
  .profil small { display: block; }
  .logo { position: relative; flex: none; display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; overflow: hidden; background: #f8d9a8; color: #6b3d12; font-weight: 800; }
  .logo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  nav { display: grid; gap: 10px; }
  nav a, nav button { padding: 14px; border: 0; border-radius: 16px; background: #ffffff22; color: #fff; text-align: left; text-decoration: none; font-size: 14px; font-weight: 600; }
  .hak { margin-top: auto; }
  main { padding: 16px clamp(12px, 3vw, 36px) 100px; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 14px 18px; border-radius: 20px; background: #ffffff; }
  header strong { color: #ff2e8a; }

  .iklan { position: relative; margin: 20px 0; height: clamp(200px, 40vw, 480px); border: 3px solid #ff9fca; border-radius: 26px; overflow: hidden; background: #ffffff; }
  .gambar { width: 100%; height: 100%; padding: 0; border: 0; background: none; }
  .gambar img, .foto img { width: 100%; height: 100%; object-fit: cover; }
  .gambar span { position: absolute; left: 16px; right: 16px; bottom: 28px; width: fit-content; padding: 12px 18px; border-radius: 18px; background: #ffffffe6; text-align: left; font-size: 12px; }
  .gambar b { display: block; font-size: clamp(18px, 3vw, 32px); }
  .titik { position: absolute; bottom: 10px; width: 100%; display: flex; justify-content: center; gap: 6px; }
  .titik button { width: 9px; height: 9px; padding: 0; border: 0; border-radius: 9px; background: #fff8; }
  .titik button.on { width: 24px; background: #ff2e8a; }

  .tabs, .chips { display: flex; gap: 10px; overflow-x: auto; }
  .pil { flex: none; padding: 10px 18px; border: 1px solid #ff9fca66; border-radius: 30px; background: transparent; font-size: 13px; font-weight: 600; }
  .pil.on, .btn { background: #f0147a; border-color: #f0147a; color: #fff; }
  .filter { display: grid; gap: 12px; margin: 16px 0; padding: 16px; border-radius: 20px; background: #ffffff; }
  input, select, textarea { width: 100%; padding: 12px 14px; border: 1px solid #ff9fca88; border-radius: 14px; background: #fff5f9; color: #4a2438; color-scheme: light; }

  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  article { display: flex; flex-direction: column; overflow: hidden; border-radius: 20px; background: #ffffff; }
  .foto { position: relative; display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; font-size: 50px; }
  .foto span { position: absolute; top: 10px; left: 10px; padding: 4px 12px; border-radius: 20px; background: #fff; color: #e0106f; font-size: 11px; font-weight: 700; }
  .isi { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 13px; }
  .isi h2 { margin: 0; font-size: 15px; }
  .isi p { flex: 1; margin: 0; color: #8a6275; font-size: 12px; }
  .rating { color: #c27c00; font-size: 12px; }
  .harga { color: #d6106a; font-size: 17px; }

  .btn { padding: 10px 14px; border: 1px solid #f0147a; border-radius: 30px; font-size: 13px; font-weight: 700; }
  .btn.garis { background: transparent; color: #d6106a; }
  .btn.wa { background: #25d366; border-color: #25d366; color: #06301a; }
  .kelola { display: flex; gap: 8px; }
  form .kelola .btn, .isi .kelola .btn { flex: 1; }
  .notif { padding: 11px 14px; border-radius: 12px; background: #dcf5e4; font-size: 13px; }
  .salah { background: #ffe1e4; }
  .kosong { padding: 60px 12px; text-align: center; color: #8a6275; }

  .overlay { position: fixed; inset: 0; z-index: 10; display: grid; place-items: center; padding: 16px; background: #000b; }
  .kotak, .sambutan { border: 2px solid #ff9fca; border-radius: 22px; background: #ffffff; padding: 22px; }
  .kotak { width: min(430px, 100%); max-height: 92dvh; overflow-y: auto; }
  form { display: grid; gap: 12px; }
  form h3 { margin: 0; }
  label { display: grid; gap: 6px; font-size: 12px; font-weight: 700; }
  .pratinjau { width: 120px; height: 120px; object-fit: cover; border-radius: 12px; }
  .sambutan { position: fixed; right: 16px; bottom: 90px; z-index: 6; width: min(380px, calc(100% - 32px)); font-size: 13px; }
  .sambutan h3 { margin-top: 0; }
  .x { position: absolute; top: 8px; right: 12px; border: 0; background: none; font-size: 24px; }
  .melayang { position: fixed; right: 16px; bottom: 16px; z-index: 6; display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; background: #25d366; font-size: 28px; text-decoration: none; }

  :global(html) { scroll-behavior: smooth; scroll-padding-top: 90px; }
  header { position: sticky; top: 8px; z-index: 5; justify-content: flex-start; box-shadow: 0 8px 24px #e8398a22; }
  header .kelola { margin-left: auto; }
  .burger { width: 42px; height: 42px; border: 0; border-radius: 12px; background: #f0147a; color: #fff; font-size: 22px; }
  .cara { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0 0 20px; padding: 0; list-style: none; }
  .cara li { padding: 12px; border-radius: 14px; background: #ffffff; font-size: 13px; }
  .cara b { display: block; color: #ff9fca; }
  .bawah, .tirai { display: none; }

  @media (max-width: 800px) {
    .tirai { display: block; position: fixed; inset: 0; z-index: 8; border: 0; background: #000a; }
    .bawah { position: fixed; inset: auto 0 0; z-index: 7; display: grid; grid-template-columns: repeat(4, 1fr); padding: 8px 0 calc(8px + env(safe-area-inset-bottom)); background: #ffffff; border-top: 1px solid #ff9fca66; }
    .bawah a, .bawah button { display: grid; justify-items: center; border: 0; background: none; color: #4a2438; text-decoration: none; font-size: 20px; }
    .bawah span { font-size: 11px; }
    .melayang { display: none; }
    .sambutan { bottom: 84px; }
    .cara li { font-size: 11px; padding: 9px; }
    header .kelola .btn { padding: 8px 10px; font-size: 11px; }

    .layout { grid-template-columns: minmax(0, 1fr); }
    aside { position: fixed; left: 0; z-index: 9; width: min(280px, 82vw); transform: translateX(-100%); visibility: hidden; transition: .25s; }
    aside.buka { transform: none; visibility: visible; }
    .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .isi { padding: 10px; }
  }
  @media (max-width: 380px) {
    .grid { grid-template-columns: 1fr; }
  }

  header strong, h2, h3, .profil strong, .gambar b, .harga { font-family: 'Fredoka', 'Nunito', sans-serif; }
  article { border: 2px solid #ffd6e8; box-shadow: 0 8px 22px #e8398a14; transition: transform .2s; }
  article:hover { transform: translateY(-4px); }
  button.foto { width: 100%; padding: 0; border: 0; background: #ffe8f2; }
  .foto em { position: absolute; right: 10px; bottom: 10px; padding: 3px 10px; border-radius: 20px; background: #4a2438; color: #fff; font-size: 12px; font-style: normal; font-weight: 700; }
  .isi .kelola .btn { padding: 9px 6px; font-size: 12px; }
  .detail { display: grid; gap: 10px; }
  .detail img { width: 100%; max-height: 55dvh; object-fit: contain; border-radius: 18px; background: #ffe8f2; }
  .detail h3, .detail p { margin: 0; }
  .detail p { white-space: pre-line; font-size: 14px; }
  .detail .kelola .btn { flex: 1; }
  .burger { display: none; }
  @media (max-width: 800px) { .burger { display: block; } }
  .kotak.lebar { width: min(680px, 100%); }
  .pesanan { display: grid; gap: 6px; padding: 14px; border: 2px solid #ffd6e8; border-radius: 16px; font-size: 13px; overflow-wrap: anywhere; }
  header, header .kelola { flex-wrap: wrap; }
  .ringkas { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .ringkas div { padding: 12px; border-radius: 16px; background: #ffe8f2; font-size: 12px; }
  .ringkas b { display: block; font-size: 20px; color: #d6106a; }
  summary { cursor: pointer; font-weight: 700; color: #d6106a; }
  details form { margin-top: 12px; }
  .pesanan.beres { border-color: #8bd8a6; background: #f1fcf4; }
</style>