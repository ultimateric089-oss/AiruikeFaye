import PixelAnimator from "./PixelAnimator";
import cake1 from "./assets/cake1.png";
import cake2 from "./assets/cake2.png";
import cake3 from "./assets/cake3.png";
import cake100 from "./assets/100.png";
import cake80 from "./assets/80.png";
import cake60 from "./assets/60.png";
import cake40 from "./assets/40.png";
import cake20 from "./assets/20.png";
import "./App.css";
import Confetti from "./Confetti";
import { useEffect, useRef, useState } from "react";
import birthdaySong from "./assets/bdayaudo.mp3";

// ✅ 先准备好再取消注释
import bg from "./assets/bg.png";
import table from "./assets/table.png";
import card from "./assets/matthew.jpg";

export default function App() {
  const audioRef = useRef(null);

  // intro -> cake -> spin -> reveal
  const [stage, setStage] = useState("intro");
  const [typedText, setTypedText] = useState("");

  // cake frame（idle / blown）
  const [staticFrame, setStaticFrame] = useState(cake100);

  // confetti
  const [celebrating, setCelebrating] = useState(false);

  // card modal
  const [cardOpen, setCardOpen] = useState(false);

  // mic
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const gainNodeRef = useRef(null);
  const rafRef = useRef(null);

const startBgm = async () => {
  const audio = audioRef.current;
  if (!audio) return;

  try {
    audio.volume = 1;
    await audio.play();
  } catch (e) {
    console.log("BGM play blocked:", e);
  }
};


  // autoplay bgm（可能会被浏览器拦截）
  useEffect(() => {
    const playAudio = async () => {
      try {
        await audioRef.current.play();
      } catch (err) {
        console.log("Autoplay blocked:", err);
      }
    };
    playAudio();
  }, []);

  // 打字内容
  const fullText = `Ni Hao Ah Dola
...
today is your birthday
...
so i made you this computer programme :)
...
Blow to the screen when you see the candle`;

  // intro typing
  useEffect(() => {
    if (stage !== "intro") return;

    let i = 0;
    const id = setInterval(() => {
      i++;
      setTypedText(fullText.slice(0, i));
      if (i >= fullText.length) {
        clearInterval(id);
        setTimeout(() => setStage("cake"), 600);
      }
    }, 90);

    return () => clearInterval(id);
  }, [stage]);

  // 进入 cake 阶段才开麦克风
  useEffect(() => {
    if (stage !== "cake") return;
    startMicMonitoring();
    return () => stopMicMonitoring();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // spin 阶段：转 3 秒，然后进入 reveal
 

  const handleCakeClick = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      await audio.play();
    } catch (e) {}
  };

  const pickStaticFrame = (rms) => {
    if (rms < 0.02) return null; // idle 走 cake1/2/3
    if (rms >= 0.30) return cake20;
    if (rms >= 0.22) return cake40;
    if (rms >= 0.15) return cake60;
    if (rms >= 0.08) return cake80;
    return cake100;
  };

  const startMicMonitoring = async () => {
    if (micStreamRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = 3.0;
      gainNodeRef.current = gainNode;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;

      source.connect(gainNode);
      gainNode.connect(analyser);

      const data = new Float32Array(analyser.fftSize);

      const loop = () => {
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
        const rms = Math.sqrt(sum / data.length);

        const chosen = pickStaticFrame(rms);
        setStaticFrame((prev) => (prev === chosen ? prev : chosen));

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      console.warn("Mic denied:", err);
    }
  };

  const stopMicMonitoring = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch (e) {}
      analyserRef.current = null;
    }
    if (gainNodeRef.current) {
      try {
        gainNodeRef.current.disconnect();
      } catch (e) {}
      gainNodeRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (e) {}
      audioCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  };

  // ✅ 吹到 cake20：停止监听 → 进入 spin → 开彩带
  useEffect(() => {
  if (stage !== "cake") return;
  if (staticFrame === cake20) {
    stopMicMonitoring();
    setCelebrating(true);

    // ✅ 不要 spin：直接进入 reveal
    setTimeout(() => setStage("reveal"), 600); // 让吹气效果停一下更自然
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [staticFrame, stage]);


  const cakeNode =
    staticFrame ? (
      <PixelAnimator
        className="cake"
        frames={[staticFrame]}
        fps={3}
        scale={2}
        mode="img"

        role="button"
        tabIndex={0}
      />
    ) : (
      <PixelAnimator
        className="cake"
        frames={[cake1, cake2, cake3]}
        fps={3}
        scale={2}
        mode="img"
       
        role="button"
        tabIndex={0}
      />
    );

  return (
    <div className="App">
      <audio ref={audioRef} src={birthdaySong} loop />

      {stage === "intro" && <pre className="typedText">{typedText}</pre>}

     {(stage === "cake" || stage === "reveal") && (
  <div className="cakeLoop">{cakeNode}</div>
)}

      {celebrating && <Confetti pieces={48} duration={8000} onDone={() => {}} />}

      {stage === "reveal" && (
        <div className="scene">
          <img className="bg" src={bg} alt="" draggable={false} />
          <img className="table" src={table} alt="" draggable={false} />

          <img
  className="card"
  src={card}
  alt="card"
  draggable={false}
  onClick={() => {
    startBgm();          // ✅ 点贺卡播放音乐
    setCardOpen(true);   // ✅ 同时打开贺卡
  }}
/>
        </div>
      )}

      {cardOpen && (
  <div
    className="matthew-overlay"
    onClick={() => setCardOpen(false)}
    role="dialog"
  >
    <div className="matthew-card" onClick={(e) => e.stopPropagation()}>
      <img src={card} alt="Card Large" draggable={false} />
    </div>
  </div>
)}

    </div>
  );
}


