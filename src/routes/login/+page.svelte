
<script>
  import { goto } from '$app/navigation';
  import { supabase } from '$lib/supabase';

  let email = $state('');
  let password = $state('');
  let showPassword = $state(false);
  let loading = $state(false);
  let error = $state('');
  let success = $state('');

  async function login(event) {
    event.preventDefault();

    if (loading) return;

    error = '';
    success = '';

    if (!email.trim() || !password) {
      error = 'Email dan password wajib diisi.';
      return;
    }

    loading = true;

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });

      if (loginError) throw loginError;

      if (!data.session) {
        throw new Error('Sesi login tidak ditemukan.');
      }

      success = 'Login berhasil!';

      await goto('/dashboard');

    } catch (e) {
      error = e.message || 'Login gagal. Silakan coba kembali.';
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Masuk | Warung Digital</title>
  <meta name="description" content="Masuk ke akun Warung Digital." />
</svelte:head>

<div class="page">
  <div class="left">
    <a href="/" class="brand">
      <span class="logo">W.</span>
      Warung<span class="gold">Digital</span>
    </a>

    <div class="hero">
      <span class="tag">✦ MARKETPLACE PRODUK LOKAL</span>

      <h1>
        Selamat datang kembali di Warung Digital.
      </h1>

      <p>
        Belanja produk lokal berkualitas dan dukung
        pengrajin Indonesia dengan mudah.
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
  </div>

  <div class="right">
    <div class="form">
      <a href="/" class="mobile-brand">W. Warung Digital</a>

      <span class="eyebrow">SELAMAT DATANG</span>

      <h2>Masuk akun.</h2>

      <p class="subtitle">
        Masukkan email dan password untuk melanjutkan.
      </p>

      {#if error}
        <div class="message error">{error}</div>
      {/if}

      {#if success}
        <div class="message success">{success}</div>
      {/if}

      <form onsubmit={login}>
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
            placeholder="Masukkan password"
            bind:value={password}
            autocomplete="current-password"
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

        <button class="forgot" type="button" onclick={async () => {
          error = '';
          success = '';

          if (!email.trim()) {
            error = 'Masukkan email terlebih dahulu.';
            return;
          }

          loading = true;

          try {
            const { error: resetError } =
              await supabase.auth.resetPasswordForEmail(
                email.trim().toLowerCase(),
                {
                  redirectTo: window.location.origin + '/reset-password'
                }
              );

            if (resetError) throw resetError;

            success = 'Jika email terdaftar, link pemulihan akan dikirim.';
          } catch (e) {
            error = e.message;
          } finally {
            loading = false;
          }
        }} disabled={loading}>
          Lupa password?
        </button>

        <button class="submit" type="submit" disabled={loading}>
          {loading ? 'Memproses...' : 'Masuk Sekarang →'}
        </button>
      </form>

      <div class="switch">
        Belum memiliki akun?
        <a href="/register">Daftar gratis</a>
      </div>

      <div class="secure">🔒 Login aman menggunakan Supabase</div>
    </div>
  </div>
</div>

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) {
    margin: 0;
    font-family: Inter, Arial, sans-serif;
    background: #faf9f5;
    color: #294233;
  }

  .page {
    display: grid;
    grid-template-columns: 1fr 1fr;
    min-height: 100vh;
  }

  .left {
    background: #244b35;
    color: white;
    padding: 38px clamp(25px, 6vw, 80px);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    color: white;
    text-decoration: none;
    font-weight: 800;
    font-size: 21px;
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
    line-height: 1.8;
    font-size: 14px;
  }

  .art {
    height: 250px;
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

  .one { top: 15px; left: 15%; }
  .two { top: 55px; right: 12%; }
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
    font-size: 37px;
    letter-spacing: -1.5px;
    margin: 13px 0 8px;
  }

  .subtitle {
    color: #92988e;
    font-size: 13px;
    line-height: 1.7;
    margin-bottom: 30px;
  }

  label {
    display: block;
    font-size: 12px;
    font-weight: 700;
    margin: 20px 0 9px;
  }

  input {
    width: 100%;
    height: 52px;
    border: 1px solid #e5e5dc;
    border-radius: 9px;
    padding: 0 14px;
    outline: none;
    font-size: 13px;
    background: white;
    color: #294233;
  }

  input:focus { border-color: #527653; }

  .password {
    display: flex;
    position: relative;
  }

  .password input { padding-right: 80px; }

  .password button {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    border: 0;
    background: transparent;
    color: #527653;
    font-size: 11px;
    font-weight: 700;
  }

  .forgot {
    display: block;
    margin: 13px 0 22px auto;
    border: 0;
    background: transparent;
    color: #527653;
    font-weight: 700;
    font-size: 11px;
  }

  .submit {
    width: 100%;
    height: 53px;
    background: #28523a;
    color: white;
    border: 0;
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
    color: #92988e;
    font-size: 12px;
    margin-top: 28px;
  }

  .switch a {
    color: #376044;
    font-weight: 800;
    text-decoration: none;
    margin-left: 4px;
  }

  .secure {
    text-align: center;
    color: #999e94;
    font-size: 10px;
    margin-top: 38px;
  }

  .message {
    padding: 12px;
    border-radius: 8px;
    font-size: 12px;
    margin-bottom: 15px;
    line-height: 1.6;
  }

  .error { background: #fff0ed; color: #bc4d3d; }
  .success { background: #edf6ed; color: #377344; }

  @media(max-width: 750px) {
    .page { grid-template-columns: 1fr; }
    .left { display: none; }
    .right { min-height: 100vh; padding: 30px 22px; }
    .mobile-brand {
      display: block;
      margin-bottom: 50px;
      color: #28523a;
      font-size: 20px;
      font-weight: 800;
      text-decoration: none;
    }
    h2 { font-size: 32px; }
  }
</style>
