import { useEffect, useRef, useState } from "react";
import { checkImageQuality } from "./imageQuality";
import { draftPhoto, photoCanvas } from "./reportDraft";

export type PhotoAnswer = { photo?: string; suggestion?: Awaited<ReturnType<typeof draftPhoto>> };
export default function CallPhoto({ finish }: { finish: (answer: PhotoAnswer) => void }) {
  const session = useRef(new AbortController());
  const camera = useRef<MediaStream | null>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  function releaseCamera() { camera.current?.getTracks().forEach(t => t.stop()); camera.current = null; }
  useEffect(() => () => { session.current.abort(); releaseCamera(); }, []);
  async function openCamera() {
    setBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
      if (session.current.signal.aborted) { stream.getTracks().forEach(t => t.stop()); return; }
      camera.current = stream;
      setShowCamera(true);
      setMessage("");
    } catch { setMessage("कैमरा उपलब्ध नहीं है। फ़ोटो चुनें या बिना फ़ोटो जारी रखें।"); }
    finally {setBusy(false);}
  }
  useEffect(() => { if (preview.current) preview.current.srcObject = camera.current; }, [showCamera]);
  async function processPhoto(source: string) {
    setBusy(true);
    setMessage("फ़ोटो की जाँच हो रही है…");
    try {
      const quality = await checkImageQuality(source);
      if (session.current.signal.aborted) return;
      if (!quality.accepted) { setMessage("दूसरी फ़ोटो लें। " + quality.issues.map(i => i.advice).join(" ")); return; }
      const photo = (await photoCanvas(source)).toDataURL("image/jpeg",0.85);
      const suggestion = await draftPhoto(photo,session.current.signal).catch(() => null);
      if (!session.current.signal.aborted) finish({photo,suggestion});
    } catch {setMessage("फ़ोटो पढ़ी नहीं जा सकी। दूसरी फ़ोटो चुनें।");}
    finally { if(source.startsWith("blob:")) URL.revokeObjectURL(source); setBusy(false); }
  }
  function capture() {
    const video = preview.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas"); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video,0,0);
    releaseCamera(); setShowCamera(false); void processPhoto(canvas.toDataURL("image/jpeg",0.92));
  }
  return <fieldset className="locationChoices"><legend>समस्या की फ़ोटो · Issue photo</legend>
    {showCamera && <video style={{width:"100%",maxHeight:300}} autoPlay playsInline muted ref={preview}/>}
    <button className="secondary" disabled={busy} onClick={showCamera ? capture : openCamera}>{showCamera ? "फ़ोटो खींचें · Capture" : "कैमरा खोलें · Camera"}</button>
    <label>फ़ोटो चुनें · Upload<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e => {
      const file=e.target.files?.[0]; e.target.value=""; if (!file) return;
      if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>12*1024*1024) {setMessage("JPG, PNG या WebP चुनें (12 MB तक)।");return;}
      releaseCamera();setShowCamera(false);void processPhoto(URL.createObjectURL(file));
    }}/></label><button className="textBtn" onClick={() => finish({})}>बिना फ़ोटो जारी रखें · Skip</button><p role="status">{message}</p></fieldset>;
}
