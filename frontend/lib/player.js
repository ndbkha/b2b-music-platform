"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";

const PlayerContext = createContext(null);

function formatTime(seconds) {
  // pg trả NUMERIC dưới dạng chuỗi ("504.00") — phải ép kiểu trước
  const total = Number(seconds);
  if (!Number.isFinite(total) || total < 0) return "0:00";
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * PlayerProvider — quản lý một audio phát duy nhất ở cấp ứng dụng.
 * Ghi lại play_event khi người dùng nghe quá 10 giây (để số liệu báo cáo có ý nghĩa).
 */
export function PlayerProvider({ children }) {
  const audioRef = useRef(null);
  const [track, setTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const reportedRef = useRef(false);

  const playTrack = useCallback((nextTrack, nextQueue = []) => {
    if (nextQueue.length) {
      setQueue(nextQueue);
      setQueueIndex(nextQueue.findIndex((t) => t.id === nextTrack.id));
    }
    setTrack(nextTrack);
    setCurrentTime(0);
    setDuration(nextTrack.duration_seconds || 0);
    reportedRef.current = false;
    setIsPlaying(true);
  }, []);

  const toggle = useCallback(() => setIsPlaying((v) => !v), []);

  const playAt = useCallback((index) => {
    const next = queue[index];
    if (!next) return;
    setQueueIndex(index);
    setTrack(next);
    setCurrentTime(0);
    setDuration(next.duration_seconds || 0);
    reportedRef.current = false;
    setIsPlaying(true);
  }, [queue]);

  const next = useCallback(() => {
    if (queueIndex >= 0 && queueIndex < queue.length - 1) playAt(queueIndex + 1);
  }, [queue, queueIndex, playAt]);

  const prev = useCallback(() => {
    if (queueIndex > 0) playAt(queueIndex - 1);
  }, [queue, queueIndex, playAt]);

  const seek = useCallback((seconds) => {
    if (audioRef.current) audioRef.current.currentTime = seconds;
    setCurrentTime(seconds);
  }, []);

  // Gắn source và điều khiển phát/dừng
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (track?.file_path) {
      audio.src = track.file_path.startsWith("http")
        ? track.file_path
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"}/uploads/${track.file_path}`;
      audio.load();
    }
  }, [track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) audio.play().catch(() => setIsPlaying(false));
    else audio.pause();
  }, [isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  const reportPlay = useCallback(
    (seconds) => {
      if (reportedRef.current || !track) return;
      reportedRef.current = true;
      api
        .post("/api/play-events", { track_id: track.id, played_seconds: seconds })
        .catch(() => {
          /* ghi log không thành công không được chặn luồng nghe */
        });
    },
    [track],
  );

  useEffect(() => {
    if (currentTime >= 10) reportPlay(currentTime);
  }, [currentTime, reportPlay]);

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
    }),
    [track, isPlaying, currentTime, duration, volume, muted, queue, queueIndex, playTrack, toggle, next, prev, seek],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onEnded={next}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        preload="none"
      />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer phải nằm trong <PlayerProvider>");
  return ctx;
}

export { formatTime };
