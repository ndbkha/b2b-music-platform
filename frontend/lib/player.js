"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "./auth";
import { getToken } from "./api";
import { createListenSession } from "./listen-session.mjs";
import { normalizeRole } from "./roles";

const PlayerContext = createContext(null);
export function formatTime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) return "0:00";
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
}
const metadata = ({ file_path, url, stream_url, ...track }) => track;

export function PlayerProvider({ children }) {
  const { user } = useAuth();
  const audioRef = useRef(null),
    activeRef = useRef(null),
    sessionRef = useRef(null),
    generation = useRef(0),
    deviceRef=useRef(null),
    serverPlaybackRef=useRef(null);
  const queueRef = useRef([]),
    retryAt = useRef(0),
    stopRef = useRef(null);
  const [track, setTrack] = useState(null),
    [queue, setQueue] = useState([]),
    [queueIndex, setQueueIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false),
    [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0),
    [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.72),
    [muted, setMuted] = useState(false),
    [error, setError] = useState("");
  const [tracking, setTracking] = useState("idle");
  const [listenedSeconds, setListenedSeconds] = useState(0);
  const [streamReady, setStreamReady] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const resetAnchor = () => sessionRef.current?.resetAnchor();
  const leaseRequest=async(action,id)=>{
    const response=await fetch('/api/player/lease',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,playback_id:id}),keepalive:action==='release'});
    const payload=await response.json();if(!response.ok)throw new Error(payload.error||'Phiên phát không còn hiệu lực.');
  };
  const releaseLease=()=>{const id=serverPlaybackRef.current;serverPlaybackRef.current=null;if(id)void leaseRequest('release',id).catch(()=>{});};
  const stop = useCallback(() => {
    releaseLease();
    generation.current++;
    audioRef.current.pause();
    audioRef.current.removeAttribute("src");
    audioRef.current.load();
    activeRef.current = null;
    sessionRef.current = null;
    queueRef.current = [];
    setTrack(null);
    setQueue([]);
    setQueueIndex(-1);
    setIsPlaying(false);
    setLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setError("");
    setTracking("idle");
    setListenedSeconds(0);
    setStreamReady(false);
    setShuffle(false);
  }, []);
  stopRef.current = stop;
  const playTrack = useCallback(
    async (input, nextQueue = []) => {
      if (!input) {
        stop();
        return;
      }
      const nextTrack = metadata(input),
        nextGeneration = ++generation.current,
        media = audioRef.current;
      releaseLease();
      media.pause();
      media.removeAttribute("src");
      media.load();
      activeRef.current = nextTrack;
      sessionRef.current = createListenSession(crypto.randomUUID(), {
        countPlays: Boolean(user) && normalizeRole(user.role) === "client",
      });
      retryAt.current = 0;
      const items = (
        nextQueue.length
          ? nextQueue
          : queueRef.current.some((t) => String(t.id) === String(nextTrack.id))
            ? queueRef.current
            : [nextTrack]
      ).map(metadata);
      queueRef.current = items;
      setQueue(items);
      setQueueIndex(
        items.findIndex((t) => String(t.id) === String(nextTrack.id)),
      );
      setTrack(nextTrack);
      setCurrentTime(0);
      setDuration(Number(nextTrack.duration_seconds) || 0);
      setIsPlaying(false);
      setLoading(true);
      setTracking("idle");
      setListenedSeconds(0);
      setStreamReady(false);
      setError("");
      try {
        const token = getToken();
        if (!token) throw new Error("Vui lòng đăng nhập để phát nhạc.");
        deviceRef.current ||= crypto.randomUUID();
        const response = await fetch("/api/player/session", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({track_id: nextTrack.id, count_plays: normalizeRole(user.role) === 'client',device_id:deviceRef.current}),
          signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) {
          const body = await response.json();
          throw new Error(body.error);
        }
        const sessionData = await response.json();
        if (generation.current !== nextGeneration) return;
        serverPlaybackRef.current=sessionData.playback_id;
        if (sessionData.playback_id) sessionRef.current = createListenSession(sessionData.playback_id, {countPlays: true});
        media.src = `/api/player/tracks/${encodeURIComponent(nextTrack.id)}/stream`;
        media.load();
        await media.play();
      } catch (e) {
        if (generation.current === nextGeneration) {
          setLoading(false);
          setIsPlaying(false);
          setError(
            e.name === "NotAllowedError"
              ? "Nhấn Phát để bắt đầu nghe."
              : e.message || "Không thể phát bản nhạc này.",
          );
        }
      }
    },
    [stop, user?.role],
  );
  const move = useCallback(
    (offset) => {
      const index = queueRef.current.findIndex(
        (t) => String(t.id) === String(activeRef.current?.id),
      );
      const alternatives = queueRef.current.filter(
        (_, candidate) => candidate !== index,
      );
      const item =
        shuffle && alternatives.length
          ? alternatives[Math.floor(Math.random() * alternatives.length)]
          : queueRef.current[index + offset];
      if (item) void playTrack(item, queueRef.current);
    },
    [playTrack, shuffle],
  );
  const enqueue = useCallback((input) => {
    if (
      !input?.id ||
      queueRef.current.some((item) => String(item.id) === String(input.id))
    )
      return false;
    queueRef.current = [...queueRef.current, metadata(input)];
    setQueue(queueRef.current);
    return true;
  }, []);
  const next = useCallback(() => move(1), [move]),
    prev = useCallback(() => move(-1), [move]);
  const toggle = useCallback(async () => {
    const media = audioRef.current;
    if (!activeRef.current) return;
    if (!media.getAttribute("src") || media.error) {
      await playTrack(activeRef.current);
      return;
    }
    if (!media.paused) {
      media.pause();
      return;
    }
    try {
      setError("");
      if(serverPlaybackRef.current)await leaseRequest("heartbeat",serverPlaybackRef.current);
      await media.play();
    } catch (error) {
      setError(error.message||"Không thể tiếp tục phát. Hãy thử chọn lại bài hát.");
      setIsPlaying(false);
    }
  }, [playTrack]);
  const seek = useCallback((seconds) => {
    const media = audioRef.current;
    if (!Number.isFinite(media.duration)) return;
    resetAnchor();
    media.currentTime = Math.max(
      0,
      Math.min(Number(seconds) || 0, media.duration),
    );
    setCurrentTime(media.currentTime);
  }, []);
  const report = useCallback(async () => {
    const session = sessionRef.current,
      selected = activeRef.current;
    if (!session || Date.now() < retryAt.current || !session.claim()) return;
    setTracking("pending");
    try {
      const response = await fetch("/api/player/listens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track_id: selected.id,
          playback_id: session.playbackId,
          played_seconds: session.seconds,
        }),
        keepalive: true,
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error("tracking-failed");
      const result = await response.json();
      session.finish(result.recorded || result.capped);
      if (sessionRef.current === session) setTracking(result.capped ? 'capped' : 'recorded');
    } catch {
      session.finish(false);
      if (sessionRef.current === session) {
        retryAt.current = Date.now() + 15000;
        setTracking("retry");
      }
    }
  }, []);
  const sample = useCallback(() => {
    const media = audioRef.current;
    setCurrentTime(media.currentTime);
    const seconds = sessionRef.current?.sample(media, performance.now()) || 0;
    setListenedSeconds(seconds);
    void report();
  }, [report]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (audioRef.current && !audioRef.current.paused) sample();
    }, 250);
    return () => clearInterval(timer);
  }, [sample]);
  useEffect(()=>{
    if(!isPlaying||!serverPlaybackRef.current)return;
    let cancelled=false;
    const beat=async()=>{const id=serverPlaybackRef.current;try{if(id)await leaseRequest('heartbeat',id);}catch(error){if(!cancelled&&serverPlaybackRef.current===id){audioRef.current.pause();setError(error.message);}}};
    const timer=setInterval(beat,15000);
    return()=>{cancelled=true;clearInterval(timer);};
  },[isPlaying,track?.id]);
  useEffect(()=>{
    const release=()=>releaseLease();window.addEventListener('pagehide',release);
    return()=>{window.removeEventListener('pagehide',release);release();};
  },[]);
  useEffect(() => {
    audioRef.current.volume = muted ? 0 : Math.max(0, Math.min(1, volume));
  }, [volume, muted]);
  useEffect(() => {
    stopRef.current();
    void fetch("/api/player/session", { method: "DELETE" }).catch(() => {});
  }, [user?.id]);
  const value = useMemo(
    () => ({
      track,
      isPlaying,
      currentTime,
      duration,
      volume,
      muted,
      queue,
      queueIndex,
      playTrack,
      toggle,
      next,
      prev,
      seek,
      setVolume,
      setMuted,
      loading,
      error,
      tracking,
      listenedSeconds,
      streamReady,
      shuffle,
      setShuffle,
      enqueue,
      stop,
    }),
    [
      track,
      isPlaying,
      currentTime,
      duration,
      volume,
      muted,
      queue,
      queueIndex,
      playTrack,
      toggle,
      next,
      prev,
      seek,
      loading,
      error,
      tracking,
      listenedSeconds,
      streamReady,
      shuffle,
      enqueue,
      stop,
    ],
  );
  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        onVolumeChange={(event) => { if (event.currentTarget.muted || event.currentTarget.volume === 0) resetAnchor(); }}
        ref={audioRef}
        preload="none"
        controlsList="nodownload noplaybackrate"
        disableRemotePlayback
        onContextMenu={(e) => e.preventDefault()}
        onTimeUpdate={sample}
        onLoadedMetadata={() =>
          setDuration(
            Number.isFinite(audioRef.current.duration)
              ? audioRef.current.duration
              : 0,
          )
        }
        onPlaying={() => {
          resetAnchor();
          setIsPlaying(true);
          setLoading(false);
          setStreamReady(true);
          setError("");
        }}
        onPause={() => {
          resetAnchor();
          setIsPlaying(false);
          setLoading(false);
        }}
        onWaiting={() => {
          resetAnchor();
          setLoading(true);
        }}
        onSeeking={resetAnchor}
        onSeeked={resetAnchor}
        onRateChange={resetAnchor}
        onEnded={() => {
          releaseLease();
          resetAnchor();
          setIsPlaying(false);
          next();
        }}
        onError={() => {
          resetAnchor();
          setIsPlaying(false);
          setLoading(false);
          setStreamReady(false);
          setError(
            "Không tải được âm thanh. Kiểm tra API stream hoặc thử chọn lại bài hát.",
          );
        }}
      />
    </PlayerContext.Provider>
  );
}
export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer phải nằm trong <PlayerProvider>");
  return context;
}
