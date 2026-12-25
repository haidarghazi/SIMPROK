import React, { useState } from 'react';
import { SaungLogo } from '../components/SaungLogo.jsx';
import { HeroArtwork } from '../components/HeroArtwork.jsx';
import { InfoModal } from '../components/InfoModal.jsx';
import {
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRightIcon,
  CheckIcon,
  AlertIcon,
} from '../components/Icons.jsx';
import { loginRequest, saveSession } from '../services/api.js';

const MODAL_CONTENT = {
  forgot: {
    title: 'Atur Ulang Kata Sandi',
    content: (
      <>
        <p>
          Untuk menjaga keamanan akun proyek Saung Digital, pengaturan ulang kata sandi dikelola oleh{' '}
          <strong>Admin / Owner Studio</strong> melalui modul Manajemen Pengguna.
        </p>
        <div className="modal-info-box">
          <div><strong>Email Admin:</strong> saungdigital2018@gmail.com</div>
          <div><strong>WhatsApp:</strong> +62 813-1926-1700</div>
        </div>
      </>
    ),
  },
  contact: {
    title: 'Butuh Akses Akun Baru?',
    content: (
      <>
        <p>
          Pembuatan akun baru untuk <strong>Tim Studio</strong> maupun <strong>Klien</strong> dilakukan oleh
          Admin Studio agar hak akses proyek tetap aman dan terkontrol.
        </p>
        <div className="modal-info-box">
          <div><strong>PIC:</strong> Ibrahim Irsyad (Owner / Founder)</div>
          <div><strong>Email:</strong> saungdigital2018@gmail.com</div>
          <div><strong>WhatsApp:</strong> +62 813-1926-1700</div>
          <div><strong>Alamat:</strong> Cimanggis, Kota Depok, Jawa Barat</div>
        </div>
      </>
    ),
  },
  privacy: {
    title: 'Bantuan & Kebijakan Privasi',
    content: (
      <>
        <p>
          SIMPROK melindungi setiap sesi login menggunakan hash kata sandi (<strong>bcrypt</strong>), token
          sesi terenkripsi (<strong>JWT</strong>), serta pembatasan akses berbasis peran sehingga klien hanya
          dapat melihat proyek miliknya sendiri.
        </p>
        <p>
          Jika mengalami kendala saat masuk ke portal, pastikan Anda memilih tab yang sesuai antara{' '}
          <strong>Tim Studio / Admin</strong> dan <strong>Portal Klien</strong>.
        </p>
      </>
    ),
  },
};

export function LoginPage({ onLoginSuccess }) {
  const [portal, setPortal] = useState('studio');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeModal, setActiveModal] = useState(null);

  const isStudio = portal === 'studio';

  function handlePortalChange(nextPortal) {
    setPortal(nextPortal);
    setErrorMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Mohon lengkapi email dan kata sandi terlebih dahulu.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMessage('Format email tidak valid. Contoh: nama@saungdigital.id');
      return;
    }

    setIsLoading(true);
    try {
      const response = await loginRequest({
        email: trimmedEmail,
        password,
        portal,
        rememberMe,
      });

      const { accessToken, user, redirectTo } = response.data;
      saveSession({ accessToken, user, rememberMe });
      onLoginSuccess({ user, redirectTo, accessToken });
    } catch (err) {
      setErrorMessage(err.message || 'Login gagal. Silakan periksa kembali kredensial Anda.');
    } finally {
      setIsLoading(false);
    }
  }

  const modalData = activeModal ? MODAL_CONTENT[activeModal] : null;

  return (
    <main className="login-page">
      {/* Left Panel: Clean white login form */}
      <section className="login-left" aria-label="Formulir masuk SIMPROK">
        <header className="login-topbar">
          <SaungLogo size={30} />
          <span className="version-tag">v1.0</span>
        </header>

        <div className="login-form-wrapper">
          <div className="login-heading-group">
            <h1 className="login-title">Masuk ke ruang kerja</h1>
            <p className="login-subtitle">
              Kelola progres proyek, tinjau aset desain, dan pantau tagihan dalam satu portal terpadu.
            </p>
          </div>

          {/* Segmented Portal Switcher */}
          <div className="portal-tabs" role="tablist" aria-label="Pilih portal masuk">
            <button
              type="button"
              role="tab"
              aria-selected={isStudio}
              className={`portal-tab ${isStudio ? 'is-active' : ''}`}
              onClick={() => handlePortalChange('studio')}
            >
              Tim Studio / Admin
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isStudio}
              className={`portal-tab ${!isStudio ? 'is-active' : ''}`}
              onClick={() => handlePortalChange('klien')}
            >
              Portal Klien
            </button>
          </div>

          {/* Error Feedback Banner */}
          {errorMessage && (
            <div className="error-banner" role="alert" aria-live="polite">
              <AlertIcon className="error-banner-icon" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label htmlFor="login-email" className="field-label">
                {isStudio ? 'Email Kerja' : 'Email Klien'}
              </label>
              <div className="input-shell">
                <span className="input-prefix" aria-hidden="true">
                  <MailIcon />
                </span>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder={isStudio ? 'mumtaaz@saungdigital.id' : 'klien@nusantaracoffee.id'}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={isLoading}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="login-password" className="field-label">
                  Kata Sandi
                </label>
                <button
                  type="button"
                  className="text-link-accent"
                  onClick={() => setActiveModal('forgot')}
                >
                  Lupa kata sandi?
                </button>
              </div>
              <div className="input-shell">
                <span className="input-prefix" aria-hidden="true">
                  <LockIcon />
                </span>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={isLoading}
                  required
                />
                <button
                  type="button"
                  className="input-suffix-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <label className="remember-row">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isLoading}
                className="remember-native"
              />
              <span className={`remember-circle ${rememberMe ? 'is-checked' : ''}`} aria-hidden="true">
                {rememberMe && <CheckIcon />}
              </span>
              <span className="remember-label">Ingat sesi di perangkat ini</span>
            </label>

            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>{isStudio ? 'Masuk ke Dasbor Admin' : 'Masuk ke Portal Klien'}</span>
                  <ArrowRightIcon />
                </>
              )}
            </button>
          </form>

          <div className="help-divider" />
          <div className="help-row">
            <span className="help-muted">Butuh akses akun baru?</span>
            <button type="button" className="help-link" onClick={() => setActiveModal('contact')}>
              Hubungi Admin Studio
            </button>
          </div>
        </div>

        <footer className="login-footer">
          <span>© 2026 Saung Digital</span>
          <button type="button" className="footer-link" onClick={() => setActiveModal('privacy')}>
            Bantuan &amp; Kebijakan Privasi
          </button>
        </footer>
      </section>

      {/* Right Panel: Dark 3D geometric artwork & overview stats */}
      <aside className="login-right" aria-label="Informasi platform SIMPROK">
        <HeroArtwork />
        <div className="hero-content">
          <div className="hero-badge">Deadline Rilis &bull; 09 Des 2026</div>
          <h2 className="hero-headline">
            Satu pusat kendali untuk tim kreatif dan klien.
          </h2>
          <p className="hero-description">
            Dari wireframe awal hingga serah terima aset final—setiap milestone, diskusi revisi, dan
            faktur tercatat rapi dan transparan.
          </p>
          <div className="hero-divider" />
          <div className="hero-stats">
            <div className="stat-item">
              <span className="stat-value">14</span>
              <span className="stat-label">Proyek Aktif</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">22</span>
              <span className="stat-label">Klien Terhubung</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">98%</span>
              <span className="stat-label">Tepat Waktu</span>
            </div>
          </div>
        </div>
      </aside>

      <InfoModal
        isOpen={Boolean(modalData)}
        title={modalData?.title || ''}
        onClose={() => setActiveModal(null)}
      >
        {modalData?.content}
      </InfoModal>
    </main>
  );
}
