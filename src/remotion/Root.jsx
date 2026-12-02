import React from "react";
import { Composition } from "remotion";
import { PsychologyReel } from "./PsychologyReel";

export const RemotionRoot = () => {
  return (
    <Composition
      id="PsychologyReel"
      component={PsychologyReel}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        videoUrl: "",
        audioUrl: "",
        title: "3 señales de ansiedad silenciosa",
        brandName: "Consultorio de Psicología",
        accentColor: "#6366F1",
        durationInSeconds: 15,
        subtitles: [],
        overlays: [],
      }}
      calculateMetadata={({ props }) => {
        const seconds = Number(props.durationInSeconds) || 15;
        return {
          durationInFrames: Math.max(30, Math.round(seconds * 30)),
          fps: 30,
          width: 1080,
          height: 1920,
        };
      }}
    />
  );
};
