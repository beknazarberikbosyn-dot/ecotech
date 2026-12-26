import { useEffect, useRef, useState } from "react";
import { batch, measure, serial, type Batch } from "../lib/probe";
import { useT } from "../i18n";

export function Readout({value:v}:{value:Batch}) {
  const {lang}=useT();
  return <div className="sheet-pad num" role="status">
    <strong>pH {v.ph} · {v.temp} °C · EC {v.ec} µS/cm</strong>
    <p>{{ru:"Медианы трёх замеров. Размах",kk:"Үш өлшем медианасы. Ауқым",en:"Three medians. Range"}[lang]} · pH {v.spread.ph} · {v.spread.temp} °C · {v.spread.ec} µS/cm</p>
    {!v.stable && <p className="notice">{{ru:"Большой разброс. Повторите серию.",kk:"Айырма үлкен. Қайталаңыз.",en:"Large spread. Repeat the series."}[lang]}</p>}
  </div>;
}

export function Probe({apply}:{apply:(v:Batch)=>void}) {
  const {lang}=useT();
  const [raw,set]=useState("");
  const [busy,wait]=useState(false);
  const [error,fail]=useState(false);
  const ctrl=useRef<AbortController|null>(null);
  useEffect(()=>()=>ctrl.current?.abort(),[]);
  let value:Batch|undefined;
  try {value=batch(raw);} catch { /* partial input */ }
  async function read(){
    const c=ctrl.current=new AbortController();
    wait(true); fail(false); set("");
    try {set(await measure(c.signal));} catch {fail(true);} finally {wait(false);}
  }
  return <details className="sheet sheet-pad">
    <summary>ESP32 · USB / JSON</summary>
    <p>{{ru:"Используйте калиброванные датчики и одну пробу. Три строки JSON, температура в °C, EC в µS/cm. Только pH участвует в индексе.",kk:"Калибрленген датчиктер мен бір сынама қолданыңыз. Үш JSON жолы, °C және µS/cm. Индекске тек pH кіреді.",en:"Use calibrated probes and one sample. Three JSON lines, °C and µS/cm. Only pH enters the index."}[lang]}</p>
    {serial && <button className="btn" disabled={busy} onClick={read}>{busy?"…":{ru:"Получить 3 замера",kk:"3 өлшем алу",en:"Read 3 samples"}[lang]}</button>}
    <input style={{maxWidth:"100%"}} type="file" accept=".txt,.jsonl" disabled={busy} onChange={async e=>{
      const f=e.target.files?.[0];
      if(!f)return;
      set("");fail(false);
      if(f.size>1200){fail(true);return;}
      try{set(await f.text());}catch{fail(true);}
    }}/>
    <textarea className="input" rows={4} aria-label="JSON" disabled={busy} value={raw}
      placeholder={'{"ph":7.1,"temp":19.5,"ec":350}'} maxLength={1200}
      onChange={e=>{fail(false);set(e.target.value);}}/>
    {(error || (raw && !value)) && <p role="alert">{{ru:"Нужны 3 корректные строки. Проверьте подключение и единицы.",kk:"3 дұрыс жол қажет. Байланыс пен бірліктерді тексеріңіз.",en:"Need 3 valid lines. Check connection and units."}[lang]}</p>}
    {value && <><Readout value={value}/><button className="btn btn-primary" disabled={!value.stable}
      onClick={()=>apply(value)}>{{ru:"Применить к пробе",kk:"Сынамаға қосу",en:"Apply to sample"}[lang]}</button></>}
  </details>;
}
