export function createListenSession(playbackId, { countPlays = true } = {}) {
  let anchor = null,
    segmentSeconds = 0,
    seconds = 0,
    pending = false,
    recorded = false;
  return {
    playbackId,
    sample(media, now) {
      if (
        media.paused || media.muted || media.volume === 0 ||
        media.seeking ||
        media.ended ||
        media.readyState < 3
      ) {
        this.resetAnchor();
        return seconds;
      }
      if (!anchor) anchor = { time: media.currentTime, now };
      const wall = Math.max(0, (now - anchor.now) / 1000);
      const progress =
        Math.max(0, media.currentTime - anchor.time) /
        Math.max(media.playbackRate, 0.01);
      const next = Math.min(progress, wall);
      seconds += Math.max(0, next - segmentSeconds);
      segmentSeconds = Math.max(segmentSeconds, next);
      return seconds;
    },
    resetAnchor() {
      anchor = null;
      segmentSeconds = 0;
      seconds = 0;
    },
    claim() {
      if (!countPlays || seconds <= 30 || pending || recorded) return false;
      pending = true;
      return true;
    },
    finish(success) {
      pending = false;
      recorded = success;
    },
    get seconds() {
      return seconds;
    },
  };
}
