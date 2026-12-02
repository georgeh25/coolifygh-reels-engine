import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const FONT_FAMILY = "'Inter', 'DejaVu Sans', system-ui, sans-serif";

const HookCard = ({ title, brandName, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 180 },
  });
  const opacity = interpolate(frame, [0, 8, 75, 90], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (!title) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "center",
        paddingTop: 220,
        paddingLeft: 70,
        paddingRight: 70,
        opacity,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          background: "rgba(15, 23, 42, 0.88)",
          border: `3px solid ${accentColor}`,
          borderRadius: 28,
          padding: "32px 42px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
          textAlign: "center",
          maxWidth: 920,
        }}
      >
        {brandName ? (
          <div
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: accentColor,
              marginBottom: 14,
            }}
          >
            {brandName}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 54,
            fontWeight: 800,
            lineHeight: 1.18,
            color: "#FFFFFF",
          }}
        >
          {title}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BrollImageOverlay = ({ url, durationFrames }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, durationFrames], [1.0, 1.14], {
    extrapolateRight: "clamp",
  });
  const opacity = interpolate(
    frame,
    [0, 6, Math.max(7, durationFrames - 6), durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden", backgroundColor: "#000" }}>
      <Img
        src={url}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale})`,
        }}
      />
    </AbsoluteFill>
  );
};

const BrollVideoOverlay = ({ url, durationFrames }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 6, Math.max(7, durationFrames - 6), durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill style={{ opacity, backgroundColor: "#000" }}>
      <OffthreadVideo
        src={url}
        muted
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    </AbsoluteFill>
  );
};

const TipListOverlay = ({ heading, items = [], accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardIn = spring({ frame, fps, config: { damping: 16, stiffness: 160 } });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 64,
        backgroundColor: "rgba(15, 23, 42, 0.55)",
      }}
    >
      <div
        style={{
          transform: `scale(${cardIn})`,
          width: "100%",
          background: "rgba(15, 23, 42, 0.94)",
          borderRadius: 32,
          border: `3px solid ${accentColor}`,
          padding: "44px 42px",
          boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
        }}
      >
        {heading ? (
          <div
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 44,
              fontWeight: 800,
              color: "#FFFFFF",
              marginBottom: 28,
            }}
          >
            {heading}
          </div>
        ) : null}
        {items.map((item, idx) => {
          const itemProgress = spring({
            frame: Math.max(0, frame - idx * 12),
            fps,
            config: { damping: 16, stiffness: 180 },
          });
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                marginBottom: 22,
                opacity: itemProgress,
                transform: `translateX(${(1 - itemProgress) * 40}px)`,
              }}
            >
              <div
                style={{
                  minWidth: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: accentColor,
                  color: "#FFFFFF",
                  fontFamily: FONT_FAMILY,
                  fontSize: 32,
                  fontWeight: 800,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                {idx + 1}
              </div>
              <div
                style={{
                  fontFamily: FONT_FAMILY,
                  fontSize: 36,
                  fontWeight: 600,
                  color: "#F8FAFC",
                  lineHeight: 1.25,
                }}
              >
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const ComparisonOverlay = ({ leftTitle, leftText, rightTitle, rightText, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slide = spring({ frame, fps, config: { damping: 15, stiffness: 150 } });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 56,
        backgroundColor: "rgba(15, 23, 42, 0.6)",
      }}
    >
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 28,
          transform: `scale(${slide})`,
        }}
      >
        <div
          style={{
            background: "rgba(127, 29, 29, 0.92)",
            border: "3px solid #EF4444",
            borderRadius: 28,
            padding: 36,
          }}
        >
          <div style={{ fontFamily: FONT_FAMILY, fontSize: 30, fontWeight: 800, color: "#FCA5A5", marginBottom: 10 }}>
            {leftTitle || "Lo que crees"}
          </div>
          <div style={{ fontFamily: FONT_FAMILY, fontSize: 40, fontWeight: 700, color: "#FFFFFF" }}>
            {leftText}
          </div>
        </div>

        <div
          style={{
            background: "rgba(6, 78, 59, 0.92)",
            border: `3px solid ${accentColor || "#10B981"}`,
            borderRadius: 28,
            padding: 36,
          }}
        >
          <div style={{ fontFamily: FONT_FAMILY, fontSize: 30, fontWeight: 800, color: "#6EE7B7", marginBottom: 10 }}>
            {rightTitle || "Lo que realmente pasa"}
          </div>
          <div style={{ fontFamily: FONT_FAMILY, fontSize: 40, fontWeight: 700, color: "#FFFFFF" }}>
            {rightText}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const CalloutOverlay = ({ label, text, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 200 } });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "center",
        paddingTop: 260,
        paddingLeft: 64,
        paddingRight: 64,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          transform: `scale(${pop})`,
          background: "rgba(255, 255, 255, 0.96)",
          borderLeft: `12px solid ${accentColor}`,
          borderRadius: 24,
          padding: "28px 36px",
          width: "100%",
          boxShadow: "0 18px 48px rgba(0,0,0,0.4)",
        }}
      >
        {label ? (
          <div
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 26,
              fontWeight: 800,
              color: accentColor,
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            {label}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 40,
            fontWeight: 800,
            color: "#0F172A",
            lineHeight: 1.2,
          }}
        >
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SubtitleBar = ({ subtitles = [], accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const active = subtitles.find(
    (s) => currentSec >= Number(s.startSec) && currentSec <= Number(s.endSec)
  );
  if (!active) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 260,
        paddingLeft: 60,
        paddingRight: 60,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "rgba(15, 23, 42, 0.86)",
          borderRadius: 22,
          padding: "18px 32px",
          border: active.highlight ? `3px solid ${accentColor}` : "2px solid rgba(255,255,255,0.18)",
          textAlign: "center",
          maxWidth: 960,
        }}
      >
        <span
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 52,
            fontWeight: 900,
            color: active.highlight ? "#FDE047" : "#FFFFFF",
            lineHeight: 1.2,
            textShadow: "0 4px 14px rgba(0,0,0,0.7)",
          }}
        >
          {active.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const PsychologyReel = ({
  videoUrl,
  audioUrl,
  title,
  brandName,
  accentColor = "#6366F1",
  subtitles = [],
  overlays = [],
}) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(160deg, #0F172A 0%, #1E293B 50%, #312E81 100%)",
      }}
    >
      {/* Base A-roll video */}
      {videoUrl ? (
        <OffthreadVideo
          src={videoUrl}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : null}

      {/* Optional separate audio track */}
      {audioUrl ? <Audio src={audioUrl} /> : null}

      {/* Initial animated Hook card (first 3 seconds) */}
      {title ? (
        <Sequence from={0} durationInFrames={90}>
          <HookCard title={title} brandName={brandName} accentColor={accentColor} />
        </Sequence>
      ) : null}

      {/* Dynamic B-roll & Motion Graphics Overlays */}
      {overlays.map((ov, idx) => {
        const from = Math.max(0, Math.round((Number(ov.startSec) || 0) * fps));
        const durationFrames = Math.max(
          15,
          Math.round(((Number(ov.endSec) || (Number(ov.startSec) || 0) + 3) - (Number(ov.startSec) || 0)) * fps)
        );

        return (
          <Sequence key={idx} from={from} durationInFrames={durationFrames}>
            {ov.type === "broll_image" && ov.url ? (
              <BrollImageOverlay url={ov.url} durationFrames={durationFrames} />
            ) : null}
            {ov.type === "broll_video" && ov.url ? (
              <BrollVideoOverlay url={ov.url} durationFrames={durationFrames} />
            ) : null}
            {ov.type === "tip_list" ? (
              <TipListOverlay
                heading={ov.heading}
                items={ov.items}
                accentColor={accentColor}
              />
            ) : null}
            {ov.type === "comparison" ? (
              <ComparisonOverlay
                leftTitle={ov.leftTitle}
                leftText={ov.leftText}
                rightTitle={ov.rightTitle}
                rightText={ov.rightText}
                accentColor={accentColor}
              />
            ) : null}
            {ov.type === "callout" ? (
              <CalloutOverlay
                label={ov.label}
                text={ov.text}
                accentColor={accentColor}
              />
            ) : null}
          </Sequence>
        );
      })}

      {/* Dynamic Subtitles */}
      <SubtitleBar subtitles={subtitles} accentColor={accentColor} />
    </AbsoluteFill>
  );
};
