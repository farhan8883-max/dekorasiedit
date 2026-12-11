
<script>
  import { goto } from '$app/navigation';
  import { supabase } from '$lib/supabase';

  let nama = $state('');
  let email = $state('');
  let password = $state('');
  let konfirmasi = $state('');

  let showPassword = $state(false);
  let loading = $state(false);
  let error = $state('');
  let success = $state('');

  async function register(event) {
    event.preventDefault();

    if (loading) return;

    error = '';
    success = '';

    if (!nama.trim()) {
      error = 'Nama lengkap wajib diisi.';
      return;
    }

    if (!email.trim()) {
      error = 'Email wajib diisi.';
      return;
    }

    if (password.length < 8) {
      error = 'Password minimal 8 karakter.';
      return;
    }

    if (password !== konfirmasi) {
      error = 'Konfirmasi password tidak cocok.';
      return;
    }

    loading = true;

    try {
      const { data, error: registerError } =
        await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              full_name: nama.trim()
            },
            emailRedirectTo: window.location.origin + '/login'
          }
        });

      if (registerError) throw registerError;

      if (data.session) {
        success = 'Akun berhasil dibuat!';

        await goto('/dashboard');
      } else {
        success =
          'Pendaftaran berhasil! Silakan cek email untuk mengonfirmasi akun, kemudian login.';

        nama = '';
        email = '';
        password = '';
        konfirmasi = '';
      }

    } catch (e) {
      error = e.message || 'Pendaftaran gagal.';
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Daftar | Warung Digital</title>
  <meta name="description" content="Daftar akun Warung Digital." />
</svelte:head>

<div class="page">

  <section class="left">
    <a href="/" class="brand">
      <span class="logo">W.</span>
      Warung<span class="gold">Digital</span>
    </a>

    <div class="hero">
      <span class="tag">✦ GABUNG BERSAMA KAMI</span>

      <h1>
        Temukan pengalaman belanja yang berbeda.
      </h1>

      <p>
        Satu akun untuk menjelajahi berbagai produk
        lokal berkualitas dari seluruh Indonesia.
      </p>

      <div class="art">
        <div class="circle"></div>
        <div class="bag">🛍️</div>
        <span class="floating one">☕</span>
        <span class="floating two">🍯</span>
        <span class="floating three">🌿</span>
      </div>
    </div>

    <div class="footer-left">
      © 2026 Warung Digital
    </div>
  </section>

  <section class="right">
    <div class="form">

      <a href="/" class="mobile-brand">W. Warung Digital</a>

      <span class="eyebrow">BUAT AKUN BARU</span>

      <h2>Daftar sekarang.</h2>

      <p class="subtitle">
        Lengkapi informasi berikut untuk membuat akun.
      </p>

      {#if error}
        <div class="message error">{error}</div>
      {/if}

      {#if success}
        <div class="message success">{success}</div>
      {/if}

      <form onsubmit={register}>

        <label for="nama">Nama lengkap</label>
        <input
          id="nama"
          type="text"
          placeholder="Nama lengkap kamu"
          bind:value={nama}
          autocomplete="name"
          required
          disabled={loading}
        />

        <label for="email">Alamat email</label>
        <input
          id="email"
          type="email"
          placeholder="nama@email.com"
          bind:value={email}
          autocomplete="email"
          required
          disabled={loading}
        />

        <label for="password">Password</label>

        <div class="password">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Minimal 8 karakter"
            bind:value={password}
            minlength="8"
            autocomplete="new-password"
            required
            disabled={loading}
          />

          <button
            type="button"
            onclick={() => showPassword = !showPassword}
          >
            {showPassword ? 'Sembunyikan' : 'Lihat'}
          </button>
        </div>

        <label for="konfirmasi">Konfirmasi password</label>
        <input
          id="konfirmasi"
          type={showPassword ? 'text' : 'password'}
          placeholder="Ulangi password"
          bind:value={konfirmasi}
          minlength="8"
          autocomplete="new-password"
          required
          disabled={loading}
        />

        <button class="submit" type="submit" disabled={loading}>
          {loading ? 'Membuat akun...' : 'Buat Akun →'}
        </button>

      </form>

      <div class="switch">
        Sudah punya akun?
        <a href="/login">Masuk sekarang</a>
      </div>

      <div class="secure">
        🔒 Informasi akun dilindungi oleh Supabase.
      </div>

    </div>
  </section>

</div>

<style>
  :global(*) { box-sizing: border-box; }

  :global(body) {
    margin: 0;
    background: #faf9f5;
    color: #294233;
    font-family: Inter, Arial, sans-serif;
  }

  .page {
    min-height: 100vh;
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 38px clamp(25px, 6vw, 80px);
    background: #244b35;
    color: white;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    color: white;
    font-size: 21px;
    font-weight: 800;
    text-decoration: none;
  }

  .logo {
    padding: 10px;
    border-radius: 10px;
    background: #ffffff20;
    color: #e4c28d;
  }

  .gold { color: #d8b47b; }

  .hero {
    max-width: 520px;
    margin: 45px auto;
    width: 100%;
  }

  .tag, .eyebrow {
    color: #bd965f;
    font-size: 10px;
    letter-spacing: 2px;
    font-weight: 800;
  }

  h1 {
    font-size: clamp(34px, 4vw, 52px);
    line-height: 1.15;
    letter-spacing: -2px;
    margin: 22px 0;
  }

  .hero p {
    color: #d2dfd3;
    font-size: 14px;
    line-height: 1.8;
  }

  .art {
    height: 230px;
    display: grid;
    place-items: center;
    position: relative;
    margin-top: 25px;
  }

  .circle {
    position: absolute;
    width: 220px;
    height: 220px;
    border: 1px solid #ffffff30;
    border-radius: 50%;
  }

  .bag {
    display: grid;
    place-items: center;
    width: 140px;
    height: 140px;
    border-radius: 40%;
    background: #ffffff18;
    font-size: 70px;
  }

  .floating {
    position: absolute;
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
    border-radius: 15px;
    background: white;
    font-size: 29px;
  }

  .one { top: 10px; left: 15%; }
  .two { top: 50px; right: 12%; }
  .three { bottom: 0; left: 25%; }

  .footer-left {
    color: #bdcdbf;
    font-size: 11px;
  }

  .right {
    display: grid;
    place-items: center;
    padding: 40px 25px;
  }

  .form { width: 100%; max-width: 410px; }
  .mobile-brand { display: none; }

  h2 {
    font-size: 36px;
    letter-spacing: -1.5px;
    margin: 13px 0 8px;
  }

  .subtitle {
    color: #92988e;
    font-size: 13px;
    line-height: 1.7;
    margin-bottom: 25px;
  }

  label {
    display: block;
    font-size: 12px;
    font-weight: 700;
    margin: 17px 0 8px;
  }

  input {
    width: 100%;
    height: 50px;
    border: 1px solid #e5e5dc;
    border-radius: 9px;
    padding: 0 14px;
    outline: none;
    background: white;
    font-size: 13px;
    color: #294233;
  }

  input:focus { border-color: #527653; }

  .password { position: relative; }

  .password input { padding-right: 85px; }

  .password button {
    position: absolute;
    top: 50%;
    right: 12px;
    transform: translateY(-50%);
    border: 0;
    background: transparent;
    color: #527653;
    font-size: 11px;
    font-weight: 700;
  }

  .submit {
    width: 100%;
    height: 53px;
    margin-top: 26px;
    background: #28523a;
    color: white;
    border: none;
    border-radius: 9px;
    font-weight: 800;
    cursor: pointer;
    transition: .2s;
  }

  .submit:hover:not(:disabled) {
    background: #1d402d;
    transform: translateY(-2px);
  }

  .submit:disabled { opacity: .6; }

  .switch {
    text-align: center;
    margin-top: 25px;
    color: #92988e;
    font-size: 12px;
  }

  .switch a {
    margin-left: 4px;
    color: #376044;
    font-weight: 800;
    text-decoration: none;
  }

  .secure {
    margin-top: 35px;
    text-align: center;
    color: #999e94;
    font-size: 10px;
  }

  .message {
    padding: 12px;
    border-radius: 8px;
    font-size: 12px;
    line-height: 1.6;
    margin-bottom: 15px;
  }

  .error { background: #fff0ed; color: #bc4d3d; }
  .success { background: #edf6ed; color: #377344; }

  @media(max-width: 750px) {
    .page { grid-template-columns: 1fr; }
    .left { display: none; }
    .right { min-height: 100vh; padding: 30px 22px; }

    .mobile-brand {
      display: block;
      margin-bottom: 40px;
      color: #28523a;
      font-size: 20px;
      font-weight: 800;
      text-decoration: none;
    }

    h2 { font-size: 32px; }
  }
</style>
