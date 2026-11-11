"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/ui";
import { IconChart } from "@/components/icons";

/**
 * Biểu đồ đường SVG thuần, hai trục Y độc lập.
 * `plays` và `seconds` lệch vài trăm lần — chung trục sẽ làm một đường bẹp sát đáy.
 * Dùng đường + nhãn trực tiếp thay vì chỉ màu để phân biệt được chuỗi
 * (không phụ thuộc màu sắc — yêu cầu accessibility của skill).
 */
function LineChart({ data, series, height = 240 }) {
  const width = 720;
  const pad = { top: 16, right: 44, bottom: 28, left: 44 };

  const maxOf = (key) =>
    Math.max(1, ...data.map((d) => Number(d[key]) || 0));
  const maxes = series.map((s) => maxOf(s.key));

  const n = data.length;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const x = (i) => pad.left + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v, max) => pad.top + innerH - (v / max) * innerH;

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  if (!n) {
    return (
      <p className="py-12 text-center text-sm text-[var(--fg-muted)]">
        Chưa có dữ liệu sử dụng trong 30 ngày gần nhất.
      </p>
    );
  }

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label={`Biểu đồ ${series.map((s) => s.label).join(" và ")} theo ngày`}
      >
        {/* Lưới ngang — dùng thang của series đầu tiên */}
        {ticks.map((f) => (
          <line
            key={f}
            x1={pad.left}
            x2={width - pad.right}
            y1={y(maxes[0] * f, maxes[0])}
            y2={y(maxes[0] * f, maxes[0])}
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ))}

        {/* Nhãn trục Y trái (series 1) */}
        {ticks.map((f) => (
          <text
            key={`l-${f}`}
            x={pad.left - 8}
            y={y(maxes[0] * f, maxes[0]) + 4}
            textAnchor="end"
            className="fill-[var(--fg-subtle)] text-[10px] tabular"
          >
            {Math.round(maxes[0] * f)}
          </text>
        ))}

        {/* Nhãn trục Y phải (series 2) */}
        {ticks.map((f) => (
          <text
            key={`r-${f}`}
            x={width - pad.right + 8}
            y={y(maxes[1] * f, maxes[1]) + 4}
            textAnchor="start"
            className="fill-[var(--fg-subtle)] text-[10px] tabular"
          >
            {Math.round(maxes[1] * f)}
          </text>
        ))}

        {/* Đường dữ liệu — mỗi series một thang riêng */}
        {series.map((s, si) => {
          const color = `var(--chart-${si + 1})`;
          const max = maxes[si];
          const points = data
            .map((d, i) => `${x(i)},${y(Number(d[s.key]) || 0, max)}`)
            .join(" ");
          return (
            <g key={s.key}>
              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={s.dashed ? "6 4" : undefined}
              />
              {data.map((d, i) => (
                <circle key={i} cx={x(i)} cy={y(Number(d[s.key]) || 0, max)} r="3" fill={color}>
                  <title>{`${d.day} — ${s.label}: ${d[s.key]}`}</title>
                </circle>
              ))}
            </g>
          );
        })}

        {/* Nhãn X: chỉ hiện mốc đầu/cuối và giữa */}
        {[0, Math.floor((n - 1) / 2), n - 1]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((i) => (
            <text
              key={i}
              x={x(i)}
              y={height - 8}
              textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
              className="fill-[var(--fg-subtle)] text-[10px] tabular"
            >
              {data[i].day}
            </text>
          ))}
      </svg>

      {/* Chú giải — kèm kiểu nét để không phụ thuộc màu */}
      <ul className="mt-3 flex flex-wrap gap-5">
        {series.map((s, si) => (
          <li key={s.key} className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <svg width="22" height="6" aria-hidden="true">
              <line
                x1="0"
                x2="22"
                y1="3"
                y2="3"
                stroke={`var(--chart-${si + 1})`}
                strokeWidth="2.5"
                strokeDasharray={s.dashed ? "6 4" : undefined}
              />
            </svg>
            {s.label}
            <span className="text-[var(--fg-subtle)]">
              (trục {si === 0 ? "trái" : "phải"})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Thanh ngang so sánh — dùng cho top tracks. */
function BarList({ items, valueKey, labelKey }) {
  const max = Math.max(1, ...items.map((i) => Number(i[valueKey]) || 0));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">{item[labelKey]}</span>
            <span className="tabular shrink-0 text-[var(--fg-muted)]">{item[valueKey]}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]">
            <div
              className="h-full rounded-full bg-[var(--chart-1)]"
              style={{ width: `${((Number(item[valueKey]) || 0) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AdminReportsPage() {
  const [usage, setUsage] = useState([]);
  const [topTracks, setTopTracks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [u, t] = await Promise.allSettled([
        api.get("/api/reports/usage"),
        api.get("/api/reports/top-tracks"),
      ]);
      if (cancelled) return;
      if (u.status === "fulfilled") setUsage(u.value);
      if (t.status === "fulfilled") setTopTracks(t.value);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const series = useMemo(
    () => [
      { key: "plays", label: "Số lượt phát" },
      { key: "seconds", label: "Tổng giây phát", dashed: true },
    ],
    [],
  );

  const totalPlays = usage.reduce((sum, d) => sum + (d.plays || 0), 0);
  const totalSeconds = usage.reduce((sum, d) => sum + Number(d.seconds || 0), 0);

  return (
    <>
      <PageHeader
        title="Báo cáo"
        subtitle="Số liệu sử dụng nhạc trong 30 ngày gần nhất trên toàn hệ thống."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Tổng lượt phát", loading ? "—" : totalPlays.toLocaleString("vi-VN")],
          ["Tổng thời gian phát", loading ? "—" : `${(totalSeconds / 3600).toFixed(1)} giờ`],
          ["Số ngày có dữ liệu", loading ? "—" : usage.length],
        ].map(([label, value]) => (
          <Card panel key={label} className="p-5">
            <p className="text-sm text-[var(--fg-muted)]">{label}</p>
            <p className="kpi-value mt-1">{value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card panel className="p-5">
          <h2 className="text-base font-bold">Xu hướng sử dụng</h2>
          <p className="mt-0.5 mb-4 text-sm text-[var(--fg-muted)]">
            Lượt phát và tổng thời gian phát theo ngày
          </p>
          {loading ? (
            <div className="skeleton h-56 w-full" />
          ) : (
            <LineChart data={usage} series={series} />
          )}
        </Card>

        <Card panel className="p-5">
          <h2 className="text-base font-bold">Bản ghi được phát nhiều nhất</h2>
          <p className="mt-0.5 mb-4 text-sm text-[var(--fg-muted)]">Top 10 theo lượt phát</p>
          {loading ? (
            <div className="skeleton h-56 w-full" />
          ) : topTracks.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--fg-muted)]">Chưa có dữ liệu.</p>
          ) : (
            <BarList items={topTracks} valueKey="plays" labelKey="title" />
          )}
        </Card>
      </div>
    </>
  );
}
