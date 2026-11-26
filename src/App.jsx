import React, { Component, useCallback, useEffect, useState } from 'react';
import { gameStore, useGameStore } from './game/store.js';
import { localApiRequest } from './game/localApi.js';
import { bgm } from './audio/bgm.js';
import { sfx } from './audio/sfx.js';
import { SkyBackdrop, VisualAtmosphere } from './components/VisualAtmosphere.jsx';
import { IsometricWorld } from './world/IsometricWorld.jsx';
import { IntroFlow } from './components/IntroFlow.jsx';
import { HudOverlay } from './components/HudOverlay.jsx';
import {
  ApplicantsModal,
  KosModal,
  LockedFloorModal,
  RoomDrawer,
} from './components/RoomModals.jsx';
import {
  ExpansionModal,
  FacilitiesModal,
  LandLotModal,
  WarungModal,
} from './components/BusinessModals.jsx';
import {
  InvestasiModal,
  JudolModal,
  KeuanganModal,
  PinjamanModal,
} from './components/FinanceModals.jsx';
import { HiasKosSheet, PesanModal } from './components/LifestyleModals.jsx';
import {
  BankruptcyModal,
  DevSandboxModal,
  EventDecisionModal,
  KabarModal,
  KosJogjaModal,
  LevelUpModal,
  MenuModal,
  MisiModal,
  MonthlyReportModal,
  OfflineReportModal,
  PaketJuraganModal,
  PeringkatModal,
  ReputasiModal,
  TipsModal,
  TokoModal,
  TukangModal,
  YangBaruModal,
} from './components/SystemModals.jsx';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kendala tak terduga pada tampilan aplikasi.',
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary menangkap kendala:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="wizard-screen">
          <div className="wizard-card" style={{ textAlign: 'center', alignItems: 'center' }}>
            <div style={{ fontSize: 48 }}>🏠</div>
            <h1 className="font-display" style={{ fontSize: 22, color: 'var(--danger)' }}>
              Ups, Papi Kos Simulator Mengalami Kendala
            </h1>
            <p className="card-meta">{this.state.errorMessage}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  gameStore.resetGame();
                  this.setState({ hasError: false, errorMessage: '' });
                }}
              >
                Reset Sesi Darurat
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PapiKosAppContent() {
  const phase = useGameStore((s) => s.phase);
  const speed = useGameStore((s) => s.speed);
  const visualHD = useGameStore((s) => s.visualHD);
  const isNight = useGameStore((s) => s.isNight);
  const isBankrupt = useGameStore((s) => s.isBankrupt);
  const pendingLevelUps = useGameStore((s) => s.pendingLevelUps);
  const lastMonthlyReport = useGameStore((s) => s.lastMonthlyReport);
  const lastOfflineReport = useGameStore((s) => s.lastOfflineReport);
  const toasts = useGameStore((s) => s.toasts);

  const [activeModal, setActiveModal] = useState(null);
  const [kosInitialTab, setKosInitialTab] = useState('ringkasan');
  const [pinjamanInitialTab, setPinjamanInitialTab] = useState('bank');
  const [drawerRoom, setDrawerRoom] = useState(null);
  const [lockedFloorCtx, setLockedFloorCtx] = useState(null);
  const [applicantTarget, setApplicantTarget] = useState({ propertyId: 'kos_utama', roomId: null });
  const [selectedLotId, setSelectedLotId] = useState(null);
  const [chatTarget, setChatTarget] = useState({ propertyId: null, roomId: null });
  const [activeEvent, setActiveEvent] = useState(null);
  const [previewPaintId, setPreviewPaintId] = useState(null);
  const [previewCosmetic, setPreviewCosmetic] = useState(null);

  const hasToasts = (toasts || []).length > 0;

  // 0. Toast auto-dismiss on wall-clock time (works even while paused or in Hias Kos)
  useEffect(() => {
    if (!hasToasts) return undefined;
    const id = setInterval(() => gameStore.pruneToasts(4500), 700);
    return () => clearInterval(id);
  }, [hasToasts]);

  // 1. Main simulation ticker (4 ticks/sec) - paused while tab is hidden so offline catchup tracks exact wall time
  useEffect(() => {
    if (phase !== 'playing' || speed === 0) return undefined;
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      gameStore.tick(0.25);
    }, 250);
    return () => clearInterval(id);
  }, [phase, speed]);

  // 2. Auto-sync BGM day/night theme
  useEffect(() => {
    bgm.setTheme(isNight ? 'night' : 'day');
  }, [isNight]);

  // 3. Lifecycle autosave flush (close/hide/background) & offline wake-up catchup
  useEffect(() => {
    if (phase !== 'playing') return undefined;

    const handleFlush = () => {
      gameStore.flushAutosave();
    };

    const handleResume = () => {
      gameStore.syncOfflineCatchup();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        gameStore.flushAutosave();
      } else {
        gameStore.syncOfflineCatchup();
      }
    };

    const handlePageShow = () => {
      gameStore.syncOfflineCatchup();
    };

    window.addEventListener('pagehide', handleFlush);
    window.addEventListener('beforeunload', handleFlush);
    window.addEventListener('blur', handleFlush);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Ensure current playing state is immediately persisted
    gameStore.flushAutosave();

    const id = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      gameStore.flushAutosave();
      localApiRequest('/api/game/sync', {
        body: {
          slotId: 'autosave',
          payload: gameStore.exportSaveJson(),
        },
      }).catch((err) => console.error('Autosave sync gagal:', err));
    }, 30_000);

    return () => {
      clearInterval(id);
      window.removeEventListener('pagehide', handleFlush);
      window.removeEventListener('beforeunload', handleFlush);
      window.removeEventListener('blur', handleFlush);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [phase]);

  const handleOpenModal = useCallback((modalKey) => {
    setDrawerRoom(null);
    setActiveEvent(null);
    if (modalKey !== 'hias') {
      setPreviewPaintId(null);
      setPreviewCosmetic(null);
    }
    if (modalKey === 'kos:akun') {
      if (activeModal === 'kos' && kosInitialTab === 'akun') {
        setActiveModal(null);
        return;
      }
      setKosInitialTab('akun');
      setActiveModal('kos');
      return;
    }
    if (modalKey === 'kos') {
      if (activeModal === 'kos' && kosInitialTab === 'ringkasan') {
        setActiveModal(null);
        return;
      }
      setKosInitialTab('ringkasan');
      setActiveModal('kos');
      return;
    }
    if (modalKey === 'pinjaman:bank' || modalKey === 'pinjaman') {
      if (activeModal === 'pinjaman' && pinjamanInitialTab === 'bank') {
        setActiveModal(null);
        return;
      }
      setPinjamanInitialTab('bank');
      setActiveModal('pinjaman');
      return;
    }
    if (modalKey === 'pinjaman:pinjol') {
      if (activeModal === 'pinjaman' && pinjamanInitialTab === 'pinjol') {
        setActiveModal(null);
        return;
      }
      setPinjamanInitialTab('pinjol');
      setActiveModal('pinjaman');
      return;
    }
    if (modalKey === 'properties') {
      setActiveModal((prev) => (prev === 'expansion' ? null : 'expansion'));
      return;
    }
    if (modalKey === 'kavling') {
      setActiveModal((prev) => (prev === 'landlot' ? null : 'landlot'));
      return;
    }
    if (modalKey === 'floors') {
      const nextFloor = (gameStore.getState().properties?.kos_utama?.floors || 1) + 1;
      setLockedFloorCtx({ propertyId: 'kos_utama', floorNumber: nextFloor });
      setActiveModal((prev) => (prev === 'lockedFloor' ? null : 'lockedFloor'));
      return;
    }
    if (modalKey !== 'applicants') {
      setApplicantTarget({ propertyId: 'kos_utama', roomId: null });
    }
    if (modalKey !== 'pesan') {
      setChatTarget({ propertyId: null, roomId: null });
    }
    setActiveModal((prev) => (prev === modalKey ? null : modalKey));
  }, [activeModal, kosInitialTab, pinjamanInitialTab]);

  const handleCloseModal = useCallback(() => {
    setActiveModal(null);
    setPreviewPaintId(null);
    setPreviewCosmetic(null);
  }, []);

  const handleSelectRoom = useCallback((propertyId, roomId) => {
    sfx.play('click');
    setActiveModal(null);
    setPreviewPaintId(null);
    setPreviewCosmetic(null);
    setDrawerRoom({ propertyId, roomId });
  }, []);

  const handleClickLockedFloor = useCallback((propertyId, floorNumber) => {
    sfx.play('click');
    setDrawerRoom(null);
    setLockedFloorCtx({ propertyId, floorNumber });
    setActiveModal('lockedFloor');
  }, []);

  const handleSelectLot = useCallback((lotId) => {
    sfx.play('click');
    setDrawerRoom(null);
    setSelectedLotId(lotId);
    setActiveModal('landlot');
  }, []);

  const handleOpenApplicantsForRoom = useCallback((propertyId, roomId) => {
    setDrawerRoom(null);
    setApplicantTarget({ propertyId, roomId });
    setActiveModal('applicants');
  }, []);

  const handleOpenChatForRoom = useCallback((propertyId, roomId) => {
    setDrawerRoom(null);
    setChatTarget({ propertyId, roomId });
    setActiveModal('pesan');
  }, []);

  const isHiasOpen = activeModal === 'hias';
  const rootClass = `app-root ${visualHD ? 'visual-hd' : ''} ${isNight ? 'is-night' : ''}`.trim();

  return (
    <div className={rootClass}>
      {/* Layer 0: Dynamic Sky Backdrop */}
      <SkyBackdrop />

      {/* Layer 1: True 2:1 Isometric PixiJS v8 Neighborhood World */}
      <IsometricWorld
        onSelectRoom={handleSelectRoom}
        onClickLockedFloor={handleClickLockedFloor}
        onOpenModal={handleOpenModal}
        onSelectLot={handleSelectLot}
        focusedRoom={drawerRoom}
        isHiasOpen={isHiasOpen}
        previewPaintId={previewPaintId}
        previewCosmetic={previewCosmetic}
      />

      {/* Layer 2: Golden Hour / Night Tint, Rain, Fireflies & Juicy Confetti/Coin Particles */}
      <VisualAtmosphere />

      {/* Layer 3: Intro Flow OR Gameplay HUD + Room Sheet + Hias Sheet + Modals */}
      {phase !== 'playing' ? (
        <>
          {phase === 'setup' && (
            <HudOverlay
              onOpenModal={handleOpenModal}
              activeModal={activeModal}
              hasRoomOpen={false}
              isSetupPreview
            />
          )}
          <IntroFlow />
        </>
      ) : (
        <>
          {/* Hide HUD while Hias Kos live editor is open (1:1 step_24_shot_3_modal_hias_kos.png) */}
          {!isHiasOpen && (
            <HudOverlay
              onOpenModal={handleOpenModal}
              onSelectRoom={handleSelectRoom}
              onSelectLot={handleSelectLot}
              activeModal={activeModal}
              hasRoomOpen={Boolean(drawerRoom)}
              hasBlockingOverlay={Boolean(
                activeModal ||
                  activeEvent ||
                  isBankrupt ||
                  lastOfflineReport ||
                  lastMonthlyReport ||
                  (pendingLevelUps && pendingLevelUps.length > 0)
              )}
            />
          )}

          {/* Right-Side Room Sheet (1:1 PapiKos) */}
          {drawerRoom && !activeModal && (
            <RoomDrawer
              propertyId={drawerRoom.propertyId}
              roomId={drawerRoom.roomId}
              onClose={() => setDrawerRoom(null)}
              onChangeRoom={(propId, rId) => setDrawerRoom({ propertyId: propId, roomId: rId })}
              onOpenApplicants={handleOpenApplicantsForRoom}
              onOpenChat={handleOpenChatForRoom}
              onSelectEvent={(ev) => {
                setDrawerRoom(null);
                setActiveEvent(ev);
              }}
            />
          )}

          {/* Hias Kos Live Bottom-Sheet Editor */}
          {isHiasOpen && (
            <HiasKosSheet
              previewCosmetic={previewCosmetic}
              onPreviewCosmetic={setPreviewCosmetic}
              previewPaintId={previewPaintId}
              onPreviewPaint={setPreviewPaintId}
              onClose={handleCloseModal}
            />
          )}

          {/* Core Modals */}
          {activeModal === 'kos' && (
            <KosModal
              initialTab={kosInitialTab}
              onClose={handleCloseModal}
              onSelectRoom={handleSelectRoom}
              onOpenModal={handleOpenModal}
            />
          )}

          {activeModal === 'applicants' && (
            <ApplicantsModal
              targetPropertyId={applicantTarget.propertyId}
              targetRoomId={applicantTarget.roomId}
              onClose={handleCloseModal}
            />
          )}

          {activeModal === 'lockedFloor' && lockedFloorCtx && (
            <LockedFloorModal
              propertyId={lockedFloorCtx.propertyId}
              floorNumber={lockedFloorCtx.floorNumber}
              onClose={handleCloseModal}
            />
          )}

          {activeModal === 'facilities' && (
            <FacilitiesModal
              onClose={handleCloseModal}
              onOpenWarung={() => handleOpenModal('warung')}
            />
          )}

          {activeModal === 'warung' && <WarungModal onClose={handleCloseModal} />}

          {activeModal === 'landlot' && (
            <LandLotModal initialLotId={selectedLotId} onClose={handleCloseModal} />
          )}

          {activeModal === 'expansion' && (
            <ExpansionModal
              onClose={handleCloseModal}
              onSelectRoom={handleSelectRoom}
              onClickLockedFloor={handleClickLockedFloor}
            />
          )}

          {activeModal === 'keuangan' && (
            <KeuanganModal
              onClose={handleCloseModal}
              onOpenPinjaman={() => handleOpenModal('pinjaman')}
            />
          )}

          {activeModal === 'pinjaman' && (
            <PinjamanModal initialTab={pinjamanInitialTab} onClose={handleCloseModal} />
          )}
          {activeModal === 'judol' && <JudolModal onClose={handleCloseModal} />}
          {activeModal === 'investasi' && <InvestasiModal onClose={handleCloseModal} />}
          {activeModal === 'jogja' && <KosJogjaModal onClose={handleCloseModal} />}
          {activeModal === 'yangbaru' && <YangBaruModal onClose={handleCloseModal} />}

          {activeModal === 'pesan' && (
            <PesanModal
              initialPropertyId={chatTarget.propertyId}
              initialRoomId={chatTarget.roomId}
              onClose={handleCloseModal}
            />
          )}

          {activeModal === 'misi' && <MisiModal onClose={handleCloseModal} />}
          {activeModal === 'toko' && (
            <TokoModal
              onClose={handleCloseModal}
              onOpenJuragan={() => handleOpenModal('juragan')}
            />
          )}
          {activeModal === 'juragan' && <PaketJuraganModal onClose={handleCloseModal} />}
          {activeModal === 'peringkat' && <PeringkatModal onClose={handleCloseModal} />}
          {activeModal === 'tukang' && <TukangModal onClose={handleCloseModal} />}
          {activeModal === 'reputasi' && <ReputasiModal onClose={handleCloseModal} />}
          {activeModal === 'tips' && <TipsModal onClose={handleCloseModal} />}

          {activeModal === 'kabar' && (
            <KabarModal
              onClose={handleCloseModal}
              onSelectEvent={(ev) => {
                setActiveModal(null);
                setActiveEvent(ev);
              }}
            />
          )}

          {activeEvent && (
            <EventDecisionModal eventItem={activeEvent} onClose={() => setActiveEvent(null)} />
          )}

          {activeModal === 'menu' && (
            <MenuModal onClose={handleCloseModal} onOpenModal={handleOpenModal} />
          )}

          {activeModal === 'dev' && (
            <DevSandboxModal
              onClose={handleCloseModal}
              onOpenSave={() => handleOpenModal('kos:akun')}
            />
          )}

          {/* System Celebration & Recovery Overlays */}
          {!activeModal && !activeEvent && pendingLevelUps && pendingLevelUps.length > 0 && (
            <LevelUpModal
              pendingLevelUps={pendingLevelUps}
              onClaim={() => gameStore.claimLevelUp()}
            />
          )}

          {lastMonthlyReport && !lastOfflineReport && (
            <MonthlyReportModal
              report={lastMonthlyReport}
              onClose={() => gameStore.dismissMonthlyReport()}
            />
          )}

          {lastOfflineReport && (
            <OfflineReportModal
              report={lastOfflineReport}
              onClose={() => gameStore.dismissOfflineReport()}
            />
          )}

          {isBankrupt && (
            <BankruptcyModal onOpenDev={() => handleOpenModal('dev')} />
          )}
        </>
      )}

      {/* Root-level Toast Stack (above Modals, Hias Kos & Room Sheet at z-index 35) */}
      {phase === 'playing' && toasts && toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.slice(-3).map((t) => (
            <div key={t.id} className={`toast-item ${t.kind || ''}`}>
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <PapiKosAppContent />
    </ErrorBoundary>
  );
}

export default App;
