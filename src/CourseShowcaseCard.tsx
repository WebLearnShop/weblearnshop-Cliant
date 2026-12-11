import type { ReactNode } from "react";
import { safeImg } from "./api";
import { money } from "./pages";

export type CourseCardTone = "emerald" | "ocean" | "violet" | "amber" | "rose" | "teal";

export const COURSE_CARD_TONES: CourseCardTone[] = [
  "emerald",
  "ocean",
  "violet",
  "amber",
  "rose",
  "teal",
];

export function formatCourseDateLabel(raw?: string): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const mo = months[Math.max(0, Math.min(11, Number(m[2]) - 1))];
    return `${Number(m[3])} ${mo} ${m[1]}`;
  }
  return s;
}

export function isAdmissionClosed(raw?: string): boolean {
  const s = String(raw ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return today > s;
}

export interface CourseShowcaseCardProps {
  title: string;
  description: string;
  track: string;
  level: string;
  duration: string;
  price: number;
  bannerSrc: string;
  isBatch?: boolean;
  batchName?: string;
  folderName?: string;
  batchSchedule?: string;
  courseStartDate?: string;
  enrollmentLastDate?: string;
  seatsInfo?: string;
  batchStatus?: string;
  colorTone?: CourseCardTone;
  lockBadge: {
    label: string;
    tone: "open" | "pend" | "batch" | "lock" | "closed";
  };
  previewBar?: {
    viewLabel: string;
  };
  footerAction?: ReactNode;
}

export function CourseShowcaseCard({
  title,
  description,
  track,
  level,
  duration,
  price,
  bannerSrc,
  isBatch = false,
  batchName,
  folderName,
  batchSchedule,
  courseStartDate,
  enrollmentLastDate,
  seatsInfo,
  colorTone = "emerald",
  lockBadge,
  previewBar,
  footerAction,
}: CourseShowcaseCardProps) {
  const safeSrc = safeImg(bannerSrc) || bannerSrc;
  const startLabel = formatCourseDateLabel(courseStartDate);
  const lastLabel = formatCourseDateLabel(enrollmentLastDate);
  const admissionEnded = isAdmissionClosed(enrollmentLastDate);

  return (
    <article className={`crs-uni-card ${isBatch ? "is-batch" : "is-recorded"} tone-${colorTone}`}>
      {previewBar && (
        <div className="crs-uni-preview-bar">
          <span className="crs-uni-preview-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Course Preview
          </span>
          <span className={`crs-uni-view-tag ${isBatch ? "is-batch" : ""}`}>
            {previewBar.viewLabel}
          </span>
        </div>
      )}

      <div className="crs-uni-media">
        <img
          src={safeSrc}
          alt={title || "Course banner"}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        <div className="crs-uni-scrim" aria-hidden="true" />
        <div className={`crs-uni-lock is-${lockBadge.tone}`}>
          {lockBadge.label}
        </div>
        <div className="crs-uni-price">
          {price === 0 ? "Free Course" : money(price)}
        </div>
      </div>

      <div className="crs-uni-body">
        {(() => {
          const metaItems: Array<{ key: string; label: string; icon: "track" | "level" | "duration" }> = [];
          if (track.trim()) metaItems.push({ key: "track", label: track.trim(), icon: "track" });
          if (level.trim()) metaItems.push({ key: "level", label: level.trim(), icon: "level" });
          if (duration.trim()) metaItems.push({ key: "duration", label: duration.trim(), icon: "duration" });
          const hasBatchChip = isBatch && Boolean(batchName?.trim());
          const hasFolderChip = Boolean(folderName?.trim());
          if (!hasBatchChip && !hasFolderChip && metaItems.length === 0 && !(isBatch && seatsInfo)) return null;
          return (
            <div className="crs-uni-top-row">
              <div className="crs-uni-meta">
                {hasFolderChip && (
                  <>
                    <span className="crs-uni-meta-item is-folder">
                      📁 {folderName?.trim()}
                    </span>
                    {(hasBatchChip || metaItems.length > 0) && <span className="crs-uni-sep" aria-hidden="true">›</span>}
                  </>
                )}
                {hasBatchChip && (
                  <>
                    <span className="crs-uni-meta-item is-batch">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />
                      </svg>
                      {batchName?.trim()}
                    </span>
                    {metaItems.length > 0 && <span className="crs-uni-sep" aria-hidden="true">›</span>}
                  </>
                )}
                {metaItems.map((item, idx) => (
                  <span key={item.key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {idx > 0 && <span className="crs-uni-sep" aria-hidden="true">{isBatch ? "›" : "|"}</span>}
                    <span className="crs-uni-meta-item">
                      {!isBatch && item.icon === "track" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                          <path d="M6 12v5c3 3 9 3 12 0v-5" />
                        </svg>
                      )}
                      {!isBatch && item.icon === "level" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M18 20V10M12 20V4M6 20v-6" />
                        </svg>
                      )}
                      {!isBatch && item.icon === "duration" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <polyline points="12 7 12 12 15 14" />
                        </svg>
                      )}
                      {item.label}
                    </span>
                  </span>
                ))}
              </div>

              {isBatch && seatsInfo && (
                <span className="crs-uni-seats-chip">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 20V10M12 20V4M6 20v-6" />
                  </svg>
                  {seatsInfo}
                </span>
              )}
            </div>
          );
        })()}

        <div className="crs-uni-head">
          <h3>{title.trim() || (previewBar ? "Course Title (Optional)" : "Untitled Course")}</h3>
          {(description.trim() || previewBar) && (
            <p>{description.trim() || "Students will see your course summary here if provided."}</p>
          )}
        </div>

        {isBatch && batchSchedule?.trim() && (
          <div className="crs-uni-schedule-line">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>
              {batchName?.trim() && <strong>{batchName.trim()} · </strong>}
              {batchSchedule.trim()}
            </span>
          </div>
        )}

        {(startLabel || lastLabel) && (
          <div className="crs-uni-dates-row">
            {startLabel && (
              <div className="crs-uni-date-chip is-start">
                <span className="crs-uni-date-lbl">Course Start Date</span>
                <strong>📅 {startLabel}</strong>
              </div>
            )}
            {lastLabel && (
              <div className={`crs-uni-date-chip is-last ${admissionEnded ? "is-closed" : ""}`}>
                <span className="crs-uni-date-lbl">
                  {admissionEnded ? "Admission Closed" : "Admission Last Date"}
                </span>
                <strong>⏳ {lastLabel}{admissionEnded ? " (Ended)" : ""}</strong>
              </div>
            )}
          </div>
        )}

        {footerAction && <div className="crs-uni-foot">{footerAction}</div>}
      </div>
    </article>
  );
}
