import React, { useMemo, useState } from 'react';
import { INTRO_COMIC_PAGES } from '../game/data.js';
import { formatShortRp, gameStore, useGameStore } from '../game/store.js';
import { bgm } from '../audio/bgm.js';
import { sfx } from '../audio/sfx.js';

export function IntroFlow() {
  const phase = useGameStore((s) => s.phase);
  const comicPage = useGameStore((s) => s.comicPage);

  const [setupStep, setSetupStep] = useState('welcome');
  const [kosName, setKosName] = useState('');
  const [ownerTitle, setOwnerTitle] = useState(null);
  const [ownerName, setOwnerName] = useState('');

  const existingSaves = useMemo(
    () => gameStore.listSaveSlots().filter((sl) => !sl.empty),
    [phase]
  );

  if (phase === 'intro') {
    const page = INTRO_COMIC_PAGES[comicPage] || INTRO_COMIC_PAGES[0];
    const isThreePanel = page.panels.length >= 3;

    return (
      <div
        className="intro-comic-screen"
        onClick={() => gameStore.advanceComic()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') gameStore.advanceComic();
        }}
      >
        <button
          type="button"
          className="intro-skip-btn"
          onClick={(e) => {
            e.stopPropagation();
            gameStore.skipComic();
          }}
        >
          Lewati
        </button>

        <div className="intro-comic-stack">
          {page.panels.map((panel, idx) => (
            <div
              key={idx}
              className={`intro-comic-panel ${isThreePanel ? 'is-compact' : ''}`.trim()}
              style={{ background: panel.bgGradient }}
            >
              <div className="intro-comic-caption">{panel.caption}</div>
              {panel.speechBubble && (
                <div className="intro-speech-bubble">{panel.speechBubble}</div>
              )}
              <div className="intro-emoji-stage" aria-hidden="true">
                {panel.emojis.map((em, eIdx) => (
                  <span
                    key={eIdx}
                    className="intro-emoji-item"
                    style={{
                      left: em.left,
                      top: em.top || '62%',
                      fontSize: `${em.size}px`,
                    }}
                  >
                    {em.icon}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="intro-cta-footer">
          <span>{page.ctaText}</span>
          <div className="intro-dots">
            {INTRO_COMIC_PAGES.map((p, idx) => (
              <span
                key={p.id}
                className={`intro-dot ${idx === comicPage ? 'active' : ''}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const cleanKosInput = kosName.trim();
  const cleanOwnerInput = ownerName.replace(/^(papi|mami)\s+/i, '').trim();
  const canStartKos = Boolean(cleanKosInput && ownerTitle && cleanOwnerInput);
  const fullOwnerPreview = ownerTitle
    ? `${ownerTitle} ${cleanOwnerInput || (ownerTitle === 'Mami' ? 'Sri' : 'Budi')}`
    : '-';

  const handleStart = (e) => {
    e.preventDefault();
    if (!canStartKos) return;
    bgm.init();
    bgm.play('day');
    gameStore.createNewKos(cleanKosInput, `${ownerTitle} ${cleanOwnerInput}`);
  };

  const handleContinueSave = (slotId) => {
    bgm.init();
    bgm.play('day');
    sfx.play('good');
    gameStore.loadFromSlot(slotId);
  };

  if (setupStep === 'welcome') {
    return (
      <div className="wizard-screen">
        <div className="wizard-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 52, lineHeight: 1 }}>🏠</div>
          <h1 className="wizard-title" style={{ marginBottom: 0 }}>
            Selamat datang, juragan kos!
          </h1>
          <p className="card-meta" style={{ fontSize: 13.5 }}>
            Mulai kos baru dari nol, atau lanjutkan progres permainanmu yang sudah tersimpan di perangkat ini.
          </p>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
            onClick={() => {
              sfx.play('click');
              setSetupStep('form');
            }}
          >
            🏠 Mulai kos baru
          </button>

          {existingSaves.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, marginTop: 2, textAlign: 'left' }}>
              <div className="stat-card-label" style={{ marginBottom: 8 }}>
                Lanjutkan Permainan Tersimpan
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {existingSaves.map((sl) => (
                  <button
                    key={sl.slotId}
                    type="button"
                    className="btn btn-ghost"
                    style={{ justifyContent: 'space-between', width: '100%' }}
                    onClick={() => handleContinueSave(sl.slotId)}
                  >
                    <span>
                      💾 {sl.kosName} (Lv {sl.level})
                    </span>
                    <span style={{ color: 'var(--brand)' }}>
                      Bln {sl.month} H{sl.day} · {formatShortRp(sl.cash)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="wizard-screen">
      <form className="wizard-card" onSubmit={handleStart}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, lineHeight: 1 }}>🏠</div>
          <h1 className="wizard-title">Buka kos baru</h1>
          <p className="card-meta" style={{ fontSize: 13 }}>
            Kasih nama kos, pilih gender, dan nama panggilanmu. Modal awal Rp 15jt, 3 kamar siap huni!
          </p>
        </div>

        <div>
          <label className="stat-card-label" style={{ display: 'block', marginBottom: 6, color: 'var(--text-primary)' }}>
            Nama kos
          </label>
          <input
            type="text"
            className="input-field"
            value={kosName}
            maxLength={28}
            onChange={(e) => setKosName(e.target.value)}
            placeholder="Kos Melati"
          />
        </div>

        <div>
          <label className="stat-card-label" style={{ display: 'block', marginBottom: 6, color: 'var(--text-primary)' }}>
            Kamu
          </label>
          <div className="wizard-gender-grid" role="radiogroup" aria-label="Kamu">
            {[
              { title: 'Mami', label: 'Perempuan', icon: '👩' },
              { title: 'Papi', label: 'Laki-laki', icon: '👨' },
            ].map((opt) => (
              <button
                key={opt.title}
                type="button"
                role="radio"
                aria-checked={ownerTitle === opt.title}
                className={`wizard-gender-btn ${ownerTitle === opt.title ? 'active' : ''}`}
                onClick={() => {
                  sfx.play('click');
                  setOwnerTitle(opt.title);
                }}
              >
                <span aria-hidden="true">{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="stat-card-label" style={{ display: 'block', marginBottom: 6, color: 'var(--text-primary)' }}>
            Nama panggilan
          </label>
          <div className="wizard-name-split">
            <div className="wizard-prefix-box" aria-hidden="true">
              {ownerTitle || '-'}
            </div>
            <input
              type="text"
              className="input-field"
              aria-label="Nama panggilan"
              value={ownerName}
              maxLength={18}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder={ownerTitle === 'Papi' ? 'Budi' : 'Sri'}
            />
          </div>
          <div className="card-meta" style={{ fontSize: 11.5, marginTop: 5 }}>
            {!ownerTitle ? (
              'Pilih gender dulu - sapaan Mami/Papi mengikuti gender.'
            ) : (
              <>
                Sapaan juragan di papan nama:{' '}
                <strong style={{ color: 'var(--brand-dark)' }}>{fullOwnerPreview}</strong>
              </>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={!canStartKos}
          style={{ padding: '12px 16px', fontSize: 15 }}
        >
          Buka kos
        </button>

        {existingSaves.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, marginTop: 2 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ width: '100%' }}
              onClick={() => setSetupStep('welcome')}
            >
              💾 Muat Permainan Tersimpan ({existingSaves.length})
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

export default IntroFlow;
