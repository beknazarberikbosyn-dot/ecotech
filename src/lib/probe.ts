export type Reading = {ph:number; temp:number; ec:number};
export type Batch = Reading & {spread:Reading; stable:boolean};

export function batch(input:string):Batch {
  const rows = input.trim().split(/\r?\n/);
  if(rows.length!==3 || input.length>1200) throw Error("batch");
  const data:Reading[]=rows.map(line=>{
    const r=JSON.parse(line);
    if(![r.ph,r.temp,r.ec].every(Number.isFinite) || r.ph<0 || r.ph>14 ||
       r.temp<0 || r.temp>60 || r.ec<0 || r.ec>200000) throw Error("range");
    return r;
  });
  function stats(k:keyof Reading) {
    const [a,b,c]=data.map(x=>x[k]).sort((x,y)=>x-y);
    return [b,Math.round((c-a)*1000)/1000];
  }
  const [ph,p]=stats("ph"), [temp,t]=stats("temp"), [ec,e]=stats("ec");
  return {ph,temp,ec,spread:{ph:p,temp:t,ec:e},stable:p<=0.2 && t<=1 && e<=Math.max(5,ec*0.1)};
}

// The firmware emits one three-line response per command. Ignore USB boot messages.
type Port = {open(x:{baudRate:number}):Promise<void>; close():Promise<void>;
  readable:ReadableStream<Uint8Array>; writable:WritableStream<Uint8Array>};
export const serial = typeof navigator === "undefined" ? undefined : (navigator as Navigator & {serial?:{requestPort():Promise<Port>}}).serial;
export async function measure(signal:AbortSignal) {
  if(!serial) throw Error("serial");
  const port=await serial.requestPort();
  signal.throwIfAborted();
  await port.open({baudRate:115200});
  try {
    await new Promise(resolve=>setTimeout(resolve,2000));
    signal.throwIfAborted();
    const writer=port.writable.getWriter();
    try { await writer.write(new TextEncoder().encode("READ\n")); }
    finally { writer.releaseLock(); }
    signal.throwIfAborted();
    const reader=port.readable.getReader();
    const stop=()=>{void reader.cancel().catch(()=>{});};
    const timeout=setTimeout(stop,25000);
    signal.addEventListener("abort",stop);
    try {
      const decoder=new TextDecoder();
      let text="";
      while(text.length<4096){
        const {done,value}=await reader.read();
        if(done) break;
        text+=decoder.decode(value,{stream:true});
        const lines=text.split("\n").slice(0,-1);
        const start=lines.indexOf("BEGIN");
        if(start>=0 && lines.includes("ERROR")) throw Error("sensor");
        if(start>=0 && lines.length>=start+4) return lines.slice(start+1,start+4).join("\n");
      }
      throw Error("incomplete");
    } finally {
      signal.removeEventListener("abort",stop);
      clearTimeout(timeout);
      reader.releaseLock();
    }
  } finally { await port.close(); }
}
