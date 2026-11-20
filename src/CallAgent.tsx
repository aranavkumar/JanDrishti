import { newSubmissionId } from "./reportService";
import { useEffect, useRef, useState } from "react";
import { Phone, PhoneOff } from "lucide-react";
import { categories, type Issue, type ReportDraft } from "./data";

import MapLink from "./MapLink";
import CallPhoto, { type PhotoAnswer } from "./CallPhoto";

type Props = {
  issues: Issue[];
  save: (issue: ReportDraft, requestId:string) => Promise<string>;
  support: (id: string) => void;
};
type Call = { id: string; name: string; args?: Record<string, string> };
const declarations = [
  {name:"get_location", description:"Read device GPS only when the caller requests or agrees to use current location."},
  {name:"request_photo", description:"Show the optional camera and upload choices for this report. Wait for the photo check or skip result."},
  { name: "create_report", description: "Save the demo report only after reading the details back and receiving the caller's spoken confirmation.",
    parameters: { type: "OBJECT", properties: Object.fromEntries(["description","area","impact","category"].map(key => [key, key === "category" ? {type:"STRING",enum:categories} : {type:"STRING"}])), required: ["description","area","impact","category"] } },
  ...["track_report", "support_report"].map(name => ({ name, description: name === "track_report" ? "Read the actual status by report ID." : "Support a report after verbal confirmation.",
    parameters: {type:"OBJECT", properties:{id:{type:"STRING"}},required:["id"]} })),
];
async function execute(call: Call, app: Props, location?: Issue["location"], photo?: string) {
  const args = call.args || {};
  if (call.name === "create_report") {
    if (!categories.includes(args.category) || ![args.description,args.area,args.impact].every(v => typeof v === "string" && v.trim() && v.length <= 2000)) return {error:"Ask for the missing or invalid report details."};
    try {
      const id = await app.save({
        title:args.description.slice(0,90), description:args.description, area:args.area,
        impact:args.impact, category:args.category, photo, location:location ?? {source:"manual"},
      }, newSubmissionId());
      return {id, status:"Recorded", scope:"JanDrishti officer queue"};
    } catch (err) { return {error:(err as Error).message}; }
  }
  const issue = app.issues.find(i => i.id.toLowerCase() === String(args.id).trim().toLowerCase());
  if (!issue) return {error:"Report ID not found in the register."};
  if (call.name === "track_report") return {id:issue.id,title:issue.title,status:issue.status,team:issue.team};
  if (call.name === "support_report") { app.support(issue.id); return {supported:issue.id}; }
  return {error:"Unknown action"};
}

export default function CallAgent(props: Props) {
  const app = useRef(props); app.current = props;
  const cleanup = useRef<(() => void) | null>(null);
  const [active,setActive] = useState(false), [status,setStatus] = useState("");
  const [lines,setLines] = useState<{id:number;role:string;text:string}[]>([]);
  const [photoRequest,setPhotoRequest] = useState<{finish:(value:PhotoAnswer)=>void} | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  useEffect(() => {
    const el = transcript.current;
    if (el && followLatest.current) el.scrollTop = el.scrollHeight;
  }, [lines]);
  const [pin, setPin] = useState<Issue["location"]>();
  const [deviceStatus,setDeviceStatus] = useState("");
  useEffect(() => () => cleanup.current?.(), []);
  async function start() {
    if (cleanup.current) return;
    let ended = false, ready = false, playAt = 0;
    let socket: WebSocket | undefined, audio: AudioContext | undefined, stream: MediaStream | undefined;
    let location: Issue["location"], photo: string | undefined;
    let nextLine = 0;
    const lineIds = new Map<string,number>();
    function transcribe(role:string, chunk?:{text?:string;finished?:boolean}) {
      if (chunk?.text) {
        const id = lineIds.get(role) ?? nextLine++;
        lineIds.set(role,id);
        const text = chunk.text;
        setLines(previous => previous.some(line => line.id === id)
          ? previous.map(line => line.id === id ? {...line,text:line.text+text} : line)
          : [...previous,{id,role,text}]);
      }
      if (chunk?.finished) lineIds.delete(role);
    }
    let resolvePhoto: ((answer:PhotoAnswer)=>void) | undefined;
    async function perform(call:Call) {
      if (call.name === "get_location") {
        location=undefined;setPin(undefined);
        setDeviceStatus("आपकी लोकेशन खोजी जा रही है…");
        try {
          const position = await new Promise<GeolocationPosition>((resolve,reject) =>
            navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
          if (ended) return {};
          const {latitude,longitude,accuracy} = position.coords;
          location = {source:"gps",latitude,longitude,accuracy};
          setPin(location);
          setDeviceStatus("GPS स्थान मिला · GPS pin captured");
          return {area:"GPS pin",captured:true};
        } catch {
          if (!ended) setDeviceStatus("GPS नहीं मिला। इलाका या पास की पहचान बताएं।");
          return {error:"GPS unavailable. Ask for a spoken landmark or area."};
        }
      }
      if (call.name === "request_photo") {
        const answer = await new Promise<PhotoAnswer>(resolve => {
          resolvePhoto = resolve;
          setPhotoRequest({finish:resolve});
        });
        if (ended) return {};
        resolvePhoto = undefined; setPhotoRequest(null); photo=answer.photo;
        setDeviceStatus(photo ? "फ़ोटो जाँच के बाद जोड़ी गई।" : "बिना फ़ोटो जारी है।");
        return {attached:!!photo,suggestion:answer.suggestion};
      }
      const result = await execute(call,app.current,location,photo);
      if ("scope" in result) {location=undefined;photo=undefined;setPin(undefined);setDeviceStatus("");}
      return result;
    }
    const outputs = new Set<AudioBufferSourceNode>();
    const completed = new Map<string,ReturnType<typeof perform>>();
    const stopOutput = () => { for (const node of outputs) node.stop(); outputs.clear(); playAt = 0; };
    const timeout = window.setTimeout(() => finish("Connection timed out. Please try again. / दोबारा कोशिश करें।"), 45000);
    function stop() {
      ended = true; resolvePhoto?.({}); clearTimeout(timeout); stopOutput(); stream?.getTracks().forEach(track => track.stop());
      socket?.close(); if (audio) void audio.close(); cleanup.current = null;
    }
    function finish(message: string) { if (!ended) { stop(); setActive(false); setStatus(message); } }
    cleanup.current = stop;
    followLatest.current = true; setActive(true); setLines([]); setPin(undefined); setPhotoRequest(null); setDeviceStatus(""); setStatus("Connecting · जुड़ रहा है…");
    try {
      audio = new AudioContext({sampleRate:16000});
      await audio.resume();
      if (ended) return;
      const mic = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if (ended) {mic.getTracks().forEach(t => t.stop());return;}
      stream = mic;
      await audio.audioWorklet.addModule("/call-mic.js");
      if (ended) return;
      const microphone = new AudioWorkletNode(audio,"call-microphone");
      audio.createMediaStreamSource(mic).connect(microphone);
      const silent = audio.createGain(); silent.gain.value = 0;
      microphone.connect(silent).connect(audio.destination);
      const response = await fetch("/api/live-token",{method:"POST"});
      const data = await response.json();
      if (ended) return;
      if (!response.ok) throw new Error(data.error || "Call setup failed.");
      socket = new WebSocket("wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token="+encodeURIComponent(data.token));
      socket.binaryType = "arraybuffer";
      const send = (message:unknown) => {if (!ended && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));};
      socket.onopen = () => send({setup:{model:"models/"+data.model,generationConfig:{responseModalities:["AUDIO"]},inputAudioTranscription:{},outputAudioTranscription:{},tools:[{functionDeclarations:declarations}],systemInstruction:{parts:[{text:"Introduce yourself as JanDrishti Call Agent. Use Devanagari for Hindi. When the caller asks to use GPS, call get_location and use the returned GPS pin label as the area. For every new complaint offer an optional camera photo or upload before final review. If accepted, call request_photo and wait. Ask the caller to verify any photo-derived suggestion. Greet in simple Hindi, then match the caller's Hindi, Hinglish or English. Handle civic complaints, status and support by voice. Infer details already provided. Ask one short question at a time for missing information. Read the summary and wait for explicit spoken confirmation before creating or supporting a report. Execute the appropriate tool and wait for its result before claiming success or giving an ID. Confirmed reports share their location and any photo with the JanDrishti community and officer queue. Explain this before confirmation. Never claim government dispatch."}]}}});
      microphone.port.onmessage = e => {
        if (ready && !ended) send({realtimeInput:{audio:{mimeType:"audio/pcm;rate=16000",data:btoa(String.fromCharCode(...new Uint8Array(e.data)))}}});
      };
      socket.onmessage = async e => {
        if (ended || !audio) return;
        try {
          const message = JSON.parse(typeof e.data === "string" ? e.data : new TextDecoder().decode(e.data));
          if (message.setupComplete) {ready=true;clearTimeout(timeout);setStatus("Connected · बोलिए");send({clientContent:{turns:[{role:"user",parts:[{text:"Please greet the caller."}]}],turnComplete:true}});}
          if (message.toolCall) {
            const functionResponses = await Promise.all(message.toolCall.functionCalls.map(async (call:Call) => {
              const result = completed.get(call.id) ?? perform(call);
              completed.set(call.id,result);
              return {id:call.id,name:call.name,response:await result};
            }));
            send({toolResponse:{functionResponses}});
          }
          const content = message.serverContent;
          if (content?.interrupted) stopOutput();
          transcribe("आप", content?.inputTranscription);
          transcribe("Call Agent", content?.outputTranscription);
          if (content?.turnComplete || content?.interrupted) lineIds.clear();
          for (const part of content?.modelTurn?.parts || []) {
            if (!part.inlineData?.mimeType?.startsWith("audio/pcm")) continue;
            const bytes = Uint8Array.from(atob(part.inlineData.data),c => c.charCodeAt(0));
            const samples = new Int16Array(bytes.buffer);
            const buffer = audio.createBuffer(1,samples.length,24000);
            buffer.getChannelData(0).set(Float32Array.from(samples,n => n/32768));
            const node = audio.createBufferSource();node.buffer=buffer;node.connect(audio.destination);
            outputs.add(node);node.onended=() => outputs.delete(node);
            playAt=Math.max(audio.currentTime,playAt);node.start(playAt);playAt+=buffer.duration;
          }
        } catch {finish("Audio connection failed. Please call again. / दोबारा कॉल करें।");}
      };
      socket.onerror = () => finish("Call Agent could not connect. Please retry.");
      socket.onclose = e => finish("Call closed ("+e.code+"). "+"Tap Call to reconnect.");
    } catch (err) {finish(err instanceof Error ? err.message : "Could not start the call.");}
  }
  return <section className="pageHeading callPage"><h1>जनदृष्टि से बात करें</h1><p>हिन्दी या English में शिकायत बताएं या स्थिति पूछें।</p>
    <div className="panel callIntro"><h2>JanDrishti Call Agent</h2><p>Tap Call and allow the microphone. Your call audio is processed online. Confirmed reports are shared with the community and officer desk.</p>
    <button className="primary" onClick={active ? () => {cleanup.current?.();setActive(false);setStatus("Call ended · कॉल समाप्त");} : start}>{active ? <PhoneOff/> : <Phone/>}{active ? "End call · कॉल समाप्त करें" : "Call · बात करें"}</button>
    <p role="status">{status}</p>{active && <p role="status">{deviceStatus}</p>}{active && pin && <MapLink location={pin} area="GPS pin"/>}{active && photoRequest && <CallPhoto finish={photoRequest.finish}/>}
    {lines.length>0 && <section aria-label="Conversation transcript"><h2>बातचीत · Transcript</h2><div className="callTranscript" ref={transcript} tabIndex={0} onScroll={e => { const el=e.currentTarget; followLatest.current=el.scrollHeight-el.scrollTop-el.clientHeight<40; }}>{lines.map(line => <div className={"callMessage "+(line.role==="आप"?"you":"agent")} key={line.id}><small>{line.role}</small><p dir="auto">{line.text}</p></div>)}</div></section>}</div></section>;
}
