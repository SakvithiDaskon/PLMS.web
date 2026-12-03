import React, { useEffect, useId, useRef, useState } from 'react';
import {
  PlayCircle,
  PauseCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  ExternalLink,
  RotateCcw,
  ArrowLeft,
  Sparkles,
  Play,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { apiService } from '../../services/api';

// Extract 11-character YouTube video ID from any YouTube URL format
export function extractYouTubeId(url = '') {
  if (!url) return '';
  const match = String(url).match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match && match[1] ? match[1] : '';
}

export function formatTimestamp(totalSeconds = 0) {
  const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

let ytApiPromise = null;
function loadYouTubeIframeAPI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finish = () => {
      if (!settled && window.YT && typeof window.YT.Player === 'function') {
        settled = true;
        resolve(window.YT);
      }
    };

    // If YT.ready helper already exists from youtube.com/iframe_api, register on it
    if (window.YT && typeof window.YT.ready === 'function') {
      window.YT.ready(finish);
    }

    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') {
        try { prev(); } catch { /* ignore */ }
      }
      finish();
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        if (!settled) {
          settled = true;
          ytApiPromise = null;
          reject(new Error('Failed to load YouTube IFrame API'));
        }
      };
      document.head.appendChild(tag);
    }

    // Fallback poll in case callback already fired before attaching
    const pollId = setInterval(() => {
      if (window.YT && typeof window.YT.Player === 'function') {
        clearInterval(pollId);
        finish();
      }
    }, 150);

    setTimeout(() => {
      clearInterval(pollId);
      if (!settled) {
        settled = true;
        ytApiPromise = null;
        reject(new Error('Timed out waiting for YouTube IFrame API'));
      }
    }, 10000);
  });

  return ytApiPromise;
}

/**
 * InteractiveYouTubePlayer
 * Renders a direct responsive YouTube embed iframe (guaranteed immediate display
 * without blocking overlays) and attaches the YouTube IFrame Player API on top
 * to auto-pause at quiz timestamps, let students answer, and resume playback.
 */
export default function InteractiveYouTubePlayer({ video, onBack, onProgressSaved }) {
  const reactUid = useId().replace(/:/g, '');
  const iframeDomId = `plms-yt-player-${reactUid}`;

  const recId = video?.rec_id || video?.id;
  const ytUrl = video?.youtube_url || video?.youtubeUrl || '';
  const videoId = extractYouTubeId(ytUrl);
  const channel = video?.channel_name || video?.channelName || '';

  const rawQuizzes = video?.videoQuizzes || video?.video_quizzes || [];
  const checkpoints = [...rawQuizzes]
    .map((q, idx) => ({
      ...q,
      id: q.id || `yt-q-${idx}`,
      timestampSeconds: Number(q.timestampSeconds ?? q.timestamp_seconds ?? q.time ?? 0),
      questionText: q.questionText || q.question || q.text || `Question ${idx + 1}`,
      options: Array.isArray(q.options)
        ? q.options
        : typeof q.options === 'string'
        ? q.options.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      correctAnswer: Number(q.correctAnswer ?? q.correct_answer ?? 0),
      explanation: q.explanation || '',
    }))
    .sort((a, b) => a.timestampSeconds - b.timestampSeconds);

  const iframeRef = useRef(null);
  const playerRef = useRef(null);

  const [apiConnected, setApiConnected] = useState(false);
  const [embedErrorCode, setEmbedErrorCode] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Active checkpoint quiz overlay state
  const [activeCheckpoint, setActiveCheckpoint] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [checkedAnswer, setCheckedAnswer] = useState(false);

  // Completed checkpoints keyed by checkpoint id: { selectedOption, isCorrect }
  const [completedMap, setCompletedMap] = useState(() => video?.videoProgress?.answers || {});
  const [savingProgress, setSavingProgress] = useState(false);

  const completedRef = useRef(completedMap);
  completedRef.current = completedMap;

  const activeCheckpointRef = useRef(activeCheckpoint);
  activeCheckpointRef.current = activeCheckpoint;

  const checkpointsRef = useRef(checkpoints);
  checkpointsRef.current = checkpoints;

  // Sync saved answers when switching videos
  useEffect(() => {
    setActiveCheckpoint(null);
    setSelectedOption(null);
    setCheckedAnswer(false);
    setCompletedMap(video?.videoProgress?.answers || {});
    setCurrentTime(0);
    setDuration(0);
    setApiConnected(false);
    setEmbedErrorCode(null);
    setIsPlaying(false);
  }, [videoId, recId]);

  // Attach YouTube IFrame Player API to the rendered <iframe>
  useEffect(() => {
    if (!videoId || !iframeRef.current) return;

    let cancelled = false;
    let pollTimer = null;

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !iframeRef.current) return;

        const player = new YT.Player(iframeRef.current, {
          events: {
            onReady: (e) => {
              if (cancelled) return;
              playerRef.current = e.target;
              setApiConnected(true);
              const dur = e.target.getDuration?.() || 0;
              if (dur > 0) setDuration(dur);
            },
            onStateChange: (e) => {
              if (cancelled) return;
              const playing = e.data === YT.PlayerState.PLAYING;
              setIsPlaying(playing);
              const dur = e.target.getDuration?.() || 0;
              if (dur > 0) setDuration(dur);

              // Keep video paused if student tries to press play while checkpoint quiz is open
              if (playing && activeCheckpointRef.current) {
                try {
                  e.target.pauseVideo();
                } catch {
                  // ignore
                }
              }
            },
            onError: (e) => {
              if (cancelled) return;
              setEmbedErrorCode(e?.data || 'unknown');
            },
          },
        });

        playerRef.current = player;

        // Poll current playback time to auto-trigger timed quiz checkpoints
        pollTimer = setInterval(() => {
          if (
            cancelled ||
            !playerRef.current ||
            typeof playerRef.current.getCurrentTime !== 'function'
          ) {
            return;
          }
          try {
            const t = playerRef.current.getCurrentTime() || 0;
            setCurrentTime(t);

            const state = playerRef.current.getPlayerState?.();
            const currentlyPlaying = state === window.YT?.PlayerState?.PLAYING;

            if (currentlyPlaying && !activeCheckpointRef.current) {
              const due = checkpointsRef.current.find(
                (cp) => !completedRef.current[cp.id] && t >= cp.timestampSeconds
              );
              if (due) {
                playerRef.current.pauseVideo();
                setIsPlaying(false);
                setSelectedOption(null);
                setCheckedAnswer(false);
                setActiveCheckpoint(due);
              }
            }
          } catch {
            // ignore transient readiness errors
          }
        }, 300);
      })
      .catch(() => {
        // Iframe still renders & plays natively even if API script is blocked
      });

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [videoId]);

  const persistVideoQuizProgress = async (nextMap) => {
    if (!recId) return;
    const correct = Object.values(nextMap).filter((v) => v.isCorrect).length;
    setSavingProgress(true);
    try {
      await apiService.saveVideoProgress(recId, {
        answers: nextMap,
        score: correct,
        totalMarks: checkpoints.length,
        watched: true,
      });
      if (onProgressSaved) onProgressSaved();
    } catch {
      // keep local state even if offline
    } finally {
      setSavingProgress(false);
    }
  };

  const handleCheckAnswer = () => {
    if (selectedOption === null || !activeCheckpoint) return;
    setCheckedAnswer(true);
    const isCorrect = Number(selectedOption) === Number(activeCheckpoint.correctAnswer);
    const nextMap = {
      ...completedMap,
      [activeCheckpoint.id]: {
        selectedOption,
        isCorrect,
      },
    };
    setCompletedMap(nextMap);
    persistVideoQuizProgress(nextMap);
  };

  const handleContinueVideo = () => {
    if (!activeCheckpoint) return;
    setActiveCheckpoint(null);
    setSelectedOption(null);
    setCheckedAnswer(false);

    try {
      playerRef.current?.playVideo?.();
    } catch {
      // ignore
    }
  };

  const handleJumpToCheckpoint = (cp) => {
    setSelectedOption(null);
    setCheckedAnswer(false);
    setActiveCheckpoint(cp);
    try {
      if (apiConnected && playerRef.current) {
        playerRef.current.seekTo?.(cp.timestampSeconds, true);
        playerRef.current.pauseVideo?.();
        setIsPlaying(false);
      }
    } catch {
      // ignore
    }
  };

  const handleResetQuizzes = () => {
    setCompletedMap({});
    setActiveCheckpoint(null);
    setSelectedOption(null);
    setCheckedAnswer(false);
    try {
      if (apiConnected && playerRef.current) {
        playerRef.current.seekTo?.(0, true);
        playerRef.current.playVideo?.();
      }
    } catch {
      // ignore
    }
  };

  const completedCount = Object.keys(completedMap).length;
  const correctCount = Object.values(completedMap).filter((v) => v.isCorrect).length;
  const embedSrc = videoId
    ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0&playsinline=1`
    : '';

  return (
    <div className="space-y-4">
      {/* Top action & info bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Videos
            </button>
          )}
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-extrabold text-[#003153] truncate">{video?.title}</p>
            {channel && <p className="text-xs text-slate-500 font-semibold">📺 {channel}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {checkpoints.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e6f0f7] text-[#003153] border border-[#b0d1e8] text-xs font-extrabold">
              <HelpCircle className="w-3.5 h-3.5" />
              {completedCount}/{checkpoints.length} Video Quizzes
            </span>
          )}
          <a
            href={ytUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open YouTube
          </a>
        </div>
      </div>

      {/* Video Player Container + Interactive Quiz Overlay */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#003153]/20 bg-black shadow-lg">
        <div className="relative w-full aspect-video">
          {embedSrc ? (
            <iframe
              key={videoId}
              id={iframeDomId}
              ref={iframeRef}
              src={embedSrc}
              title={video?.title || 'YouTube Lesson Video'}
              className="absolute inset-0 w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-white space-y-2 p-4 text-center">
              <PlayCircle className="w-10 h-10 text-rose-400" />
              <p className="text-sm font-bold">Invalid YouTube video URL.</p>
            </div>
          )}

          {/* Timed In-Video Quiz Overlay when paused at checkpoint */}
          {activeCheckpoint && (
            <div className="absolute inset-0 z-20 bg-[#003153]/92 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-[#b0d1e8] p-4 sm:p-6 space-y-4 my-auto">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider">
                    <PauseCircle className="w-3.5 h-3.5" />
                    Video Paused • Quiz @ {formatTimestamp(activeCheckpoint.timestampSeconds)}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    Answer to continue watching
                  </span>
                </div>

                <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                  {activeCheckpoint.questionText}
                </p>

                <div className="space-y-2">
                  {activeCheckpoint.options.map((opt, oi) => {
                    const isSelected = selectedOption === oi;
                    const isRightOption = Number(activeCheckpoint.correctAnswer) === oi;

                    let cardStyle = 'border-slate-200 hover:bg-slate-50 text-slate-700';
                    if (checkedAnswer) {
                      if (isRightOption) {
                        cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                      } else if (isSelected && !isRightOption) {
                        cardStyle = 'border-rose-400 bg-rose-50 text-rose-900 font-bold';
                      } else {
                        cardStyle = 'border-slate-200 bg-slate-50/50 text-slate-400';
                      }
                    } else if (isSelected) {
                      cardStyle = 'border-[#003153] bg-[#e6f0f7] text-[#003153] font-bold';
                    }

                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={checkedAnswer}
                        onClick={() => setSelectedOption(oi)}
                        className={`w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer disabled:cursor-default ${cardStyle}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px] font-black shrink-0">
                            {String.fromCharCode(65 + oi)}
                          </span>
                          <span>{opt}</span>
                        </div>
                        {checkedAnswer && isRightOption && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {checkedAnswer && isSelected && !isRightOption && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Instant explanation feedback */}
                {checkedAnswer && (
                  <div
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      Number(selectedOption) === Number(activeCheckpoint.correctAnswer)
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <p className="font-extrabold flex items-center gap-1.5">
                      {Number(selectedOption) === Number(activeCheckpoint.correctAnswer) ? (
                        <>
                          <Sparkles className="w-4 h-4 text-emerald-600" /> නිවැරදියි! (Correct Answer)
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-600" /> නිවැරදි පිළිතුර:{' '}
                          {activeCheckpoint.options[activeCheckpoint.correctAnswer]}
                        </>
                      )}
                    </p>
                    {activeCheckpoint.explanation && (
                      <p className="opacity-90 leading-relaxed">{activeCheckpoint.explanation}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  {savingProgress ? (
                    <span className="text-[11px] font-bold text-slate-400">පිළිතුර සුරකිමින්...</span>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-2">
                  {!checkedAnswer ? (
                    <button
                      type="button"
                      disabled={selectedOption === null}
                      onClick={handleCheckAnswer}
                      className="px-5 py-2.5 rounded-xl bg-[#003153] text-white text-xs sm:text-sm font-extrabold hover:bg-[#00223d] transition-colors disabled:opacity-40 cursor-pointer shadow-sm"
                    >
                      පිළිතුර පරීක්ෂා කරන්න
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleContinueVideo}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold hover:bg-emerald-700 transition-colors cursor-pointer shadow-sm"
                    >
                      <Play className="w-4 h-4 fill-current" /> වීඩියෝව ඉදිරියට බලන්න
                    </button>
                  )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Helpful fallback notice if YouTube reported an embed restriction */}
      {embedErrorCode !== null && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              YouTube embed playback reported error #{embedErrorCode}. You can watch it directly on YouTube and still complete all quiz checkpoints below.
            </span>
          </div>
          <a
            href={ytUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open on YouTube
          </a>
        </div>
      )}

      {/* Interactive Video Quiz Checkpoints Timeline Panel */}
      {checkpoints.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#f4f8fb] border border-[#c0d9ec] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#003153]" />
              <span className="text-xs font-extrabold text-[#003153] uppercase tracking-wider">
                Interactive Playtime Quiz Checkpoints
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="font-semibold text-slate-500">
                ⏱ {formatTimestamp(currentTime)}
                {duration > 0 ? ` / ${formatTimestamp(duration)}` : ''}
                {isPlaying ? ' • Playing' : ''}
              </span>
              {completedCount > 0 && (
                <>
                  <span className="font-bold text-emerald-700">
                    Score: {correctCount}/{completedCount}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetQuizzes}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#003153] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-600">
            The video pauses automatically at each timestamp below so you can answer a quick question, then continues playing. Click any checkpoint to jump right to it:
          </p>

          <div className="flex flex-wrap gap-2">
            {checkpoints.map((cp, idx) => {
              const done = completedMap[cp.id];
              const isCurrent = activeCheckpoint?.id === cp.id;

              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => handleJumpToCheckpoint(cp)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-amber-100 border-amber-400 text-amber-900 shadow-xs'
                      : done
                      ? done.isCorrect
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-rose-50 border-rose-300 text-rose-800'
                      : 'bg-white border-[#c0d9ec] text-[#003153] hover:bg-[#e6f0f7]'
                  }`}
                >
                  {done ? (
                    done.isCorrect ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    )
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#003153]" />
                  )}
                  <span>
                    Quiz {idx + 1} @ {formatTimestamp(cp.timestampSeconds)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
