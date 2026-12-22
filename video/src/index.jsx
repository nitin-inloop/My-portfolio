import { AbsoluteFill, Audio, Composition, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BLACK, END, H, HOLD, PRE, useFont, W } from "./lib.jsx";
import { Voice } from "./scenes/Voice.jsx";
import { Hi, Hook, Name, Strips } from "./scenes/Opening.jsx";
import { Act, Perceive, Reason } from "./scenes/Plates.jsx";
import { Site } from "./scenes/Site.jsx";
import { Projects } from "./scenes/Projects.jsx";
import { Experience } from "./scenes/Experience.jsx";
import { Wins } from "./scenes/Wins.jsx";
import { Close, Iris } from "./scenes/Close.jsx";

const on = (t, a, b) => t >= a && t < b;

/* `sub` moves the clock on by part of a frame: render.py takes eight such pictures where things move fast
   and lays them over each other, which is what a shutter does. */
function Reel({ sub = 0, sound = false, loop = false }) {
  const t = (useCurrentFrame() + sub) / useVideoConfig().fps - PRE;
  const ready = useFont();
  return (
    <AbsoluteFill style={{ background: BLACK, fontFamily: "Albert", overflow: "hidden", fontKerning: "normal", WebkitFontSmoothing: "antialiased" }}>
      {ready && (
        <>
          {t < 0 && <Voice t={t} />}
          {on(t, 0, 2) && <Hook t={t} />}
          {on(t, 2, 5.95) && <Name t={t} />}
          {on(t, 1, 5.95) && <Hi t={t} />}
          {on(t, 6, 8) && <Reason t={t} />}
          {on(t, 4.9, 6) && <Strips t={t} />}
          {on(t, 7.8, 10.05) && <Perceive t={t} />}
          {on(t, 9.6, 12.6) && <Act t={t} />}
          {on(t, 16, 17.1) && <Projects t={t} />}
          {on(t, 12, 16.2) && <Site t={t} />}
          {on(t, 21.7, 26.1) && <Experience t={t} />}
          {on(t, 17.1, 22.2) && <Projects t={t} />}
          {t >= 31.6 && <Close t={t} />}
          {on(t, 25.5, 32.6) && <Wins t={t} />}
          {loop && <Iris t={t} />}
        </>
      )}
      {sound && <Audio src={staticFile("sound.wav")} />}
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="Reel" component={Reel} width={W} height={H} fps={60} durationInFrames={Math.round((PRE + END + HOLD) * 60)} defaultProps={{ sub: 0, sound: false, loop: false }} />);
