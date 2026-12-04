import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Room as LiveKitRoom } from 'livekit-client';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Sparkles,
  Upload,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CAREERS, CAREER_BY_ID } from '../data/mockCareers';
import { useSkillSight } from '../context/SkillSightContext';
import {
  AiInterviewerAvatar,
  InterviewLiveStatus,
} from '../components/interview/AiInterviewerAvatar';
import {
  DynamicQuestion,
  RealtimeInterviewSetup,
  createLiveKitVoiceToken,
  evaluateRealtimeTurn,
  finalizeRealtimeReport,
  startRealtimeSession,
} from '../services/realtimeInterviewService';
import {
  CareerId,
  FocusMonitorEvent,
  InterviewDifficulty,
  InterviewTurn,
  InterviewTypeOption,
} from '../types';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const MockInterviewPage: React.FC = () => {
  const {
    profile,
    primaryEvaluation,
    resumeAnalysis,
    addInterviewReport,
    pushToast,
  } = useSkillSight();
  const navigate = useNavigate();

  // Setup state
  const [interviewType, setInterviewType] = useState<InterviewTypeOption>('Technical');
  const [careerId, setCareerId] = useState<CareerId>(profile.primaryCareerId);
  const [experienceLevel, setExperienceLevel] = useState('Student / Intern');
  const [durationMinutes, setDurationMinutes] = useState<15 | 30 | 45>(30);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('Intermediate');
  const [programmingLanguage, setProgrammingLanguage] = useState('Python');
  const [companyName, setCompanyName] = useState('Google / Tech Startups');
  const [customFocus, setCustomFocus] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [uploadedResumeName, setUploadedResumeName] = useState(resumeAnalysis.fileName);

  // Hardware & Browser Capability Check
  const [deviceChecking, setDeviceChecking] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<'idle' | 'ready' | 'denied' | 'text-only'>('idle');
  const [mediaError, setMediaError] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const setupVideoRef = useRef<HTMLVideoElement | null>(null);
  const roomVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const levelRafRef = useRef<number>(0);

  // Live Interview Room state
  const [inRoom, setInRoom] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [engineSource, setEngineSource] = useState<
    'FastAPI Backend' | 'Browser Adaptive Fallback'
  >('Browser Adaptive Fallback');
  const [liveStatus, setLiveStatus] = useState<InterviewLiveStatus>('Ready');
  const [currentQuestion, setCurrentQuestion] = useState<DynamicQuestion | null>(null);
  const [currentDifficulty, setCurrentDifficulty] = useState<InterviewDifficulty>('Intermediate');
  const [askedIds, setAskedIds] = useState<string[]>([]);
  const [turns, setTurns] = useState<InterviewTurn[]>([]);

  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [paused, setPaused] = useState(false);

  const [transcript, setTranscript] = useState('');
  const [speechError, setSpeechError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(30 * 60);
  const [liveKitConnected, setLiveKitConnected] = useState(false);
  const [startingInterview, setStartingInterview] = useState(false);

  // Focus & Attention Monitor state
  const [focusEvents, setFocusEvents] = useState<FocusMonitorEvent[]>([]);
  const [attentionWarning, setAttentionWarning] = useState<string | null>(null);

  const liveKitRoomRef = useRef<LiveKitRoom | null>(null);
  const remoteAudioElementsRef = useRef<Set<HTMLMediaElement>>(new Set());
  const currentQuestionRef = useRef<DynamicQuestion | null>(null);
  const candidateTranscriptRef = useRef('');
  const roomIdentityRef = useRef('');
  const sessionIdRef = useRef('');
  const currentDifficultyRef = useRef<InterviewDifficulty>('Intermediate');
  const receivedTranscriptionIdsRef = useRef<Set<string>>(new Set());
  const speakerEnabledRef = useRef(true);
  const turnsRef = useRef<InterviewTurn[]>([]);
  const askedIdsRef = useRef<string[]>([]);
  const questionStartRef = useRef<number>(Date.now());
  const transcriptRef = useRef('');

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    currentQuestionRef.current = currentQuestion;
  }, [currentQuestion]);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  useEffect(() => {
    askedIdsRef.current = askedIds;
  }, [askedIds]);

  const stopMediaTracks = useCallback(() => {
    cancelAnimationFrame(levelRafRef.current);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const disconnectLiveKit = useCallback(async () => {
    const room = liveKitRoomRef.current;
    liveKitRoomRef.current = null;
    if (room) await room.disconnect();
    remoteAudioElementsRef.current.forEach((audio) => {
      audio.remove();
    });
    remoteAudioElementsRef.current.clear();
    setLiveKitConnected(false);
  }, []);

  useEffect(() => {
    return () => {
      void disconnectLiveKit();
      stopMediaTracks();
    };
  }, [disconnectLiveKit, stopMediaTracks]);

  // Attach MediaStream to preview video elements
  const attachVideoStream = useCallback(() => {
    const stream = mediaStreamRef.current;
    if (setupVideoRef.current && stream) {
      setupVideoRef.current.srcObject = stream;
    }
    if (roomVideoRef.current && stream) {
      roomVideoRef.current.srcObject = stream;
    }
  }, []);

  useEffect(() => {
    attachVideoStream();
  }, [inRoom, mediaStatus, camEnabled, attachVideoStream]);

  const runDeviceCheck = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaStatus('text-only');
      setMediaError(
        'Browser mediaDevices API unavailable here. You can still run the interview in text-response mode.'
      );
      return;
    }
    setDeviceChecking(true);
    setMediaError('');
    stopMediaTracks();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      mediaStreamRef.current = stream;
      setMediaStatus('ready');
      setCamEnabled(true);
      setMicEnabled(true);
      attachVideoStream();

      // Real audio volume meter via Web Audio API AnalyserNode
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const sample = () => {
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / Math.max(1, data.length);
          setMicLevel(Math.min(100, Math.round(avg * 1.8)));
          levelRafRef.current = requestAnimationFrame(sample);
        };
        levelRafRef.current = requestAnimationFrame(sample);
      }

      pushToast({
        title: 'Camera & Microphone Verified',
        description: 'Live webcam feed and audio meter are active.',
        variant: 'success',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Camera/microphone permission was denied or no hardware device was found.';
      setMediaStatus('denied');
      setMediaError(`${message} — Text-based fallback remains available.`);
    } finally {
      setDeviceChecking(false);
    }
  };

  // Interview Countdown Timer
  useEffect(() => {
    if (!inRoom || paused) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [inRoom, paused]);

  // Page Visibility API & Window Focus/Blur Attention Monitor
  useEffect(() => {
    if (!inRoom) return;
    const logFocusEvent = (
      eventType: FocusMonitorEvent['eventType'],
      detail: string,
      warn: boolean
    ) => {
      const entry: FocusMonitorEvent = {
        timestamp: new Date().toLocaleTimeString(),
        eventType,
        detail,
      };
      setFocusEvents((prev) => [entry, ...prev]);
      if (warn) {
        setAttentionWarning(
          `${detail} (${entry.timestamp}). Please remain on the active interview window.`
        );
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        logFocusEvent('hidden', 'Interview tab became hidden', true);
      } else {
        logFocusEvent('visible', 'Returned to interview tab', false);
      }
    };

    const onBlur = () => {
      logFocusEvent('blur', 'Interview window lost focus', true);
    };

    const onFocus = () => {
      logFocusEvent('focus', 'Interview window regained focus', false);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [inRoom]);

  const buildSetupPayload = useCallback((): RealtimeInterviewSetup => {
    const career = CAREER_BY_ID[careerId];
    return {
      studentId: profile.id,
      studentName: profile.fullName,
      interviewType,
      targetCareerId: careerId,
      targetRole: career.title,
      experienceLevel,
      durationMinutes,
      difficulty,
      programmingLanguage,
      companyName,
      resumeFileName: uploadedResumeName,
      resumeSummary: resumeAnalysis.experienceSummary,
      jobDescription,
      customFocus,
      studentSkills: profile.skills.map((s) => s.name),
      skillGaps: primaryEvaluation.missingSkills,
    };
  }, [
    careerId,
    profile,
    interviewType,
    experienceLevel,
    durationMinutes,
    difficulty,
    programmingLanguage,
    companyName,
    uploadedResumeName,
    resumeAnalysis.experienceSummary,
    jobDescription,
    customFocus,
    primaryEvaluation.missingSkills,
  ]);

  const submitCurrentAnswer = useCallback(
    async (
      explicitText?: string,
      questionOverride?: DynamicQuestion | null,
      advanceQuestion = true
    ) => {
      const answer = (explicitText ?? transcriptRef.current).trim();
      const question = questionOverride ?? currentQuestionRef.current;
      if (!answer || !question) return;

      setLiveStatus('Thinking');

      const elapsedSec = Math.max(
        5,
        Math.round((Date.now() - questionStartRef.current) / 1000)
      );
      const setup = buildSetupPayload();
      const result = await evaluateRealtimeTurn({
        sessionId: sessionIdRef.current,
        setup,
        currentQuestion: question,
        answerText: answer,
        inputMode: 'live-speech',
        durationSeconds: elapsedSec,
        askedIds: askedIdsRef.current,
        previousScores: turnsRef.current.map((t) => t.answerScore),
      });

      const nextTurns = [...turnsRef.current, result.turn];
      turnsRef.current = nextTurns;
      setTurns(nextTurns);
      const nextAskedIds = [...askedIdsRef.current, question.id];
      askedIdsRef.current = nextAskedIds;
      setAskedIds(nextAskedIds);
      setCurrentDifficulty(result.nextDifficulty);
      currentDifficultyRef.current = result.nextDifficulty;
      setEngineSource(result.engineSource);
      if (advanceQuestion) {
        currentQuestionRef.current = result.nextQuestion;
        setCurrentQuestion(result.nextQuestion);
        setTranscript('');
        transcriptRef.current = '';
      }
      questionStartRef.current = Date.now();
    },
    [
      buildSetupPayload,
    ]
  );

  const handleStartInterview = async () => {
    setStartingInterview(true);
    try {
      const setup = buildSetupPayload();
      const res = await startRealtimeSession(setup);
      setSpeechError('');
      const { Room, RoomEvent, Track } = await import('livekit-client');
      sessionIdRef.current = res.sessionId;
      currentQuestionRef.current = res.firstQuestion;
      currentDifficultyRef.current = res.firstQuestion.difficulty;
      turnsRef.current = [];
      askedIdsRef.current = [];
      candidateTranscriptRef.current = '';
      receivedTranscriptionIdsRef.current.clear();
      const credentials = await createLiveKitVoiceToken({
        sessionId: res.sessionId,
        setup,
        firstQuestion: res.firstQuestion,
      });
      const room = new Room({ adaptiveStream: true, dynacast: true });
      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind !== Track.Kind.Audio) return;
        const audio = track.attach();
        audio.autoplay = true;
        audio.volume = speakerEnabledRef.current ? 1 : 0;
        audio.style.display = 'none';
        document.body.appendChild(audio);
        void audio.play().catch(() => {
          setSpeechError('Your browser blocked the interviewer audio. Click the page once, then use the speaker control.');
        });
        remoteAudioElementsRef.current.add(audio);
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach().forEach((element) => {
          remoteAudioElementsRef.current.delete(element);
          element.remove();
        });
      });
      room.on(RoomEvent.Disconnected, () => setLiveKitConnected(false));

      room.registerTextStreamHandler('lk.transcription', async (reader, participantInfo) => {
        try {
          if (receivedTranscriptionIdsRef.current.has(reader.info.id)) return;
          receivedTranscriptionIdsRef.current.add(reader.info.id);
          const text = (await reader.readAll()).trim();
          const attributes = reader.info.attributes as Record<string, string> | undefined;
          if (!text || attributes?.['lk.transcription_final'] === 'false') return;

          if (participantInfo.identity === roomIdentityRef.current) {
            const combined = `${candidateTranscriptRef.current} ${text}`.trim();
            candidateTranscriptRef.current = combined;
            transcriptRef.current = combined;
            setTranscript(combined);
            setSpeechError('');
            setLiveStatus('Listening');
            return;
          }

          setLiveStatus('Speaking');
          const answer = candidateTranscriptRef.current.trim();
          const previousQuestion = currentQuestionRef.current;
          if (answer && previousQuestion) {
            await submitCurrentAnswer(answer, previousQuestion, false);
            candidateTranscriptRef.current = '';
            transcriptRef.current = '';
            setTranscript('');
            const nextQuestion: DynamicQuestion = {
              id: `livekit-${Date.now()}`,
              prompt: text,
              category: previousQuestion.category,
              difficulty: currentDifficultyRef.current,
              expectedConcepts: previousQuestion.expectedConcepts,
              isFollowUp: true,
            };
            currentQuestionRef.current = nextQuestion;
            setCurrentQuestion(nextQuestion);
          } else if (turnsRef.current.length > 0 && previousQuestion) {
            const updatedQuestion = {
              ...previousQuestion,
              prompt: `${previousQuestion.prompt} ${text}`.trim(),
            };
            currentQuestionRef.current = updatedQuestion;
            setCurrentQuestion(updatedQuestion);
          }
          setLiveStatus('Listening');
        } catch (error) {
          console.error('Could not read LiveKit transcription stream', error);
          setSpeechError('The LiveKit transcript stream was interrupted. Keep speaking after the interviewer finishes.');
        }
      });

      roomIdentityRef.current = credentials.identity;
      setSessionId(res.sessionId);
      setEngineSource('FastAPI Backend');
      setCurrentDifficulty(res.firstQuestion.difficulty);
      setCurrentQuestion(res.firstQuestion);
      setAskedIds([]);
      setTurns([]);
      setFocusEvents([]);
      setAttentionWarning(null);
      setRemainingSeconds(durationMinutes * 60);
      liveKitRoomRef.current = room;
      await room.connect(credentials.serverUrl, credentials.token);
      await room.localParticipant.setMicrophoneEnabled(true);
      setLiveKitConnected(true);
      currentQuestionRef.current = res.firstQuestion;
      currentDifficultyRef.current = res.firstQuestion.difficulty;
      transcriptRef.current = '';
      setTranscript('');
      setPaused(false);
      questionStartRef.current = Date.now();
      setInRoom(true);
      setLiveStatus('Listening');
    } catch (error) {
      await disconnectLiveKit();
      const message = error instanceof Error ? error.message : 'Could not join the LiveKit room.';
      setSpeechError(message);
      pushToast({ title: 'Voice interview could not start', description: message, variant: 'error' });
    } finally {
      setStartingInterview(false);
    }
  };

  const handleEndInterview = async () => {
    const finalAnswer = candidateTranscriptRef.current.trim();
    if (finalAnswer && currentQuestionRef.current) {
      await submitCurrentAnswer(finalAnswer, currentQuestionRef.current, false);
      candidateTranscriptRef.current = '';
    }
    await disconnectLiveKit();
    stopMediaTracks();

    const completedTurns = turnsRef.current;
    if (completedTurns.length === 0) {
      setInRoom(false);
      pushToast({
        title: 'Interview Ended',
        description: 'No responses were submitted yet.',
        variant: 'info',
      });
      return;
    }

    const report = await finalizeRealtimeReport({
      sessionId,
      setup: buildSetupPayload(),
      turns: completedTurns,
      focusEvents,
      engineSource,
    });
    addInterviewReport(report);
    setInRoom(false);
    pushToast({
      title: 'Interview Report Generated',
      description: `Overall score: ${report.overallScore}% across ${completedTurns.length} question(s).`,
      variant: 'success',
    });
    navigate('/interview-report');
  };

  const toggleCamTrack = () => {
    const next = !camEnabled;
    setCamEnabled(next);
    mediaStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleMicTrack = () => {
    const next = !micEnabled;
    setMicEnabled(next);
    mediaStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    void liveKitRoomRef.current?.localParticipant.setMicrophoneEnabled(next);
    if (!next) setLiveStatus('Ready');
    else if (inRoom && !paused) setLiveStatus('Listening');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // LIVE FULL-SCREEN FACE-TO-FACE INTERVIEW ROOM
  if (inRoom && currentQuestion) {
    return (
      <div className="fixed inset-0 z-50 bg-[#F4F9FC] flex flex-col overflow-hidden">
        {/* Top Room Header */}
        <header className="h-14 bg-white border-b border-sky-100 px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0284C7]">
              {interviewType} Interview
            </span>
            <span className="text-sm font-bold text-slate-900 truncate">
              {CAREER_BY_ID[careerId].title}
            </span>
            <span className="hidden md:inline text-xs text-slate-500">
              · {experienceLevel} · {currentDifficulty}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F4F9FC] border border-sky-100 text-xs font-mono font-semibold text-slate-800">
              <Clock className="w-3.5 h-3.5 text-[#0284C7]" />
              {formatTimer(remainingSeconds)}
            </span>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-medium border ${
                focusEvents.some((e) => e.eventType === 'hidden' || e.eventType === 'blur')
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Focus: {focusEvents.filter((e) => e.eventType === 'hidden' || e.eventType === 'blur').length} alert(s)
            </span>
          </div>
        </header>

        {/* Attention Warning Banner */}
        {attentionWarning && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs text-amber-900 shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Attention Notice:</strong> {attentionWarning} (Note: browser tab
                monitoring has technical limitations.)
              </span>
            </div>
            <button
              onClick={() => setAttentionWarning(null)}
              className="text-amber-700 font-semibold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Room Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid lg:grid-cols-12 gap-5 max-w-[1440px] w-full mx-auto">
          {/* Left 8 cols: AI Interviewer + Question + Candidate Live Webcam + Transcript */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="grid md:grid-cols-12 gap-4">
              <div className="md:col-span-8">
                <AiInterviewerAvatar
                  status={paused ? 'Paused' : liveStatus}
                  engineLabel={
                    engineSource === 'FastAPI Backend'
                      ? 'FastAPI Adaptive + Browser TTS'
                      : 'Browser Voice & Adaptive Fallback'
                  }
                />
              </div>

              {/* Candidate Live Webcam Preview */}
              <div className="md:col-span-4 rounded-2xl bg-slate-900 border border-sky-200 overflow-hidden relative min-h-[200px] flex items-center justify-center">
                {mediaStatus === 'ready' && camEnabled ? (
                  <video
                    ref={roomVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="text-center p-4 text-slate-300">
                    <VideoOff className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                    <p className="text-xs font-medium">
                      {mediaStatus === 'ready' ? 'Camera Paused' : 'Text / Audio Fallback'}
                    </p>
                  </div>
                )}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between bg-slate-950/70 backdrop-blur-xs rounded-lg px-2.5 py-1 text-[11px] text-white">
                  <span className="truncate">{profile.fullName}</span>
                  <span className="font-mono text-sky-300">
                    {micEnabled ? `Mic ${micLevel}%` : 'Muted'}
                  </span>
                </div>
              </div>
            </div>

            {/* Spoken Question Display */}
            <div className="glass-panel-3d rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-[#0284C7]">
                    Question {turns.length + 1}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[11px] text-[#0369A1]">
                    {currentQuestion.category}
                  </span>
                  {currentQuestion.isFollowUp && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-700">
                      Dynamic Follow-Up
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-emerald-700">
                  {liveKitConnected ? 'LiveKit voice connected' : 'Connecting to voice room…'}
                </span>
              </div>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                “{currentQuestion.prompt}”
              </p>
            </div>

            {/* Live Speech Transcript + Text Fallback Input */}
            <div className="matte-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span>Your Answer Transcript</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5" />
                    {liveStatus === 'Listening' ? 'LiveKit listening' : liveStatus}
                  </span>
                </div>
              </div>

              <textarea
                rows={4}
                value={transcript}
                readOnly
                placeholder="Your spoken answer will appear here as LiveKit transcribes it…"
                className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7]"
              />
              {speechError && (
                <p role="status" className="text-xs text-amber-700" aria-live="polite">
                  {speechError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Transcript source: LiveKit speech recognition
                </span>
                <span className="text-[11px] text-slate-500">Evaluated when the interviewer responds</span>
              </div>
            </div>
          </div>

          {/* Right 4 cols: Progress + Real-Time Evaluation Feed */}
          <div className="lg:col-span-4 matte-card rounded-2xl p-5 flex flex-col gap-4 max-h-full">
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Live Evaluation Feed</h2>
                <p className="text-[11px] text-slate-500">
                  Adaptive difficulty: <strong className="text-[#0284C7]">{currentDifficulty}</strong>
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#0284C7]">
                {turns.length} answered
              </span>
            </div>

            {turns.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-2">
                <Sparkles className="w-6 h-6 text-[#0284C7]" />
                <p className="text-xs text-slate-600">
                  Answer Question 1 to see real-time correctness, clarity, missing concepts, and
                  adaptive follow-up generation.
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                {[...turns].reverse().map((t, idx) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-semibold text-[#0284C7]">
                        Turn #{turns.length - idx} · {t.category}
                      </span>
                      <ScoreBadge score={t.answerScore} size="sm" />
                    </div>
                    <p className="text-xs font-semibold text-slate-900 line-clamp-2">
                      {t.questionPrompt}
                    </p>
                    <ul className="space-y-1 text-[11px] text-slate-600">
                      {t.feedbackBullets.map((b) => (
                        <li key={b}>• {b}</li>
                      ))}
                    </ul>
                    {t.missingConcepts && t.missingConcepts.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {t.missingConcepts.map((mc) => (
                          <span
                            key={mc}
                            className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-700"
                          >
                            Missing: {mc}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Room Controls Bar */}
        <footer className="h-16 bg-white border-t border-sky-100 px-4 flex items-center justify-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleMicTrack}
            className={`px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
              micEnabled
                ? 'bg-sky-50 border-sky-200 text-[#0284C7]'
                : 'bg-red-50 border-red-200 text-red-600'
            }`}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{micEnabled ? 'Mic On' : 'Mic Muted'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCamTrack}
            className={`px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
              camEnabled
                ? 'bg-sky-50 border-sky-200 text-[#0284C7]'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            <span>{camEnabled ? 'Camera On' : 'Camera Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !speakerEnabled;
              setSpeakerEnabled(next);
              speakerEnabledRef.current = next;
              remoteAudioElementsRef.current.forEach((audio) => {
                audio.volume = next ? 1 : 0;
              });
            }}
            className={`px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
              speakerEnabled
                ? 'bg-sky-50 border-sky-200 text-[#0284C7]'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {speakerEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{speakerEnabled ? 'Speaker On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !paused;
              setPaused(next);
              if (next) {
                void liveKitRoomRef.current?.localParticipant.setMicrophoneEnabled(false);
                setLiveStatus('Paused');
              } else {
                void liveKitRoomRef.current?.localParticipant.setMicrophoneEnabled(micEnabled);
                setLiveStatus('Listening');
              }
            }}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#0284C7] inline-flex items-center gap-2"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            <span className="hidden sm:inline">{paused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleEndInterview()}
            className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white inline-flex items-center gap-2 shadow-sm"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Interview</span>
          </button>
        </footer>
      </div>
    );
  }

  // INTERVIEW SETUP & DEVICE CHECK SCREEN
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
          Real-Time AI Face-to-Face Interview
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
          Interview Setup &amp; Device Verification
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure your session personalized to {profile.fullName}&apos;s profile, test your
          webcam and microphone, and enter the live adaptive interview room.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Configuration Form */}
        <div className="lg:col-span-7 glass-panel-3d rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Interview Type
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                ['Technical', 'HR', 'Behavioral', 'Coding', 'Full-Stack', 'Custom'] as const
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInterviewType(t)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    interviewType === t
                      ? 'bg-[#0284C7] border-[#0284C7] text-white'
                      : 'bg-white border-sky-200 text-slate-700 hover:border-[#0284C7]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {interviewType === 'Custom' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Custom Interview Focus
              </label>
              <input
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder="e.g., Distributed Caching, System Design, or PyTorch Inference"
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2 text-xs text-slate-900"
              />
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Job Role
              </label>
              <select
                value={careerId}
                onChange={(e) => setCareerId(e.target.value as CareerId)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900"
              >
                {CAREERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900"
              >
                <option>Student / Intern</option>
                <option>Entry-Level / Fresher (0–1 yr)</option>
                <option>Junior Developer (1–2 yrs)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Interview Duration
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([15, 30, 45] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      durationMinutes === mins
                        ? 'bg-sky-50 border-[#0284C7] text-[#0284C7]'
                        : 'bg-white border-sky-100 text-slate-600'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Starting Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Programming Language
              </label>
              <select
                value={programmingLanguage}
                onChange={(e) => setProgrammingLanguage(e.target.value)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900"
              >
                <option>Python</option>
                <option>Java</option>
                <option>JavaScript / TypeScript</option>
                <option>C++</option>
                <option>SQL</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Company (Optional)
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Google, Microsoft, Startup"
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          {/* Optional Resume & JD Uploads */}
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <label className="p-3 rounded-xl bg-white border border-sky-200 hover:border-[#0284C7] cursor-pointer flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span className="truncate text-slate-700">
                  Resume: <strong>{uploadedResumeName}</strong>
                </span>
              </div>
              <Upload className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setUploadedResumeName(f.name);
                }}
              />
            </label>

            <input
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Optional: Paste job description keywords..."
              className="rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-xs text-slate-900"
            />
          </div>

          <div className="pt-2">
            <button
              type="button"
              disabled={startingInterview}
              onClick={() => void handleStartInterview()}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{startingInterview ? 'Connecting LiveKit voice…' : 'Join Live Face-to-Face Interview Room'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right 5 cols: Camera & Microphone Pre-Flight Check + Personalization Summary */}
        <div className="lg:col-span-5 space-y-5">
          <div className="matte-card-elevated rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#0284C7]" />
                Camera &amp; Microphone Device Check
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  mediaStatus === 'ready'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : mediaStatus === 'denied' || mediaStatus === 'text-only'
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-sky-50 text-[#0284C7] border border-sky-200'
                }`}
              >
                {mediaStatus === 'ready'
                  ? 'Devices Active'
                  : mediaStatus === 'denied'
                  ? 'Permission Blocked'
                  : mediaStatus === 'text-only'
                  ? 'Text Mode'
                  : 'Not Tested'}
              </span>
            </div>

            <div className="aspect-video rounded-2xl bg-slate-900 overflow-hidden relative flex items-center justify-center">
              {mediaStatus === 'ready' ? (
                <video
                  ref={setupVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="text-center p-5 text-slate-300 space-y-2">
                  <Video className="w-8 h-8 mx-auto text-sky-400" />
                  <p className="text-xs">
                    Click &ldquo;Test Camera &amp; Mic&rdquo; to preview your webcam and verify
                    microphone input before joining.
                  </p>
                </div>
              )}
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>Microphone Input Level</span>
                <span className="font-mono">{micLevel}%</span>
              </div>
              <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-100"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>

            {mediaError && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                {mediaError}
              </p>
            )}

            <button
              type="button"
              onClick={() => void runDeviceCheck()}
              disabled={deviceChecking}
              className="w-full py-2.5 rounded-xl bg-sky-50 border border-sky-200 hover:border-[#0284C7] text-xs font-semibold text-[#0369A1] transition-colors"
            >
              {deviceChecking ? 'Requesting Camera & Mic…' : 'Test Camera & Microphone'}
            </button>

            <div className="pt-2 border-t border-sky-100 space-y-1 text-[11px] text-slate-600">
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Voice transcription: <strong>LiveKit agent STT</strong>
              </p>
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Interviewer speech: <strong>LiveKit agent TTS</strong>
              </p>
            </div>
          </div>

          <div className="matte-card rounded-2xl p-5 space-y-2 text-xs text-slate-600">
            <p className="font-bold text-slate-900">SkillSight Personalization Context</p>
            <p>
              Skills loaded:{' '}
              <strong className="text-slate-800">
                {profile.skills.slice(0, 5).map((s) => s.name).join(', ')}
              </strong>
            </p>
            <p>
              Priority gaps targeted:{' '}
              <strong className="text-amber-700">
                {primaryEvaluation.missingSkills.slice(0, 3).join(', ') || 'Architecture depth'}
              </strong>
            </p>
            <p className="text-[11px] text-slate-500 pt-1">
              Note: Evaluation analyzes only your spoken/typed answers—never facial expressions,
              eye contact, accent, or appearance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
