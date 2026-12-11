
<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { supabase } from '$lib/supabase';

  let currentUser = $state(null);
  let loading = $state(true);
  let logoutLoading = $state(false);

  let nama = $derived(
    currentUser?.user_metadata?.full_name ||
    currentUser?.email?.split('@')[0] ||
    'Pengguna'
  );

  onMount(() => {
    let active = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        await goto('/login');
        return;
      }

      currentUser = data.session.user;
      loading = false;
    }

    checkSession();

    const { data: listener } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;

        if (event === 'SIGNED_OUT' || !session) {
          currentUser = null;
          goto('/login');
        } else {
          currentUser = session.user;
        }
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  });

  async function logout() {
    if (logoutLoading) return;

    logoutLoading = true;

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('Gagal keluar: ' + error.message);
      logoutLoading = false;
      return;
    }

    await goto('/login');
  }
</script>

<svelte:head>
  <title>Dashboard | Warung Digital</title>
</svelte:head>

{#if loading}
  <div class="loading">
    <div class="spinner"></div>
    <p>Memeriksa akun...</p>
  </div>
{:else if currentUser}

  <div class="dashboard">

    <header class="navbar">
      <a href="/" class="brand">
        <span class="logo">W.</span>
        Warung<span>Digital</span>
      </a>

      <button
        class="logout"
        onclick={logout}
        disabled={logoutLoading}
      >
        {logoutLoading ? 'Keluar...' : 'Keluar ↗'}
      </button>
    </header>

    <main class="content">

      <div class="welcome">
        <span class="eyebrow">AREA PENGGUNA</span>

        <h1>
          Halo, {nama}! 👋
        </h1>

        <p>
          Selamat datang di dashboard Warung Digital.
          Senang melihatmu kembali.
        </p>
      </div>

      <section class="profile">
        <div class="avatar">
          {nama.charAt(0).toUpperCase()}
        </div>

        <div class="profile-info">
          <span class="profile-label">AKUN KAMU</span>
          <h2>{nama}</h2>
          <p>{currentUser.email}</p>
        </div>

        <span class="status">● Aktif</span>
      </section>

      <section class="quick-links">
        <h2>Menu utama</h2>

        <div class="cards">
          <a href="/" class="card">
            <span class="card-icon">🏠</span>
            <h3>Beranda</h3>
            <p>Kembali ke halaman utama.</p>
            <span class="arrow">→</span>
          </a>

          <a href="/#produk" class="card">
            <span class="card-icon">🛍️</span>
            <h3>Produk</h3>
            <p>Jelajahi produk pilihan lokal.</p>
            <span class="arrow">→</span>
          </a>

          <button
            class="card logout-card"
            onclick={logout}
            disabled={logoutLoading}
          >
            <span class="card-icon">↗</span>
            <h3>Keluar akun</h3>
            <p>Akhiri sesi akun kamu.</p>
            <span class="arrow">→</span>
          </button>
        </div>
      </section>

      <footer>
        © 2026 Warung Digital. Semua hak dilindungi.
      </footer>

    </main>
  </div>

{/if}

<style>
  :global(*) { box-sizing: border-box; }

  :global(body) {
    margin: 0;
    font-family: Inter, Arial, sans-serif;
    background: #f8f7f2;
    color: #294233;
  }

  .loading {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 12px;
    color: #527653;
  }

  .spinner {
    width: 35px;
    height: 35px;
    border: 3px solid #dce6dc;
    border-top-color: #28523a;
    border-radius: 50%;
    animation: spin .7s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .navbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 17px clamp(20px, 5vw, 70px);
    background: white;
    border-bottom: 1px solid #e9e9e0;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #28523a;
    text-decoration: none;
    font-size: 20px;
    font-weight: 800;
  }

  .brand > span:last-child { color: #b58a52; }

  .logo {
    background: #28523a;
    color: #e5c48f;
    padding: 9px;
    border-radius: 10px;
  }

  .logout {
    border: 1px solid #e7e7dd;
    border-radius: 8px;
    padding: 11px 18px;
    color: #a44e43;
    background: white;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .logout:disabled { opacity: .5; }

  .content {
    width: min(1050px, 90%);
    margin: 65px auto;
  }

  .eyebrow {
    color: #b58a52;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 2px;
  }

  .welcome h1 {
    font-size: clamp(30px, 5vw, 43px);
    letter-spacing: -1.5px;
    margin: 14px 0 8px;
  }

  .welcome p {
    color: #899087;
    font-size: 14px;
    line-height: 1.8;
  }

  .profile {
    display: flex;
    align-items: center;
    gap: 20px;
    margin: 35px 0 55px;
    padding: 28px;
    border: 1px solid #e9e9e0;
    border-radius: 15px;
    background: white;
  }

  .avatar {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 65px;
    height: 65px;
    border-radius: 18px;
    background: #28523a;
    color: white;
    font-size: 27px;
    font-weight: 800;
  }

  .profile-info { min-width: 0; }

  .profile-label {
    font-size: 9px;
    color: #b58a52;
    letter-spacing: 1.5px;
    font-weight: 800;
  }

  .profile h2 {
    margin: 6px 0;
    font-size: 19px;
  }

  .profile p {
    overflow-wrap: anywhere;
    margin: 0;
    color: #899087;
    font-size: 12px;
  }

  .status {
    margin-left: auto;
    color: #3c8c53;
    font-size: 11px;
    white-space: nowrap;
  }

  .quick-links h2 {
    font-size: 21px;
    margin-bottom: 20px;
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 18px;
  }

  .card {
    position: relative;
    display: block;
    text-align: left;
    min-width: 0;
    padding: 25px;
    background: white;
    border: 1px solid #e9e9e0;
    border-radius: 13px;
    text-decoration: none;
    color: #294233;
    transition: .2s;
  }

  .card:hover {
    transform: translateY(-4px);
    border-color: #9db49e;
    box-shadow: 0 10px 25px #00000008;
  }

  .card-icon {
    display: grid;
    place-items: center;
    width: 45px;
    height: 45px;
    border-radius: 12px;
    background: #edf3eb;
    font-size: 21px;
  }

  .card h3 { font-size: 15px; margin: 18px 0 8px; }
  .card p { color: #92988e; font-size: 12px; line-height: 1.6; }

  .logout-card { cursor: pointer; font-family: inherit; }

  .arrow {
    display: block;
    margin-top: 18px;
    color: #527653;
    font-size: 20px;
  }

  footer {
    margin-top: 80px;
    padding: 25px 0;
    border-top: 1px solid #e9e9e0;
    text-align: center;
    color: #92988e;
    font-size: 11px;
  }

  @media(max-width: 650px) {
    .content { margin: 40px auto; }
    .cards { grid-template-columns: 1fr; }
    .profile { padding: 18px; gap: 13px; }
    .avatar { width: 52px; height: 52px; }
    .status { font-size: 9px; }
  }
</style>
