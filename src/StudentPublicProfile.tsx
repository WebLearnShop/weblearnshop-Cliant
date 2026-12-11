import { useEffect, useMemo, useState } from "react";
import { api, User } from "./api";
import { MemberDetail, TeamProfileView } from "./TeamProfile";

type PublicProfileData = User & {
  stats?: {
    enrolledCount?: number;
    completedLessons?: number;
    totalXp?: number;
  };
};

function resolveTeamDept(rawDept?: string, rawPosition?: string): string {
  const low = `${rawDept || ""} ${rawPosition || ""}`.toLowerCase();
  if (low.includes("design") || low.includes("ui") || low.includes("ux")) return "Design Team";
  if (low.includes("market") || low.includes("seo")) return "Marketing Team";
  if (low.includes("test") || low.includes("qa")) return "Testing & Support Team";
  if (low.includes("manage")) return "Management Team";
  return "Development Team";
}

export default function StudentPublicProfile({
  slug,
  projectParam,
}: {
  slug: string;
  projectParam?: string;
}) {
  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    let active = true;
    let injectedMeta: HTMLMetaElement | null = null;
    let prevRobots: string | null = null;
    setLoading(true);
    setErrorMsg("");
    setIsPending(false);
    setIsHidden(false);

    api<any>(`/public-profile/${encodeURIComponent(slug)}`)
      .then((raw) => {
        if (!active) return;
        const res: PublicProfileData =
          raw && typeof raw === "object" && raw.user && typeof raw.user === "object"
            ? { ...raw.user, stats: raw.stats ?? raw.user.stats }
            : raw;
        setProfile(res);
        const displayName = String(res?.name || res?.username || slug || "Portfolio").trim();
        const roleLabel =
          res?.position ||
          res?.experiences?.[0]?.role ||
          res?.department ||
          "Portfolio";
        document.title = `${displayName} – ${roleLabel} | Web Learn Shop`;
        if (res.studentSettings?.hideFromPublicDirectory) {
          let existing = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
          if (existing) {
            prevRobots = existing.getAttribute("content");
            existing.setAttribute("content", "noindex,nofollow");
          } else {
            injectedMeta = document.createElement("meta");
            injectedMeta.name = "robots";
            injectedMeta.content = "noindex,nofollow";
            document.head.appendChild(injectedMeta);
          }
        }
      })
      .catch((e2) => {
        if (!active) return;
        const msg = e2 instanceof Error ? e2.message : "Profile not found.";
        setErrorMsg(msg);
        const low = msg.toLowerCase();
        if (low.includes("waiting for admin approval") || low.includes("pending")) {
          setIsPending(true);
        } else if (low.includes("hidden their public profile")) {
          setIsHidden(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      document.title = prevTitle;
      if (injectedMeta && injectedMeta.parentNode) {
        injectedMeta.parentNode.removeChild(injectedMeta);
      } else if (prevRobots !== null) {
        const existing = document.querySelector('meta[name="robots"]');
        if (existing) existing.setAttribute("content", prevRobots);
      }
    };
  }, [slug]);

  const member = useMemo<MemberDetail | null>(() => {
    if (!profile) return null;

    const rawExperiences = Array.isArray(profile.experiences)
      ? profile.experiences
      : [];
    const rawProjects = Array.isArray(profile.projects) ? profile.projects : [];
    const rawEducation = Array.isArray(profile.education)
      ? profile.education
      : [];
    const rawCerts = Array.isArray(profile.certificates)
      ? profile.certificates
      : [];
    const rawSkills = Array.isArray(profile.skills) ? profile.skills : [];
    const pageObj = profile.page && typeof profile.page === "object" ? profile.page : {};
    const stSettings = profile.studentSettings || {};

    const basePosition =
      profile.position ||
      rawExperiences[0]?.role ||
      (profile.department ? `${profile.department} Developer` : "Full Stack Developer");
    const position =
      stSettings.openToWork && !basePosition.toLowerCase().includes("open to work")
        ? `${basePosition} · Open to Work`
        : basePosition;

    const mappedProjects = rawProjects
      .filter((p) => p.title || p.summary)
      .map((p) => ({
        title: p.title || "Featured Project",
        headline: p.headline || p.tech || "",
        text: p.summary || "",
        details: p.summary || "",
        features: Array.isArray(p.features) ? p.features : [],
        image: p.image || "",
        role: p.role || "",
        timeline: p.timeline || "",
        tech: String(p.tech || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        link: p.liveUrl || "",
        repo: p.repoUrl || "",
      }));

    const mappedCerts = rawCerts
      .filter((c) => c.title)
      .map((c) => ({
        title: c.title,
        issuer: c.issuer || "Verified Credential",
        year: c.year || "Verified",
        link: c.credentialUrl || "",
        image: c.image || "",
      }));

    const mappedEducation = rawEducation
      .filter((ed) => ed.degree || ed.institution)
      .map((ed) => ({
        degree: ed.degree || "Academic Degree",
        institution: ed.institution || "Institution",
        year: ed.period || "",
        details: ed.grade ? `Result / Focus: ${ed.grade}` : "",
      }));

    const mappedExperiences = rawExperiences
      .filter((ex) => ex.role || ex.company)
      .map((ex) => ({
        role: ex.role || basePosition,
        company: ex.company || "",
        location: ex.location || String(pageObj.location || "Bangladesh"),
        period: ex.period || "Present",
        summary: ex.summary || "",
      }));

    const showCourseStats = stSettings.showCourseStatsOnProfile !== false;
    const xp = profile.stats?.totalXp ?? 0;
    const expYearLabel =
      profile.experience ||
      (rawExperiences.length > 0
        ? `${rawExperiences.length}+ Role${rawExperiences.length > 1 ? "s" : ""}`
        : showCourseStats
          ? `${profile.stats?.enrolledCount ?? 0} Courses`
          : "Portfolio");

    const customLevels = Array.isArray(pageObj.levels) ? pageObj.levels : [];
    const customServices = Array.isArray(pageObj.services) ? pageObj.services : [];

    const customStats = Array.isArray(pageObj.stats)
      ? pageObj.stats.filter((st: any) => st?.n || st?.l)
      : [];
    const defaultStats = [
      { n: `${mappedProjects.length}+`, l: "PROJECTS COMPLETED" },
      { n: `${Math.max(rawSkills.length, customLevels.length)}+`, l: "SKILLS MASTERED" },
      { n: String(mappedCerts.length), l: "CERTIFICATIONS" },
      ...(profile.experience || showCourseStats
        ? [
            {
              n: profile.experience
                ? profile.experience.replace(/\s*years?/i, "").trim()
                : `${xp}`,
              l: profile.experience ? "YEARS EXPERIENCE" : "XP EARNED",
            },
          ]
        : []),
    ];
    const showEmail =
      pageObj.showEmail !== undefined ? Boolean(pageObj.showEmail) : Boolean(profile.email);
    const showPhone =
      pageObj.showPhone !== undefined
        ? Boolean(pageObj.showPhone)
        : Boolean(profile.phone || profile.whatsapp);

    const safeName = String(profile.name || profile.username || slug || "Student").trim();

    return {
      id: profile.profileSlug || profile.username || profile.id || slug,
      name: safeName,
      firstName: profile.firstName || "",
      lastName: profile.lastName || "",
      photo: profile.photo || "",
      position,
      department: resolveTeamDept(profile.department, basePosition),
      skills: rawSkills,
      experience: expYearLabel,
      portfolio: profile.portfolio || profile.social?.github || "",
      social: profile.social ?? {},
      bio:
        profile.bio ||
        `${safeName} is building modern web products and advancing as a ${position}.`,
      joined: profile.joined || "",
      email: showEmail ? (profile.email || "") : "",
      phone: showPhone ? (profile.phone || "") : "",
      whatsapp: showPhone ? (profile.whatsapp || "") : "",
      experiences: mappedExperiences,
      page: {
        tagline:
          String(pageObj.tagline || "") ||
          profile.bio ||
          `${safeName} — ${position}. Crafting modern, responsive, and scalable digital experiences.`,
        bigBio:
          String(pageObj.bigBio || "") ||
          profile.bio ||
          `${safeName} is passionate about crafting high-performing digital interfaces, clean architectures, and user-first web solutions.`,
        location: String(pageObj.location || "") || rawExperiences[0]?.location || "Bangladesh",
        cv: String(pageObj.cv || "") || profile.cvUrl || "",
        whoPhoto: String(pageObj.whoPhoto || "") || profile.photo || "",
        showEmail,
        showPhone,
        stats: customStats.length > 0 ? customStats.slice(0, 4) : defaultStats,
        projects: mappedProjects,
        certs: mappedCerts,
        education: mappedEducation,
        levels: customLevels,
        services: customServices,
      },
    };
  }, [profile]);

  if (loading) {
    return (
      <div
        className="tp-page"
        style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}
      >
        <div className="tp-card" style={{ padding: "24px 36px" }}>
          Loading portfolio…
        </div>
      </div>
    );
  }

  if (errorMsg || !member) {
    return (
      <div
        className="tp-page"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
        }}
      >
        <div
          className="tp-card"
          style={{
            padding: 36,
            textAlign: "center",
            display: "grid",
            gap: 14,
            maxWidth: 460,
          }}
        >
          <div style={{ fontSize: "2rem" }}>{isPending ? "⏳" : isHidden ? "🙈" : "🔒"}</div>
          <h2 style={{ margin: 0 }}>
            {isPending
              ? "Pending Admin Approval"
              : isHidden
                ? "Public Profile Hidden"
                : "Public Profile Not Available"}
          </h2>
          <p style={{ margin: 0, color: "#94a3b8", lineHeight: 1.6 }}>
            {errorMsg || `No active public portfolio matches "${slug}".`}
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 6 }}>
            <a href="/#/student/portfolio" className="tp-btn-outline">
              Go to Portfolio Builder
            </a>
            <a href="/" className="tp-btn-subtle">
              Agency Website
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TeamProfileView
      member={member}
      projectParam={projectParam}
      projectRouteBase={`#/profile/${encodeURIComponent(profile?.profileSlug || slug)}`}
    />
  );
}
