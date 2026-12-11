import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { api, resolveApiMediaUrl, Row, safeImg, toastErr, toastOk, User } from "./api";
import heroArchImg from "./assets/images/hero_web_architecture_1796336475311.jpg";
import heroTeamImg from "./assets/images/hero_agency_team_1796336475029.jpg";
import heroCommerceImg from "./assets/images/hero_mobile_commerce_1796336475280.jpg";
import schoolPortalImg from "./assets/images/project_schoolportal_1796336784778.jpg";
import studentBannerImg from "./assets/images/student_portal_banner_1796419038360.jpg";
import aboutStudioImg from "./assets/images/about_studio_collab_1796336475402.jpg";
import { COURSE_CARD_TONES, CourseShowcaseCard, formatCourseDateLabel, isAdmissionClosed } from "./CourseShowcaseCard";
import { money, resize } from "./pages";

const COURSE_PAYMENT_ACCOUNTS = {
  bKash: { label: "bKash", number: "01818671023" },
  Nagad: { label: "Nagad", number: "01329885689" },
} as const;
type CoursePaymentMethod = keyof typeof COURSE_PAYMENT_ACCOUNTS;

const COURSE_BANNERS: Record<string, string> = {
  react: heroArchImg,
  ui: heroTeamImg,
  node: schoolPortalImg,
  seo: heroCommerceImg,
  live_fullstack: studentBannerImg,
  live_ui: aboutStudioImg,
};

function resolveBanner(course: Row): string {
  const custom = String(course.banner || "").trim();
  if (custom) return custom;
  const key = String(course.bannerKey || "").trim();
  if (key && COURSE_BANNERS[key]) return COURSE_BANNERS[key];
  const track = String(course.track || "").toLowerCase();
  if (course.courseType === "batch") return studentBannerImg;
  if (track.includes("design")) return heroTeamImg;
  if (track.includes("backend")) return schoolPortalImg;
  if (track.includes("growth") || track.includes("seo")) return heroCommerceImg;
  return heroArchImg;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export type CourseMentorItem = {
  id: string;
  name: string;
  initials: string;
  role: string;
  specialty: string;
  bio: string;
  avatar?: string;
  memberId?: string;
  memberEmail?: string;
};

function makeMentorInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "M"
  );
}

export function parseCourseMentors(rawInstructor: unknown, track: unknown, isBatch: boolean): CourseMentorItem[] {
  const raw = String(rawInstructor || "").trim() || "Academy Lead Mentor";
  const names = raw
    .split(/\s*(?:&|,|\+|\/|\band\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const list = names.length > 0 ? names : ["Academy Lead Mentor"];
  const trackLabel = String(track || "Web Engineering").trim();

  return list.map((name, idx) => ({
    id: `m_auto_${idx + 1}`,
    name,
    initials: makeMentorInitials(name),
    role:
      idx === 0
        ? "Lead Course Instructor"
        : isBatch
          ? "Co-Mentor & Code Reviewer"
          : "Co-Instructor",
    specialty: `${trackLabel} Specialist`,
    bio:
      idx === 0
        ? `Leads core curriculum instruction, live architecture walkthroughs, and hands-on project guidance for ${trackLabel}.`
        : `Supports practical implementation, project debugging, and student Q&A throughout the ${trackLabel} modules.`,
  }));
}

export function resolveCourseMentors(course: Row): CourseMentorItem[] {
  const isBatch = course.courseType === "batch" || course.courseType === "live";
  const hasCustomArray = Array.isArray(course.mentors);
  const custom: Row[] = hasCustomArray ? course.mentors : [];
  const mapped = custom
    .map((m, idx) => {
      const name = String(m?.name || "").trim();
      if (!name) return null;
      const avatar = safeImg(String(m?.avatar || ""));
      const hasRole = m?.role !== undefined && m?.role !== null;
      const hasSpec = m?.specialty !== undefined && m?.specialty !== null;
      const memberId = String(m?.memberId || "").trim();
      const memberEmail = String(m?.memberEmail || "").trim();
      return {
        id: String(m?.id || `m_${idx + 1}`),
        name,
        initials: makeMentorInitials(name),
        role: hasRole ? String(m.role).trim() : idx === 0 ? "Lead Course Instructor" : "Co-Instructor",
        specialty: hasSpec
          ? String(m.specialty).trim()
          : `${String(course.track || "Web Engineering").trim()} Specialist`,
        bio: String(m?.bio || "").trim(),
        ...(memberId ? { memberId } : {}),
        ...(memberEmail ? { memberEmail } : {}),
        ...(avatar ? { avatar } : {}),
      };
    })
    .filter(Boolean) as CourseMentorItem[];
  if (course.mentorsCustomized || hasCustomArray) {
    return mapped;
  }
  const rawInst = String(course.instructor || "").trim();
  if (!rawInst) return [];
  return parseCourseMentors(rawInst, course.track, isBatch);
}

type CourseFilter = "my" | "all" | "batch" | "pending";
type BatchWorkspaceTab = "recordings" | "support";

type ResolvedVideo =
  | { kind: "canvas"; url: string }
  | { kind: "local"; url: string }
  | { kind: "video"; url: string }
  | { kind: "youtube"; videoId: string; url: string }
  | { kind: "embed"; url: string };

function resolveVideoKind(raw: unknown): ResolvedVideo {
  const s = String(raw ?? "").trim();
  if (!s) return { kind: "canvas", url: "" };
  if (/^\/api\/course-videos\/[a-zA-Z0-9._-]+$/.test(s)) {
    return { kind: "local", url: s };
  }
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return { kind: "canvas", url: "" };
    }
    const host = u.hostname.toLowerCase();
    // Vercel Blob protected course videos
    if (host.endsWith(".blob.vercel-storage.com")) {
      return { kind: "local", url: s };
    }
    // YouTube
    if (host === "youtu.be" || host.endsWith(".youtu.be")) {
      const id = u.pathname.replace(/^\/+/, "").split("/")[0] || "";
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: "youtube", videoId: id, url: s };
      }
    }
    if (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "www.youtube-nocookie.com"
    ) {
      let id = u.searchParams.get("v") || "";
      if (
        !id &&
        (u.pathname.startsWith("/embed/") ||
          u.pathname.startsWith("/shorts/") ||
          u.pathname.startsWith("/live/") ||
          u.pathname.startsWith("/v/"))
      ) {
        id = u.pathname.split("/")[2] || "";
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: "youtube", videoId: id, url: s };
      }
    }
    // Vimeo
    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
      const segs = u.pathname.split("/").filter(Boolean);
      const id = segs[segs.length - 1] || "";
      if (/^\d{4,15}$/.test(id)) {
        return { kind: "embed", url: `https://player.vimeo.com/video/${id}` };
      }
    }
    // Google Drive
    if (host === "drive.google.com") {
      const m = u.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]{10,80})/);
      if (m) {
        return { kind: "embed", url: `https://drive.google.com/file/d/${m[1]}/preview` };
      }
    }
    return { kind: "video", url: s };
  } catch {
    return { kind: "canvas", url: "" };
  }
}

type YtPlayerInstance = {
  playVideo?: () => void;
  pauseVideo?: () => void;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  mute?: () => void;
  unMute?: () => void;
  isMuted?: () => boolean;
  setVolume?: (volume: number) => void;
  getVolume?: () => number;
  setPlaybackRate?: (rate: number) => void;
  getAvailablePlaybackRates?: () => number[];
  setPlaybackQuality?: (quality: string) => void;
  getAvailableQualityLevels?: () => string[];
  getPlaybackQuality?: () => string;
  destroy?: () => void;
};

type YtApiGlobal = {
  Player: new (
    el: HTMLElement,
    opts: {
      host?: string;
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YtPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YtPlayerInstance }) => void;
        onPlaybackRateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YtPlayerInstance;
};

let ytApiPromise: Promise<YtApiGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YtApiGlobal> {
  const win = window as unknown as Window & {
    YT?: YtApiGlobal;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (win.YT?.Player) return Promise.resolve(win.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YtApiGlobal>((resolve, reject) => {
    const prev = win.onYouTubeIframeAPIReady;
    const timer = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error("YouTube player script timed out."));
    }, 12000);

    win.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timer);
      if (typeof prev === "function") {
        try {
          prev();
        } catch {
          // ignore
        }
      }
      if (win.YT?.Player) resolve(win.YT);
      else reject(new Error("YouTube player unavailable."));
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timer);
        ytApiPromise = null;
        reject(new Error("Failed to load YouTube player."));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

const YT_QUALITY_LABELS: Record<string, string> = {
  auto: "Auto",
  highres: "4K / Original",
  hd2160: "2160p",
  hd1440: "1440p",
  hd1080: "1080p HD",
  hd720: "720p HD",
  large: "480p",
  medium: "360p",
  small: "240p",
  tiny: "144p",
};

function buildOrderedLessons(course: Row): Row[] {
  const lessons: Row[] = Array.isArray(course.lessons) ? course.lessons : [];
  const modules: Row[] = Array.isArray(course.modules) ? course.modules : [];
  const folders: Row[] = Array.isArray(course.folders) ? course.folders : [];
  const moduleIds = new Set(modules.map((m) => String(m.id)));
  const folderIds = new Set(folders.map((f) => String(f.id)));
  const ordered: Row[] = [];
  const seen = new Set<string>();

  const pushLesson = (l: Row) => {
    const id = String(l.id);
    if (seen.has(id)) return;
    seen.add(id);
    ordered.push(l);
  };

  for (const mod of modules) {
    const modFolders = folders.filter((f) => String(f.moduleId || "") === String(mod.id));
    for (const fld of modFolders) {
      for (const l of lessons) {
        if (String(l.folderId || "") === String(fld.id)) pushLesson(l);
      }
    }
    for (const l of lessons) {
      if (
        String(l.moduleId || "") === String(mod.id) &&
        (!l.folderId || !folderIds.has(String(l.folderId)))
      ) {
        pushLesson(l);
      }
    }
  }

  for (const fld of folders) {
    if (!fld.moduleId || !moduleIds.has(String(fld.moduleId))) {
      for (const l of lessons) {
        if (String(l.folderId || "") === String(fld.id)) pushLesson(l);
      }
    }
  }

  for (const l of lessons) {
    pushLesson(l);
  }

  return ordered;
}

function parseLessonMinutes(lesson: Row): number {
  const sec = Number(lesson.durationSec || 0);
  if (Number.isFinite(sec) && sec > 0) return Math.max(1, Math.round(sec / 60));
  const raw = String(lesson.duration || "").trim().toLowerCase();
  if (!raw) return 0;
  const hMatch = raw.match(/(\d+)\s*h/);
  const mMatch = raw.match(/(\d+)\s*m/);
  if (hMatch || mMatch) {
    const h = hMatch ? Number(hMatch[1]) : 0;
    const m = mMatch ? Number(mMatch[1]) : 0;
    return h * 60 + m;
  }
  const colonMatch = raw.match(/^(\d+):(\d+)(?::(\d+))?$/);
  if (colonMatch) {
    if (colonMatch[3] !== undefined) {
      return Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
    }
    return Math.max(1, Math.round(Number(colonMatch[1]) + Number(colonMatch[2]) / 60));
  }
  const plainNum = raw.match(/(\d+)/);
  return plainNum ? Number(plainNum[1]) : 0;
}

function formatMinutesSummary(totalMins: number): string {
  if (!Number.isFinite(totalMins) || totalMins <= 0) return "";
  if (totalMins >= 60) {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return m > 0 ? `${h} h ${m} m` : `${h} h`;
  }
  return `${totalMins} min`;
}

function formatLessonMiniDuration(lesson: Row, isQuiz: boolean, isInput: boolean, isNote: boolean): string {
  if (isQuiz) {
    const qCount = Array.isArray(lesson.quizQuestions)
      ? lesson.quizQuestions.length
      : Number(lesson.quizQuestionCount || 0);
    return qCount > 0 ? `${qCount} MCQ${qCount === 1 ? "" : "s"}` : "Quiz";
  }
  const mins = parseLessonMinutes(lesson);
  if (mins > 0 && !isInput && !isNote) return `${mins} min`;
  if (isInput) return mins > 0 ? `${mins} min · Assignment` : "Assignment";
  if (isNote) return "Text Instruction";
  const raw = String(lesson.duration || "").trim();
  return raw || "Video";
}

function ProtectedCoursePlayer({
  course,
  lesson,
  lessonIdx,
  totalLessons,
  me,
  isDone,
  isTheater,
  onToggleTheater,
  onPrev,
  onNext,
  onVideoWatch,
  existingSubmission,
  onSubmitTask,
  existingQuizAttempt,
  onSubmitQuiz,
  personalNote = "",
  onSavePersonalNote,
}: {
  course: Row;
  lesson: Row;
  lessonIdx: number;
  totalLessons: number;
  me: User;
  isDone: boolean;
  isTheater: boolean;
  onToggleTheater: () => void;
  onPrev: () => void;
  onNext: () => void;
  onVideoWatch?: () => void;
  existingSubmission?: Row | null;
  onSubmitTask?: (answers: Record<string, string>) => Promise<void>;
  existingQuizAttempt?: Row | null;
  onSubmitQuiz?: (answers: Record<string, number>) => Promise<void>;
  personalNote?: string;
  onSavePersonalNote?: (text: string) => void;
}) {
  const isBatchCourse = course.courseType === "batch";
  const hasVideoUrl = Boolean(String(lesson.videoUrl || "").trim());
  const inputFields: Row[] = Array.isArray(lesson.inputFields) ? lesson.inputFields : [];
  const quizQuestions: Row[] = Array.isArray(lesson.quizQuestions) ? lesson.quizQuestions : [];
  const isQuiz = lesson.itemType === "quiz" || quizQuestions.length > 0;
  const rewardTiers: Row[] = Array.isArray(lesson.rewardTiers) ? lesson.rewardTiers : [];
  const rewardName = String(lesson.rewardName || "Mark");
  const isPureNote = !hasVideoUrl && (isQuiz || lesson.itemType === "note" || lesson.itemType === "input" || inputFields.length > 0);
  const videoInfo = useMemo(() => resolveVideoKind(lesson.videoUrl), [lesson.videoUrl]);
  const [ticketUrl, setTicketUrl] = useState("");
  const [realDuration, setRealDuration] = useState<number | null>(null);
  const [taskAnswers, setTaskAnswers] = useState<Record<string, string>>({});
  const [submittingTask, setSubmittingTask] = useState(false);
  const [confirmResubmit, setConfirmResubmit] = useState(false);
  const [viewingSubmission, setViewingSubmission] = useState(false);
  const [editingSubmission, setEditingSubmission] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizStarted, setQuizStarted] = useState(false);
  const [showQuizReview, setShowQuizReview] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [tempBlackout, setTempBlackout] = useState(false);
  const blackoutTimerRef = useRef<number | null>(null);
  const needsQuizCompletion = isQuiz && quizQuestions.length > 0 && !existingQuizAttempt;
  const needsInputCompletion = inputFields.length > 0 && !existingSubmission;
  const nextBlockedReason = needsQuizCompletion
    ? "Please complete and submit the MCQ Quiz before moving to the next class."
    : needsInputCompletion
      ? "Please fill out and submit the required input box before moving to the next class."
      : "";
  const isNextBlocked = Boolean(nextBlockedReason);
  const durationSec =
    realDuration && realDuration > 0 ? Math.ceil(realDuration) : Math.max(90, Number(lesson.durationSec || 180));

  const isYoutube = videoInfo.kind === "youtube";
  const isRealVideo = videoInfo.kind === "local" || videoInfo.kind === "video";
  const isCustomControlled = isYoutube || isRealVideo || videoInfo.kind === "canvas";

  const [isPlaying, setIsPlaying] = useState(() => !isYoutube);
  const [hasStarted, setHasStarted] = useState(() => !isYoutube);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [availableRates, setAvailableRates] = useState<number[]>([0.5, 0.75, 1, 1.25, 1.5, 2]);
  const [availableQualities, setAvailableQualities] = useState<string[]>([]);
  const [selectedQuality, setSelectedQuality] = useState("auto");
  const [isLoop, setIsLoop] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [isMini, setIsMini] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<"main" | "speed" | "quality">("main");
  const [controlsVisible, setControlsVisible] = useState(true);
  const [topMaskActive, setTopMaskActive] = useState(false);
  const [ytFrameLive, setYtFrameLive] = useState(false);
  const [ytStarting, setYtStarting] = useState(false);
  const [ytBuffering, setYtBuffering] = useState(false);
  const [ytError, setYtError] = useState("");
  const [hoverTime, setHoverTime] = useState<{ sec: number; pct: number } | null>(null);
  const [currentSec, setCurrentSec] = useState(0);
  const [blackoutReason, setBlackoutReason] = useState<string>("");
  const [captureStreamOk, setCaptureStreamOk] = useState(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const realVideoRef = useRef<HTMLVideoElement | null>(null);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YtPlayerInstance | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const topMaskTimerRef = useRef<number | null>(null);
  const ytRevealTimerRef = useRef<number | null>(null);
  const autoStartRef = useRef(false);

  const playingRef = useRef(isPlaying);
  const blackoutRef = useRef(blackoutReason);
  const timeRef = useRef(0);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);
  const rateRef = useRef(playbackRate);
  const loopRef = useRef(isLoop);
  const autoNextRef = useRef(autoNext);
  const lessonIdxRef = useRef(lessonIdx);
  const totalLessonsRef = useRef(totalLessons);
  const onNextRef = useRef(onNext);
  const nextBlockedRef = useRef(isNextBlocked);
  const streakPingedRef = useRef<Set<string>>(new Set());

  const activeRealSrc = videoInfo.kind === "local" ? ticketUrl : videoInfo.kind === "video" ? videoInfo.url : "";

  useEffect(() => {
    const initial: Record<string, string> = {};
    const prevAns =
      existingSubmission?.answers && typeof existingSubmission.answers === "object" ? existingSubmission.answers : {};
    for (const f of inputFields) {
      initial[f.id] = String(prevAns[f.id] || "");
    }
    setTaskAnswers(initial);
  }, [course.id, lesson.id, existingSubmission]);

  useEffect(() => {
    if (isPureNote || !isPlaying || blackoutReason) return;
    const key = `${course.id}::${lesson.id}`;
    if (streakPingedRef.current.has(key)) return;
    streakPingedRef.current.add(key);
    onVideoWatch?.();
  }, [isPureNote, isPlaying, blackoutReason, course.id, lesson.id]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    blackoutRef.current = blackoutReason;
  }, [blackoutReason]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    rateRef.current = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    loopRef.current = isLoop;
  }, [isLoop]);

  useEffect(() => {
    autoNextRef.current = autoNext;
  }, [autoNext]);

  useEffect(() => {
    lessonIdxRef.current = lessonIdx;
    totalLessonsRef.current = totalLessons;
    onNextRef.current = onNext;
    nextBlockedRef.current = isNextBlocked;
  }, [lessonIdx, totalLessons, onNext, isNextBlocked]);

  const showControlsTemporarily = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (playingRef.current && !settingsOpen) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2600);
    }
  };

  const triggerTopMask = () => {
    setTopMaskActive(true);
    if (topMaskTimerRef.current) window.clearTimeout(topMaskTimerRef.current);
    topMaskTimerRef.current = window.setTimeout(() => {
      setTopMaskActive(false);
    }, 4500);
  };

  useEffect(() => {
    if (!isPlaying || settingsOpen) {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    } else {
      showControlsTemporarily();
    }
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [isPlaying, settingsOpen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    timeRef.current = 0;
    setCurrentSec(0);
    setRealDuration(null);
    setIsPlaying(!isYoutube);
    setHasStarted(!isYoutube);
    setYtFrameLive(false);
    setYtStarting(false);
    setYtBuffering(false);
    setYtError("");
    setSettingsOpen(false);
    setSettingsView("main");
    setAvailableQualities([]);
    setSelectedQuality("auto");
    setTicketUrl("");
    if (videoInfo.kind === "local" && course.id && lesson.id) {
      let cancelled = false;
      api<{ ok: boolean; url: string }>(
        `/courses/${encodeURIComponent(course.id)}/lessons/${encodeURIComponent(lesson.id)}/video-ticket`
      )
        .then((res) => {
          if (!cancelled && res?.url) setTicketUrl(resolveApiMediaUrl(res.url));
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }
  }, [course.id, lesson.id, videoInfo.kind, videoInfo.url, isYoutube]);

  // Mount & manage YouTube IFrame API player cleanly without native YouTube chrome
  const youtubeId = videoInfo.kind === "youtube" ? videoInfo.videoId : "";
  useEffect(() => {
    if (videoInfo.kind !== "youtube" || !youtubeId) {
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      ytPlayerRef.current = null;
      if (ytHostRef.current) ytHostRef.current.innerHTML = "";
      return;
    }

    let cancelled = false;
    let pollTimer = 0;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;
        ytHostRef.current.innerHTML = "";
        const mountNode = document.createElement("div");
        mountNode.style.width = "100%";
        mountNode.style.height = "100%";
        ytHostRef.current.appendChild(mountNode);

        const player = new YT.Player(mountNode, {
          host: "https://www.youtube-nocookie.com",
          videoId: youtubeId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            fs: 0,
            iv_load_policy: 3,
            playsinline: 1,
            cc_load_policy: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              const p = ev.target;
              ytPlayerRef.current = p;
              try {
                const dur = p.getDuration?.() || 0;
                if (Number.isFinite(dur) && dur > 0) setRealDuration(dur);
                p.setVolume?.(volumeRef.current);
                if (mutedRef.current || volumeRef.current === 0) p.mute?.();
                else p.unMute?.();
                p.setPlaybackRate?.(rateRef.current);
                const rates = p.getAvailablePlaybackRates?.();
                if (Array.isArray(rates) && rates.length > 0) setAvailableRates(rates);
                if (autoStartRef.current) {
                  autoStartRef.current = false;
                  setYtStarting(true);
                  triggerTopMask();
                  p.playVideo?.();
                }
              } catch {
                // ignore
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const p = ev.target;
              const st = ev.data;
              if (st === 1) {
                // Playing
                setHasStarted(true);
                setIsPlaying(true);
                setYtStarting(false);
                setYtBuffering(false);
                triggerTopMask();
                if (ytRevealTimerRef.current) window.clearTimeout(ytRevealTimerRef.current);
                ytRevealTimerRef.current = window.setTimeout(() => {
                  if (!cancelled) setYtFrameLive(true);
                }, 260);
                try {
                  const dur = p.getDuration?.() || 0;
                  if (Number.isFinite(dur) && dur > 0) setRealDuration(dur);
                  const levels = p.getAvailableQualityLevels?.();
                  if (Array.isArray(levels) && levels.length > 0) {
                    setAvailableQualities(levels.filter((q) => q && q !== "auto"));
                  }
                } catch {
                  // ignore
                }
              } else if (st === 2) {
                // Paused — immediately conceal YouTube iframe so native pause UI never flashes
                if (ytRevealTimerRef.current) window.clearTimeout(ytRevealTimerRef.current);
                setYtFrameLive(false);
                setYtStarting(false);
                setIsPlaying(false);
                setYtBuffering(false);
              } else if (st === 0) {
                // Ended — immediately conceal YouTube iframe so suggested videos / replay UI never appear
                if (ytRevealTimerRef.current) window.clearTimeout(ytRevealTimerRef.current);
                setYtFrameLive(false);
                setYtStarting(false);
                setIsPlaying(false);
                setYtBuffering(false);
                if (loopRef.current) {
                  try {
                    p.seekTo?.(0, true);
                    p.playVideo?.();
                  } catch {
                    // ignore
                  }
                } else if (autoNextRef.current && !nextBlockedRef.current && lessonIdxRef.current < totalLessonsRef.current - 1) {
                  autoStartRef.current = true;
                  onNextRef.current();
                }
              } else if (st === 3) {
                setYtBuffering(true);
              }
            },
            onPlaybackRateChange: (ev) => {
              if (!cancelled && Number.isFinite(ev.data)) {
                setPlaybackRate(ev.data);
              }
            },
            onError: () => {
              if (!cancelled) {
                if (ytRevealTimerRef.current) window.clearTimeout(ytRevealTimerRef.current);
                setYtFrameLive(false);
                setYtStarting(false);
                setYtError("This video cannot be played right now.");
                setIsPlaying(false);
                setYtBuffering(false);
              }
            },
          },
        });

        ytPlayerRef.current = player;
        pollTimer = window.setInterval(() => {
          if (cancelled || !ytPlayerRef.current) return;
          try {
            const cur = ytPlayerRef.current.getCurrentTime?.();
            const dur = ytPlayerRef.current.getDuration?.();
            if (typeof cur === "number" && Number.isFinite(cur) && cur >= 0) {
              timeRef.current = cur;
              setCurrentSec(Math.floor(cur));
            }
            if (typeof dur === "number" && Number.isFinite(dur) && dur > 0) {
              setRealDuration(dur);
            }
          } catch {
            // ignore
          }
        }, 250);
      })
      .catch((e2) => {
        if (!cancelled) {
          setYtError((e2 as Error)?.message || "Failed to load video player.");
        }
      });

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      if (topMaskTimerRef.current) window.clearTimeout(topMaskTimerRef.current);
      if (ytRevealTimerRef.current) window.clearTimeout(ytRevealTimerRef.current);
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      ytPlayerRef.current = null;
      if (ytHostRef.current) ytHostRef.current.innerHTML = "";
    };
  }, [videoInfo.kind, youtubeId]);

  // Temporary auto-restoring page blackout on screenshots, snipping tools, tab switch, or AI panel check
  // Applies to BOTH course videos and MCQ quizzes — never locks the laptop and auto-clears immediately when done
  useEffect(() => {
    let pointerOutside = false;
    let keyFlashUntil = 0;
    let watchInterval: number | null = null;

    const clearWatchers = () => {
      if (blackoutTimerRef.current) {
        window.clearTimeout(blackoutTimerRef.current);
        blackoutTimerRef.current = null;
      }
      if (watchInterval !== null) {
        window.clearInterval(watchInterval);
        watchInterval = null;
      }
    };

    const tryAutoRestore = () => {
      if (document.hidden) return;
      if (!document.hasFocus()) return;
      if (isQuiz && pointerOutside) return;
      if (Date.now() < keyFlashUntil) return;
      clearWatchers();
      setTempBlackout(false);
    };

    const startAutoRestoreWatcher = () => {
      if (watchInterval !== null) return;
      watchInterval = window.setInterval(tryAutoRestore, 150);
    };

    const flashBlackout = (autoClearMs = 0) => {
      if (blackoutTimerRef.current) {
        window.clearTimeout(blackoutTimerRef.current);
        blackoutTimerRef.current = null;
      }
      if (autoClearMs > 0) {
        keyFlashUntil = Math.max(keyFlashUntil, Date.now() + autoClearMs);
        blackoutTimerRef.current = window.setTimeout(() => {
          blackoutTimerRef.current = null;
          keyFlashUntil = 0;
          tryAutoRestore();
        }, autoClearMs);
      }
      setTempBlackout(true);
      startAutoRestoreWatcher();
    };

    const onVisibility = () => {
      if (document.hidden) {
        flashBlackout(0);
      } else {
        pointerOutside = false;
        tryAutoRestore();
      }
    };

    const onBlur = () => {
      // Avoid false triggers when clicking directly inside an embedded Vimeo/Drive iframe
      if (!isQuiz && document.activeElement?.tagName === "IFRAME") return;
      flashBlackout(0);
    };

    const onFocus = () => {
      pointerOutside = false;
      tryAutoRestore();
    };

    const onPointerReturn = () => {
      pointerOutside = false;
      tryAutoRestore();
    };

    const onMouseLeaveViewport = (e: MouseEvent) => {
      if (!isQuiz) return;
      // If pointer exits the page into a browser AI sidebar (e.g. Ask Gemini) or another window while on MCQ
      if (e.relatedTarget === null) {
        pointerOutside = true;
        flashBlackout(0);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const isPrintScreen = e.key === "PrintScreen" || e.code === "PrintScreen";
      const isMacCapture = (e.metaKey || e.ctrlKey) && e.shiftKey && ["3", "4", "5", "6"].includes(k);
      const isSnip = (e.metaKey || e.ctrlKey) && e.shiftKey && ["s", "r"].includes(k);
      const isQuizCopy = isQuiz && (e.ctrlKey || e.metaKey) && ["c", "a", "x", "v"].includes(k);

      if (isPrintScreen || isMacCapture || isSnip) {
        if (isPrintScreen) {
          try {
            navigator.clipboard?.writeText?.("").catch(() => {});
          } catch {
            // ignore
          }
        }
        // Only black out the page briefly for the screenshot, then auto-restore without locking the laptop
        flashBlackout(1200);
      } else if (isQuizCopy) {
        e.preventDefault();
        e.stopPropagation();
        try {
          navigator.clipboard?.writeText?.("").catch(() => {});
        } catch {
          // ignore
        }
        flashBlackout(900);
      }
    };

    const onQuizBlockAction = (e: Event) => {
      if (!isQuiz) return;
      e.preventDefault();
      e.stopPropagation();
    };

    const onQuizSelectStart = (e: Event) => {
      if (!isQuiz) return;
      e.preventDefault();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pointerdown", onPointerReturn, true);
    window.addEventListener("mousemove", onPointerReturn, { passive: true });
    document.documentElement.addEventListener("mouseenter", onPointerReturn);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    if (isQuiz) {
      document.documentElement.addEventListener("mouseleave", onMouseLeaveViewport);
      document.addEventListener("copy", onQuizBlockAction, true);
      document.addEventListener("cut", onQuizBlockAction, true);
      document.addEventListener("contextmenu", onQuizBlockAction, true);
      document.addEventListener("dragstart", onQuizBlockAction, true);
      document.addEventListener("selectstart", onQuizSelectStart, true);
    }

    return () => {
      clearWatchers();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pointerdown", onPointerReturn, true);
      window.removeEventListener("mousemove", onPointerReturn);
      document.documentElement.removeEventListener("mouseenter", onPointerReturn);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      if (isQuiz) {
        document.documentElement.removeEventListener("mouseleave", onMouseLeaveViewport);
        document.removeEventListener("copy", onQuizBlockAction, true);
        document.removeEventListener("cut", onQuizBlockAction, true);
        document.removeEventListener("contextmenu", onQuizBlockAction, true);
        document.removeEventListener("dragstart", onQuizBlockAction, true);
        document.removeEventListener("selectstart", onQuizSelectStart, true);
      }
    };
  }, [videoInfo.kind, isQuiz]);

  // Lock Student Portal AI Assistant tab while an unsubmitted MCQ exam is active
  useEffect(() => {
    const activeExamLock = Boolean(isQuiz && !existingQuizAttempt);
    window.dispatchEvent(new CustomEvent("mcq-exam-lock", { detail: { locked: activeExamLock } }));
    return () => {
      window.dispatchEvent(new CustomEvent("mcq-exam-lock", { detail: { locked: false } }));
    };
  }, [isQuiz, existingQuizAttempt]);

  // Attach live protected captureStream to <video> when using Canvas Slide Player
  useEffect(() => {
    if (videoInfo.kind !== "canvas") return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const anyCanvas = canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream };
    if (typeof anyCanvas.captureStream !== "function") {
      setCaptureStreamOk(false);
      return;
    }
    try {
      const stream = anyCanvas.captureStream(24);
      video.srcObject = stream;
      video.muted = true;
      video.play().catch(() => {});
      setCaptureStreamOk(true);
      return () => {
        stream.getTracks().forEach((t) => t.stop());
        video.srcObject = null;
      };
    } catch {
      setCaptureStreamOk(false);
    }
  }, [course.id, lesson.id, videoInfo.kind]);

  useEffect(() => {
    if (videoInfo.kind !== "canvas") return;
    let rafId = 0;
    let lastTs = performance.now();
    const scriptLines = String(lesson.script || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (playingRef.current && !blackoutRef.current) {
        timeRef.current = Math.min(durationSec, timeRef.current + dt * rateRef.current);
        setCurrentSec(Math.floor(timeRef.current));
        if (timeRef.current >= durationSec) {
          if (loopRef.current) {
            timeRef.current = 0;
            setCurrentSec(0);
          } else if (autoNextRef.current && !nextBlockedRef.current && lessonIdxRef.current < totalLessonsRef.current - 1) {
            onNextRef.current();
          } else {
            playingRef.current = false;
            setIsPlaying(false);
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          if (blackoutRef.current) {
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, w, h);
          } else {
            const grad = ctx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, "#080d1d");
            grad.addColorStop(0.55, isBatchCourse ? "#121b3d" : "#111830");
            grad.addColorStop(1, "#091322");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            const glow = ctx.createRadialGradient(w * 0.8, h * 0.25, 10, w * 0.8, h * 0.25, 340);
            glow.addColorStop(0, isBatchCourse ? "rgba(56, 189, 248, 0.24)" : "rgba(34, 211, 238, 0.22)");
            glow.addColorStop(1, "rgba(34, 211, 238, 0)");
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);

            ctx.fillStyle = "rgba(255,255,255,0.06)";
            ctx.fillRect(42, 34, w - 84, 56);
            ctx.strokeStyle = isBatchCourse ? "rgba(96, 165, 250, 0.38)" : "rgba(125, 211, 252, 0.24)";
            ctx.lineWidth = 1;
            ctx.strokeRect(42, 34, w - 84, 56);

            ctx.fillStyle = isBatchCourse ? "#93c5fd" : "#7dd3fc";
            ctx.font = "700 15px Inter, system-ui, sans-serif";
            ctx.fillText(
              isBatchCourse
                ? `BATCH RECORDED CLASS ${lessonIdx + 1} OF ${Math.max(1, totalLessons)}  ·  ${String(course.batchName || "BATCH-1").toUpperCase()}`
                : `RECORDED CLASS ${lessonIdx + 1} OF ${Math.max(1, totalLessons)}  ·  ${String(course.track || "").toUpperCase()}`,
              62,
              68
            );

            ctx.fillStyle = "#ffffff";
            ctx.font = "800 32px Inter, system-ui, sans-serif";
            const titleText = String(lesson.title || "Course Lesson").slice(0, 52);
            ctx.fillText(titleText, 42, 146);

            ctx.fillStyle = "#94a3b8";
            ctx.font = "500 18px Inter, system-ui, sans-serif";
            ctx.fillText(`${course.title}${course.instructor ? `  ·  Mentor: ${course.instructor}` : ""}`, 42, 180);

            const segIndex =
              scriptLines.length > 0
                ? Math.min(scriptLines.length - 1, Math.floor((timeRef.current / durationSec) * scriptLines.length))
                : 0;
            const activeLine = scriptLines[segIndex] || "Follow along with the structured class notes below.";

            ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
            ctx.fillRect(42, 214, w - 84, 180);
            ctx.strokeStyle = "rgba(139, 108, 255, 0.35)";
            ctx.strokeRect(42, 214, w - 84, 180);

            ctx.fillStyle = "#a78bfa";
            ctx.font = "700 14px Inter, system-ui, sans-serif";
            ctx.fillText(isBatchCourse ? "DAILY CLASS RECORDING NOTES" : "RECORDED LESSON SLIDE", 66, 248);

            ctx.fillStyle = "#e2e8f0";
            ctx.font = "500 21px Inter, system-ui, sans-serif";
            const words = activeLine.split(" ");
            let line = "";
            let y = 288;
            for (const word of words) {
              const test = line ? `${line} ${word}` : word;
              if (ctx.measureText(test).width > w - 140) {
                ctx.fillText(line, 66, y);
                line = word;
                y += 32;
                if (y > 372) break;
              } else {
                line = test;
              }
            }
            if (line && y <= 372) ctx.fillText(line, 66, y);

            const bars = 26;
            for (let i = 0; i < bars; i++) {
              const phase = playingRef.current ? now * 0.006 + i * 0.45 : i * 0.45;
              const barH = playingRef.current ? 10 + Math.abs(Math.sin(phase)) * 30 : 8;
              ctx.fillStyle = i % 2 === 0 ? "#22d3ee" : "#8b6cff";
              ctx.fillRect(42 + i * 16, 446 - barH, 8, barH);
            }

            ctx.fillStyle = "#cbd5e1";
            ctx.font = "600 15px Inter, system-ui, sans-serif";
            ctx.fillText(
              playingRef.current
                ? isBatchCourse
                  ? "PROTECTED BATCH RECORDING"
                  : "PROTECTED RECORDED CLASS"
                : "STREAM PAUSED",
              w - 260,
              442
            );

            const wx = 120 + Math.sin(now * 0.00045) * 90 + 90;
            const wy = 492 + Math.cos(now * 0.00035) * 12;
            ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
            ctx.font = "600 13px monospace";
            ctx.fillText(`Protected · ${me.name} (${me.email})`, wx, wy);
          }
        }
      }
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    videoInfo.kind,
    isBatchCourse,
    course.title,
    course.track,
    course.batchName,
    course.instructor,
    durationSec,
    lesson.title,
    lesson.script,
    lessonIdx,
    totalLessons,
    me.name,
    me.email,
  ]);

  const seekToSec = (target: number) => {
    const clamped = Math.max(0, Math.min(durationSec, target));
    timeRef.current = clamped;
    setCurrentSec(Math.floor(clamped));
    if (isYoutube && ytPlayerRef.current?.seekTo) {
      try {
        ytPlayerRef.current.seekTo(clamped, true);
      } catch {
        // ignore
      }
    } else if (isRealVideo && realVideoRef.current) {
      realVideoRef.current.currentTime = clamped;
    }
  };

  const seekBy = (delta: number) => {
    const base =
      isYoutube && ytPlayerRef.current?.getCurrentTime
        ? ytPlayerRef.current.getCurrentTime() || currentSec
        : isRealVideo && realVideoRef.current
          ? realVideoRef.current.currentTime
          : timeRef.current;
    seekToSec(base + delta);
    showControlsTemporarily();
  };

  const togglePlay = () => {
    if (blackoutReason || videoInfo.kind === "embed") return;
    if (isYoutube) {
      const p = ytPlayerRef.current;
      if (!p) {
        autoStartRef.current = true;
        setYtStarting(true);
        return;
      }
      try {
        if (isPlaying || ytStarting) {
          if (ytRevealTimerRef.current) window.clearTimeout(ytRevealTimerRef.current);
          setYtFrameLive(false);
          setYtStarting(false);
          p.pauseVideo?.();
          setIsPlaying(false);
        } else {
          setHasStarted(true);
          setYtStarting(true);
          triggerTopMask();
          p.playVideo?.();
        }
      } catch {
        // ignore
      }
      showControlsTemporarily();
      return;
    }
    if (isRealVideo && realVideoRef.current) {
      if (realVideoRef.current.paused) {
        realVideoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      } else {
        realVideoRef.current.pause();
        setIsPlaying(false);
      }
      showControlsTemporarily();
      return;
    }
    setIsPlaying((p) => {
      const next = !p;
      if (videoRef.current) {
        if (next) videoRef.current.play().catch(() => {});
        else videoRef.current.pause();
      }
      return next;
    });
    showControlsTemporarily();
  };

  const handleVolumeChange = (nextVol: number) => {
    const v = Math.max(0, Math.min(100, Math.round(nextVol)));
    setVolume(v);
    const muted = v === 0;
    setIsMuted(muted);
    if (isYoutube && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume?.(v);
        if (muted) ytPlayerRef.current.mute?.();
        else ytPlayerRef.current.unMute?.();
      } catch {
        // ignore
      }
    }
    if (isRealVideo && realVideoRef.current) {
      realVideoRef.current.volume = v / 100;
      realVideoRef.current.muted = muted;
    }
    showControlsTemporarily();
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const restoreVol = !nextMuted && volume === 0 ? 75 : volume;
    if (!nextMuted && volume === 0) setVolume(75);
    if (isYoutube && ytPlayerRef.current) {
      try {
        if (nextMuted) {
          ytPlayerRef.current.mute?.();
        } else {
          ytPlayerRef.current.unMute?.();
          ytPlayerRef.current.setVolume?.(restoreVol);
        }
      } catch {
        // ignore
      }
    }
    if (isRealVideo && realVideoRef.current) {
      realVideoRef.current.muted = nextMuted;
      realVideoRef.current.volume = restoreVol / 100;
    }
    showControlsTemporarily();
  };

  const applySpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (isYoutube && ytPlayerRef.current?.setPlaybackRate) {
      try {
        ytPlayerRef.current.setPlaybackRate(rate);
      } catch {
        // ignore
      }
    }
    if (isRealVideo && realVideoRef.current) {
      realVideoRef.current.playbackRate = rate;
    }
  };

  const applyQuality = (q: string) => {
    setSelectedQuality(q);
    if (isYoutube && ytPlayerRef.current?.setPlaybackQuality) {
      try {
        ytPlayerRef.current.setPlaybackQuality(q);
      } catch {
        // ignore
      }
    }
  };

  const toggleMiniPlayer = async () => {
    if (isRealVideo && realVideoRef.current && document.pictureInPictureEnabled) {
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await realVideoRef.current.requestPictureInPicture();
        }
        return;
      } catch {
        // fall back to docked mini mode
      }
    }
    setIsMini((m) => !m);
    showControlsTemporarily();
  };

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  const handlePrevClick = () => {
    if (lessonIdx <= 0) return;
    if (isYoutube && isPlaying) autoStartRef.current = true;
    onPrev();
  };

  const handleNextClick = () => {
    if (isNextBlocked) {
      toastErr(nextBlockedReason);
      return;
    }
    if (lessonIdx >= totalLessons - 1 && isDone) return;
    if (lessonIdx < totalLessons - 1 && isYoutube && isPlaying) autoStartRef.current = true;
    onNext();
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isCustomControlled) return;
    const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    const k = e.key.toLowerCase();
    if (k === " " || k === "k") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowLeft" || k === "j") {
      e.preventDefault();
      seekBy(-10);
    } else if (e.key === "ArrowRight" || k === "l") {
      e.preventDefault();
      seekBy(10);
    } else if (k === "m") {
      e.preventDefault();
      toggleMute();
    } else if (k === "f") {
      e.preventDefault();
      toggleFullscreen();
    }
  };

  const progressPct = durationSec > 0 ? Math.min(100, Math.max(0, (currentSec / durationSec) * 100)) : 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const ytThumbUrl = isYoutube ? `https://i.ytimg.com/vi/${videoInfo.videoId}/hqdefault.jpg` : "";

    const formatTierBound = (raw: unknown) => {
      const s = String(raw || "").trim();
      if (!s) return "...";
      if (!s.includes("T")) return s;
      const d = new Date(s);
      if (!Number.isFinite(d.getTime())) return s.replace("T", " ");
      return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    };

    const todayYmd = new Date().toISOString().slice(0, 10);
    const nowMs = Date.now();
    const activeTier = (() => {
      for (const t of rewardTiers) {
        if (t.unlimited) continue;
        const sIso = String(t.startAtIso || "").trim();
        const eIso = String(t.endAtIso || "").trim();
        const s = String(t.startDate || "").trim();
        const e = String(t.endDate || "").trim();
        if (sIso || eIso || s.includes("T") || e.includes("T")) {
          const sMs = sIso ? Date.parse(sIso) : s ? Date.parse(s.includes("T") ? s : `${s}T00:00:00`) : NaN;
          const eMs = eIso ? Date.parse(eIso) : e ? Date.parse(e.includes("T") ? e : `${e}T23:59:59`) : NaN;
          const hasS = Number.isFinite(sMs);
          const hasE = Number.isFinite(eMs);
          if (hasS && hasE ? nowMs >= sMs && nowMs <= eMs : hasS ? nowMs >= sMs : hasE ? nowMs <= eMs : false) {
            return t;
          }
          continue;
        }
        if (s && e ? todayYmd >= s && todayYmd <= e : s ? todayYmd >= s : e ? todayYmd <= e : false) return t;
      }
      return rewardTiers.find((t) => Boolean(t.unlimited)) || null;
    })();

    const handleSubmitTaskForm = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!onSubmitTask) return;
      for (const box of inputFields) {
        if (box.required !== false && !String(taskAnswers[box.id] || "").trim()) {
          toastErr(`Please fill out "${box.label || "the required field"}" before submitting.`);
          return;
        }
      }
      if (existingSubmission && inputFields.length > 0 && !confirmResubmit) {
        setConfirmResubmit(true);
        return;
      }
      setSubmittingTask(true);
      try {
        await onSubmitTask(taskAnswers);
        setConfirmResubmit(false);
        setEditingSubmission(false);
        setViewingSubmission(false);
      } finally {
        setSubmittingTask(false);
      }
    };

    const handleSubmitQuizForm = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!onSubmitQuiz || existingQuizAttempt) return;
      const answeredCount = quizQuestions.filter((q) => quizAnswers[String(q.id)] !== undefined).length;
      if (answeredCount < quizQuestions.length) {
        toastErr(`Please answer all ${quizQuestions.length} questions before submitting.`);
        return;
      }
      setSubmittingQuiz(true);
      try {
        await onSubmitQuiz(quizAnswers);
        setQuizStarted(false);
      } finally {
        setSubmittingQuiz(false);
      }
    };

    useEffect(() => {
      setQuizAnswers({});
      setQuizStarted(false);
      setShowQuizReview(false);
      setConfirmResubmit(false);
      setViewingSubmission(false);
      setEditingSubmission(false);
      setTempBlackout(false);
      setBlackoutReason("");
    }, [lesson.id]);

    if (isPureNote) {
      const showQuizResult = Boolean(existingQuizAttempt);
      const quizResultsMap: Record<string, Row> =
        showQuizResult && existingQuizAttempt?.results && typeof existingQuizAttempt.results === "object"
          ? existingQuizAttempt.results
          : {};
      const answeredQuizCount = quizQuestions.filter((q) => quizAnswers[String(q.id)] !== undefined).length;

      return (
        <div className="crs-player-shell">
          {tempBlackout && <div className="crs-temp-blackout-curtain" aria-hidden="true" />}
          <div
            className={`crs-note-stage-card ${isQuiz ? "crs-quiz-protected" : ""}`}
            onCopy={isQuiz ? (e) => { e.preventDefault(); } : undefined}
            onCut={isQuiz ? (e) => { e.preventDefault(); } : undefined}
            onPaste={isQuiz ? (e) => { e.preventDefault(); } : undefined}
            onContextMenu={isQuiz ? (e) => { e.preventDefault(); } : undefined}
            onDragStart={isQuiz ? (e) => { e.preventDefault(); } : undefined}
          >
            {isQuiz && (
              <div className="crs-quiz-shield-bar" role="status">
                <span>🔒 Protected MCQ Exam · 1 Attempt Only · Screenshot, Copy &amp; AI Assistant Disabled</span>
              </div>
            )}

            <div className="crs-note-stage-head">
              <span className="crs-note-type-badge">
                {isQuiz
                  ? `❓ MCQ Quiz (${quizQuestions.length} Question${quizQuestions.length === 1 ? "" : "s"})`
                  : inputFields.length > 0
                    ? "📥 Interactive Task & Input Box"
                    : "📝 Course Text Note"}
              </span>
              {lesson.recordedDate && <span className="small muted">📅 {lesson.recordedDate}</span>}
              {Number(lesson.xp ?? 0) > 0 && <span className="crs-note-xp-pill">+{lesson.xp} XP</span>}
            </div>
            <h3 className="crs-note-stage-title">{lesson.title}</h3>

            {/* 1. MCQ Quiz Panel (if Quiz) */}
            {isQuiz && (
              <div className={`crs-quiz-panel ${tempBlackout ? "is-blackout" : ""}`}>
                {/* Dynamic student identity watermark to deter camera / screenshot capture */}
                <div className="crs-quiz-watermark" aria-hidden="true">
                  {Array.from({ length: 6 }).map((_, wIdx) => (
                    <span key={wIdx}>
                      {me.name} · {me.email}
                    </span>
                  ))}
                </div>

                {showQuizResult && existingQuizAttempt ? (
                  <div className="crs-quiz-result-card">
                    <div className="crs-quiz-result-head">
                      <span className="crs-quiz-result-badge">✓ Quiz Completed · Result</span>
                      <span className="crs-quiz-locked-pill">🔒 1 Attempt Only · No Retake</span>
                    </div>

                    <div className="crs-quiz-result-main">
                      <div className="crs-quiz-result-score-ring">
                        <strong>{existingQuizAttempt.scorePct}%</strong>
                        <span>Score</span>
                      </div>
                      <div className="crs-quiz-result-info">
                        <h4>{lesson.title}</h4>
                        <p>
                          You scored{" "}
                          <strong>
                            {existingQuizAttempt.correctCount} / {existingQuizAttempt.totalQuestions}
                          </strong>{" "}
                          correct answers. This test can only be taken once and cannot be retaken.
                        </p>
                      </div>
                    </div>

                    <div className="crs-quiz-result-stats">
                      <div className="crs-quiz-stat-box">
                        <span>Total Questions</span>
                        <strong>{existingQuizAttempt.totalQuestions}</strong>
                      </div>
                      <div className="crs-quiz-stat-box is-ok">
                        <span>Correct</span>
                        <strong>{existingQuizAttempt.correctCount}</strong>
                      </div>
                      <div className="crs-quiz-stat-box is-wrong">
                        <span>Wrong</span>
                        <strong>
                          {Math.max(
                            0,
                            Number(existingQuizAttempt.totalQuestions || 0) -
                              Number(existingQuizAttempt.correctCount || 0)
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="crs-quiz-result-actions">
                      <button
                        type="button"
                        className="crs-quiz-review-btn"
                        onClick={() => setShowQuizReview((v) => !v)}
                        aria-expanded={showQuizReview}
                      >
                        {showQuizReview ? "▲ Hide Selected Answers" : "👁 View Selected Answers"}
                      </button>
                      <span className="crs-quiz-result-foot-inline">
                        Submitted on{" "}
                        {existingQuizAttempt.submittedDate ||
                          String(existingQuizAttempt.submittedAt || "").slice(0, 10)}{" "}
                        · Added to MCQ Leaderboard
                      </span>
                    </div>

                    {showQuizReview && quizQuestions.length > 0 && (
                      <div className="crs-quiz-review-list">
                        {quizQuestions.map((q: Row, qIdx: number) => {
                          const qId = String(q.id);
                          const opts: string[] = Array.isArray(q.options) ? q.options : [];
                          const resRow = quizResultsMap[qId];
                          const selectedIdx = Number(resRow?.selectedIndex ?? -1);
                          const correctIdx = Number(resRow?.correctIndex ?? -1);
                          const isRight = selectedIdx >= 0 && selectedIdx === correctIdx;

                          return (
                            <div key={qId} className="crs-quiz-q-card">
                              <div className="crs-quiz-q-title">
                                <span className="crs-module-num">Q{qIdx + 1}</span>
                                <strong>{q.question}</strong>
                                <span className={`crs-quiz-opt-tag ${isRight ? "is-ok" : "is-err"}`}>
                                  {isRight ? "✓ Correct" : "✕ Wrong"}
                                </span>
                              </div>
                              <div className="crs-quiz-opts">
                                {opts.map((optText, oIdx) => {
                                  const letter = String.fromCharCode(65 + oIdx);
                                  const isPicked = selectedIdx === oIdx;
                                  const isCorrectOpt = correctIdx === oIdx;
                                  const isWrongPick = isPicked && !isCorrectOpt;
                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      disabled
                                      className={`crs-quiz-opt-btn ${isPicked ? "is-picked" : ""} ${isCorrectOpt ? "is-correct" : ""} ${isWrongPick ? "is-wrong" : ""}`}
                                    >
                                      <span className="crs-quiz-opt-key">{letter}</span>
                                      <span className="crs-quiz-opt-text">{optText}</span>
                                      {isPicked && (
                                        <span className={`crs-quiz-opt-tag ${isCorrectOpt ? "is-ok" : "is-err"}`}>
                                          {isCorrectOpt ? "Your Answer ✓" : "Your Answer ✕"}
                                        </span>
                                      )}
                                      {!isPicked && isCorrectOpt && (
                                        <span className="crs-quiz-opt-tag is-ok">✓ Correct Answer</span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : quizQuestions.length === 0 ? (
                  <p className="crs-tree-empty-note">No MCQ questions have been added to this quiz yet.</p>
                ) : !quizStarted ? (
                  <div className="crs-quiz-start-card">
                    <div className="crs-quiz-start-ic" aria-hidden="true">📝</div>
                    <h4 className="crs-quiz-start-title">{lesson.title}</h4>
                    <p className="crs-quiz-start-desc">
                      Click <strong>Start Quiz</strong> below to view all MCQ questions. Answer every question and
                      submit to see your result here. You can only take this quiz once.
                    </p>
                    <div className="crs-quiz-start-meta">
                      <span>{quizQuestions.length} MCQ Question{quizQuestions.length === 1 ? "" : "s"}</span>
                      <span>1 Attempt Only</span>
                      <span>Protected Exam</span>
                    </div>
                    <button
                      type="button"
                      className="crs-quiz-start-btn"
                      onClick={() => setQuizStarted(true)}
                    >
                      Start Quiz →
                    </button>
                  </div>
                ) : (
                  <form className="crs-quiz-form" onSubmit={handleSubmitQuizForm}>
                    <div className="crs-quiz-progress-bar">
                      <strong>Quiz In Progress</strong>
                      <span>
                        Answered {answeredQuizCount} / {quizQuestions.length}
                      </span>
                    </div>

                    {quizQuestions.map((q: Row, qIdx: number) => {
                      const qId = String(q.id);
                      const opts: string[] = Array.isArray(q.options) ? q.options : [];
                      const selectedIdx = quizAnswers[qId] !== undefined ? quizAnswers[qId] : -1;

                      return (
                        <div key={qId} className="crs-quiz-q-card">
                          <div className="crs-quiz-q-title">
                            <span className="crs-module-num">Q{qIdx + 1}</span>
                            <strong>{q.question}</strong>
                          </div>
                          <div className="crs-quiz-opts">
                            {opts.map((optText, oIdx) => {
                              const letter = String.fromCharCode(65 + oIdx);
                              const isPicked = selectedIdx === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  className={`crs-quiz-opt-btn ${isPicked ? "is-picked" : ""}`}
                                  onClick={() => setQuizAnswers((prev) => ({ ...prev, [qId]: oIdx }))}
                                >
                                  <span className="crs-quiz-opt-key">{letter}</span>
                                  <span className="crs-quiz-opt-text">{optText}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <button
                        type="submit"
                        className="btn sm"
                        disabled={submittingQuiz || answeredQuizCount < quizQuestions.length}
                      >
                        {submittingQuiz
                          ? "Checking Answers..."
                          : answeredQuizCount < quizQuestions.length
                            ? `Answer All Questions (${answeredQuizCount}/${quizQuestions.length})`
                            : "✅ Submit Final MCQ Answers (1 Attempt Only)"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* 2. Assignment / Input Box Stage (Original WebLearn Store Architectural Design) */}
            {!isQuiz && (inputFields.length > 0 || rewardTiers.length > 0) && (() => {
              const maxTierMark = rewardTiers.reduce(
                (mx, t) => Math.max(mx, Number(t.amount || 0)),
                0
              );
              const isMarked = Boolean(existingSubmission?.marked);
              const earnedMark = isMarked
                ? Number(existingSubmission?.awardedMark ?? existingSubmission?.earnedAmount ?? 0)
                : Number(existingSubmission?.earnedAmount || 0);
              const earnedRewardLabel = String(existingSubmission?.rewardName || rewardName || "Marks");
              const isLateNoReward = Boolean(
                existingSubmission &&
                  !isMarked &&
                  (existingSubmission.noReward || (rewardTiers.length > 0 && earnedMark <= 0))
              );
              const denomMark = Math.max(Number(existingSubmission?.maxMark || 0), maxTierMark, earnedMark);
              const submittedDateDisplay =
                existingSubmission?.submittedDate ||
                String(existingSubmission?.submittedAt || "").slice(0, 10) ||
                "Recorded";
              const examinerFeedback = String(existingSubmission?.examinerFeedback || "").trim();
              const subHistory: Row[] = Array.isArray(existingSubmission?.history)
                ? existingSubmission.history
                : [];
              const prevMarkedAttempt: Row | null =
                [...subHistory]
                  .reverse()
                  .find((h) => Boolean(h?.marked) && h?.awardedMark !== null && h?.awardedMark !== undefined) ||
                null;
              const prevMarkedMax = prevMarkedAttempt
                ? Math.max(1, Number(prevMarkedAttempt.maxMark || denomMark || 60))
                : 0;
              const prevMarkedReward = prevMarkedAttempt
                ? String(prevMarkedAttempt.rewardName || earnedRewardLabel || "Mark")
                : "";
              const prevMarkedFeedback = prevMarkedAttempt
                ? String(prevMarkedAttempt.examinerFeedback || "").trim()
                : "";

              if (existingSubmission && !editingSubmission && !viewingSubmission) {
                return (
                  <div className={`crs-asgn-simple ${isLateNoReward ? "is-late" : ""}`}>
                    <div className="crs-asgn-simple-score">
                      <strong>
                        {denomMark > 0
                          ? isMarked
                            ? `${earnedMark}/${denomMark}`
                            : `—/${denomMark}`
                          : "✓"}
                      </strong>
                      <span>{denomMark > 0 ? (isMarked ? earnedRewardLabel : "Pending") : "Done"}</span>
                    </div>

                    <h3 className="crs-asgn-simple-title">
                      {isMarked
                        ? "Assignment Marked"
                        : isLateNoReward
                          ? "Submitted Late"
                          : subHistory.length > 0
                            ? "Assignment Resubmitted"
                            : "Assignment Submitted"}
                    </h3>

                    <p className="crs-asgn-simple-meta">
                      <span>{lesson.title}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isMarked
                          ? `${earnedMark}/${denomMark} ${earnedRewardLabel}`
                          : isLateNoReward
                            ? "No Reward"
                            : denomMark > 0
                              ? `Pending Mark (Max ${denomMark})`
                              : "Completed"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{submittedDateDisplay}</span>
                    </p>

                    {examinerFeedback && (
                      <p
                        style={{
                          margin: "0 auto",
                          maxWidth: 460,
                          padding: "8px 12px",
                          borderRadius: 10,
                          background: "rgba(56, 189, 248, 0.1)",
                          border: "1px solid rgba(56, 189, 248, 0.25)",
                          color: "#bae6fd",
                          fontSize: "0.82rem",
                          lineHeight: 1.5,
                        }}
                      >
                        <strong>Examiner Feedback:</strong> {examinerFeedback}
                      </p>
                    )}

                    {prevMarkedAttempt && (
                      <div
                        style={{
                          margin: "6px auto 0",
                          maxWidth: 480,
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: 10,
                          background: "rgba(16, 185, 129, 0.1)",
                          border: "1px solid rgba(16, 185, 129, 0.3)",
                          textAlign: "left",
                          fontSize: "0.81rem",
                          lineHeight: 1.5,
                          display: "grid",
                          gap: 4,
                        }}
                      >
                        <div style={{ color: "#6ee7b7", fontWeight: 700 }}>
                          📋 Previous Submission Result (Attempt #{prevMarkedAttempt.attempt || 1}):{" "}
                          {prevMarkedAttempt.awardedMark}/{prevMarkedMax} {prevMarkedReward}
                        </div>
                        <div style={{ color: prevMarkedFeedback ? "#bae6fd" : "#94a3b8" }}>
                          <strong>💬 Previous Feedback:</strong> {prevMarkedFeedback || "No feedback given"}
                        </div>
                      </div>
                    )}

                    <div className="crs-asgn-actions">
                      <button
                        type="button"
                        className="crs-asgn-btn-primary"
                        onClick={() => {
                          setViewingSubmission(true);
                          setEditingSubmission(false);
                        }}
                      >
                        View Submission
                      </button>
                      {inputFields.length > 0 && (
                        <button
                          type="button"
                          className="crs-asgn-btn-secondary"
                          onClick={() => {
                            setEditingSubmission(true);
                            setViewingSubmission(false);
                            setConfirmResubmit(true);
                          }}
                        >
                          Resubmit (-200 XP)
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              if (existingSubmission && viewingSubmission && !editingSubmission) {
                const savedAnswers: Record<string, string> =
                  existingSubmission.answers && typeof existingSubmission.answers === "object"
                    ? existingSubmission.answers
                    : {};
                return (
                  <div className="crs-asgn-subview">
                    <div className="crs-asgn-subview-head">
                      <div>
                        <span className="crs-asgn-kicker">Saved Response</span>
                        <h4>{lesson.title}</h4>
                        <span className="crs-asgn-subview-meta">
                          Submitted {submittedDateDisplay}
                          {denomMark > 0
                            ? isMarked
                              ? ` · Result: ${earnedMark}/${denomMark} ${earnedRewardLabel}`
                              : ` · Pending Mark (Max ${denomMark})`
                            : ""}
                        </span>
                      </div>
                      <div className="crs-asgn-actions compact">
                        <button
                          type="button"
                          className="crs-asgn-btn-secondary sm"
                          onClick={() => setViewingSubmission(false)}
                        >
                          ← Back to Summary
                        </button>
                        {inputFields.length > 0 && (
                          <button
                            type="button"
                            className="crs-asgn-btn-primary sm"
                            onClick={() => {
                              setViewingSubmission(false);
                              setEditingSubmission(true);
                              setConfirmResubmit(true);
                            }}
                          >
                            Resubmit (-200 XP)
                          </button>
                        )}
                      </div>
                    </div>

                    {examinerFeedback && (
                      <div
                        style={{
                          padding: "10px 14px",
                          borderRadius: 10,
                          background: "rgba(56, 189, 248, 0.1)",
                          border: "1px solid rgba(56, 189, 248, 0.28)",
                          color: "#bae6fd",
                          fontSize: "0.82rem",
                        }}
                      >
                        <strong>💬 Examiner Feedback:</strong> {examinerFeedback}
                      </div>
                    )}

                    <div className="crs-asgn-subview-list">
                      {inputFields.length > 0 ? (
                        inputFields.map((box: Row) => {
                          const val = String(savedAnswers[box.id] || "").trim();
                          const isSafeHttpUrl = /^https?:\/\/\S+$/i.test(val);
                          return (
                            <div key={box.id} className="crs-asgn-subview-item">
                              <span className="crs-asgn-subview-label">{box.label}</span>
                              {isSafeHttpUrl ? (
                                <a
                                  href={val}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="crs-asgn-subview-link"
                                >
                                  {val} ↗
                                </a>
                              ) : (
                                <div className="crs-asgn-subview-val">{val || "—"}</div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="crs-asgn-subview-item">
                          <span className="crs-asgn-subview-label">Status</span>
                          <div className="crs-asgn-subview-val">Completed &amp; Recorded</div>
                        </div>
                      )}
                    </div>

                    {subHistory.length > 0 && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: "12px 14px",
                          borderRadius: 12,
                          background: "rgba(15, 23, 42, 0.5)",
                          border: "1px solid rgba(245, 158, 11, 0.28)",
                          display: "grid",
                          gap: 10,
                        }}
                      >
                        <strong style={{ fontSize: "0.84rem", color: "#fbbf24" }}>
                          🕒 Previous Submission History ({subHistory.length})
                        </strong>
                        {[...subHistory].reverse().map((h, hIdx) => {
                          const hWasMarked =
                            Boolean(h?.marked) && h?.awardedMark !== null && h?.awardedMark !== undefined;
                          const hMax = Math.max(1, Number(h?.maxMark || denomMark || 60));
                          const hReward = String(h?.rewardName || earnedRewardLabel || "Mark");
                          const hFeedback = String(h?.examinerFeedback || "").trim();
                          const hDate = String(h?.submittedDate || String(h?.submittedAt || "").slice(0, 10) || "Recorded");
                          return (
                            <div
                              key={`stu_hist_${hIdx}`}
                              style={{
                                borderTop: hIdx > 0 ? "1px solid rgba(148, 163, 184, 0.16)" : undefined,
                                paddingTop: hIdx > 0 ? 10 : 0,
                                display: "grid",
                                gap: 6,
                                fontSize: "0.8rem",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, color: "#cbd5e1" }}>
                                <span>
                                  <strong>Attempt #{h?.attempt || subHistory.length - hIdx}</strong> · Submitted {hDate}
                                </span>
                                {hWasMarked ? (
                                  <span style={{ color: "#6ee7b7", fontWeight: 700 }}>
                                    ✅ Result: {h.awardedMark}/{hMax} {hReward}
                                  </span>
                                ) : (
                                  <span style={{ color: "#94a3b8" }}>Unmarked</span>
                                )}
                              </div>
                              {hWasMarked && (
                                <div
                                  style={{
                                    padding: "7px 10px",
                                    borderRadius: 8,
                                    background: "rgba(16, 185, 129, 0.08)",
                                    border: "1px solid rgba(16, 185, 129, 0.24)",
                                    color: hFeedback ? "#bae6fd" : "#94a3b8",
                                  }}
                                >
                                  <strong>💬 Feedback:</strong> {hFeedback || "No feedback given"}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div className="crs-task-panel crs-asgn-form-stage">
                  {rewardTiers.length > 0 && (
                    <div className="crs-tier-list">
                      <div className="crs-tier-list-head">
                        <strong>Submission Schedule &amp; Credit</strong>
                        {activeTier ? (
                          <span className="crs-asgn-sched-status is-live">
                            Active Window · {activeTier.amount} {activeTier.rewardName || rewardName}
                          </span>
                        ) : (
                          <span className="crs-asgn-sched-status is-late">
                            Deadline Passed · No Credit
                          </span>
                        )}
                      </div>
                      <div className="crs-tier-chips">
                        {rewardTiers.map((t: Row, i: number) => {
                          const isAct = activeTier?.id === t.id;
                          const tierReward = String(t.rewardName || rewardName || "Mark");
                          const dateLabel = t.unlimited
                            ? t.label || "Unlimited"
                            : `${formatTierBound(t.startDate)} → ${formatTierBound(t.endDate)}`;
                          return (
                            <span key={t.id || i} className={`crs-tier-chip ${isAct ? "is-active" : ""}`}>
                              <span>{dateLabel}</span>
                              <strong>
                                {t.amount} {tierReward}
                              </strong>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <form className="crs-task-form" onSubmit={handleSubmitTaskForm}>
                    {inputFields.map((box: Row) => (
                      <div key={box.id} className="field">
                        <label>{box.label}</label>
                        {box.kind === "textarea" ? (
                          <textarea
                            rows={6}
                            value={taskAnswers[box.id] || ""}
                            onChange={(e) => setTaskAnswers((p) => ({ ...p, [box.id]: e.target.value }))}
                            placeholder={box.placeholder || "Write your answer..."}
                            required={box.required !== false}
                          />
                        ) : (
                          <input
                            type={box.kind === "url" ? "url" : box.kind === "number" ? "number" : "text"}
                            value={taskAnswers[box.id] || ""}
                            onChange={(e) => setTaskAnswers((p) => ({ ...p, [box.id]: e.target.value }))}
                            placeholder={box.placeholder || "Enter your answer..."}
                            required={box.required !== false}
                          />
                        )}
                      </div>
                    ))}
                    <div className="crs-asgn-actions compact">
                      {existingSubmission && inputFields.length > 0 ? (
                        <>
                          <button type="submit" className="crs-asgn-btn-primary sm" disabled={submittingTask}>
                            {submittingTask ? "Submitting..." : "Confirm Resubmit (-200 XP)"}
                          </button>
                          <button
                            type="button"
                            className="crs-asgn-btn-secondary sm"
                            disabled={submittingTask}
                            onClick={() => {
                              setEditingSubmission(false);
                              setConfirmResubmit(false);
                            }}
                          >
                            Cancel
                          </button>
                          <span className="crs-resubmit-warn">
                            2nd submission deducts <strong>200 XP</strong>
                          </span>
                        </>
                      ) : (
                        <button type="submit" className="crs-asgn-btn-primary sm" disabled={submittingTask}>
                          {submittingTask
                            ? "Submitting..."
                            : rewardTiers.length > 0 && !activeTier
                              ? inputFields.length > 0
                                ? "Submit Answer (Late · No Credit)"
                                : "Mark Submitted (Late · No Credit)"
                              : `${inputFields.length > 0 ? "Submit Assignment" : "Submit & Claim"}${activeTier ? ` (+${activeTier.amount} ${activeTier.rewardName || rewardName})` : ""}`}
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              );
            })()}

            {/* 3. Prev / Next Controls Bar — BELOW Input Box / Quiz and ABOVE Description */}
            <div className="crs-ph-nav-row is-embedded">
              {isNextBlocked && (
                <span className="crs-ph-gate-hint">
                  🔒 {needsQuizCompletion ? "Complete & submit the quiz to unlock Next" : "Fill & submit the input box to unlock Next"}
                </span>
              )}
              <div className="crs-ph-nav-btns">
                <button
                  type="button"
                  className="crs-ph-btn-prev"
                  onClick={handlePrevClick}
                  disabled={lessonIdx === 0}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className={`crs-ph-btn-next ${isNextBlocked ? "is-blocked" : ""}`}
                  onClick={handleNextClick}
                  disabled={isNextBlocked || (lessonIdx >= totalLessons - 1 && isDone)}
                  title={isNextBlocked ? nextBlockedReason : undefined}
                >
                  {lessonIdx >= totalLessons - 1 ? (isDone ? "Finished" : "Finish") : "Next"}
                </button>
              </div>
            </div>

            {/* 4. Description — BELOW the Controls Bar */}
            {String(lesson.script || "").trim() && (
              <div className="crs-note-desc-section">
                {(isQuiz || inputFields.length > 0 || rewardTiers.length > 0) && (
                  <strong className="crs-note-desc-label">📝 Description</strong>
                )}
                <div className="crs-note-stage-body">{lesson.script}</div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        className="crs-player-shell"
        onContextMenu={(e) => e.preventDefault()}
        onCopy={(e) => e.preventDefault()}
      >
        {tempBlackout && <div className="crs-temp-blackout-curtain" aria-hidden="true" />}
        {/* Clean Video Player */}
        <div
          ref={stageRef}
          tabIndex={0}
          className={`crs-video-stage crs-ph-stage ${isMini ? "is-mini" : ""} ${isFullscreen ? "is-fs" : ""}`}
          onMouseMove={showControlsTemporarily}
          onMouseLeave={() => {
            if (isPlaying && !settingsOpen) setControlsVisible(false);
          }}
          onKeyDown={handleStageKeyDown}
        >
        {me?.email && (
          <div className="crs-ph-watermark" aria-hidden="true">
            {me.email}
          </div>
        )}
        {isMini && (
          <button
            type="button"
            className="crs-mini-close"
            onClick={() => setIsMini(false)}
            aria-label="Restore player size"
            title="Restore player size"
          >
            ✕ Restore
          </button>
        )}

        {isYoutube ? (
          <>
            <div ref={ytHostRef} className={`crs-yt-host ${hasStarted || ytFrameLive ? "is-live" : ""}`} aria-hidden="true" />

            {/* Guard shields iframe from hover/right-click so native YouTube UI never appears */}
            <div
              className="crs-video-guard"
              onClick={() => {
                if (settingsOpen) {
                  setSettingsOpen(false);
                  return;
                }
                togglePlay();
              }}
              onDoubleClick={toggleFullscreen}
              onContextMenu={(e) => e.preventDefault()}
            />

            {/* Clean Poster Thumbnail Before First Play (no dark black overlay) */}
            {(!hasStarted || ytError) && (
              <div
                className="crs-custom-overlay is-poster"
                onClick={() => {
                  if (ytError) return;
                  if (settingsOpen) {
                    setSettingsOpen(false);
                    return;
                  }
                  togglePlay();
                }}
              >
                {!hasStarted && ytThumbUrl && (
                  <img
                    src={ytThumbUrl}
                    alt={String(lesson.title || "Course lesson preview")}
                    className="crs-custom-poster-img"
                  />
                )}
                {ytError && (
                  <div className="crs-custom-overlay-center">
                    <p className="crs-custom-overlay-err">{ytError}</p>
                  </div>
                )}
              </div>
            )}

            {ytBuffering && isPlaying && ytFrameLive && (
              <div className="crs-yt-buffer-pill" aria-hidden="true">
                Buffering…
              </div>
            )}
          </>
        ) : videoInfo.kind === "embed" ? (
          <iframe
            src={blackoutReason ? "about:blank" : videoInfo.url}
            title={String(lesson.title || "Course Video")}
            className="crs-video-surface"
            style={{ border: 0 }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : isRealVideo ? (
          <>
            {activeRealSrc ? (
              <video
                ref={realVideoRef}
                src={activeRealSrc}
                className="crs-video-surface"
                style={{ objectFit: "contain" }}
                playsInline
                autoPlay
                loop={isLoop}
                muted={isMuted}
                controls={false}
                disablePictureInPicture
                controlsList="nodownload"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) setRealDuration(d);
                  e.currentTarget.playbackRate = playbackRate;
                  e.currentTarget.volume = volume / 100;
                  e.currentTarget.muted = isMuted || volume === 0;
                }}
                onTimeUpdate={(e) => {
                  setCurrentSec(Math.floor(e.currentTarget.currentTime));
                }}
                onPlay={() => {
                  setHasStarted(true);
                  setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                  setIsPlaying(false);
                  if (!isLoop && autoNext && !isNextBlocked && lessonIdx < totalLessons - 1) {
                    onNext();
                  }
                }}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
              />
            ) : (
              <div
                className="crs-video-surface"
                style={{ display: "grid", placeItems: "center", color: "#94a3b8", fontSize: "0.92rem" }}
              >
                Loading protected class video...
              </div>
            )}
            <div
              className="crs-video-guard"
              onClick={() => {
                if (settingsOpen) {
                  setSettingsOpen(false);
                  return;
                }
                togglePlay();
              }}
              onDoubleClick={toggleFullscreen}
              onContextMenu={(e) => e.preventDefault()}
            />
            <div
              style={{
                position: "absolute",
                right: 16,
                bottom: 58,
                zIndex: 6,
                pointerEvents: "none",
                fontSize: "0.72rem",
                fontFamily: "monospace",
                color: "rgba(255,255,255,0.34)",
                textShadow: "0 1px 2px rgba(0,0,0,0.8)",
              }}
            >
              Protected · {me.name} ({me.email})
            </div>
          </>
        ) : (
          <>
            <canvas
              ref={canvasRef}
              width={960}
              height={540}
              className={captureStreamOk ? "crs-hidden-canvas" : "crs-video-surface"}
              aria-hidden={captureStreamOk}
            />

            {captureStreamOk && (
              <video
                ref={videoRef}
                className="crs-video-surface"
                playsInline
                muted
                autoPlay
                controls={false}
                disablePictureInPicture
                controlsList="nodownload noplaybackrate"
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
              />
            )}

            <div
              className="crs-video-guard"
              onClick={() => {
                if (settingsOpen) {
                  setSettingsOpen(false);
                  return;
                }
                togglePlay();
              }}
              onDoubleClick={toggleFullscreen}
              onContextMenu={(e) => e.preventDefault()}
            />
          </>
        )}

        {/* Custom Bottom Control Bar (Matches Screenshot 3: Seekbar, Prev/Play/Next, Speaker+Volume, Time, -10s/+10s, Loop, Mini, Theater, Fullscreen, Settings) */}
        {isCustomControlled && !blackoutReason && (
          <div
            className={`crs-p3-controls ${controlsVisible || !isPlaying || (isYoutube && !ytFrameLive) || settingsOpen ? "is-visible" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Scrubber Row */}
            <div
              className="crs-p3-progress-wrap"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                if (rect.width <= 0) return;
                const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                setHoverTime({ sec: Math.floor(pct * durationSec), pct: pct * 100 });
              }}
              onMouseLeave={() => setHoverTime(null)}
            >
              {hoverTime && (
                <span className="crs-p3-hover-tip" style={{ left: `${hoverTime.pct}%` }}>
                  {formatClock(hoverTime.sec)}
                </span>
              )}
              <div className="crs-p3-track">
                <div className="crs-p3-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <input
                type="range"
                min={0}
                max={durationSec}
                value={Math.min(currentSec, durationSec)}
                onChange={(e) => seekToSec(Number(e.target.value))}
                className="crs-p3-range"
                aria-label="Seek video timeline"
              />
            </div>

            {/* Buttons Row */}
            <div className="crs-p3-bar">
              <div className="crs-p3-left">
                <button
                  type="button"
                  className="crs-p3-btn crs-p3-nav-btn"
                  onClick={handlePrevClick}
                  disabled={lessonIdx === 0}
                  title="Previous class"
                  aria-label="Previous class"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="crs-p3-btn"
                  onClick={togglePlay}
                  title={isPlaying ? "Pause (Space)" : "Play (Space)"}
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5v14l11-7-11-7z" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  className="crs-p3-btn crs-p3-nav-btn"
                  onClick={handleNextClick}
                  disabled={isNextBlocked || lessonIdx >= totalLessons - 1}
                  title={isNextBlocked ? nextBlockedReason : "Next class"}
                  aria-label="Next class"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16 6h2v12h-2V6zM6 18l8.5-6L6 6v12z" />
                  </svg>
                </button>

                <div className="crs-p3-vol-group crs-p3-desktop-only">
                  <button
                    type="button"
                    className="crs-p3-btn"
                    onClick={toggleMute}
                    title={isMuted || effectiveVolume === 0 ? "Unmute (M)" : "Mute (M)"}
                    aria-label={isMuted || effectiveVolume === 0 ? "Unmute" : "Mute"}
                  >
                    {isMuted || effectiveVolume === 0 ? (
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                      </svg>
                    ) : effectiveVolume < 50 ? (
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                      </svg>
                    )}
                  </button>

                  <div className="crs-p3-vol-slider-wrap">
                    <div className="crs-p3-vol-track">
                      <div className="crs-p3-vol-fill" style={{ width: `${effectiveVolume}%` }} />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={effectiveVolume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      className="crs-p3-vol-range"
                      aria-label="Volume"
                    />
                  </div>
                </div>

                <span className="crs-p3-time">
                  {formatClock(currentSec)} / {formatClock(durationSec)}
                </span>
              </div>

              <div className="crs-p3-right">
                <button
                  type="button"
                  className="crs-p3-btn"
                  onClick={() => seekBy(-10)}
                  title="Rewind 10 seconds (J)"
                  aria-label="Rewind 10 seconds"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                    <text x="12" y="15.2" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="800">
                      10
                    </text>
                  </svg>
                </button>

                <button
                  type="button"
                  className="crs-p3-btn"
                  onClick={() => seekBy(10)}
                  title="Forward 10 seconds (L)"
                  aria-label="Forward 10 seconds"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                    <path d="M21 3v5h-5" />
                    <text x="12" y="15.2" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7.4" fontWeight="800">
                      10
                    </text>
                  </svg>
                </button>

                <button
                  type="button"
                  className={`crs-p3-btn ${isLoop ? "is-on" : ""}`}
                  onClick={() => setIsLoop((l) => !l)}
                  title={isLoop ? "Loop: On" : "Loop: Off"}
                  aria-label="Toggle loop"
                  aria-pressed={isLoop}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className={`crs-p3-btn crs-p3-desktop-only ${isMini ? "is-on" : ""}`}
                  onClick={toggleMiniPlayer}
                  title="Mini player"
                  aria-label="Toggle mini player"
                  aria-pressed={isMini}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M19 11h-8v6h8v-6zm4 8V4.98C23 3.88 22.1 3 21 3H3c-1.1 0-2 .88-2 1.98V19c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.97h18v14.05z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className={`crs-p3-btn crs-p3-desktop-only ${isTheater ? "is-on" : ""}`}
                  onClick={onToggleTheater}
                  title={isTheater ? "Default view" : "Theater mode"}
                  aria-label="Toggle theater mode"
                  aria-pressed={isTheater}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                  </svg>
                </button>

                <button
                  type="button"
                  className={`crs-p3-btn ${isFullscreen ? "is-on" : ""}`}
                  onClick={toggleFullscreen}
                  title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                    </svg>
                  )}
                </button>

                <div className="crs-p3-settings-wrap">
                  <button
                    type="button"
                    className={`crs-p3-btn ${settingsOpen ? "is-on" : ""}`}
                    onClick={() => {
                      setSettingsOpen((o) => !o);
                      setSettingsView("main");
                    }}
                    title="Player settings"
                    aria-label="Player settings"
                    aria-expanded={settingsOpen}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                    </svg>
                  </button>

                  {settingsOpen && (
                    <div className="crs-p3-menu" role="menu">
                      {settingsView === "main" && (
                        <>
                          <button
                            type="button"
                            className="crs-p3-menu-item"
                            onClick={() => setSettingsView("speed")}
                          >
                            <span>Playback Speed</span>
                            <strong>{playbackRate === 1 ? "Normal" : `${playbackRate}x`} ›</strong>
                          </button>

                          {isYoutube && availableQualities.length > 0 && (
                            <button
                              type="button"
                              className="crs-p3-menu-item"
                              onClick={() => setSettingsView("quality")}
                            >
                              <span>Quality</span>
                              <strong>{YT_QUALITY_LABELS[selectedQuality] || selectedQuality} ›</strong>
                            </button>
                          )}

                          <button
                            type="button"
                            className="crs-p3-menu-item"
                            onClick={() => setIsLoop((l) => !l)}
                          >
                            <span>Loop Video</span>
                            <strong>{isLoop ? "On" : "Off"}</strong>
                          </button>

                          <button
                            type="button"
                            className="crs-p3-menu-item"
                            onClick={() => setAutoNext((a) => !a)}
                          >
                            <span>Auto-Next Class</span>
                            <strong>{autoNext ? "On" : "Off"}</strong>
                          </button>
                        </>
                      )}

                      {settingsView === "speed" && (
                        <>
                          <button
                            type="button"
                            className="crs-p3-menu-back"
                            onClick={() => setSettingsView("main")}
                          >
                            ‹ Playback Speed
                          </button>
                          {availableRates.map((r) => (
                            <button
                              key={r}
                              type="button"
                              className={`crs-p3-menu-item ${playbackRate === r ? "active" : ""}`}
                              onClick={() => {
                                applySpeed(r);
                                setSettingsOpen(false);
                                setSettingsView("main");
                              }}
                            >
                              <span>{r === 1 ? "Normal (1x)" : `${r}x`}</span>
                              {playbackRate === r && <strong>✓</strong>}
                            </button>
                          ))}
                        </>
                      )}

                      {settingsView === "quality" && (
                        <>
                          <button
                            type="button"
                            className="crs-p3-menu-back"
                            onClick={() => setSettingsView("main")}
                          >
                            ‹ Video Quality
                          </button>
                          {["auto", ...availableQualities].map((q) => (
                            <button
                              key={q}
                              type="button"
                              className={`crs-p3-menu-item ${selectedQuality === q ? "active" : ""}`}
                              onClick={() => {
                                applyQuality(q);
                                setSettingsOpen(false);
                                setSettingsView("main");
                              }}
                            >
                              <span>{YT_QUALITY_LABELS[q] || q}</span>
                              {selectedQuality === q && <strong>✓</strong>}
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Previous / Next Action Row Below Stage */}
      <div className="crs-ph-nav-row">
        {isNextBlocked && (
          <span className="crs-ph-gate-hint">
            🔒 {needsQuizCompletion ? "Complete & submit the quiz to unlock Next" : "Fill & submit the input box below to unlock Next"}
          </span>
        )}
        <div className="crs-ph-nav-btns">
          <button
            type="button"
            className="crs-ph-btn-prev"
            onClick={handlePrevClick}
            disabled={lessonIdx === 0}
          >
            Previous
          </button>
          <button
            type="button"
            className={`crs-ph-btn-next ${isNextBlocked ? "is-blocked" : ""}`}
            onClick={handleNextClick}
            disabled={isNextBlocked || (lessonIdx >= totalLessons - 1 && isDone)}
            title={isNextBlocked ? nextBlockedReason : undefined}
          >
            {lessonIdx >= totalLessons - 1 ? (isDone ? "Finished" : "Finish") : "Next"}
          </button>
        </div>
      </div>

      {/* Notes Tab & Panel */}
      <div className="crs-ph-tabs-wrap">
        <div className="crs-ph-tabs-bar" role="tablist" aria-label="Lesson notes">
          <div className="crs-ph-tabs-left">
            <span className="crs-ph-tab is-active" role="tab" aria-selected="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="13" y2="17" />
              </svg>
              <span>Notes</span>
            </span>
          </div>
        </div>

        <div className="crs-ph-tab-panel">
          <div className="crs-ph-notes-pane">
            <div className="crs-ph-pane-head">
              <h4>{isBatchCourse ? "Batch Recorded Class Notes" : "Class Script & Guided Notes"}</h4>
              <span className="crs-ph-pane-sub">Read-Only Protected Notes</span>
            </div>
            {blackoutReason ? (
              <div className="crs-script-blackout">
                Notes hidden while protection blackout is active.
              </div>
            ) : (
              <div className="crs-ph-note-text">
                {lesson.script || "Follow the recorded class steps above and complete the practice exercises."}
              </div>
            )}

            <div className="crs-ph-personal-note">
              <label htmlFor={`ph-note-${lesson.id}`}>My Personal Lesson Notes</label>
              <textarea
                id={`ph-note-${lesson.id}`}
                rows={3}
                value={personalNote}
                onChange={(e) => onSavePersonalNote?.(e.target.value)}
                placeholder="Write your own quick timestamps, key takeaways, or reminders for this lesson (auto-saved)..."
              />
            </div>
          </div>
        </div>
      </div>

      {inputFields.length > 0 && (
        <div className="crs-note-stage-card" style={{ marginTop: 4 }}>
          <div className="crs-note-stage-head">
            <span className="crs-note-type-badge">📥 Interactive Task &amp; Input Box</span>
            {rewardTiers.length > 0 && (
              activeTier ? (
                <span className="crs-tier-active-pill">
                  Active Now: {activeTier.amount} {activeTier.rewardName || rewardName}
                </span>
              ) : (
                <span className="crs-tier-expired-pill">⏰ Time Ended — No Reward</span>
              )
            )}
          </div>
          <div className="crs-task-panel" style={{ marginTop: 0 }}>
            {rewardTiers.length > 0 && (
              <div className="crs-tier-list">
                <div className="crs-tier-list-head">
                  <strong>📅 Submission Schedule &amp; Rewards</strong>
                </div>
                <div className="crs-tier-chips">
                  {rewardTiers.map((t: Row, i: number) => {
                    const isAct = activeTier?.id === t.id;
                    const tierReward = String(t.rewardName || rewardName || "Mark");
                    const dateLabel = t.unlimited
                      ? t.label || "Unlimited"
                      : `${formatTierBound(t.startDate)} → ${formatTierBound(t.endDate)}`;
                    return (
                      <span key={t.id || i} className={`crs-tier-chip ${isAct ? "is-active" : ""}`}>
                        <span>{dateLabel}</span>
                        <strong>
                          {t.amount} {tierReward}
                        </strong>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {existingSubmission && (
              <div className="crs-task-receipt">
                <strong>
                  ✓ Submitted on {existingSubmission.submittedDate || String(existingSubmission.submittedAt || "").slice(0, 10)}
                </strong>
                <span>
                  {existingSubmission.noReward || (rewardTiers.length > 0 && Number(existingSubmission.earnedAmount || 0) <= 0) ? (
                    <strong>⏰ Submitted Late — No Reward</strong>
                  ) : (
                    <>
                      Earned: <strong>{existingSubmission.earnedAmount} {existingSubmission.rewardName || rewardName}</strong>
                      {existingSubmission.matchedTierLabel ? ` (${existingSubmission.matchedTierLabel})` : ""}
                    </>
                  )}
                </span>
              </div>
            )}

            <form className="crs-task-form" onSubmit={handleSubmitTaskForm}>
              {inputFields.map((box: Row) => (
                <div key={box.id} className="field">
                  <label>{box.label}</label>
                  {box.kind === "textarea" ? (
                    <textarea
                      rows={6}
                      value={taskAnswers[box.id] || ""}
                      onChange={(e) => setTaskAnswers((p) => ({ ...p, [box.id]: e.target.value }))}
                      placeholder={box.placeholder || "Write your answer..."}
                      required={box.required !== false}
                    />
                  ) : (
                    <input
                      type={box.kind === "url" ? "url" : box.kind === "number" ? "number" : "text"}
                      value={taskAnswers[box.id] || ""}
                      onChange={(e) => setTaskAnswers((p) => ({ ...p, [box.id]: e.target.value }))}
                      placeholder={box.placeholder || "Enter your answer..."}
                      required={box.required !== false}
                    />
                  )}
                </div>
              ))}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                {existingSubmission && inputFields.length > 0 && confirmResubmit ? (
                  <>
                    <button type="submit" className="btn sm" disabled={submittingTask}>
                      {submittingTask ? "Submitting..." : "✓ Confirm Resubmit (-200 XP)"}
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm"
                      disabled={submittingTask}
                      onClick={() => setConfirmResubmit(false)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="submit" className="btn sm" disabled={submittingTask}>
                    {submittingTask
                      ? "Submitting..."
                      : existingSubmission
                        ? "↻ Resubmit Answer (-200 XP)"
                        : rewardTiers.length > 0 && !activeTier
                          ? "Submit Answer (No Reward — Late)"
                          : `Submit Answer${activeTier ? ` (+${activeTier.amount} ${activeTier.rewardName || rewardName})` : ""}`}
                  </button>
                )}
                {existingSubmission && inputFields.length > 0 && (
                  <span className="crs-resubmit-warn">
                    ⚠ 2nd submit costs <strong>200 XP</strong>
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentCoursesPanel({
  me,
  courses,
  progressList,
  purchases,
  batchSupport: initialBatchSupport = [],
  onReload,
}: {
  me: User;
  courses: Row[];
  progressList: Row[];
  purchases: Row[];
  batchSupport?: Row[];
  onReload: () => void;
}) {
  const [courseTab, setCourseTab] = useState<CourseFilter>("my");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [batchWorkspaceTab, setBatchWorkspaceTab] = useState<BatchWorkspaceTab>("recordings");
  const [isTheater, setIsTheater] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [lessonSearch, setLessonSearch] = useState("");
  const [personalNotes, setPersonalNotes] = useState<Record<string, string>>({});
  const [unlockedByCourse, setUnlockedByCourse] = useState<Record<string, number>>({});
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!activeCourseId) return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeCourseId]);

  const toggleModCollapse = (id: string, currentCollapsed?: boolean) =>
    setCollapsedModules((prev) => ({
      ...prev,
      [id]: currentCollapsed !== undefined ? !currentCollapsed : !prev[id],
    }));
  const toggleFldCollapse = (id: string, currentCollapsed?: boolean) =>
    setCollapsedFolders((prev) => ({
      ...prev,
      [id]: currentCollapsed !== undefined ? !currentCollapsed : !prev[id],
    }));

  const focusRunningAccordion = (course: Row, targetLesson: Row | undefined) => {
    const modules: Row[] = Array.isArray(course.modules) ? course.modules : [];
    const folders: Row[] = Array.isArray(course.folders) ? course.folders : [];
    const activeFldId = String(targetLesson?.folderId || "");
    const activeFld = folders.find((f) => String(f.id) === activeFldId);
    const activeModId = String(targetLesson?.moduleId || activeFld?.moduleId || "");

    setCollapsedModules((prev) => {
      const next: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k.startsWith("detail_")) next[k] = v;
      }
      for (const m of modules) {
        const mid = String(m.id);
        next[mid] = mid !== activeModId;
      }
      return next;
    });

    setCollapsedFolders((prev) => {
      const next: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k.startsWith("detail_")) next[k] = v;
      }
      for (const f of folders) {
        const fid = String(f.id);
        next[fid] = fid !== activeFldId;
      }
      return next;
    });
  };

  const persistLastLesson = (courseId: string, lessonId: string | undefined) => {
    if (!courseId || !lessonId) return;
    try {
      localStorage.setItem(`ph_last_${me.id}_${courseId}`, String(lessonId));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!activeCourseId) return;
    setLessonSearch("");
    try {
      const ntRaw = localStorage.getItem(`ph_nt_${me.id}_${activeCourseId}`);
      setPersonalNotes(ntRaw ? JSON.parse(ntRaw) : {});
      const ulRaw = localStorage.getItem(`ph_ul_${me.id}_${activeCourseId}`);
      if (ulRaw !== null) {
        const parsed = Number(ulRaw);
        if (Number.isFinite(parsed) && parsed >= 0) {
          setUnlockedByCourse((prev) => ({ ...prev, [activeCourseId]: Math.max(prev[activeCourseId] ?? 0, parsed) }));
        }
      }
    } catch {
      setPersonalNotes({});
    }
  }, [activeCourseId, me.id]);

  const saveStudentPersonalNote = (courseId: string, lessonId: string, text: string) => {
    setPersonalNotes((prev) => {
      const next = { ...prev, [lessonId]: text };
      try {
        localStorage.setItem(`ph_nt_${me.id}_${courseId}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isLessonBlockingGate = (lesson: Row, pr: Row | undefined): boolean => {
    const qList: Row[] = Array.isArray(lesson?.quizQuestions) ? lesson.quizQuestions : [];
    const hasQuiz = (lesson?.itemType === "quiz" || qList.length > 0) && qList.length > 0;
    if (hasQuiz && !pr?.quizAttempts?.[lesson.id]) return true;
    const fList: Row[] = Array.isArray(lesson?.inputFields) ? lesson.inputFields : [];
    if (fList.length > 0 && !pr?.submissions?.[lesson.id]) return true;
    return false;
  };

  const getMaxUnlockedIdx = (courseId: string, orderedLessons: Row[], doneIds: string[], pr?: Row) => {
    if (orderedLessons.length <= 1) return 0;
    let contiguousDone = 0;
    while (
      contiguousDone < orderedLessons.length &&
      doneIds.includes(orderedLessons[contiguousDone].id) &&
      !isLessonBlockingGate(orderedLessons[contiguousDone], pr)
    ) {
      contiguousDone += 1;
    }
    let stored = unlockedByCourse[courseId] ?? 0;
    try {
      const raw = localStorage.getItem(`ph_ul_${me.id}_${courseId}`);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > stored) stored = parsed;
      }
    } catch {
      // ignore
    }
    let maxIdx = Math.min(orderedLessons.length - 1, Math.max(contiguousDone, stored));
    for (let i = 0; i < maxIdx; i += 1) {
      if (isLessonBlockingGate(orderedLessons[i], pr)) {
        maxIdx = i;
        break;
      }
    }
    return maxIdx;
  };

  const openCourseStudio = (courseId: string, openBatch = false) => {
    const entry = enriched.find((x) => x.course.id === courseId);
    let resumeIdx = 0;
    if (entry) {
      const ordered = buildOrderedLessons(entry.course);
      const maxUnlocked = getMaxUnlockedIdx(courseId, ordered, entry.doneIds, entry.pr);
      setUnlockedByCourse((prev) => ({
        ...prev,
        [courseId]: Math.max(prev[courseId] ?? 0, maxUnlocked),
      }));

      let savedLastIdx = -1;
      try {
        const lastId = localStorage.getItem(`ph_last_${me.id}_${courseId}`);
        if (lastId) {
          const found = ordered.findIndex((l) => String(l.id) === lastId);
          if (found >= 0 && found <= maxUnlocked) savedLastIdx = found;
        }
      } catch {
        // ignore
      }

      resumeIdx = savedLastIdx >= 0 ? savedLastIdx : maxUnlocked;
      resumeIdx = Math.max(0, Math.min(resumeIdx, maxUnlocked, Math.max(0, ordered.length - 1)));
      focusRunningAccordion(entry.course, ordered[resumeIdx]);
      persistLastLesson(courseId, ordered[resumeIdx]?.id ? String(ordered[resumeIdx].id) : undefined);
    }

    setDetailCourseId(null);
    setBuyCourse(null);
    setActiveLessonIdx(resumeIdx);
    setActiveCourseId(courseId);
    if (openBatch) setBatchWorkspaceTab("recordings");
  };

  const navigateToLesson = (course: Row, orderedLessons: Row[], targetIdx: number) => {
    const clamped = Math.max(0, Math.min(targetIdx, Math.max(0, orderedLessons.length - 1)));
    const curr = orderedLessons[activeLessonIdx];
    const target = orderedLessons[clamped];
    setActiveLessonIdx(clamped);
    if (target?.id) persistLastLesson(course.id, String(target.id));

    const folders: Row[] = Array.isArray(course.folders) ? course.folders : [];
    const currFldId = String(curr?.folderId || "");
    const nextFldId = String(target?.folderId || "");
    const currModId = String(
      curr?.moduleId || folders.find((f) => String(f.id) === currFldId)?.moduleId || ""
    );
    const nextModId = String(
      target?.moduleId || folders.find((f) => String(f.id) === nextFldId)?.moduleId || ""
    );
    if (currModId !== nextModId || currFldId !== nextFldId) {
      focusRunningAccordion(course, target);
    }
  };

  const handleAdvanceNextLesson = async (
    course: Row,
    orderedLessons: Row[],
    safeIdx: number,
    doneIds: string[],
    pr?: Row
  ) => {
    const curr = orderedLessons[safeIdx];
    if (curr) {
      const currQs: Row[] = Array.isArray(curr.quizQuestions) ? curr.quizQuestions : [];
      const currIsQuiz = (curr.itemType === "quiz" || currQs.length > 0) && currQs.length > 0;
      const currInputs: Row[] = Array.isArray(curr.inputFields) ? curr.inputFields : [];
      if (currIsQuiz && !pr?.quizAttempts?.[curr.id]) {
        toastErr("Please complete and submit the MCQ Quiz before moving to the next class.");
        return;
      }
      if (currInputs.length > 0 && !pr?.submissions?.[curr.id]) {
        toastErr("Please fill out and submit the required input box before moving to the next class.");
        return;
      }
    }
    if (curr && !doneIds.includes(curr.id)) {
      await toggleLesson(course.id, curr.id);
    }
    if (safeIdx < orderedLessons.length - 1) {
      const nextIdx = safeIdx + 1;
      const nextLesson = orderedLessons[nextIdx];
      setUnlockedByCourse((prev) => {
        const nextMax = Math.max(prev[course.id] ?? 0, nextIdx);
        try {
          localStorage.setItem(`ph_ul_${me.id}_${course.id}`, String(nextMax));
        } catch {
          // ignore
        }
        return { ...prev, [course.id]: nextMax };
      });
      if (nextLesson?.id) persistLastLesson(course.id, String(nextLesson.id));
      focusRunningAccordion(course, nextLesson);
      setActiveLessonIdx(nextIdx);
    } else {
      toastOk("All lessons completed! 🎉");
    }
  };

  // Full Course Details -> Payment Checkout flow state
  const [detailCourseId, setDetailCourseId] = useState<string | null>(null);
  const [buyCourse, setBuyCourse] = useState<Row | null>(null);
  const [payMethod, setPayMethod] = useState<CoursePaymentMethod>("bKash");
  const [buying, setBuying] = useState(false);

  // Batch Support state
  const [supportTickets, setSupportTickets] = useState<Row[]>(initialBatchSupport);
  const [supportTopic, setSupportTopic] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [sendingSupport, setSendingSupport] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Staff inline editor for "Meet Your Instructors & Mentors"
  const isStaff = me.role !== "student" && me.role !== "client";
  const [editingMentorsForId, setEditingMentorsForId] = useState<string | null>(null);
  const [mentorDrafts, setMentorDrafts] = useState<CourseMentorItem[]>([]);
  const [supportMentorDraft, setSupportMentorDraft] = useState({
    name: "",
    role: "",
    specialty: "",
    bio: "",
    hidden: false,
  });
  const [savingMentors, setSavingMentors] = useState(false);

  useEffect(() => {
    setSupportTickets(initialBatchSupport);
  }, [initialBatchSupport]);

  const openInlineMentorsEditor = (dc: Row) => {
    const isB = dc.courseType === "batch" || dc.courseType === "live";
    const batchLabel = String(dc.batchName || "Batch-1");
    setMentorDrafts(resolveCourseMentors(dc).map((m) => ({ ...m })));
    const sup = (dc.supportMentor || {}) as Record<string, unknown>;
    setSupportMentorDraft({
      name: String(sup.name || `Dedicated ${batchLabel} Support Mentors`),
      role: String(sup.role || "Daily Q&A & Debugging"),
      specialty: String(sup.specialty || "Batch Support Desk · Code & Project Reviews"),
      bio: String(
        sup.bio ||
          "Help desk mentors respond inside your Batch Support workspace to unblock assignment bugs and review daily class exercises."
      ),
      hidden: Boolean(sup.hidden),
    });
    setEditingMentorsForId(dc.id);
  };

  const uploadMentorAvatarInline = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const dataUrl = await resize(f, 256);
      setMentorDrafts((prev) => prev.map((item, i) => (i === idx ? { ...item, avatar: dataUrl } : item)));
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not process photo.");
    }
  };

  const saveInlineMentors = async (courseId: string, isB: boolean) => {
    const hasBlankName = mentorDrafts.some((m) => !m.name.trim());
    if (hasBlankName) {
      toastErr("Please enter a name for every mentor card, or remove unused cards.");
      return;
    }
    const cleaned = mentorDrafts
      .map((m, idx) => ({
        ...m,
        id: String(m.id || "").startsWith("m_auto_") ? `m_${Date.now()}_${idx + 1}` : m.id,
        name: m.name.trim(),
      }))
      .filter((m) => Boolean(m.name));
    setSavingMentors(true);
    try {
      await api(`/admin/courses/${courseId}/mentors`, "PUT", {
        mentors: cleaned.map((m) => ({
          id: m.id,
          name: m.name,
          role: m.role.trim(),
          specialty: m.specialty.trim(),
          bio: m.bio.trim(),
          avatar: m.avatar?.trim() || "",
        })),
        mentorsCustomized: true,
        ...(cleaned.length === 0 ? { instructor: "" } : {}),
        ...(isB ? { supportMentor: supportMentorDraft } : {}),
      });
      setEditingMentorsForId(null);
      onReload();
      toastOk("Instructors & Mentors updated ✔");
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not save mentors.");
    } finally {
      setSavingMentors(false);
    }
  };

  const reloadBatchSupport = async () => {
    try {
      const list = await api<Row[]>("/batch-support");
      if (Array.isArray(list)) setSupportTickets(list);
    } catch {
      // ignore
    }
  };

  const getProgress = (courseId: string) => progressList.find((p) => p.courseId === courseId);
  const getLatestPurchase = (courseId: string) => purchases.find((p) => p.courseId === courseId);

  const enriched = useMemo(() => {
    return courses.map((c) => {
      const pr = getProgress(c.id);
      const pur = getLatestPurchase(c.id);
      const lessons: Row[] = Array.isArray(c.lessons) ? c.lessons : [];
      const activeLessonIds = new Set(lessons.map((l) => String(l.id)));
      const rawDoneIds: string[] = Array.isArray(pr?.completedLessons) ? pr.completedLessons : [];
      const doneIds: string[] = rawDoneIds.filter((id) => activeLessonIds.has(String(id)));
      const pct = pr && lessons.length > 0 ? Math.min(100, Math.round((doneIds.length / lessons.length) * 100)) : 0;
      const price = Math.max(0, Number(c.price || 0));
      const isBatch = c.courseType === "batch" || c.courseType === "live";
      const isPending = pur?.status === "pending";
      const isEnrolled = Boolean(pr);
      const hasApprovedPurchase = pur?.status === "approved";
      const admissionClosed = isAdmissionClosed(String(c.enrollmentLastDate || ""));
      const isUnlocked = Boolean(c.unlocked) || hasApprovedPurchase || (price === 0 && (isEnrolled || !admissionClosed));
      return {
        course: c,
        pr,
        pur,
        lessons,
        doneIds,
        pct,
        price,
        isBatch,
        isPending,
        isUnlocked,
        isEnrolled,
        admissionClosed,
      };
    });
  }, [courses, progressList, purchases]);

  const myCourses = useMemo(
    () => enriched.filter((x) => x.isEnrolled || (x.isUnlocked && x.pur?.status === "approved")),
    [enriched]
  );
  const allCourses = useMemo(
    () => enriched.filter((x) => !x.isPending),
    [enriched]
  );
  const batchCourses = useMemo(
    () => enriched.filter((x) => x.isBatch && !x.isPending),
    [enriched]
  );
  const pendingCourses = useMemo(
    () => enriched.filter((x) => x.isPending),
    [enriched]
  );

  const allCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allCourses) {
      const cat = String(item.course.track || "General").trim();
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [allCourses]);

  const visibleList = useMemo(() => {
    let baseList = allCourses;
    if (courseTab === "my") baseList = myCourses;
    else if (courseTab === "batch") baseList = batchCourses;
    else if (courseTab === "pending") baseList = pendingCourses;

    if (courseTab === "all" && selectedCategory !== "ALL") {
      baseList = baseList.filter(
        (x) => String(x.course.track || "General").trim() === selectedCategory
      );
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      baseList = baseList.filter((x) => {
        const c = x.course;
        const haystack = `${c.title || ""} ${c.track || ""} ${c.instructor || ""} ${c.description || ""} ${c.fullDescription || ""} ${c.batchName || ""}`.toLowerCase();
        return haystack.includes(q);
      });
    }
    return baseList;
  }, [courseTab, myCourses, allCourses, batchCourses, pendingCourses, searchQuery, selectedCategory]);

  const activeEntry = activeCourseId ? enriched.find((x) => x.course.id === activeCourseId) : null;
  const detailEntry = detailCourseId ? enriched.find((x) => x.course.id === detailCourseId) : null;

  const openCourseDetails = (courseId: string) => {
    setDetailCourseId(courseId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPaymentPage = (course: Row) => {
    if (isAdmissionClosed(String(course.enrollmentLastDate || ""))) {
      toastErr("Admission last date has passed. Enrollment is closed for this course.");
      return;
    }
    setPayMethod("bKash");
    setBuyCourse(course);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const enrollFree = async (courseId: string, openBatch = false) => {
    const entry = enriched.find((x) => x.course.id === courseId);
    if (entry && !entry.isEnrolled && entry.admissionClosed) {
      toastErr("Admission last date has passed. Enrollment is closed for this course.");
      return;
    }
    try {
      await api("/student/enroll", "POST", { courseId });
      onReload();
      openCourseStudio(courseId, openBatch);
      toastOk("Enrolled Now! +50 XP bonus ✔");
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Enrollment failed.");
    }
  };

  const toggleLesson = async (courseId: string, lessonId: string) => {
    try {
      await api("/student/lesson-complete", "POST", { courseId, lessonId });
      onReload();
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not update class completion.");
    }
  };

  const pingVideoWatchStreak = async (courseId: string, lessonId: string) => {
    try {
      await api("/student/streak-ping", "POST", { courseId, lessonId });
      onReload();
    } catch {
      // ignore streak ping failures silently
    }
  };

  const submitLessonTask = async (courseId: string, lessonId: string, answers: Record<string, string>) => {
    try {
      const res = await api<{ ok: boolean; penaltyXp?: number; submission?: Row }>("/student/lesson-submit", "POST", {
        courseId,
        lessonId,
        answers,
      });
      onReload();
      const sub = res?.submission;
      const pen = Number(res?.penaltyXp || 0);
      toastOk(
        pen > 0
          ? `Answer resubmitted! -${pen} XP deducted ✔`
          : sub && sub.noReward
            ? "Submitted! Schedule time ended — No Reward earned."
            : sub && Number(sub.earnedAmount || 0) > 0
              ? `Submitted! Earned ${sub.earnedAmount} ${sub.rewardName || "Mark"} ✔`
              : "Submitted ✔"
      );
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not submit answer.");
    }
  };

  const submitLessonQuiz = async (courseId: string, lessonId: string, answers: Record<string, number>) => {
    try {
      const res = await api<{ ok: boolean; attempt?: Row }>("/student/quiz-submit", "POST", {
        courseId,
        lessonId,
        answers,
      });
      onReload();
      const att = res?.attempt;
      toastOk(
        att
          ? `Quiz Submitted! Score: ${att.correctCount}/${att.totalQuestions} (${att.scorePct}%) ✔`
          : "Quiz submitted ✔"
      );
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not submit quiz.");
    }
  };

  const formatFinishTime = (val: unknown, unit: unknown) => {
    const n = Number(val || 0);
    if (!Number.isFinite(n) || n <= 0) return "";
    const u = String(unit || "days") === "hours" ? (n === 1 ? "Hour" : "Hours") : n === 1 ? "Day" : "Days";
    return `${n} ${u}`;
  };

  const renderTopbarTaskSchedule = (lesson: Row) => {
    const qList: Row[] = Array.isArray(lesson?.quizQuestions) ? lesson.quizQuestions : [];
    const isQuizItem = lesson?.itemType === "quiz" || qList.length > 0;
    if (isQuizItem) return null;

    const fList: Row[] = Array.isArray(lesson?.inputFields) ? lesson.inputFields : [];
    const tiers: Row[] = Array.isArray(lesson?.rewardTiers) ? lesson.rewardTiers : [];
    const finishTxt = formatFinishTime(lesson?.finishTimeValue, lesson?.finishTimeUnit);

    if (fList.length === 0 && tiers.length === 0) return null;
    if (tiers.length === 0 && !finishTxt) return null;

    const rewardName = String(lesson?.rewardName || "Mark");
    const todayYmd = new Date(nowTick).toISOString().slice(0, 10);

    let activeTier: Row | null = null;
    for (const t of tiers) {
      if (t.unlimited) continue;
      const sIso = String(t.startAtIso || "").trim();
      const eIso = String(t.endAtIso || "").trim();
      const s = String(t.startDate || "").trim();
      const e = String(t.endDate || "").trim();
      if (sIso || eIso || s.includes("T") || e.includes("T")) {
        const sMs = sIso ? Date.parse(sIso) : s ? Date.parse(s.includes("T") ? s : `${s}T00:00:00`) : NaN;
        const eMs = eIso ? Date.parse(eIso) : e ? Date.parse(e.includes("T") ? e : `${e}T23:59:59`) : NaN;
        const hasS = Number.isFinite(sMs);
        const hasE = Number.isFinite(eMs);
        if (hasS && hasE ? nowTick >= sMs && nowTick <= eMs : hasS ? nowTick >= sMs : hasE ? nowTick <= eMs : false) {
          activeTier = t;
          break;
        }
        continue;
      }
      if (s && e ? todayYmd >= s && todayYmd <= e : s ? todayYmd >= s : e ? todayYmd <= e : false) {
        activeTier = t;
        break;
      }
    }
    if (!activeTier) {
      activeTier = tiers.find((t) => Boolean(t.unlimited)) || null;
    }

    let timeText = "";
    let timeExpired = false;
    let timeTooltip = "";

    if (activeTier && !activeTier.unlimited) {
      const eIso = String(activeTier.endAtIso || "").trim();
      const eRaw = String(activeTier.endDate || "").trim();
      const sRaw = String(activeTier.startDate || "").trim();
      const endMs = eIso
        ? Date.parse(eIso)
        : eRaw
          ? Date.parse(eRaw.includes("T") ? eRaw : `${eRaw}T23:59:59`)
          : NaN;
      timeTooltip = `${sRaw || "..."} → ${eRaw || "..."}`;
      if (Number.isFinite(endMs) && endMs > nowTick) {
        const totalSec = Math.max(0, Math.floor((endMs - nowTick) / 1000));
        const d = Math.floor(totalSec / 86400);
        const h = Math.floor((totalSec % 86400) / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        const hms = `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
        timeText = d > 0 ? `${d}d ${hms}` : hms;
      } else {
        timeText = `${sRaw || "..."} → ${eRaw || "..."}`;
      }
    } else if (activeTier && activeTier.unlimited) {
      timeText = finishTxt || String(activeTier.label || "Unlimited");
    } else if (tiers.length > 0 && !activeTier) {
      timeExpired = true;
      timeText = "Time Ended";
    } else if (finishTxt) {
      timeText = finishTxt;
    }

    const markValueText = activeTier
      ? `${activeTier.amount} ${activeTier.rewardName || rewardName}`
      : tiers.length > 0
        ? `0 ${rewardName}`
        : Number(lesson?.xp || 0) > 0
          ? `${lesson.xp} XP`
          : "";

    return (
      <div className="crs-ph-topbar-right">
        <div className="crs-ph-deadline-simple" title={timeTooltip || undefined}>
          {markValueText && <strong className="crs-ph-dl-mark">{markValueText}</strong>}
          {markValueText && timeText && <span className="crs-ph-dl-dot" aria-hidden="true">·</span>}
          {timeText && (
            <span className="crs-ph-dl-time">
              Deadline:{" "}
              <strong className={`crs-ph-dl-val ${timeExpired ? "is-late" : "is-live"}`}>
                {timeExpired ? "Late" : timeText}
              </strong>
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderCoursePlaylistSidebar = (
    course: Row,
    orderedLessons: Row[],
    doneIds: string[],
    pct: number,
    pr: Row | undefined,
    safeIdx: number,
    maxUnlockedIdx: number
  ) => {
    const modules: Row[] = Array.isArray(course.modules) ? course.modules : [];
    const folders: Row[] = Array.isArray(course.folders) ? course.folders : [];
    const moduleIds = new Set(modules.map((m) => String(m.id)));
    const folderIds = new Set(folders.map((f) => String(f.id)));
    const unassignedFolders = folders.filter((f) => !f.moduleId || !moduleIds.has(String(f.moduleId)));
    const uncategorized = orderedLessons
      .map((l, idx) => ({ lesson: l, idx }))
      .filter(
        (item) =>
          (!item.lesson.folderId || !folderIds.has(String(item.lesson.folderId))) &&
          (!item.lesson.moduleId || !moduleIds.has(String(item.lesson.moduleId)))
      );
    const hasAnyStructure = modules.length > 0 || folders.length > 0 || orderedLessons.length > 0;
    const q = lessonSearch.trim().toLowerCase();

    // Determine currently running module/folder index & progress for top bar
    const currentLesson = orderedLessons[safeIdx];
    const currentFolderId = String(currentLesson?.folderId || "");
    const currentFolderObj = folders.find((f) => String(f.id) === currentFolderId);
    const currentModId = String(currentLesson?.moduleId || currentFolderObj?.moduleId || "");
    let runningNumber = 1;
    let barDone = doneIds.length;
    let barTotal = orderedLessons.length;

    if (currentFolderObj) {
      const fIdx = folders.findIndex((f) => String(f.id) === String(currentFolderObj.id));
      runningNumber = Math.max(1, fIdx + 1);
      const fldLessons = orderedLessons.filter((l) => String(l.folderId || "") === String(currentFolderObj.id));
      if (fldLessons.length > 0) {
        barDone = fldLessons.filter((l) => doneIds.includes(l.id)).length;
        barTotal = fldLessons.length;
      }
    } else if (currentModId && moduleIds.has(currentModId)) {
      const mIdx = modules.findIndex((m) => String(m.id) === currentModId);
      runningNumber = Math.max(1, mIdx + 1);
      const mFolders = new Set(
        folders.filter((f) => String(f.moduleId || "") === currentModId).map((f) => String(f.id))
      );
      const modLessons = orderedLessons.filter(
        (l) => String(l.moduleId || "") === currentModId || mFolders.has(String(l.folderId || ""))
      );
      if (modLessons.length > 0) {
        barDone = modLessons.filter((l) => doneIds.includes(l.id)).length;
        barTotal = modLessons.length;
      }
    } else if (modules.length > 0) {
      runningNumber = 1;
    }
    const barPct = barTotal > 0 ? Math.min(100, Math.round((barDone / barTotal) * 100)) : pct;

    const lessonMatchesQuery = (l: Row) => {
      if (!q) return true;
      return `${l.title || ""} ${l.duration || ""} ${l.recordedDate || ""}`.toLowerCase().includes(q);
    };

    const renderLessonRow = (l: Row, idx: number) => {
      const done = doneIds.includes(l.id);
      const selected = idx === safeIdx;
      const isLocked = idx > maxUnlockedIdx;
      const isQuiz =
        l.itemType === "quiz" ||
        (Array.isArray(l.quizQuestions) && l.quizQuestions.length > 0) ||
        Number(l.quizQuestionCount || 0) > 0;
      const isInput = !isQuiz && (l.itemType === "input" || (Array.isArray(l.inputFields) && l.inputFields.length > 0));
      const isNote = !isQuiz && !isInput && (l.itemType === "note" || !l.videoUrl);
      const sub = pr?.submissions?.[l.id];
      const quizAtt = pr?.quizAttempts?.[l.id];
      const finishTxt = formatFinishTime(l.finishTimeValue, l.finishTimeUnit);
      const baseXp = Math.max(0, Number(l.xp ?? 0));
      const lessonAward = pr?.awardedLessonRewards?.[l.id];
      const miniDur = formatLessonMiniDuration(l, isQuiz, isInput, isNote);

      const extraParts: string[] = [];
      if (finishTxt) extraParts.push(finishTxt);
      if (quizAtt) extraParts.push(`${quizAtt.correctCount}/${quizAtt.totalQuestions} (${quizAtt.scorePct}%)`);
      else if (sub) {
        extraParts.push(
          sub.noReward || Number(sub.earnedAmount || 0) <= 0
            ? "Late"
            : `${sub.earnedAmount} ${sub.rewardName || "Mark"}`
        );
      } else if (lessonAward && Number(lessonAward.xp || 0) > 0) {
        extraParts.push(`+${lessonAward.xp} XP`);
      } else if (baseXp > 0) {
        extraParts.push(`+${baseXp} XP`);
      }

      const handlePickLesson = () => {
        if (isLocked) {
          toastErr("This class is locked. Click Next on your current class to unlock it.");
          return;
        }
        navigateToLesson(course, orderedLessons, idx);
      };

      return (
        <div key={l.id} className={`crs-ph-lesson-row ${selected ? "is-active" : ""} ${isLocked ? "is-locked" : ""}`}>
          <span
            className={`crs-ph-check-circle ${isLocked ? "is-locked" : done ? "is-done" : "is-open"}`}
            aria-hidden="true"
            title={isLocked ? "Locked — click Next to unlock" : done ? "Completed" : "Unlocked"}
          >
            {isLocked ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            ) : done ? (
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4.5 10.5 8.2 14.2 15.5 6.5" />
              </svg>
            ) : null}
          </span>

          <button
            type="button"
            className="crs-ph-lesson-btn"
            onClick={handlePickLesson}
            aria-disabled={isLocked}
          >
            <span className="crs-ph-lesson-title">{l.title}</span>
            <span className="crs-ph-lesson-sub">
              {isQuiz ? (
                <svg className="crs-ph-mini-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.5 9.2a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.1-2.4 3.5" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              ) : isInput || isNote ? (
                <svg className="crs-ph-mini-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              ) : (
                <svg className="crs-ph-mini-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="2.5" y="4.5" width="19" height="15" rx="3.5" />
                  <polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none" />
                </svg>
              )}
              <span>{miniDur}</span>
              {extraParts.length > 0 && (
                <span className="crs-ph-lesson-extra"> · {extraParts.join(" · ")}</span>
              )}
            </span>
          </button>
        </div>
      );
    };

    const renderFolderCard = (fld: Row) => {
      const allItems = orderedLessons
        .map((l, idx) => ({ lesson: l, idx }))
        .filter((item) => String(item.lesson.folderId || "") === String(fld.id));
      const folderTitleMatches = q ? String(fld.title || "").toLowerCase().includes(q) : false;
      const visibleItems = q && !folderTitleMatches ? allItems.filter((it) => lessonMatchesQuery(it.lesson)) : allItems;
      if (q && !folderTitleMatches && visibleItems.length === 0) return null;

      const fldDone = allItems.filter((item) => doneIds.includes(item.lesson.id)).length;
      const fldMins = allItems.reduce((sum, item) => sum + parseLessonMinutes(item.lesson), 0);
      const fldDurTxt = formatMinutesSummary(fldMins);
      const fldBonus = pr?.awardedFolderBonuses?.[fld.id];
      const fldExtra = Number(fld.extraXp || 0);
      const isCollapsed = q
        ? false
        : collapsedFolders[String(fld.id)] !== undefined
          ? Boolean(collapsedFolders[String(fld.id)])
          : String(fld.id) !== currentFolderId;

      return (
        <div key={fld.id} className="crs-ph-fld-card">
          <button
            type="button"
            className="crs-ph-fld-head"
            onClick={() => toggleFldCollapse(String(fld.id), isCollapsed)}
            aria-expanded={!isCollapsed}
          >
            <div className="crs-ph-fld-head-info">
              <strong className="crs-ph-fld-title">{fld.title}</strong>
              <span className="crs-ph-meta-line">
                {fldDurTxt ? `${fldDurTxt} • ` : ""}
                {fldDone}/{allItems.length}
                {fldExtra > 0 && (
                  <span className={`crs-ph-meta-xp ${fldBonus ? "is-earned" : ""}`}>
                    {" "}• {fldBonus ? `✓ +${fldBonus.xp} XP` : `+${fldExtra} XP`}
                  </span>
                )}
              </span>
            </div>
            <span className={`crs-ph-fld-chev ${!isCollapsed ? "is-open" : ""}`} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </button>

          {!isCollapsed && (
            <div className="crs-ph-fld-body">
              {visibleItems.length === 0 ? (
                <p className="crs-ph-empty-note">Empty folder — classes coming soon.</p>
              ) : (
                visibleItems.map((item) => renderLessonRow(item.lesson, item.idx))
              )}
            </div>
          )}
        </div>
      );
    };

    const filteredUncategorized = q
      ? uncategorized.filter((item) => lessonMatchesQuery(item.lesson))
      : uncategorized;

    return (
      <aside className="crs-ph-sidebar" aria-label="Course curriculum">
        {/* Top Running Module & Green Progress Bar */}
        <div className="crs-ph-sidebar-top" title={`Overall Course Progress: ${doneIds.length}/${orderedLessons.length} (${pct}%)`}>
          <span className="crs-ph-running-label">
            Running Module : {runningNumber}
          </span>
          <div className="crs-ph-green-bar" role="progressbar" aria-valuenow={barPct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${barPct}%` }} />
          </div>
          <span className="crs-ph-count-num">
            {barDone}/{barTotal}
          </span>
        </div>

        {/* Search Lesson Box + Scrollable Modules Container */}
        <div className="crs-ph-sidebar-shell">
          <div className="crs-ph-search-wrap">
            <div className="crs-ph-search-box">
              <svg className="crs-ph-search-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                <circle cx="11" cy="11" r="7.5" />
                <line x1="16.65" y1="16.65" x2="21" y2="21" />
              </svg>
              <input
                type="search"
                value={lessonSearch}
                onChange={(e) => setLessonSearch(e.target.value)}
                placeholder="Search Lesson"
                aria-label="Search Lesson"
              />
              {lessonSearch && (
                <button
                  type="button"
                  className="crs-ph-search-clear"
                  onClick={() => setLessonSearch("")}
                  aria-label="Clear lesson search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="crs-ph-tree-scroll">
            {!hasAnyStructure ? (
              <p className="crs-ph-empty-note" style={{ padding: "14px 12px" }}>
                No modules, folders, or classes uploaded yet.
              </p>
            ) : (
              <>
                {modules.map((mod) => {
                  const modFolders = folders.filter((f) => String(f.moduleId || "") === String(mod.id));
                  const modFolderIdSet = new Set(modFolders.map((f) => String(f.id)));
                  const modDirectVideos = orderedLessons
                    .map((l, idx) => ({ lesson: l, idx }))
                    .filter(
                      (item) =>
                        String(item.lesson.moduleId || "") === String(mod.id) &&
                        (!item.lesson.folderId || !folderIds.has(String(item.lesson.folderId)))
                    );
                  const modAllLessons = orderedLessons.filter(
                    (l) => String(l.moduleId || "") === String(mod.id) || modFolderIdSet.has(String(l.folderId || ""))
                  );
                  const modDone = modAllLessons.filter((l) => doneIds.includes(l.id)).length;
                  const modMins = modAllLessons.reduce((sum, l) => sum + parseLessonMinutes(l), 0);
                  const modDurTxt = formatMinutesSummary(modMins);

                  const modTitleMatches = q ? String(mod.title || "").toLowerCase().includes(q) : false;
                  const renderedFolders = modFolders.map((fld) => renderFolderCard(fld)).filter(Boolean);
                  const visibleDirect = q && !modTitleMatches
                    ? modDirectVideos.filter((it) => lessonMatchesQuery(it.lesson))
                    : modDirectVideos;
                  if (q && !modTitleMatches && renderedFolders.length === 0 && visibleDirect.length === 0) {
                    return null;
                  }

                  const isModCollapsed = q
                    ? false
                    : collapsedModules[String(mod.id)] !== undefined
                      ? Boolean(collapsedModules[String(mod.id)])
                      : String(mod.id) !== currentModId;
                  return (
                    <div key={mod.id} className={`crs-ph-mod-card ${!isModCollapsed ? "is-open" : ""}`}>
                      <button
                        type="button"
                        className="crs-ph-mod-head"
                        onClick={() => toggleModCollapse(String(mod.id), isModCollapsed)}
                        aria-expanded={!isModCollapsed}
                      >
                        <div className="crs-ph-mod-head-info">
                          <span className="crs-ph-mod-title">{mod.title}</span>
                          <span className="crs-ph-meta-line">
                            {modDurTxt ? `${modDurTxt} • ` : ""}
                            {modDone}/{modAllLessons.length}
                          </span>
                        </div>
                        <span
                          className={`crs-ph-mod-toggle ${isModCollapsed ? "is-plus" : "is-minus"}`}
                          aria-hidden="true"
                        >
                          {isModCollapsed ? "+" : "−"}
                        </span>
                      </button>

                      {!isModCollapsed && (
                        <div className="crs-ph-mod-body">
                          {renderedFolders.length === 0 && visibleDirect.length === 0 ? (
                            <p className="crs-ph-empty-note">Empty module — folders or classes coming soon.</p>
                          ) : (
                            <>
                              {renderedFolders}
                              {visibleDirect.length > 0 && (
                                <div className="crs-ph-direct-list">
                                  {visibleDirect.map((item) => renderLessonRow(item.lesson, item.idx))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {unassignedFolders.map((fld) => renderFolderCard(fld))}

                {filteredUncategorized.length > 0 && (
                  <div className="crs-ph-fld-card">
                    <div className="crs-ph-fld-body is-flat">
                      {filteredUncategorized.map((item) => renderLessonRow(item.lesson, item.idx))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </aside>
    );
  };

  const submitBuyCourse = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!buyCourse) return;
    if (isAdmissionClosed(String(buyCourse.enrollmentLastDate || ""))) {
      toastErr("Admission last date has passed. Enrollment is closed for this course.");
      return;
    }
    const fdObj = new FormData(e.currentTarget);
    const transactionId = String(fdObj.get("transactionId") || "").trim();
    const senderPhone = String(fdObj.get("senderPhone") || "").trim();
    const note = String(fdObj.get("note") || "").trim();
    const chosenMethod: CoursePaymentMethod = payMethod === "Nagad" ? "Nagad" : "bKash";

    setBuying(true);
    try {
      await api("/student/buy-course", "POST", {
        courseId: buyCourse.id,
        paymentMethod: chosenMethod,
        transactionId,
        senderPhone,
        note,
      });
      setBuyCourse(null);
      setDetailCourseId(null);
      setCourseTab("pending");
      onReload();
      toastOk("Enrollment submitted! Moved to Pending for admin verification.");
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not submit enrollment request.");
    } finally {
      setBuying(false);
    }
  };

  const submitBatchSupport = async (e: FormEvent<HTMLFormElement>, courseId: string) => {
    e.preventDefault();
    if (!supportTopic.trim() || !supportMessage.trim()) return;
    setSendingSupport(true);
    try {
      const res = await api<{ ok: boolean; ticket: Row }>("/batch-support", "POST", {
        courseId,
        topic: supportTopic.trim(),
        message: supportMessage.trim(),
      });
      if (res?.ticket) {
        setSupportTickets((prev) => [res.ticket, ...prev]);
      } else {
        await reloadBatchSupport();
      }
      setSupportTopic("");
      setSupportMessage("");
      toastOk("Batch Support request sent ✔");
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Could not submit support request.");
    } finally {
      setSendingSupport(false);
    }
  };

  const sendSupportFollowUp = async (ticketId: string) => {
    const text = (replyDrafts[ticketId] || "").trim();
    if (!text) return;
    try {
      const res = await api<{ ok: boolean; ticket: Row }>(`/batch-support/${ticketId}/reply`, "POST", {
        text,
      });
      if (res?.ticket) {
        setSupportTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
      }
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: "" }));
      toastOk("Reply sent ✔");
    } catch (e2) {
      toastErr((e2 as Error)?.message || "Failed to send reply.");
    }
  };

  // 1A. Dedicated Payment Page (Opened from the Course Details Page Payment Button)
  if (buyCourse) {
    const lessons: Row[] = Array.isArray(buyCourse.lessons) ? buyCourse.lessons : [];
    const isBatch = buyCourse.courseType === "batch" || buyCourse.courseType === "live";
    const batchLabel = String(buyCourse.batchName || "Batch-1");
    const mentors = resolveCourseMentors(buyCourse);
    const activeMethod: CoursePaymentMethod = payMethod === "Nagad" ? "Nagad" : "bKash";
    const activeAccount = COURSE_PAYMENT_ACCOUNTS[activeMethod];
    const buyAdmissionClosed = isAdmissionClosed(String(buyCourse.enrollmentLastDate || ""));

    return (
      <div className="crs-checkout-page">
        <div className="crs-studio-top">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                if (buying) return;
                setDetailCourseId(buyCourse.id);
                setBuyCourse(null);
              }}
              disabled={buying}
            >
              ← Back to Course Details
            </button>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                if (buying) return;
                setBuyCourse(null);
                setDetailCourseId(null);
              }}
              disabled={buying}
            >
              All Courses
            </button>
          </div>
          <span className="small muted">
            Step 2 of 2 · {isBatch ? `${batchLabel} Payment Checkout` : "Recorded Course Payment"}
          </span>
        </div>

        <div className="crs-checkout-grid">
          <div className="card crs-checkout-details">
            <div className="crs-checkout-hero">
              <img src={resolveBanner(buyCourse)} alt={`${buyCourse.title} banner`} />
              <div className="crs-media-scrim" aria-hidden="true" />
              <div className={`crs-lock-tag ${isBatch ? "batch" : "lock"}`}>
                {isBatch
                  ? `🎓 ${batchLabel} · Recorded Classes + Batch Support`
                  : "🔒 Recorded Course (Video + Scripts)"}
              </div>
              <div className="crs-price-tag">{money(buyCourse.price)}</div>
            </div>

            {(() => {
              const metaParts = [
                String(buyCourse.track || "").trim(),
                String(buyCourse.level || "").trim(),
                String(buyCourse.duration || "").trim(),
                lessons.length > 0 ? `${lessons.length} Recorded Classes` : "",
              ].filter(Boolean);
              if (metaParts.length === 0) return null;
              return (
                <div className="crs-meta-line">
                  {metaParts.map((part, idx) => (
                    <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{part}</span>
                    </span>
                  ))}
                </div>
              );
            })()}

            <h2 style={{ margin: 0 }}>{buyCourse.title || "Untitled Course"}</h2>
            {buyCourse.description && <p className="crs-desc">{buyCourse.description}</p>}

            {mentors.length > 0 && (
              <div className="crs-instructor">
                Instructor{mentors.length > 1 ? "s" : ""}:{" "}
                <strong>{mentors.map((m) => m.name).join(" & ")}</strong>
              </div>
            )}

            {isBatch && (
              <div className="crs-batch-banner">
                <div>
                  <strong>{batchLabel} · Batch Recorded Classes</strong>
                  <span>Regular recorded class uploads &amp; dedicated support</span>
                </div>
                <div>
                  <strong>Live Class Alerts</strong>
                  <span>Notice &amp; Email sent whenever a live session is scheduled</span>
                </div>
              </div>
            )}

            {lessons.length > 0 && (
              <div className="crs-checkout-block">
                <h4>Included Modules ({lessons.length})</h4>
                <div className="crs-syllabus-list">
                  {lessons.map((l, idx) => (
                    <div key={l.id} className="crs-syllabus-row">
                      <span>
                        <strong>{String(idx + 1).padStart(2, "0")}.</strong> {l.title}
                      </span>
                      <span className="small muted">{l.duration} · +{l.xp} XP</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card crs-checkout-card">
            <div>
              <span className="small muted">
                Secure Enrollment Payment · {isBatch ? `${batchLabel} Seat` : "Lifetime Access"}
              </span>
              <h3 style={{ margin: "4px 0 0" }}>
                {isBatch ? `Complete Payment for ${batchLabel}` : "Complete Course Payment"}
              </h3>
            </div>

            {buyAdmissionClosed ? (
              <div style={{ display: "grid", gap: 12 }}>
                <div className="crs-detail-closed-bar">
                  🔒 Admission Closed · Last date was {formatCourseDateLabel(buyCourse.enrollmentLastDate)}
                </div>
                <p className="small muted" style={{ margin: 0 }}>
                  The admission deadline for this course has passed, so new enrollments are no longer accepted.
                </p>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setBuyCourse(null);
                    setDetailCourseId(null);
                  }}
                >
                  ← Back to All Courses
                </button>
              </div>
            ) : (
              <>
                <div className="crs-checkout-summary">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                    <span className="small muted">Payable Amount</span>
                    <strong style={{ fontSize: "1.5rem", fontVariantNumeric: "tabular-nums" }}>
                      {money(buyCourse.price)}
                    </strong>
                  </div>
                  <div className="small muted" style={{ lineHeight: 1.55 }}>
                    Send <strong>{money(buyCourse.price)}</strong> via <strong>{activeAccount.label}</strong> to{" "}
                    <strong className="mono">{activeAccount.number}</strong> (Personal), then submit your Transaction ID below. After admin approval, full access unlocks automatically.
                  </div>
                  <div className="crs-pay-num-row">
                    <div className={`crs-pay-num-chip ${activeMethod === "bKash" ? "on" : ""}`}>
                      <span>bKash</span>
                      <strong className="mono">{COURSE_PAYMENT_ACCOUNTS.bKash.number}</strong>
                    </div>
                    <div className={`crs-pay-num-chip ${activeMethod === "Nagad" ? "on" : ""}`}>
                      <span>Nagad</span>
                      <strong className="mono">{COURSE_PAYMENT_ACCOUNTS.Nagad.number}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn ghost sm"
                    style={{ justifySelf: "start" }}
                    onClick={() => {
                      navigator.clipboard?.writeText(activeAccount.number).catch(() => {});
                      toastOk(`${activeAccount.label} number (${activeAccount.number}) copied!`);
                    }}
                  >
                    ❐ Copy {activeAccount.label} Number ({activeAccount.number})
                  </button>
                </div>

                <form onSubmit={submitBuyCourse} className="crs-checkout-form">
                  <div className="field">
                    <label>Select Payment Method</label>
                    <div className="crs-pay-grid">
                      {(["bKash", "Nagad"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={`acct-type-btn ${activeMethod === m ? "on" : ""}`}
                          onClick={() => setPayMethod(m)}
                        >
                          {m} · {COURSE_PAYMENT_ACCOUNTS[m].number}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field">
                    <label>Sender Phone Number *</label>
                    <input name="senderPhone" placeholder="e.g. 01XXXXXXXXX" required />
                  </div>

                  <div className="field">
                    <label>Transaction ID (TXN ID) *</label>
                    <input name="transactionId" placeholder="e.g. TXN88A92K1" minLength={4} required />
                  </div>

                  <div className="field">
                    <label>Note / Reference (Optional)</label>
                    <textarea name="note" rows={3} placeholder="Any payment reference or question…" />
                  </div>

                  <div className="crs-modal-foot">
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => {
                        setDetailCourseId(buyCourse.id);
                        setBuyCourse(null);
                      }}
                      disabled={buying}
                    >
                      ← Back
                    </button>
                    <button type="submit" className="btn" disabled={buying}>
                      {buying ? "Submitting Payment…" : `Submit Payment (${money(buyCourse.price)}) →`}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 1B. FULL LARGE COURSE DETAILS PAGE (Opened when clicking Enroll Now / Buy Recorded Course)
  if (detailEntry) {
    const { course: dc, pur, lessons, price, isBatch, isPending, isUnlocked, isEnrolled, admissionClosed } = detailEntry;
    const batchLabel = String(dc.batchName || "Batch-1");
    const mentors = resolveCourseMentors(dc);
    const totalCourseXp = lessons.reduce((sum, l) => sum + Number(l.xp || 0), 0) || Number(dc.xpReward || 200);
    const highlights: string[] =
      Array.isArray(dc.highlights) && dc.highlights.length > 0
        ? dc.highlights
        : isBatch
          ? [
              "Daily interactive classes with live walkthroughs and real-time Q&A",
              "Protected recorded class uploads published after every daily session",
              "Dedicated Batch Support desk with direct mentor code review & help",
              "Real-world portfolio project & verified academy XP progression",
            ]
          : [
              "Protected HD recorded lessons accessible anytime from your Student Portal",
              "Step-by-step guided code scripts and structured lesson notes",
              "Practical project-based curriculum designed for real client readiness",
              "Earn leaderboard XP points as you complete each module",
            ];

    return (
      <div className="crs-detail-page">
        {/* Top Back Navigation */}
        <div className="crs-studio-top">
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => setDetailCourseId(null)}
          >
            ← Back to All Courses
          </button>
          <span className="crs-detail-top-tag">
            {isBatch ? `🎓 ${batchLabel} · Full Program Details` : "🎬 Recorded Course · Full Details"}
          </span>
        </div>

        {/* Large Full-Width Course Hero Banner */}
        <section className={`card crs-detail-hero ${isBatch ? "is-batch" : ""}`}>
          <div className="crs-detail-hero-left">
            <div className="crs-detail-badges">
              <span className={`crs-detail-type-pill ${isBatch ? "is-batch" : ""}`}>
                {isBatch ? `🎓 ${batchLabel} · Recorded Classes + Support` : "🎬 Recorded Course"}
              </span>
              {dc.track && <span className="crs-detail-chip">{dc.track}</span>}
              {dc.level && <span className="crs-detail-chip">{dc.level}</span>}
            </div>

            <h1>{dc.title || "Untitled Course"}</h1>
            {dc.description && <p className="crs-detail-lead">{dc.description}</p>}

            <div className="crs-detail-quick-stats">
              {dc.courseStartDate && (
                <div className="crs-detail-qstat">
                  <span>📅 Course Start Date</span>
                  <strong>{formatCourseDateLabel(dc.courseStartDate)}</strong>
                </div>
              )}
              {dc.enrollmentLastDate && (
                <div className="crs-detail-qstat">
                  <span>{admissionClosed ? "🔒 Admission Closed" : "⏳ Admission Last Date"}</span>
                  <strong>
                    {formatCourseDateLabel(dc.enrollmentLastDate)}
                    {admissionClosed ? " (Ended)" : ""}
                  </strong>
                </div>
              )}
              {dc.duration && (
                <div className="crs-detail-qstat">
                  <span>⏱ Duration</span>
                  <strong>{dc.duration}</strong>
                </div>
              )}
              {lessons.length > 0 && (
                <div className="crs-detail-qstat">
                  <span>📚 Curriculum</span>
                  <strong>{lessons.length} {isBatch ? "Batch Classes" : "Recorded Modules"}</strong>
                </div>
              )}
              {mentors.length > 0 && (
                <div className="crs-detail-qstat">
                  <span>👨‍🏫 Taught By</span>
                  <strong>{mentors.map((m) => m.name).join(", ")}</strong>
                </div>
              )}
              {(!isBatch || Number(dc.seatsTotal || 0) > 0) && (
                <div className="crs-detail-qstat">
                  <span>{isBatch ? "🪑 Seats Left" : "⭐ Total Reward"}</span>
                  <strong>
                    {isBatch
                      ? `${dc.seatsLeft ?? dc.seatsTotal}/${dc.seatsTotal} Seats`
                      : `+${totalCourseXp} XP`}
                  </strong>
                </div>
              )}
            </div>

            {pur?.status === "rejected" && (
              <div className="crs-uni-reject-note" style={{ marginTop: 4 }}>
                Previous payment request was rejected{pur.adminNote ? ` (${pur.adminNote})` : ""} — review course details and submit a new payment.
              </div>
            )}

            <div className="crs-detail-hero-actions">
              {isUnlocked ? (
                isBatch ? (
                  <button
                    type="button"
                    className="crs-detail-pay-btn"
                    onClick={() => openCourseStudio(dc.id, true)}
                  >
                    📦 Open {batchLabel} Workspace →
                  </button>
                ) : isEnrolled ? (
                  <button
                    type="button"
                    className="crs-detail-pay-btn"
                    onClick={() => openCourseStudio(dc.id, false)}
                  >
                    ▶ Watch Recorded Classes →
                  </button>
                ) : (
                  <button
                    type="button"
                    className="crs-detail-pay-btn"
                    onClick={() => enrollFree(dc.id, isBatch)}
                  >
                    🎓 Enroll Free &amp; Start Learning →
                  </button>
                )
              ) : isPending ? (
                <div className="crs-uni-pending-bar">
                  ⏳ Payment Verification Pending · {pur?.paymentMethod} ({pur?.transactionId})
                </div>
              ) : admissionClosed ? (
                <div className="crs-detail-closed-bar">
                  🔒 Admission Closed · Last date was {formatCourseDateLabel(dc.enrollmentLastDate)}
                </div>
              ) : price === 0 ? (
                <button
                  type="button"
                  className="crs-detail-pay-btn"
                  onClick={() => enrollFree(dc.id, isBatch)}
                >
                  🎓 Enroll Free Now →
                </button>
              ) : (
                <button
                  type="button"
                  className="crs-detail-pay-btn"
                  onClick={() => openPaymentPage(dc)}
                >
                  💳 Proceed to Payment · {money(price)} →
                </button>
              )}

              {(lessons.length > 0 || (Array.isArray(dc.modules) && dc.modules.length > 0) || (Array.isArray(dc.folders) && dc.folders.length > 0)) && (
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    document.getElementById("crs-detail-syllabus")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  📖 View Full Curriculum ({Array.isArray(dc.modules) && dc.modules.length > 0 ? `${dc.modules.length} Modules` : lessons.length})
                </button>
              )}
            </div>
          </div>

          <div className="crs-detail-hero-media">
            <img src={resolveBanner(dc)} alt={`${dc.title} cover`} />
            <div className="crs-media-scrim" aria-hidden="true" />
            <div className="crs-detail-price-float">
              <span>Course Fee</span>
              <strong>{price === 0 ? "Free" : money(price)}</strong>
            </div>
          </div>
        </section>

        {/* Main 2-Column Details Content */}
        <div className="crs-detail-grid">
          <div className="crs-detail-main">
            {/* 1. Course Overview & Learning Outcomes */}
            <section className="card crs-detail-sec">
              <div className="crs-detail-sec-head">
                <span className="crs-detail-sec-ic" aria-hidden="true">🎯</span>
                <div>
                  <h3>What You Will Learn &amp; Course Overview</h3>
                  <p className="muted small">Complete breakdown of skills, tools, and outcomes covered in this course.</p>
                </div>
              </div>
              <p className="crs-detail-body-copy" style={{ whiteSpace: "pre-line" }}>
                {dc.fullDescription ||
                  dc.description ||
                  "This structured program equips students with production-grade development skills, practical architecture knowledge, and portfolio-ready execution."}
              </p>
              <ul className="crs-detail-outcomes">
                {highlights.map((item, idx) => (
                  <li key={idx}>
                    <span className="crs-detail-check" aria-hidden="true">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 2. Who Will Teach You (Instructors & Mentors) */}
            {(mentors.length > 0 || (isBatch && !dc.supportMentor?.hidden) || isStaff) && (
            <section className="card crs-detail-sec">
              <div className="crs-detail-sec-head" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <span className="crs-detail-sec-ic" aria-hidden="true">👨‍🏫</span>
                  <div>
                    <h3>Meet Your Instructors &amp; Mentors</h3>
                    <p className="muted small">Learn directly from experienced practitioners guiding every module.</p>
                  </div>
                </div>
                {isStaff && (
                  <button
                    type="button"
                    className="crs-mentor-edit-btn"
                    onClick={() =>
                      editingMentorsForId === dc.id
                        ? setEditingMentorsForId(null)
                        : openInlineMentorsEditor(dc)
                    }
                  >
                    {editingMentorsForId === dc.id ? "✕ Cancel Edit" : "✏️ Edit Mentors"}
                  </button>
                )}
              </div>

              {isStaff && editingMentorsForId === dc.id ? (
                <div className="crs-mentor-inline-editor">
                  {mentorDrafts.length === 0 && (
                    <p className="small muted" style={{ margin: 0 }}>
                      No instructor or mentor cards yet. Click &ldquo;+ Add Instructor / Mentor&rdquo; to add one, or save to hide cards.
                    </p>
                  )}
                  {mentorDrafts.map((m, idx) => (
                    <div key={m.id || idx} className="crs-mentor-editor-card">
                      <div className="crs-mentor-editor-top">
                        <strong>Instructor / Mentor #{idx + 1}</strong>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => setMentorDrafts((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="crs-mentor-editor-grid">
                        <div className="field">
                          <label>Name *</label>
                          <input
                            value={m.name}
                            onChange={(e) =>
                              setMentorDrafts((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                              )
                            }
                            placeholder="Instructor full name"
                          />
                        </div>
                        <div className="field">
                          <label>Role Badge</label>
                          <input
                            value={m.role}
                            onChange={(e) =>
                              setMentorDrafts((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, role: e.target.value } : it))
                              )
                            }
                            placeholder="Lead Course Instructor"
                          />
                        </div>
                        <div className="field">
                          <label>Specialty / Subtitle</label>
                          <input
                            value={m.specialty}
                            onChange={(e) =>
                              setMentorDrafts((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, specialty: e.target.value } : it))
                              )
                            }
                            placeholder="Frontend Engineering Specialist"
                          />
                        </div>
                        <div className="field">
                          <label>Photo URL (Optional)</label>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              value={m.avatar?.startsWith("data:") ? "" : m.avatar || ""}
                              onChange={(e) =>
                                setMentorDrafts((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, avatar: e.target.value } : it))
                                )
                              }
                              placeholder={m.avatar?.startsWith("data:") ? "Uploaded photo attached" : "https://..."}
                            />
                            <label className="btn ghost sm" style={{ cursor: "pointer", whiteSpace: "nowrap" }}>
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                style={{ display: "none" }}
                                onChange={(e) => uploadMentorAvatarInline(idx, e)}
                              />
                            </label>
                          </div>
                        </div>
                        <div className="field" style={{ gridColumn: "1 / -1" }}>
                          <label>Bio</label>
                          <textarea
                            rows={2}
                            value={m.bio}
                            onChange={(e) =>
                              setMentorDrafts((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, bio: e.target.value } : it))
                              )
                            }
                            placeholder="Short mentor introduction..."
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  {isBatch && (
                    <div className="crs-mentor-editor-card">
                      <div className="crs-mentor-editor-top">
                        <strong>Batch Support Mentors Card</strong>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.82rem" }}>
                          <input
                            type="checkbox"
                            checked={!supportMentorDraft.hidden}
                            onChange={(e) =>
                              setSupportMentorDraft((prev) => ({ ...prev, hidden: !e.target.checked }))
                            }
                          />
                          Show support card
                        </label>
                      </div>
                      {!supportMentorDraft.hidden && (
                        <div className="crs-mentor-editor-grid">
                          <div className="field">
                            <label>Card Title</label>
                            <input
                              value={supportMentorDraft.name}
                              onChange={(e) =>
                                setSupportMentorDraft((prev) => ({ ...prev, name: e.target.value }))
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Badge</label>
                            <input
                              value={supportMentorDraft.role}
                              onChange={(e) =>
                                setSupportMentorDraft((prev) => ({ ...prev, role: e.target.value }))
                              }
                            />
                          </div>
                          <div className="field" style={{ gridColumn: "1 / -1" }}>
                            <label>Specialty</label>
                            <input
                              value={supportMentorDraft.specialty}
                              onChange={(e) =>
                                setSupportMentorDraft((prev) => ({ ...prev, specialty: e.target.value }))
                              }
                            />
                          </div>
                          <div className="field" style={{ gridColumn: "1 / -1" }}>
                            <label>Description</label>
                            <textarea
                              rows={2}
                              value={supportMentorDraft.bio}
                              onChange={(e) =>
                                setSupportMentorDraft((prev) => ({ ...prev, bio: e.target.value }))
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between" }}>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() =>
                        setMentorDrafts((prev) => [
                          ...prev,
                          {
                            id: `m_${Date.now()}_${prev.length + 1}`,
                            name: "",
                            initials: "M",
                            role: "Co-Mentor",
                            specialty: `${String(dc.track || "Web Engineering")} Specialist`,
                            bio: "",
                          },
                        ])
                      }
                    >
                      + Add Instructor / Mentor
                    </button>
                    <button
                      type="button"
                      className="btn sm"
                      disabled={savingMentors}
                      onClick={() => saveInlineMentors(dc.id, isBatch)}
                    >
                      {savingMentors ? "Saving..." : "💾 Save Mentors"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="crs-detail-mentors-grid">
                  {mentors.map((mentor, idx) => (
                    <article key={mentor.id || idx} className="crs-mentor-card">
                      <div className="crs-mentor-av" aria-hidden={!mentor.avatar}>
                        {mentor.avatar ? (
                          <img src={mentor.avatar} alt={mentor.name} className="crs-mentor-av-img" />
                        ) : (
                          mentor.initials
                        )}
                      </div>
                      <div className="crs-mentor-info">
                        <div className="crs-mentor-top">
                          <strong>{mentor.name}</strong>
                          {mentor.role && <span className="crs-mentor-role">{mentor.role}</span>}
                        </div>
                        {mentor.specialty && <span className="crs-mentor-spec">{mentor.specialty}</span>}
                        {mentor.bio && <p>{mentor.bio}</p>}
                      </div>
                    </article>
                  ))}

                  {isBatch && !dc.supportMentor?.hidden && (
                    <article className="crs-mentor-card is-support">
                      <div className="crs-mentor-av is-support" aria-hidden="true">🛟</div>
                      <div className="crs-mentor-info">
                        <div className="crs-mentor-top">
                          <strong>{dc.supportMentor?.name || `Dedicated ${batchLabel} Support Mentors`}</strong>
                          <span className="crs-mentor-role">
                            {dc.supportMentor?.role || "Daily Q&A & Debugging"}
                          </span>
                        </div>
                        <span className="crs-mentor-spec">
                          {dc.supportMentor?.specialty || "Batch Support Desk · Code & Project Reviews"}
                        </span>
                        <p>
                          {dc.supportMentor?.bio ||
                            "Help desk mentors respond inside your Batch Support workspace to unblock assignment bugs and review daily class exercises."}
                        </p>
                      </div>
                    </article>
                  )}
                </div>
              )}
            </section>
            )}

            {/* 3. Program Structure (Batch vs Recorded) */}
            <section className="card crs-detail-sec">
              <div className="crs-detail-sec-head">
                <span className="crs-detail-sec-ic" aria-hidden="true">{isBatch ? "📦" : "🎬"}</span>
                <div>
                  <h3>{isBatch ? `${batchLabel} Learning System` : "How This Recorded Course Works"}</h3>
                  <p className="muted small">
                    {isBatch
                      ? "Uploaded batch recorded classes, live class alerts via Notice & Email, and direct mentor support."
                      : "Self-paced protected video lessons with guided code notes."}
                  </p>
                </div>
              </div>

              <div className="crs-detail-pillars">
                {isBatch ? (
                  <>
                    <div className="crs-pillar-box">
                      <strong>🎬 Recorded Class Uploads</strong>
                      <span>Uploaded Inside {batchLabel}</span>
                      <p>Watch and revise all batch recorded classes cleanly inside your workspace anytime.</p>
                    </div>
                    <div className="crs-pillar-box">
                      <strong>📢 Live Class Notice &amp; Email</strong>
                      <span>Announced Before Live Sessions</span>
                      <p>Whenever a live class is held, you are notified right away via Portal Notices &amp; Email.</p>
                    </div>
                    <div className="crs-pillar-box">
                      <strong>🛟 Batch Support Desk</strong>
                      <span>Direct Mentor Replies</span>
                      <p>Submit topic doubts, error logs, and code review requests inside your batch workspace.</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="crs-pillar-box">
                      <strong>🎬 HD Recorded Classes</strong>
                      <span>{lessons.length > 0 ? `${lessons.length} Video Lessons` : "Protected Video Lessons"}</span>
                      <p>Learn step by step at your own pace with zero schedule pressure.</p>
                    </div>
                    <div className="crs-pillar-box">
                      <strong>📝 Guided Class Scripts</strong>
                      <span>Code Notes Included</span>
                      <p>Every video class includes clear summary notes and actionable checklists.</p>
                    </div>
                    <div className="crs-pillar-box">
                      <strong>🏆 XP &amp; Ranking</strong>
                      <span>+{totalCourseXp} Total XP</span>
                      <p>Complete lessons to earn XP and climb the Student Portal leaderboard.</p>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* 4. Complete Curriculum / Syllabus (shows Modules -> Folders & Direct Videos -> Videos, including empty ones) */}
            {(() => {
              const dcModules: Row[] = Array.isArray(dc.modules) ? dc.modules : [];
              const dcFolders: Row[] = Array.isArray(dc.folders) ? dc.folders : [];
              if (dcModules.length === 0 && dcFolders.length === 0 && lessons.length === 0) return null;

              const dcModIds = new Set(dcModules.map((m) => String(m.id)));
              const dcFldIds = new Set(dcFolders.map((f) => String(f.id)));
              const dcUnassignedFolders = dcFolders.filter((f) => !f.moduleId || !dcModIds.has(String(f.moduleId)));
              const dcUncategorizedLessons = lessons
                .map((l, idx) => ({ lesson: l, idx }))
                .filter(
                  (item) =>
                    (!item.lesson.folderId || !dcFldIds.has(String(item.lesson.folderId))) &&
                    (!item.lesson.moduleId || !dcModIds.has(String(item.lesson.moduleId)))
                );

              const renderDetailLessonCard = (l: Row, idx: number) => {
                const isQuizItem =
                  l.itemType === "quiz" ||
                  (Array.isArray(l.quizQuestions) && l.quizQuestions.length > 0) ||
                  Number(l.quizQuestionCount || 0) > 0;
                const hasInputs = Array.isArray(l.inputFields) && l.inputFields.length > 0;
                const hasVid = Boolean(String(l.videoUrl || "").trim());
                const itemKindIcon = isQuizItem
                  ? "❓"
                  : l.itemType === "input" || hasInputs
                    ? "📥"
                    : l.itemType === "note" || !hasVid
                      ? "📝"
                      : "🎬";
                const finishTxt = formatFinishTime(l.finishTimeValue, l.finishTimeUnit);
                const rewardNum = Math.max(0, Number(l.xp ?? 0));
                const lTiers: Row[] = Array.isArray(l.rewardTiers) ? l.rewardTiers : [];
                return (
                  <div key={l.id || idx} className="crs-detail-lesson-card">
                    <div className="crs-detail-lesson-left">
                      <span className="crs-lesson-idx">{String(idx + 1).padStart(2, "0")}</span>
                      <div>
                        <strong>{itemKindIcon} {l.title}</strong>
                        <div className="crs-detail-lesson-meta">
                          {l.recordedDate && <span>📅 {l.recordedDate}</span>}
                          {l.duration && <span>▶ {l.duration}</span>}
                          {finishTxt && <span>⏱ Finish Time: {finishTxt}</span>}
                          {rewardNum > 0 && (
                            <span>
                              🏆 Reward: +{rewardNum} XP{finishTxt ? ` (25% late: +${Math.round(rewardNum * 0.25)} XP)` : ""}
                            </span>
                          )}
                          {lTiers.map((t: Row, ti: number) => (
                            <span key={t.id || ti}>
                              📅 {t.startDate || "..."} → {t.endDate || "..."}: {t.amount} {t.rewardName || l.rewardName || "Mark"}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className={`crs-detail-lesson-badge ${isUnlocked ? "is-open" : ""}`}>
                      {isUnlocked ? "✓ Unlocked" : "🔒 Upon Enrollment"}
                    </span>
                  </div>
                );
              };

              const renderDetailFolderBlock = (fld: Row) => {
                const fldLessons = lessons
                  .map((l, idx) => ({ lesson: l, idx }))
                  .filter((item) => String(item.lesson.folderId || "") === String(fld.id));
                const isCollapsed = Boolean(collapsedFolders[`detail_${fld.id}`]);
                const fldExtra = Number(fld.extraXp || 0);
                const fldFinishTxt = formatFinishTime(fld.finishTimeValue, fld.finishTimeUnit);
                return (
                  <div key={fld.id} className="crs-detail-folder-box">
                    <button
                      type="button"
                      className="crs-detail-folder-head"
                      onClick={() => toggleFldCollapse(`detail_${fld.id}`)}
                      aria-expanded={!isCollapsed}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexWrap: "wrap" }}>
                        <span className="crs-tree-chev" aria-hidden="true">{isCollapsed ? "▸" : "▼"}</span>
                        <strong>📁 {fld.title}</strong>
                        <span className="small muted">
                          ({fldLessons.length} {fldLessons.length === 1 ? "item" : "items"})
                        </span>
                        {fldFinishTxt && (
                          <span className="crs-finish-pill">⏱ Finish Time: {fldFinishTxt}</span>
                        )}
                      </div>
                      {fldExtra > 0 && (
                        <span className="crs-folder-xp-pill">
                          🏆 +{fldExtra} XP{fldFinishTxt ? ` (25% late: +${Math.round(fldExtra * 0.25)} XP)` : ""}
                        </span>
                      )}
                    </button>
                    {!isCollapsed && (
                      <div className="crs-detail-folder-body">
                        {fldLessons.length === 0 ? (
                          <p className="crs-tree-empty-note">Empty folder — videos coming soon.</p>
                        ) : (
                          fldLessons.map((item) => renderDetailLessonCard(item.lesson, item.idx))
                        )}
                      </div>
                    )}
                  </div>
                );
              };

              return (
                <section className="card crs-detail-sec" id="crs-detail-syllabus">
                  <div className="crs-detail-sec-head">
                    <span className="crs-detail-sec-ic" aria-hidden="true">📚</span>
                    <div>
                      <h3>
                        Complete Course Curriculum (
                        {dcModules.length > 0
                          ? `${dcModules.length} Module${dcModules.length === 1 ? "" : "s"} · ${dcFolders.length} Folder${dcFolders.length === 1 ? "" : "s"} · ${lessons.length} Item${lessons.length === 1 ? "" : "s"}`
                          : `${lessons.length} ${isBatch ? "Batch Classes" : "Lessons"}`}
                        )
                      </h3>
                      <p className="muted small">Every module, folder, and class included in this program.</p>
                    </div>
                  </div>

                  <div className="crs-detail-syllabus">
                    {dcModules.map((mod, mIdx) => {
                      const modFolders = dcFolders.filter((f) => String(f.moduleId || "") === String(mod.id));
                      const modFldIds = new Set(modFolders.map((f) => String(f.id)));
                      const modDirectVideos = lessons
                        .map((l, idx) => ({ lesson: l, idx }))
                        .filter(
                          (item) =>
                            String(item.lesson.moduleId || "") === String(mod.id) &&
                            (!item.lesson.folderId || !dcFldIds.has(String(item.lesson.folderId)))
                        );
                      const modFolderItemCount = lessons.filter((l) => modFldIds.has(String(l.folderId || ""))).length;
                      const modItemCount = modFolderItemCount + modDirectVideos.length;
                      const isCollapsed = Boolean(collapsedModules[`detail_${mod.id}`]);
                      return (
                        <div key={mod.id} className="crs-detail-module-box">
                          <button
                            type="button"
                            className="crs-detail-module-head"
                            onClick={() => toggleModCollapse(`detail_${mod.id}`)}
                            aria-expanded={!isCollapsed}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                              <span className="crs-tree-chev" aria-hidden="true">{isCollapsed ? "▸" : "▼"}</span>
                              <span className="crs-module-num">{String(mIdx + 1).padStart(2, "0")}</span>
                              <strong>📦 {mod.title}</strong>
                            </div>
                            <span className="small muted">
                              {modFolders.length} folder{modFolders.length === 1 ? "" : "s"} · {modItemCount} item{modItemCount === 1 ? "" : "s"}
                            </span>
                          </button>
                          {!isCollapsed && (
                            <div className="crs-detail-module-body">
                              {modFolders.length === 0 && modDirectVideos.length === 0 ? (
                                <p className="crs-tree-empty-note">Empty module — folders or videos coming soon.</p>
                              ) : (
                                <>
                                  {modFolders.map((fld) => renderDetailFolderBlock(fld))}
                                  {modDirectVideos.map((item) => renderDetailLessonCard(item.lesson, item.idx))}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {dcUnassignedFolders.map((fld) => renderDetailFolderBlock(fld))}

                    {dcUncategorizedLessons.map((item) => renderDetailLessonCard(item.lesson, item.idx))}
                  </div>
                </section>
              );
            })()}
          </div>

          {/* Sticky Right Enrollment & Payment Summary Sidebar */}
          <aside className="card crs-detail-sidebar">
            <div className="crs-detail-side-price">
              <span>{isBatch ? `${batchLabel} Fee` : "Course Price"}</span>
              <strong>{price === 0 ? "Free Course" : money(price)}</strong>
            </div>

            <div className="crs-detail-spec-list">
              <div>
                <span>Format</span>
                <strong>{isBatch ? `${batchLabel} (Batch)` : "Recorded Course"}</strong>
              </div>
              {dc.track && (
                <div>
                  <span>Track</span>
                  <strong>{dc.track}</strong>
                </div>
              )}
              {dc.level && (
                <div>
                  <span>Level</span>
                  <strong>{dc.level}</strong>
                </div>
              )}
              {dc.duration && (
                <div>
                  <span>Duration</span>
                  <strong>{dc.duration}</strong>
                </div>
              )}
              {dc.courseStartDate && (
                <div>
                  <span>Course Start Date</span>
                  <strong>{formatCourseDateLabel(dc.courseStartDate)}</strong>
                </div>
              )}
              {dc.enrollmentLastDate && (
                <div>
                  <span>{admissionClosed ? "Admission Closed" : "Admission Last Date"}</span>
                  <strong>
                    {formatCourseDateLabel(dc.enrollmentLastDate)}
                    {admissionClosed ? " (Ended)" : ""}
                  </strong>
                </div>
              )}
              {mentors.length > 0 && (
                <div>
                  <span>Instructors</span>
                  <strong>{mentors.map((m) => m.name).join(" & ")}</strong>
                </div>
              )}
              {(Array.isArray(dc.modules) && dc.modules.length > 0) || lessons.length > 0 ? (
                <div>
                  <span>Modules</span>
                  <strong>
                    {Array.isArray(dc.modules) && dc.modules.length > 0
                      ? `${dc.modules.length} Module${dc.modules.length === 1 ? "" : "s"}${lessons.length > 0 ? ` · ${lessons.length} Classes` : ""}`
                      : `${lessons.length} Classes`}
                  </strong>
                </div>
              ) : null}
              <div>
                <span>Reward</span>
                <strong>+{totalCourseXp} XP</strong>
              </div>
              {Number(dc.completionExtraXp || 0) > 0 && (
                <div>
                  <span>Timely Bonus</span>
                  <strong>
                    +{dc.completionExtraXp} Extra XP{Number(dc.completionLimitDays || 0) > 0 ? ` (${dc.completionLimitDays}d · never locks)` : ""}
                  </strong>
                </div>
              )}
              {isBatch && Number(dc.seatsTotal || 0) > 0 && (
                <div>
                  <span>Seats Available</span>
                  <strong>{dc.seatsLeft ?? dc.seatsTotal} / {dc.seatsTotal}</strong>
                </div>
              )}
            </div>

            <ul className="crs-detail-side-perks">
              <li>✓ Protected HD video &amp; step-by-step scripts</li>
              <li>✓ {isBatch ? "Recorded batch classes, live class notices & support" : "Self-paced access from any device"}</li>
              <li>✓ Admin-verified enrollment &amp; progress tracking</li>
            </ul>

            {isUnlocked ? (
              <button
                type="button"
                className="crs-detail-pay-btn is-full"
                onClick={() => {
                  if (isBatch) {
                    openCourseStudio(dc.id, true);
                  } else if (isEnrolled) {
                    openCourseStudio(dc.id, false);
                  } else {
                    enrollFree(dc.id, false);
                  }
                }}
              >
                {isBatch
                  ? `📦 Open ${batchLabel} →`
                  : isEnrolled
                    ? "▶ Watch Classes →"
                    : "🎓 Enroll Free Now →"}
              </button>
            ) : isPending ? (
              <div className="crs-uni-pending-bar">
                ⏳ Pending Admin Approval
              </div>
            ) : admissionClosed ? (
              <div className="crs-detail-closed-bar is-full">
                🔒 Admission Closed · Ended {formatCourseDateLabel(dc.enrollmentLastDate)}
              </div>
            ) : price === 0 ? (
              <button
                type="button"
                className="crs-detail-pay-btn is-full"
                onClick={() => enrollFree(dc.id, isBatch)}
              >
                🎓 Enroll Free Now →
              </button>
            ) : (
              <button
                type="button"
                className="crs-detail-pay-btn is-full"
                onClick={() => openPaymentPage(dc)}
              >
                💳 Proceed to Payment · {money(price)} →
              </button>
            )}

            <button
              type="button"
              className="btn ghost"
              style={{ width: "100%" }}
              onClick={() => setDetailCourseId(null)}
            >
              ← Back to Courses
            </button>
          </aside>
        </div>
      </div>
    );
  }

  // 2A. SEPARATE BATCH WORKSPACE (Recorded Classes + Dedicated Batch Support)
  if (activeEntry && activeEntry.isUnlocked && activeEntry.isBatch) {
    const { course, doneIds, pct, pr } = activeEntry;
    const orderedLessons = buildOrderedLessons(course);
    const maxUnlockedIdx = getMaxUnlockedIdx(course.id, orderedLessons, doneIds, pr);
    const safeIdx = Math.min(activeLessonIdx, maxUnlockedIdx, Math.max(0, orderedLessons.length - 1));
    const currentLesson = orderedLessons[safeIdx] || { id: "l1", title: course.title, xp: 60, duration: "60m Recorded" };
    const isLessonDone = doneIds.includes(currentLesson.id);
    const batchLabel = String(course.batchName || "Batch-1");
    const courseTickets = supportTickets.filter((t) => t.courseId === course.id);

    return (
      <div className="crs-ph-studio">
        {/* Top Dark-Violet Lesson Header Bar */}
        <header className="crs-ph-topbar">
          <div className="crs-ph-topbar-left">
            <button
              type="button"
              className="crs-ph-back-btn"
              onClick={() => setActiveCourseId(null)}
              title="Back to Courses"
              aria-label="Back to Courses"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <h2 className="crs-ph-lesson-heading" title={String(currentLesson.title || course.title)}>
              {currentLesson.title || course.title}
            </h2>
          </div>
          {renderTopbarTaskSchedule(currentLesson)}
        </header>

        {/* Tab 1: Batch Recorded Classes */}
        {batchWorkspaceTab === "recordings" && (
          <div className={`crs-studio-grid crs-ph-grid ${isTheater ? "is-theater" : ""}`}>
            <ProtectedCoursePlayer
              course={course}
              lesson={currentLesson}
              lessonIdx={safeIdx}
              totalLessons={orderedLessons.length}
              me={me}
              isDone={isLessonDone}
              isTheater={isTheater}
              onToggleTheater={() => setIsTheater((t) => !t)}
              onPrev={() => navigateToLesson(course, orderedLessons, safeIdx - 1)}
              onNext={() => handleAdvanceNextLesson(course, orderedLessons, safeIdx, doneIds, pr)}
              onVideoWatch={() => pingVideoWatchStreak(course.id, currentLesson.id)}
              existingSubmission={pr?.submissions?.[currentLesson.id] || null}
              onSubmitTask={(answers) => submitLessonTask(course.id, currentLesson.id, answers)}
              existingQuizAttempt={pr?.quizAttempts?.[currentLesson.id] || null}
              onSubmitQuiz={(answers) => submitLessonQuiz(course.id, currentLesson.id, answers)}
              personalNote={personalNotes[currentLesson.id] || ""}
              onSavePersonalNote={(txt) => saveStudentPersonalNote(course.id, currentLesson.id, txt)}
            />

            {renderCoursePlaylistSidebar(course, orderedLessons, doneIds, pct, pr, safeIdx, maxUnlockedIdx)}
          </div>
        )}

        {/* Tab 3: Dedicated Batch Support Desk */}
        {batchWorkspaceTab === "support" && (
          <div className="crs-support-grid">
            <form className="card crs-support-form" onSubmit={(e) => submitBatchSupport(e, course.id)}>
              <div>
                <h3 style={{ margin: 0 }}>🛟 {batchLabel} Mentor Support</h3>
                <p className="small muted" style={{ margin: "4px 0 0" }}>
                  Need help with a class topic, assignment bug, or code review? Send a direct request to your batch mentors. Live classes (when scheduled) are announced via Portal Notices &amp; Email.
                </p>
              </div>

              <div className="field">
                <label>Support Topic / Class Module *</label>
                <input
                  value={supportTopic}
                  onChange={(e) => setSupportTopic(e.target.value)}
                  placeholder="e.g. Module 02 State Hook Bug"
                  required
                />
              </div>

              <div className="field">
                <label>Describe Your Question or Problem *</label>
                <textarea
                  rows={4}
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Share details, error message, or what you need help with..."
                  required
                />
              </div>

              <button type="submit" className="btn" disabled={sendingSupport}>
                {sendingSupport ? "Sending Support Request..." : "Send to Batch Support →"}
              </button>
            </form>

            <div className="card crs-support-list">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <h3 style={{ margin: 0 }}>My Support Requests ({courseTickets.length})</h3>
                <button type="button" className="btn ghost sm" onClick={reloadBatchSupport}>
                  ↻ Refresh
                </button>
              </div>

              {courseTickets.length === 0 ? (
                <p className="muted small" style={{ margin: "12px 0 0" }}>
                  No support requests yet for {batchLabel}. Submit a question on the left anytime!
                </p>
              ) : (
                <div className="crs-support-threads">
                  {courseTickets.map((t) => {
                    const replies: Row[] = Array.isArray(t.replies) ? t.replies : [];
                    return (
                      <div key={t.id} className="crs-support-thread">
                        <div className="crs-support-thread-head">
                          <strong>{t.topic}</strong>
                          <span className={`crs-support-status ${t.status === "resolved" ? "is-done" : "is-open"}`}>
                            {t.status === "resolved" ? "✓ Resolved" : "● Open"}
                          </span>
                        </div>
                        <p className="crs-support-msg">{t.message}</p>
                        <div className="small muted">
                          {new Date(String(t.created || Date.now())).toLocaleString()}
                        </div>

                        {replies.length > 0 && (
                          <div className="crs-support-replies">
                            {replies.map((r) => (
                              <div key={r.id} className={`crs-support-reply ${r.staff ? "is-staff" : ""}`}>
                                <div className="crs-support-reply-meta">
                                  <strong>{r.name}</strong>
                                  <span>{r.staff ? "Mentor / Admin" : "You"}</span>
                                </div>
                                <p>{r.text}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="crs-support-followup">
                          <input
                            value={replyDrafts[t.id] || ""}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                            placeholder="Write a follow-up message..."
                          />
                          <button type="button" className="btn sm" onClick={() => sendSupportFollowUp(t.id)}>
                            Reply
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2B. STANDARD RECORDED COURSE PLAYER (For courses without a Batch — Recorded Classes)
  if (activeEntry && activeEntry.isUnlocked) {
    const { course, doneIds, pct, pr } = activeEntry;
    const orderedLessons = buildOrderedLessons(course);
    const maxUnlockedIdx = getMaxUnlockedIdx(course.id, orderedLessons, doneIds, pr);
    const safeIdx = Math.min(activeLessonIdx, maxUnlockedIdx, Math.max(0, orderedLessons.length - 1));
    const currentLesson = orderedLessons[safeIdx] || { id: "l1", title: course.title, xp: 50, duration: "35m" };
    const isLessonDone = doneIds.includes(currentLesson.id);

    return (
      <div className="crs-ph-studio">
        <header className="crs-ph-topbar">
          <div className="crs-ph-topbar-left">
            <button
              type="button"
              className="crs-ph-back-btn"
              onClick={() => setActiveCourseId(null)}
              title="Back to Courses"
              aria-label="Back to Courses"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <h2 className="crs-ph-lesson-heading" title={String(currentLesson.title || course.title)}>
              {currentLesson.title || course.title}
            </h2>
          </div>
          {renderTopbarTaskSchedule(currentLesson)}
        </header>

        <div className={`crs-studio-grid crs-ph-grid ${isTheater ? "is-theater" : ""}`}>
          <ProtectedCoursePlayer
            course={course}
            lesson={currentLesson}
            lessonIdx={safeIdx}
            totalLessons={orderedLessons.length}
            me={me}
            isDone={isLessonDone}
            isTheater={isTheater}
            onToggleTheater={() => setIsTheater((t) => !t)}
            onPrev={() => navigateToLesson(course, orderedLessons, safeIdx - 1)}
            onNext={() => handleAdvanceNextLesson(course, orderedLessons, safeIdx, doneIds, pr)}
            onVideoWatch={() => pingVideoWatchStreak(course.id, currentLesson.id)}
            existingSubmission={pr?.submissions?.[currentLesson.id] || null}
            onSubmitTask={(answers) => submitLessonTask(course.id, currentLesson.id, answers)}
            existingQuizAttempt={pr?.quizAttempts?.[currentLesson.id] || null}
            onSubmitQuiz={(answers) => submitLessonQuiz(course.id, currentLesson.id, answers)}
            personalNote={personalNotes[currentLesson.id] || ""}
            onSavePersonalNote={(txt) => saveStudentPersonalNote(course.id, currentLesson.id, txt)}
          />

          {renderCoursePlaylistSidebar(course, orderedLessons, doneIds, pct, pr, safeIdx, maxUnlockedIdx)}
        </div>
      </div>
    );
  }

  const handleKeepGoing = () => {
    const firstUnlocked = myCourses.find((x) => x.isUnlocked);
    if (firstUnlocked) {
      openCourseStudio(firstUnlocked.course.id, firstUnlocked.isBatch);
    } else {
      setCourseTab("all");
    }
  };

  // 3. Main Course Workspace: Hero Banner + Toolbar (All / My / Batch / Pending) + Compact Cards + Goal Banner
  return (
    <div className="crs-wrap">
      {/* Top Cosmic Courses Hero Banner */}
      <section className="crs-hero-v2" aria-label="Courses welcome banner">
        <div className="crs-hero-v2-left">
          <div className="crs-hero-v2-cap" aria-hidden="true">
            <svg viewBox="0 0 96 86" fill="none" xmlns="http://www.w3.org/2000/svg">
              <polygon points="48,10 88,26 48,42 8,26" fill="#2563eb" stroke="#93c5fd" strokeWidth="2" />
              <path d="M24,33 L24,49 C24,57 72,57 72,49 L72,33 Z" fill="#1d4ed8" />
              <line x1="16" y1="28" x2="16" y2="54" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="16" cy="56" r="4" fill="#facc15" />
              <rect x="26" y="60" width="46" height="12" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
              <rect x="46" y="58" width="6" height="16" rx="2" fill="#ef4444" />
            </svg>
          </div>
          <div className="crs-hero-v2-copy">
            <h2>
              Our <span>Courses</span>
            </h2>
            <p>Learn. Practice. Grow. 🚀</p>
          </div>
        </div>

        <div className="crs-hero-v2-right">
          <div className="crs-hero-v2-slogan">
            <span>Upgrade Your Skills</span>
            <strong>Build a Better Career!</strong>
            <svg viewBox="0 0 210 14" fill="none" aria-hidden="true">
              <path d="M4 11 C64 2, 142 2, 206 9" stroke="rgba(255,255,255,0.82)" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>

          <div className="crs-hero-v2-laptop" aria-hidden="true">
            <svg viewBox="0 0 180 110" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="18" y="10" width="114" height="72" rx="9" fill="#0f172a" stroke="#60a5fa" strokeWidth="2.2" />
              <rect x="25" y="17" width="100" height="58" rx="5" fill="#172554" />
              <text x="75" y="54" textAnchor="middle" fill="#60a5fa" fontSize="22" fontWeight="800" fontFamily="monospace">&lt;/&gt;</text>
              <polygon points="8,84 142,84 152,98 0,98" fill="#64748b" />
              <rect x="56" y="88" width="38" height="4" rx="2" fill="#cbd5e1" />
              <path d="M144,68 C144,68 134,48 144,34 C150,44 150,58 144,68 Z" fill="#22c55e" />
              <path d="M150,68 C150,68 164,50 158,34 C148,42 146,56 150,68 Z" fill="#4ade80" />
              <rect x="138" y="68" width="22" height="24" rx="5" fill="#f8fafc" />
            </svg>
          </div>
        </div>
      </section>

      {/* Compact Single-Line Search + Course Tabs + View All CTA */}
      <div className="crs-toolbar-v2">
        <div className="crs-toolbar-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for courses..."
            aria-label="Search courses"
          />
        </div>

        <div className="crs-toolbar-tabs" role="tablist" aria-label="Course tabs">
          <button
            type="button"
            role="tab"
            aria-selected={courseTab === "all"}
            className={`crs-tbtab ${courseTab === "all" ? "on" : ""}`}
            onClick={() => setCourseTab("all")}
          >
            ⊞ All Courses ({allCourses.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={courseTab === "my"}
            className={`crs-tbtab ${courseTab === "my" ? "on" : ""}`}
            onClick={() => setCourseTab("my")}
          >
            🎓 My Courses ({myCourses.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={courseTab === "batch"}
            className={`crs-tbtab ${courseTab === "batch" ? "on" : ""}`}
            onClick={() => setCourseTab("batch")}
          >
            📦 Batch ({batchCourses.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={courseTab === "pending"}
            className={`crs-tbtab ${courseTab === "pending" ? "on" : ""}`}
            onClick={() => setCourseTab("pending")}
          >
            ⏳ Pending ({pendingCourses.length})
          </button>
        </div>

        <button
          type="button"
          className="crs-toolbar-all-btn"
          onClick={() => {
            if (courseTab === "all") {
              setSearchQuery("");
              setSelectedCategory("ALL");
              setCourseTab(myCourses.length > 0 ? "my" : "batch");
            } else {
              setCourseTab("all");
            }
          }}
        >
          {courseTab === "all"
            ? myCourses.length > 0
              ? "My Courses →"
              : "Browse Batch →"
            : "View All Courses →"}
        </button>
      </div>

      {/* Category Pills Row */}
      {courseTab === "all" && allCategories.length > 1 && (
        <div className="crs-cat-row" role="group" aria-label="Course categories">
          <button
            type="button"
            className={`crs-cat-btn ${selectedCategory === "ALL" ? "on" : ""}`}
            onClick={() => setSelectedCategory("ALL")}
          >
            All Categories ({allCourses.length})
          </button>
          {allCategories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              className={`crs-cat-btn ${selectedCategory === cat.name ? "on" : ""}`}
              onClick={() => setSelectedCategory(cat.name)}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      )}

      {/* Batch Dedicated Info Callout */}
      {courseTab === "batch" && (
        <div className="crs-batch-intro">
          <div className="crs-batch-pill">
            🎓 BATCH PROGRAMS · RECORDED CLASSES + LIVE NOTICES + SUPPORT
          </div>
          <strong>Dedicated Batch Learning</strong>
          <p className="muted small" style={{ margin: 0 }}>
            Batches include uploaded Recorded Classes, live class announcements via Notice &amp; Email whenever scheduled, and a dedicated Mentor Support desk.
          </p>
        </div>
      )}

      {visibleList.length === 0 ? (
        <section className="card crs-empty-hero">
          <div className="crs-empty-left">
            <div className="crs-empty-emblem" aria-hidden="true">🎓</div>
            <div className="crs-empty-copy">
              <h3>
                {courseTab === "my"
                  ? "You haven't enrolled in any courses yet"
                  : courseTab === "pending"
                    ? "No pending enrollments"
                    : courseTab === "batch"
                      ? "No batch programs available right now"
                      : "No matching courses found"}
              </h3>
              <p>
                {courseTab === "my"
                  ? "Open All Courses to start free recorded classes immediately or enroll in a Batch."
                  : courseTab === "pending"
                    ? "Submitted bKash or Nagad requests appear here until verified."
                    : "Try clearing your search keyword or switching category filters."}
              </p>
              <div className="crs-empty-actions">
                <button type="button" className="crs-primary-cta" onClick={() => setCourseTab("all")}>
                  Browse All Courses →
                </button>
                <button type="button" className="crs-secondary-cta" onClick={() => setCourseTab("batch")}>
                  📦 View Batches
                </button>
              </div>
            </div>
          </div>

          <div className="crs-empty-art" aria-hidden="true">
            <svg viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M40,86 C20,66 18,40 34,26 C46,42 46,64 40,86 Z" fill="#10b981" opacity="0.85" />
              <path d="M36,92 C14,84 8,66 16,52 C32,58 38,74 36,92 Z" fill="#34d399" opacity="0.8" />
              <path d="M136,84 C156,64 158,38 142,24 C130,40 130,62 136,84 Z" fill="#0d9488" opacity="0.85" />
              <path d="M142,92 C162,84 168,66 160,52 C144,58 138,74 142,92 Z" fill="#2dd4bf" opacity="0.8" />
              <path d="M26,42 L88,52 L150,42 L150,100 L88,108 L26,100 Z" fill="#6366f1" />
              <path d="M32,36 C54,32 74,38 88,48 L88,100 C72,92 52,88 32,92 Z" fill="#f8fafc" />
              <path d="M144,36 C122,32 102,38 88,48 L88,100 C104,92 124,88 144,92 Z" fill="#e2e8f0" />
            </svg>
          </div>
        </section>
      ) : (
        <div className="crs-uni-grid">
          {visibleList.map(({ course: c, pur, price, isBatch, isPending, isUnlocked, isEnrolled, admissionClosed }, idx) => {
            const colorTone = COURSE_CARD_TONES[idx % COURSE_CARD_TONES.length];
            const batchLabel = String(c.batchName || "Batch-1");
            const lockBadge = isUnlocked
              ? isBatch
                ? { label: `✓ ${batchLabel} · Enrolled Now`, tone: "open" as const }
                : { label: "✓ Recorded Access", tone: "open" as const }
              : isPending
                ? { label: "⏳ Pending Verification", tone: "pend" as const }
                : admissionClosed
                  ? { label: "🔒 Admission Closed", tone: "closed" as const }
                  : isBatch
                    ? { label: `▶ ${batchLabel}`, tone: "batch" as const }
                    : { label: "🔒 Recorded Course", tone: "lock" as const };

            const footerAction = isUnlocked ? (
              isBatch ? (
                <button
                  type="button"
                  className="crs-uni-cta"
                  onClick={() => openCourseStudio(c.id, true)}
                >
                  <span className="crs-uni-cta-label">
                    📦 Open {batchLabel}
                  </span>
                  <span className="crs-uni-cta-arrow" aria-hidden="true">→</span>
                </button>
              ) : isEnrolled ? (
                <button
                  type="button"
                  className="crs-uni-cta is-compact"
                  onClick={() => openCourseStudio(c.id, false)}
                >
                  <span>Watch Recorded Classes</span>
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="crs-uni-cta is-compact"
                  onClick={() => openCourseDetails(c.id)}
                >
                  <span>View Details &amp; Enroll</span>
                  <span aria-hidden="true">→</span>
                </button>
              )
            ) : isPending ? (
              <div className="crs-uni-pending-bar">
                ⏳ Awaiting Approval · {pur?.paymentMethod} ({pur?.transactionId})
              </div>
            ) : admissionClosed ? (
              <div className="crs-uni-buy-wrap">
                <button
                  type="button"
                  className="crs-uni-closed-bar"
                  disabled
                >
                  🔒 Admission Closed · Ended {formatCourseDateLabel(c.enrollmentLastDate)}
                </button>
              </div>
            ) : isBatch ? (
              <div className="crs-uni-buy-wrap">
                <button
                  type="button"
                  className="crs-uni-cta"
                  onClick={() => openCourseDetails(c.id)}
                >
                  <span className="crs-uni-cta-label">
                    📢 Enroll Now ({batchLabel}) - {money(price)}
                  </span>
                  <span className="crs-uni-cta-arrow" aria-hidden="true">→</span>
                </button>
                {pur?.status === "rejected" && (
                  <span className="crs-uni-reject-note">
                    Previous request rejected — view details &amp; resubmit TXN ID.
                  </span>
                )}
              </div>
            ) : (
              <div className="crs-uni-buy-wrap">
                <button
                  type="button"
                  className="crs-uni-cta is-compact"
                  onClick={() => openCourseDetails(c.id)}
                >
                  <span>View Details</span>
                  <span aria-hidden="true">→</span>
                </button>
                {pur?.status === "rejected" && (
                  <span className="crs-uni-reject-note">
                    Previous request rejected — view details &amp; resubmit TXN ID.
                  </span>
                )}
              </div>
            );

            return (
              <CourseShowcaseCard
                key={c.id}
                title={String(c.title || "")}
                description={String(c.description || "")}
                track={String(c.track || "")}
                level={String(c.level || "")}
                duration={String(c.duration || "")}
                price={price}
                bannerSrc={resolveBanner(c)}
                isBatch={isBatch}
                batchName={c.batchName}
                batchSchedule={c.dailySchedule || c.liveSchedule}
                courseStartDate={String(c.courseStartDate || "")}
                enrollmentLastDate={String(c.enrollmentLastDate || "")}
                seatsInfo={
                  isBatch && Number(c.seatsTotal || 0) > 0
                    ? `${c.seatsLeft ?? c.seatsTotal}/${c.seatsTotal} seats`
                    : undefined
                }
                colorTone={colorTone}
                lockBadge={lockBadge}
                footerAction={footerAction}
              />
            );
          })}
        </div>
      )}

      {/* Bottom Motivational Banner */}
      <section className="crs-goal-v2" aria-label="Learning motivation">
        <div className="crs-goal-v2-left">
          <div className="crs-goal-trophy" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 14H46V27C46 35.8366 39.732 43 32 43C24.268 43 18 35.8366 18 27V14Z" fill="#facc15" />
              <path d="M18 17H11C9.34315 17 8 18.3431 8 20V23C8 27.9706 12.0294 32 17 32H18.5" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M46 17H53C54.6569 17 56 18.3431 56 20V23C56 27.9706 51.9706 32 47 32H45.5" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="28" y="42" width="8" height="9" fill="#eab308" />
              <rect x="20" y="50" width="24" height="6" rx="3" fill="#ca8a04" />
              <path d="M32 21L34.2 25.5L39.2 26.2L35.6 29.7L36.5 34.7L32 32.3L27.5 34.7L28.4 29.7L24.8 26.2L29.8 25.5L32 21Z" fill="#fef9c3" />
            </svg>
          </div>
          <div className="crs-goal-v2-copy">
            <h3>Keep Learning, Keep Coding!</h3>
            <p>Your hard work will take you to the top.</p>
          </div>
        </div>

        <button type="button" className="crs-goal-v2-btn" onClick={handleKeepGoing}>
          <span className="crs-goal-v2-star" aria-hidden="true">★</span>
          <span>Keep Going →</span>
        </button>
      </section>
    </div>
  );
}
