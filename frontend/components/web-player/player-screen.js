"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatTime, usePlayer } from "@/lib/player";
import Icon from "./design-icon";

const protectedMessage = "Nội dung này được bảo vệ";
export default function PlayerScreen() {
  const player = usePlayer(),
    { user, loading: authLoading } = useAuth();
  const [catalogue, setCatalogue] = useState([]),
    [loading, setLoading] = useState(false),
    [catalogueError, setCatalogueError] = useState("");
  const [query, setQuery] = useState(""),
    [showAll, setShowAll] = useState(false),
    [notice, setNotice] = useState("");
  const [favorites, setFavorites] = useState([]);
  const searchRef = useRef(null),
    queueRef = useRef(null),
    noticeTimer = useRef(null),
    requestId = useRef(0);
  const load = useCallback(async () => {
    const request = ++requestId.current;
    if (!user) {
      setCatalogue([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setCatalogueError("");
    try {
      const response = await api.get("/api/tracks");
      if (!Array.isArray(response))
        throw new Error("Máy chủ trả về danh sách bài hát không hợp lệ.");
      if (request === requestId.current)
        setCatalogue(
          response.filter(
            (t) => !t.status || ["approved", "published"].includes(t.status),
          ),
        );
    } catch (error) {
      if (request === requestId.current) {
        setCatalogue([]);
        setCatalogueError(error.message);
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [user?.id]);
  useEffect(() => {
    void load();
    return () => {
      requestId.current++;
    };
  }, [load]);
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(`b2b_player_favorites:${user?.id || "guest"}`) ||
          "[]",
      );
      setFavorites(Array.isArray(saved) ? saved : []);
    } catch {
      setFavorites([]);
    }
  }, [user?.id]);
  useEffect(() => {
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);
      clearTimeout(noticeTimer.current);
    };
  }, []);
  function toast(message) {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 2600);
  }
  const queue = player.queue.length ? player.queue : catalogue;
  const filtered = queue.filter((t) =>
    `${t.title} ${t.artist}`
      .toLocaleLowerCase("vi")
      .includes(query.toLocaleLowerCase("vi")),
  );
  const visible = showAll || query ? filtered : filtered.slice(0, 3);
  const selected = player.track || catalogue[0];
  const selectedId = String(selected?.id || "");
  const title = selected?.title || "Mộc Coffee",
    artist = selected?.artist || "Thảo Điền";
  const liked = favorites.includes(selectedId),
    tracked = player.tracking === "recorded";
  const duration = player.track
    ? player.duration
    : Number(selected?.duration_seconds) || 0;
  const progress = player.track
    ? Math.min(player.currentTime, duration || 0)
    : 0;
  const listened = Math.floor(player.listenedSeconds);
  const streamState = player.error
    ? "error"
    : player.loading && !player.streamReady
      ? "authorizing"
      : player.streamReady
        ? "ready"
        : "idle";
  const initials = (user?.display_name || "Khách")
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  function togglePlayback() {
    if (!user) {
      toast("Vui lòng đăng nhập để phát nhạc.");
      return;
    }
    if (!selected) return;
    if (!player.track) void player.playTrack(selected, catalogue);
    else void player.toggle();
  }
  function toggleFavorite() {
    if (!selectedId || !user) return;
    const next = liked
      ? favorites.filter((value) => value !== selectedId)
      : [...favorites, selectedId];
    try {
      localStorage.setItem(
        `b2b_player_favorites:${user.id}`,
        JSON.stringify(next),
      );
      setFavorites(next);
    } catch {
      toast("Trình duyệt chưa cho phép lưu bài yêu thích.");
    }
  }
  return (
    <div className="dev3-player">
      <div
        className="app-shell"
        onContextMenu={(event) => {
          event.preventDefault();
          toast(protectedMessage);
        }}
      >
        <aside className="sidebar" aria-label="Điều hướng trình phát">
          <div className="brand">
            <span className="brand-mark">
              <i />
              <i />
              <i />
              <i />
            </span>
            <b>âm</b>
            <small>for business</small>
          </div>
          <Link className="workspace" href="/app">
            <span className="avatar">
              {(user?.organization_name || "Mộc Coffee")
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")
                .toUpperCase()}
            </span>
            <span>
              <b>{user?.organization_name || "Không gian của bạn"}</b>
              <small>
                {user ? "Không gian doanh nghiệp" : "Chưa đăng nhập"}
              </small>
            </span>
            <Icon name="chevron" size={14} />
          </Link>
          <p className="nav-label">Không gian</p>
          <nav>
            <Link href="/app" className="nav-item" aria-label="Tổng quan">
              <Icon name="home" />
              Tổng quan
            </Link>
            <Link
              href="/player"
              className="nav-item active"
              aria-current="page"
              aria-label="Trình phát nhạc"
            >
              <Icon name="album" />
              Trình phát nhạc
            </Link>
            <Link
              href="/app/library"
              className="nav-item"
              aria-label="Thư viện"
            >
              <Icon name="library" />
              Thư viện
            </Link>
            <Link
              href="/app/playlists"
              className="nav-item"
              aria-label="Phân tích"
            >
              <Icon name="analytics" />
              Phân tích
            </Link>
          </nav>
          <p className="nav-label">Quản lý</p>
          <nav>
            <Link href="/workspace/certificates" className="nav-item">
              <Icon name="shield" />
              Bản quyền
            </Link>
            <Link href="/app/settings" className="nav-item">
              <Icon name="settings" />
              Cài đặt
            </Link>
          </nav>
          <div className="sidebar-spacer" />
          <div
            className={`license-card ${player.streamReady ? "" : "pending"}`}
          >
            <Icon name="verified" size={19} />
            <p>
              <b>
                {player.streamReady
                  ? "Phiên phát được xác thực"
                  : "Quyền phát nhạc"}
              </b>
              <span>
                {player.streamReady
                  ? "Được máy chủ chấp nhận"
                  : "Được xác minh khi phát"}
              </span>
            </p>
          </div>
          <div className="user-row">
            <span className="avatar photo">{initials}</span>
            <span>
              <b>{user?.display_name || "Khách truy cập"}</b>
              <small>
                {user ? (
                  "Tài khoản doanh nghiệp"
                ) : (
                  <Link href="/login">Đăng nhập để nghe nhạc</Link>
                )}
              </small>
            </span>
            <Link href="/app/settings" aria-label="Tài khoản">
              <Icon name="dots" />
            </Link>
          </div>
        </aside>
        <main>
          <header>
            <div className="crumbs">
              <span>Không gian</span>
              <Icon name="chevron" size={13} />
              <b>Trình phát nhạc</b>
            </div>
            <div className="header-actions">
              <label className="search">
                <Icon name="search" size={17} />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tìm kiếm bài hát"
                  aria-label="Tìm kiếm bài hát"
                />
                <kbd>⌘ K</kbd>
              </label>
              <Link
                className="icon-button"
                href="/app/settings"
                aria-label="Cài đặt"
              >
                <Icon name="settings" />
              </Link>
            </div>
          </header>
          <div className="content">
            <div className="page-title">
              <div>
                <p className="eyebrow">
                  LIVE AT{" "}
                  {user?.organization_name?.toUpperCase() ||
                    "KHÔNG GIAN CỦA BẠN"}
                </p>
                <h1>
                  Không gian của bạn.
                  <br />
                  <em>Âm nhạc của chúng tôi.</em>
                </h1>
                <p className="subtitle">
                  Trải nghiệm âm nhạc tuyển chọn, phát trực tiếp và được cấp
                  phép đầy đủ.
                </p>
              </div>
              <div className={`stream-badge ${streamState}`} role="status">
                <span />
                <div>
                  <small>STREAM STATUS</small>
                  <b>
                    {streamState === "authorizing"
                      ? "Đang xác thực luồng phát"
                      : streamState === "error"
                        ? "Kết nối thất bại"
                        : streamState === "ready"
                          ? "Kết nối riêng tư"
                          : "Sẵn sàng phát bảo mật"}
                  </b>
                </div>
              </div>
            </div>
            <section
              className="player-card"
              aria-label="Trình phát nhạc đầy đủ"
            >
              <div className="cover">
                <img
                  src="/dev3/cafe-cover.jpg"
                  alt="Không gian quán cà phê ấm áp về đêm"
                  draggable="false"
                />
                <div className="cover-overlay" />
                <span className="cover-label">CAFÉ SELECTS · 04</span>
                <div
                  className={`equalizer ${player.isPlaying ? "playing" : ""}`}
                  aria-hidden="true"
                >
                  {Array.from({ length: 18 }, (_, index) => (
                    <i
                      key={index}
                      style={{ "--bar": `${22 + ((index * 29) % 64)}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="player-panel">
                <div className="track-meta">
                  <div>
                    <span className="live-dot" />
                    <small>
                      {player.loading
                        ? "ĐANG KẾT NỐI"
                        : player.isPlaying
                          ? "ĐANG PHÁT"
                          : player.track
                            ? "TẠM DỪNG"
                            : "SẴN SÀNG PHÁT"}
                    </small>
                  </div>
                  <button
                    className={`heart ${liked ? "liked" : ""}`}
                    onClick={toggleFavorite}
                    disabled={!selected || !user}
                    aria-label="Yêu thích"
                    aria-pressed={liked}
                  >
                    <Icon name="heart" fill={liked ? "currentColor" : "none"} />
                  </button>
                </div>
                <h2>{title}</h2>
                <p className="artist">
                  {artist}
                  <span>·</span>
                  {selected?.album || "Quiet Spaces, Vol. 2"}
                </p>
                <p className="description">
                  {selected?.description ||
                    "Những lớp âm thanh nhẹ nhàng dành cho buổi chiều chậm rãi và những cuộc trò chuyện dài."}
                </p>
                <div className="timeline">
                  <input
                    aria-label="Tiến trình bài hát"
                    type="range"
                    min="0"
                    max={duration || 1}
                    step="0.1"
                    value={progress}
                    onChange={(event) =>
                      player.seek(Number(event.target.value))
                    }
                    disabled={!player.streamReady || !duration}
                    style={{
                      "--value": `${duration ? (progress / duration) * 100 : 0}%`,
                    }}
                  />
                  <div>
                    <span>{formatTime(progress)}</span>
                    <span>-{formatTime(Math.max(0, duration - progress))}</span>
                  </div>
                </div>
                <div className="controls">
                  <button
                    aria-label="Phát ngẫu nhiên"
                    aria-pressed={player.shuffle}
                    onClick={() => player.setShuffle(!player.shuffle)}
                    disabled={!catalogue.length}
                  >
                    <Icon name="shuffle" size={17} />
                  </button>
                  <button
                    aria-label="Bài trước"
                    onClick={player.prev}
                    disabled={
                      !player.track ||
                      (!player.shuffle && player.queueIndex <= 0)
                    }
                  >
                    <Icon name="previous" size={20} />
                  </button>
                  <button
                    className="play"
                    onClick={togglePlayback}
                    disabled={
                      authLoading ||
                      loading ||
                      !selected ||
                      (player.loading && !player.streamReady)
                    }
                    aria-label={player.isPlaying ? "Tạm dừng" : "Phát"}
                  >
                    <Icon
                      name={player.isPlaying ? "pause" : "play"}
                      size={24}
                      fill={player.isPlaying ? "none" : "currentColor"}
                    />
                  </button>
                  <button
                    aria-label="Bài tiếp theo"
                    onClick={player.next}
                    disabled={
                      !player.track ||
                      (!player.shuffle &&
                        player.queueIndex >= player.queue.length - 1)
                    }
                  >
                    <Icon name="next" size={20} />
                  </button>
                  <div className="volume">
                    <button
                      aria-label={
                        player.muted ? "Bật âm lượng" : "Tắt âm lượng"
                      }
                      onClick={() => player.setMuted(!player.muted)}
                      aria-pressed={player.muted}
                    >
                      <Icon name="volume" size={17} />
                    </button>
                    <input
                      aria-label="Âm lượng"
                      type="range"
                      min="0"
                      max="100"
                      value={player.muted ? 0 : Math.round(player.volume * 100)}
                      onChange={(event) => {
                        player.setMuted(false);
                        player.setVolume(Number(event.target.value) / 100);
                      }}
                      style={{
                        "--value": `${player.muted ? 0 : player.volume * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="security-note">
                  <Icon name="lock" size={14} />
                  <span>
                    {player.streamReady
                      ? "Phiên được xác thực · Phát qua luồng bảo vệ · Không lộ file gốc"
                      : "Xác thực quyền phát qua máy chủ · Không lộ file gốc"}
                  </span>
                  <button
                    onClick={() =>
                      toast(
                        "Nhạc phát qua API bảo vệ. Chặn chuột phải chỉ hạn chế tải thông thường.",
                      )
                    }
                    title="Nguồn nhạc được phân phối qua endpoint proxy cùng tên miền."
                    aria-label="Thông tin bảo vệ luồng nhạc"
                  >
                    i
                  </button>
                </div>
                {player.error && (
                  <p className="player-error" role="alert">
                    {player.error}
                  </p>
                )}
              </div>
            </section>
            <div className="lower-grid">
              <section
                className="queue card"
                ref={queueRef}
                aria-label="Hàng đợi phát"
              >
                <div className="section-head">
                  <div>
                    <p className="eyebrow">TIẾP THEO</p>
                    <h3>Hàng đợi phát</h3>
                  </div>
                  <button
                    onClick={() => {
                      setShowAll(!showAll);
                      queueRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "nearest",
                      });
                    }}
                  >
                    {showAll ? "Thu gọn" : "Xem tất cả"}
                    <Icon name="chevron" size={14} />
                  </button>
                </div>
                <div className="track-list">
                  {visible.map((item, index) => {
                    const active = String(selected?.id) === String(item.id);
                    return (
                      <div
                        className={`track-row ${active ? "active" : ""}`}
                        key={item.id}
                      >
                        <span className="track-number">
                          {active ? (
                            <Icon name="speaker" size={15} />
                          ) : (
                            String(index + 1).padStart(2, "0")
                          )}
                        </span>
                        <span
                          className="mini-cover"
                          style={{
                            backgroundPosition: `${index * 45}% center`,
                          }}
                          aria-hidden="true"
                        />
                        <span className="track-name">
                          <button
                            onClick={() => void player.playTrack(item, queue)}
                            aria-label={`Phát ${item.title}`}
                          >
                            <b>{item.title}</b>
                            <small>{item.artist}</small>
                          </button>
                        </span>
                        <span className="genre">
                          {item.genre || "Ambient jazz"}
                        </span>
                        <span className="track-time">
                          {formatTime(item.duration_seconds)}
                        </span>
                        <button
                          aria-label={`Thêm ${item.title} vào hàng đợi`}
                          onClick={() => {
                            const added = player.enqueue(item);
                            toast(
                              added
                                ? "Đã thêm bài hát vào hàng đợi."
                                : "Bài hát đã có trong hàng đợi.",
                            );
                          }}
                        >
                          <Icon name={active ? "dots" : "plus"} size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
                {!visible.length && (
                  <div className="queue-message" role="status">
                    {authLoading || loading ? (
                      "Đang tải thư viện…"
                    ) : !user ? (
                      <>
                        <Link href="/login">Đăng nhập</Link> để tải thư viện và
                        phát nhạc.
                      </>
                    ) : catalogueError ? (
                      <>
                        {catalogueError} <button onClick={load}>Thử lại</button>
                      </>
                    ) : query ? (
                      "Không có bài hát phù hợp."
                    ) : (
                      "Chưa có bài hát được phê duyệt trong thư viện."
                    )}
                  </div>
                )}
              </section>
              <aside
                className="tracking-card card"
                aria-label="Theo dõi lượt nghe"
              >
                <div className="tracking-top">
                  <div className="tracking-icon">
                    <Icon name={tracked ? "verified" : "analytics"} size={21} />
                  </div>
                  <span className={tracked ? "complete" : ""}>
                    {player.tracking === "pending"
                      ? "ĐANG GỬI DỮ LIỆU"
                      : player.tracking === "retry"
                        ? "GỬI LẠI SAU"
                        : tracked
                          ? "ĐÃ GHI NHẬN"
                          : "TRACKING ACTIVE"}
                  </span>
                </div>
                <h3>
                  {tracked ? "Lượt nghe hợp lệ" : "Đang xác minh lượt nghe"}
                </h3>
                <p role="status">
                  {tracked
                    ? "Dữ liệu đã được gửi đến hệ thống thống kê."
                    : player.tracking === "retry"
                      ? "Chưa thể đồng bộ. Lượt nghe được giữ trong phiên hiện tại."
                      : "Lượt nghe sẽ được ghi nhận sau 30 giây phát thực tế."}
                </p>
                <div
                  className="tracking-progress"
                  role="progressbar"
                  aria-label="Tiến độ lượt nghe"
                  aria-valuemin={0}
                  aria-valuemax={30}
                  aria-valuenow={Math.min(listened, 30)}
                >
                  <i
                    style={{
                      width: `${Math.min((listened / 30) * 100, 100)}%`,
                    }}
                  />
                </div>
                <div className="tracking-stats">
                  <span>
                    <b>{Math.min(listened, 30)}s</b>
                    <small>ĐÃ NGHE</small>
                  </span>
                  <span>
                    <b>30s</b>
                    <small>NGƯỠNG</small>
                  </span>
                  <span>
                    <b>{tracked ? "01" : "—"}</b>
                    <small>LƯỢT NGHE</small>
                  </span>
                </div>
              </aside>
            </div>
          </div>
          <footer>
            <span>© {new Date().getFullYear()} âm for business</span>
            <span>Âm nhạc được cấp phép · Stream bảo mật</span>
            <span>Web Player</span>
          </footer>
        </main>
        {notice && (
          <div className="toast" role="status">
            <Icon name="lock" size={16} />
            {notice}
          </div>
        )}
      </div>
    </div>
  );
}
