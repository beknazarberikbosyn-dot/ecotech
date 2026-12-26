import { useEffect, useRef } from "react";
import { useT } from "../i18n";

export function PassportCode({id}:{id:string}) {
  const {lang}=useT();
  const canvas=useRef<HTMLCanvasElement>(null);
  const url=new URL(import.meta.env.BASE_URL+"passport/"+encodeURIComponent(id),location.origin).href;
  useEffect(()=>{
    let active=true;
    import("qrcode").then(q=>{
      if(active && canvas.current) return q.toCanvas(canvas.current,url,{width:192,margin:4});
    }).catch(()=>{if(active && canvas.current)canvas.current.hidden=true;});
    return ()=>{active=false;};
  },[url]);
  return <details><summary>QR · {lang==="en"?"Passport":"Паспорт"}</summary>
    <canvas style={{maxWidth:"100%"}} ref={canvas} aria-label="QR" />
    <p><a href={url} style={{overflowWrap:"anywhere"}}>{url}</a></p>
  </details>;
}
