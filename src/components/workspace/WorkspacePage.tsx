import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Disc3,
  ExternalLink,
  LampDesk,
  Monitor,
  Music2,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { Locale } from '../../data/profile';
import {
  RoomHotspotId,
  RoomTimeState,
  TIME_STATE_META,
  WORKSPACE_UI_LABELS,
  getHotspotDialogue,
  getVietnamClockInfo,
} from '../../data/workspace';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useSpotifyStatus } from '../../hooks/useSpotifyStatus';
import { WorkspaceRoom } from './WorkspaceRoom';
import { FavoriteGamesCard } from './FavoriteGamesCard';
import { PokemonPackSection } from '../sections/PokemonPackSection';

interface WorkspacePageProps {
  locale: Locale;
}

type TimeOverrideMode = RoomTimeState | 'auto';

const TIME_STATE_ORDER: RoomTimeState[] = [
  'waking',
  'working',
  'late_night',
  'sleeping',
];

function renderSpeakerIcon(hotspot: RoomHotspotId | null): React.ReactNode {
  const iconClass = 'h-3 w-3 shrink-0 text-folio-muted';
  if (hotspot === 'lamp') {
    return <LampDesk className={iconClass} aria-hidden="true" />;
  }
  if (hotspot === 'speakers') {
    return <Volume2 className={iconClass} aria-hidden="true" />;
  }
  if (hotspot === 'monitor') {
    return <Monitor className={iconClass} aria-hidden="true" />;
  }
  if (hotspot === null) {
    return <Clock className={iconClass} aria-hidden="true" />;
  }
  return <Sparkles className={iconClass} aria-hidden="true" />;
}

const WorkspacePage: React.FC<WorkspacePageProps> = ({ locale }) => {
  const shouldReduceMotion = usePrefersReducedMotion();
  const t = WORKSPACE_UI_LABELS[locale];
  const pausedBadgeLabel = t.spotifyPausedBadge;

  const [vnClock, setVnClock] = useState(() => getVietnamClockInfo());
  const [timeOverride, setTimeOverride] = useState<TimeOverrideMode>('auto');
  const activeTimeState: RoomTimeState =
    timeOverride === 'auto' ? vnClock.timeState : timeOverride;

  const [lampOn, setLampOn] = useState<boolean>(
    () => activeTimeState === 'late_night'
  );
  const [selectedHotspot, setSelectedHotspot] = useState<RoomHotspotId | null>(
    null
  );
  const [artLoadFailed, setArtLoadFailed] = useState(false);

  const prevTimeStateRef = useRef<RoomTimeState>(activeTimeState);
  const typingTimerRef = useRef<number | null>(null);

  const {
    track,
    progressRatio,
    elapsedLabel,
    durationLabel,
    isDemoActive,
    toggleDemo,
  } = useSpotifyStatus(true);

  const isMusicActive = Boolean(track && track.isPlaying);
  const isTrackPaused = Boolean(
    track && !track.isPlaying && track.isPaused !== false
  );

  useEffect(() => {
    const refreshClock = () => {
      if (document.visibilityState !== 'visible') return;
      setVnClock(getVietnamClockInfo());
    };

    const intervalId = window.setInterval(refreshClock, 15000);
    document.addEventListener('visibilitychange', refreshClock);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshClock);
    };
  }, []);

  useEffect(() => {
    if (prevTimeStateRef.current !== activeTimeState) {
      prevTimeStateRef.current = activeTimeState;
      setLampOn(activeTimeState === 'late_night');
    }
  }, [activeTimeState]);

  useEffect(() => {
    setArtLoadFailed(false);
  }, [track?.albumArtUrl]);

  const fullDialogue = useMemo(() => {
    if (selectedHotspot) {
      return getHotspotDialogue(selectedHotspot, activeTimeState, locale, {
        lampOn,
        spotifyTrack: track,
      });
    }
    return TIME_STATE_META[activeTimeState].hint[locale];
  }, [selectedHotspot, activeTimeState, locale, lampOn, track]);

  const [typedCount, setTypedCount] = useState<number>(() =>
    shouldReduceMotion ? fullDialogue.length : 0
  );

  useEffect(() => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (shouldReduceMotion) {
      setTypedCount(fullDialogue.length);
      return;
    }

    setTypedCount(0);
    const stepSize = fullDialogue.length > 100 ? 2 : 1;

    typingTimerRef.current = window.setInterval(() => {
      setTypedCount((prev) => {
        const next = Math.min(fullDialogue.length, prev + stepSize);
        if (next >= fullDialogue.length && typingTimerRef.current !== null) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        return next;
      });
    }, 18);

    return () => {
      if (typingTimerRef.current !== null) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [fullDialogue, shouldReduceMotion]);

  const handleSelectTimeMode = (mode: TimeOverrideMode) => {
    setTimeOverride(mode);
    setSelectedHotspot(null);
  };

  const handleSelectHotspot = (id: RoomHotspotId) => {
    if (id === 'lamp') {
      setLampOn((prev) => !prev);
    }
    setSelectedHotspot(id);
  };

  const handleToggleLamp = () => {
    setLampOn((prev) => !prev);
  };

  const handleSkipDialogue = () => {
    if (typedCount >= fullDialogue.length) return;
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypedCount(fullDialogue.length);
  };

  const activeSpeakerLabel = selectedHotspot
    ? t.hotspotNames[selectedHotspot]
    : TIME_STATE_META[activeTimeState].label[locale];

  const isTypingDone = typedCount >= fullDialogue.length;
  const progressPercent = Math.round(
    Math.min(1, Math.max(0, progressRatio)) * 100
  );

  return (
    <>
      <section
        id="playground"
        className="folio-section overflow-x-clip !pb-12 !pt-5 sm:!pb-14 lg:!pt-6"
        aria-labelledby="playground-heading"
      >
        <div className="folio-container">
          <div className="folio-section-header !mb-3 grid grid-cols-1 gap-3 !pb-3 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 font-mono text-[11.5px] font-semibold text-folio-muted">
                <Sparkles
                  className="h-3.5 w-3.5 text-folio-ink"
                  aria-hidden="true"
                />
                <span className="folio-index-label">{t.sectionTag}</span>
              </div>
              <h1 id="playground-heading" className="folio-section-heading">
                {t.title}
              </h1>
            </div>

          <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
            <div className="inline-flex min-h-[36px] items-center gap-2 rounded-none border border-folio-border bg-folio-surface px-3 py-1 font-mono text-[11.5px] font-semibold text-folio-ink shadow-soft">
              <Clock className="h-3.5 w-3.5 text-folio-ink" aria-hidden="true" />
              <span className="tabular-nums">{vnClock.formattedTime}</span>
              <span className="text-folio-faint">{t.gmtSuffix}</span>
            </div>

            <button
              type="button"
              onClick={handleToggleLamp}
              aria-pressed={lampOn}
              className={`inline-flex min-h-[36px] items-center gap-2 rounded-none border px-3 py-1 font-mono text-[11.5px] font-semibold transition-colors duration-150 active:scale-[0.98] ${
                lampOn
                  ? 'border-folio-strong bg-folio-surface text-folio-heading shadow-soft'
                  : 'border-folio-border bg-folio-elevated text-folio-muted hover:border-folio-strong hover:text-folio-ink'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-none ${
                  lampOn ? 'bg-folio-gyellow' : 'bg-folio-faint/40'
                }`}
                aria-hidden="true"
              />
              <LampDesk className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.lampToggleBtn}</span>
              <span className="text-folio-muted">
                {lampOn ? t.lampOnLabel : t.lampOffLabel}
              </span>
            </button>
          </div>
        </div>

        <div
          role="group"
          aria-label={
            locale === 'vi' ? 'Chọn khung giờ căn phòng' : 'Room time presets'
          }
          className="mb-3 flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => handleSelectTimeMode('auto')}
            aria-pressed={timeOverride === 'auto'}
            className={`min-h-[34px] rounded-none border px-3 py-1 font-mono text-[11.5px] transition-colors duration-150 active:scale-[0.98] ${
              timeOverride === 'auto'
                ? 'border-folio-strong bg-folio-surface font-semibold text-folio-heading shadow-soft'
                : 'border-folio-border bg-folio-elevated text-folio-muted hover:border-folio-strong hover:text-folio-ink'
            }`}
          >
            {t.autoModeLabel}
          </button>

          {TIME_STATE_ORDER.map((stateId) => {
            const isActive = timeOverride === stateId;
            return (
              <button
                key={stateId}
                type="button"
                onClick={() => handleSelectTimeMode(stateId)}
                aria-pressed={isActive}
                className={`min-h-[34px] rounded-none border px-3 py-1 font-mono text-[11.5px] transition-colors duration-150 active:scale-[0.98] ${
                  isActive
                    ? 'border-folio-strong bg-folio-surface font-semibold text-folio-heading shadow-soft'
                    : 'border-folio-border bg-folio-elevated text-folio-muted hover:border-folio-strong hover:text-folio-ink'
                }`}
              >
                <span>{TIME_STATE_META[stateId].label[locale]}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-3 lg:col-span-8">
            <WorkspaceRoom
              timeState={activeTimeState}
              lampOn={lampOn}
              isMusicActive={isMusicActive}
              selectedHotspot={selectedHotspot}
              onSelectHotspot={handleSelectHotspot}
              locale={locale}
            />

            <div
              onClick={handleSkipDialogue}
              className={`pokemon-gba-dialog min-h-[68px] px-3.5 py-2.5 sm:px-4 sm:py-3 ${
                isTypingDone ? '' : 'cursor-pointer'
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-tag)] border border-folio-border bg-folio-elevated px-2 py-0.5 font-mono text-[10.5px] font-semibold text-folio-ink">
                  {renderSpeakerIcon(selectedHotspot)}
                  <span>{activeSpeakerLabel}</span>
                </span>

                <span className="font-mono text-[10.5px] tabular-nums text-folio-faint">
                  {TIME_STATE_META[activeTimeState].hours}
                </span>
              </div>

              <div className="relative pr-5 font-mono text-xs leading-relaxed text-folio-ink sm:text-[13px]">
                <span className="sr-only" aria-live="polite">
                  {fullDialogue}
                </span>
                <span aria-hidden="true">{fullDialogue.slice(0, typedCount)}</span>
                {isTypingDone && (
                  <span
                    aria-hidden="true"
                    className="gba-dialog-caret absolute bottom-0 right-0 font-mono text-xs text-folio-gblue"
                  >
                    ▼
                  </span>
                )}
              </div>
            </div>
          </div>

          <aside className="flex flex-col gap-4 lg:col-span-4">
            <div className="folio-card google-gradient-hover-border flex flex-col gap-3.5 !p-4 sm:!p-5">
              <div className="flex items-center justify-between gap-2 border-b border-folio-border pb-2.5">
                <div className="flex min-w-0 items-center gap-2 font-mono text-[11.5px] font-semibold text-folio-ink">
                  <Music2
                    className="h-3.5 w-3.5 shrink-0 text-folio-ink"
                    aria-hidden="true"
                  />
                  <span className="truncate">{t.spotifyHeader}</span>
                </div>

                {isMusicActive && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-none border border-folio-border bg-folio-elevated px-2 py-0.5 font-mono text-[10.5px] font-semibold text-folio-ink">
                    <span className="inline-flex h-2 w-2 rounded-none bg-folio-ggreen" aria-hidden="true" />
                    <span>
                      {track?.isDemo ? t.spotifyDemoBadge : t.spotifyLiveBadge}
                    </span>
                  </span>
                )}

                {isTrackPaused && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-none border border-folio-gyellow/40 bg-folio-elevated px-2 py-0.5 font-mono text-[10.5px] font-semibold text-folio-ink">
                    <span
                      className="h-2 w-2 rounded-none bg-folio-gyellow"
                      aria-hidden="true"
                    />
                    <span>{pausedBadgeLabel}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {track?.albumArtUrl && !artLoadFailed ? (
                  <img
                    src={track.albumArtUrl}
                    alt={track.album ?? track.title}
                    onError={() => setArtLoadFailed(true)}
                    className={`h-12 w-12 shrink-0 rounded-[var(--radius-tag)] border border-folio-border object-cover transition-opacity duration-200 ${
                      isTrackPaused ? 'opacity-85' : ''
                    }`}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-tag)] border border-folio-border bg-folio-elevated text-folio-ink"
                  >
                    <Disc3
                      className={`h-6 w-6 ${
                        isMusicActive && !shouldReduceMotion
                          ? 'animate-[spin_6s_linear_infinite]'
                          : isTrackPaused
                            ? 'opacity-70'
                            : ''
                      }`}
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  {track ? (
                    <>
                      {track.trackUrl ? (
                        <a
                          href={track.trackUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex max-w-full items-center gap-1 font-serif text-sm font-semibold leading-snug text-folio-ink hover:underline sm:text-[0.95rem]"
                        >
                          <span className="truncate">{track.title}</span>
                          <ExternalLink
                            className="h-3 w-3 shrink-0 text-folio-muted"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <div className="truncate font-serif text-sm font-semibold leading-snug text-folio-ink sm:text-[0.95rem]">
                          {track.title}
                        </div>
                      )}
                      <div className="mt-0.5 truncate font-mono text-[11px] text-folio-muted">
                        {track.artist}
                      </div>
                      {track.album && (
                        <div className="mt-0.5 truncate font-mono text-[10.5px] text-folio-faint">
                          {track.album}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="font-serif text-sm font-semibold text-folio-ink sm:text-[0.95rem]">
                        {t.spotifyIdleText}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-folio-muted">
                        <Volume2
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {locale === 'vi'
                            ? 'Loa bàn lo-fi'
                            : 'Lo-fi Desk Speakers'}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {track && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-none border border-folio-border bg-folio-elevated">
                    <div
                      style={{ width: `${progressPercent}%` }}
                      className={`h-full rounded-none ${
                        isMusicActive
                          ? 'bg-folio-ggreen transition-[width] duration-500 ease-linear'
                          : 'bg-folio-faint/55'
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-folio-faint">
                    <span>{elapsedLabel}</span>
                    <span>{durationLabel}</span>
                  </div>
                </div>
              )}

              {(!isMusicActive || isDemoActive) && (
                <button
                  type="button"
                  onClick={toggleDemo}
                  aria-pressed={isDemoActive}
                  className="folio-btn-compact w-full justify-center"
                >
                  {isDemoActive ? (
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isDemoActive ? t.spotifyDemoStopBtn : t.spotifyDemoBtn}
                  </span>
                </button>
              )}
            </div>

            <FavoriteGamesCard locale={locale} />
          </aside>
        </div>
        </div>
      </section>

      <PokemonPackSection locale={locale} />
    </>
  );
};

export default WorkspacePage;
