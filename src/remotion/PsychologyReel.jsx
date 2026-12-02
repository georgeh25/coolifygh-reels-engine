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
import { loadFont } from "@remotion/google-fonts/Inter";

// Inter se descarga de Google Fonts y el render espera a que esté cargada.
// Solo los pesos que se usan, y los subconjuntos latinos (incluyen tildes y ñ).
const { fontFamily: INTER } = loadFont("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin", "latin-ext"],
});
const FONT_FAMILY = `${INTER}, 'DejaVu Sans', system-ui, sans-serif`;

// Zonas seguras para Reels/TikTok (1080x1920): la interfaz de la app tapa
// la parte superior, la inferior (texto y botones) y la columna derecha (iconos).
const SAFE = {
  top: 240,
  bottom: 440,
  left: 64,
  right: 140,
};

// Frames de la animación de salida de las cajas
const EXIT_FRAMES = 8;

// Entrada con spring y salida con fundido + desplazamiento hacia arriba.
const useEnterExit = (durationFrames, { damping = 15, stiffness = 170 } = {}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping, stiffness } });
  const exitStart = Math.max(1, durationFrames - EXIT_FRAMES);
  const exit = interpolate(frame, [exitStart, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return {
    frame,
    fps,
    opacity: Math.min(1, enter * 1.4) * (1 - exit),
    transform: `translateY(${(1 - enter) * 40 - exit * 30}px) scale(${0.92 + enter * 0.08})`,
  };
};

// Contenedor común: las cajas se colocan arriba, dentro de la zona segura,
// sin oscurecer el resto de la pantalla para que se siga viendo a la persona.
const TopZone = ({ children }) => (
  <AbsoluteFill
    style={{
      justifyContent: "flex-start",
      alignItems: "stretch",
      paddingTop: SAFE.top,
      paddingLeft: SAFE.left,
      paddingRight: SAFE.right,
      pointerEvents: "none",
    }}
  >
    {children}
  </AbsoluteFill>
);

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
        paddingTop: SAFE.top - 20,
        paddingLeft: SAFE.left,
        paddingRight: SAFE.right,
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

// Clip de B-roll (p. ej. de stock) a pantalla completa, sin sonido: la voz
// del video principal sigue sonando. `startFromSec` salta el arranque del
// clip, que en el stock suele ser estático, y un zoom lento le da movimiento.
const BrollVideoOverlay = ({ url, durationFrames, startFromSec = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = interpolate(
    frame,
    [0, 6, Math.max(7, durationFrames - 6), durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const scale = interpolate(frame, [0, durationFrames], [1.0, 1.08], {
    extrapolateRight: "clamp",
  });
  const startFrom = Math.max(0, Math.round((Number(startFromSec) || 0) * fps));

  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden", backgroundColor: "#000" }}>
      <OffthreadVideo
        src={url}
        muted
        startFrom={startFrom}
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

// Lista de puntos compacta, arriba y sin capa oscura a pantalla completa.
const TipListOverlay = ({ heading, items = [], accentColor, durationFrames }) => {
  const { frame, fps, opacity, transform } = useEnterExit(durationFrames, {
    damping: 16,
    stiffness: 160,
  });

  return (
    <TopZone>
      <div
        style={{
          opacity,
          transform,
          background: "rgba(15, 23, 42, 0.86)",
          borderRadius: 28,
          borderTop: `6px solid ${accentColor}`,
          padding: "28px 32px 14px",
          boxShadow: "0 18px 48px rgba(0,0,0,0.4)",
        }}
      >
        {heading ? (
          <div
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 36,
              fontWeight: 800,
              color: "#FFFFFF",
              marginBottom: 18,
              lineHeight: 1.15,
            }}
          >
            {heading}
          </div>
        ) : null}
        {items.slice(0, 3).map((item, idx) => {
          const itemProgress = spring({
            frame: Math.max(0, frame - 6 - idx * 8),
            fps,
            config: { damping: 16, stiffness: 180 },
          });
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                marginBottom: 16,
                opacity: itemProgress,
                transform: `translateX(${(1 - itemProgress) * 30}px)`,
              }}
            >
              <div
                style={{
                  minWidth: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: accentColor,
                  color: "#FFFFFF",
                  fontFamily: FONT_FAMILY,
                  fontSize: 26,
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
                  fontSize: 32,
                  fontWeight: 700,
                  color: "#F8FAFC",
                  lineHeight: 1.2,
                }}
              >
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </TopZone>
  );
};

// Comparación compacta en dos columnas, arriba y sin oscurecer la pantalla.
const ComparisonOverlay = ({
  leftTitle,
  leftText,
  rightTitle,
  rightText,
  accentColor,
  durationFrames,
}) => {
  const { frame, fps, opacity, transform } = useEnterExit(durationFrames, {
    damping: 15,
    stiffness: 150,
  });
  // La columna derecha entra un poco después para marcar el contraste
  const rightIn = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 160 },
  });

  const column = (title, text, color, background, extraStyle = {}) => (
    <div
      style={{
        flex: 1,
        background,
        borderRadius: 24,
        borderTop: `6px solid ${color}`,
        padding: "22px 24px",
        boxShadow: "0 16px 40px rgba(0,0,0,0.4)",
        ...extraStyle,
      }}
    >
      <div
        style={{
          fontFamily: FONT_FAMILY,
          fontSize: 24,
          fontWeight: 800,
          color,
          textTransform: "uppercase",
          letterSpacing: 1,
          marginBottom: 8,
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: FONT_FAMILY,
          fontSize: 32,
          fontWeight: 800,
          color: "#FFFFFF",
          lineHeight: 1.18,
        }}
      >
        {text}
      </div>
    </div>
  );

  return (
    <TopZone>
      <div style={{ opacity, transform, display: "flex", gap: 18 }}>
        {column(leftTitle || "Lo que crees", leftText, "#F87171", "rgba(69, 10, 10, 0.86)")}
        {column(
          rightTitle || "Lo que realmente pasa",
          rightText,
          accentColor || "#34D399",
          "rgba(15, 23, 42, 0.88)",
          {
            opacity: rightIn,
            transform: `translateX(${(1 - rightIn) * 30}px)`,
          }
        )}
      </div>
    </TopZone>
  );
};

const CalloutOverlay = ({ label, text, accentColor, durationFrames }) => {
  const { opacity, transform } = useEnterExit(durationFrames, {
    damping: 13,
    stiffness: 200,
  });

  return (
    <TopZone>
      <div
        style={{
          opacity,
          transform,
          background: "rgba(255, 255, 255, 0.96)",
          borderLeft: `12px solid ${accentColor}`,
          borderRadius: 24,
          padding: "24px 32px",
          boxShadow: "0 18px 48px rgba(0,0,0,0.4)",
        }}
      >
        {label ? (
          <div
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 24,
              fontWeight: 800,
              color: accentColor,
              textTransform: "uppercase",
              marginBottom: 6,
            }}
          >
            {label}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 38,
            fontWeight: 800,
            color: "#0F172A",
            lineHeight: 1.2,
          }}
        >
          {text}
        </div>
      </div>
    </TopZone>
  );
};

// Tiempos de cada palabra de un subtítulo. Si el subtítulo trae `words`
// ([{ text, startSec, endSec }], p. ej. de Whisper) se usan tal cual; si no,
// se reparte su duración entre las palabras según su número de letras.
const getWordTimings = (sub) => {
  const start = Number(sub.startSec);
  const end = Number(sub.endSec);

  if (Array.isArray(sub.words) && sub.words.length) {
    const words = sub.words
      .map((w) => ({
        text: String(w.text ?? w.word ?? "").trim(),
        startSec: Number(w.startSec ?? w.start),
        endSec: Number(w.endSec ?? w.end),
      }))
      .filter((w) => w.text && Number.isFinite(w.startSec) && Number.isFinite(w.endSec));
    if (words.length) return words;
  }

  const texts = String(sub.text || "").split(/\s+/).filter(Boolean);
  const weights = texts.map((t) => Math.max(2, t.length));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = start;
  return texts.map((text, i) => {
    const len = ((end - start) * weights[i]) / total;
    const w = { text, startSec: cursor, endSec: cursor + len };
    cursor += len;
    return w;
  });
};

// Subtítulos estilo TikTok: se ve el bloque entero y se resalta la palabra
// que se está diciendo.
const SubtitleBar = ({ subtitles = [], accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const active = subtitles.find(
    (s) => currentSec >= Number(s.startSec) && currentSec < Number(s.endSec)
  );
  if (!active) return null;

  const words = getWordTimings(active);
  // La palabra activa es la última que ya empezó: así no hay huecos sin
  // resaltar entre una palabra y la siguiente.
  let activeIdx = -1;
  words.forEach((w, i) => {
    if (currentSec >= w.startSec) activeIdx = i;
  });

  // Pequeño "pop" al aparecer cada bloque
  const pop = spring({
    frame: frame - Math.round(Number(active.startSec) * fps),
    fps,
    config: { damping: 14, stiffness: 220 },
  });

  const baseColor = active.highlight ? "#FDE047" : "#FFFFFF";

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: SAFE.bottom,
        paddingLeft: SAFE.left,
        paddingRight: SAFE.right,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "rgba(15, 23, 42, 0.86)",
          borderRadius: 22,
          padding: "18px 32px",
          border: active.highlight ? `3px solid ${accentColor}` : "2px solid rgba(255,255,255,0.18)",
          maxWidth: 1080 - SAFE.left - SAFE.right,
          transform: `scale(${0.9 + pop * 0.1})`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 14,
          rowGap: 4,
        }}
      >
        {words.map((w, i) => {
          const isActive = i === activeIdx;
          return (
            <span
              key={i}
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: 52,
                fontWeight: 900,
                lineHeight: 1.2,
                color: isActive ? "#FFFFFF" : baseColor,
                backgroundColor: isActive ? accentColor : "transparent",
                borderRadius: 12,
                padding: "0 8px",
                margin: "0 -8px",
                textShadow: "0 4px 14px rgba(0,0,0,0.7)",
                opacity: i <= activeIdx ? 1 : 0.6,
              }}
            >
              {w.text}
            </span>
          );
        })}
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
      {/* Base A-roll video. Si llega una pista de audio aparte, el video se
          silencia para que no suenen las dos a la vez. */}
      {videoUrl ? (
        <OffthreadVideo
          src={videoUrl}
          muted={Boolean(audioUrl)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : null}

      {/* Optional separate audio track (sustituye al audio del video) */}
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
              <BrollVideoOverlay
                url={ov.url}
                durationFrames={durationFrames}
                startFromSec={ov.startFromSec}
              />
            ) : null}
            {ov.type === "tip_list" ? (
              <TipListOverlay
                heading={ov.heading}
                items={ov.items}
                accentColor={accentColor}
                durationFrames={durationFrames}
              />
            ) : null}
            {ov.type === "comparison" ? (
              <ComparisonOverlay
                leftTitle={ov.leftTitle}
                leftText={ov.leftText}
                rightTitle={ov.rightTitle}
                rightText={ov.rightText}
                accentColor={accentColor}
                durationFrames={durationFrames}
              />
            ) : null}
            {ov.type === "callout" ? (
              <CalloutOverlay
                label={ov.label}
                text={ov.text}
                accentColor={accentColor}
                durationFrames={durationFrames}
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
