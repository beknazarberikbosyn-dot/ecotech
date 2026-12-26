import {it,expect} from "vitest";
import {batch} from "../probe";
const line=(ph:number,temp=19,ec=305)=>JSON.stringify({ph,temp,ec});
it("uses medians and ranges rather than a single packet",()=>{
  expect(batch([line(7),line(7.2),line(7.1)].join("\n"))).toMatchObject({ph:7.1,stable:true,spread:{ph:0.2}});
});
it("rejects incomplete or invalid data and blocks inconsistent readings",()=>{
  for(const input of ["",line(7),[line(7),line(8),line(15)].join("\n"),"{}\n{}\n{}"]) expect(()=>batch(input)).toThrow();
  for(const outlier of [line(7.3),line(7,21),line(7,19,500)])
    expect(batch([line(7),outlier,line(7)].join("\n")).stable).toBe(false);
});

import {vi} from "vitest";
it("handles fragmented USB packets and closes the port", async ()=>{
  const bytes=new TextEncoder();
  const close=vi.fn();
  const port={
    open:vi.fn(),close,
    writable:new WritableStream({write(b){expect(new TextDecoder().decode(b)).toBe("READ\n");}}),
    readable:new ReadableStream({start(c){
      for(const s of ["boot\nBE","GIN\n",line(7),"\n"+line(7.2)+"\n",line(7.1)+"\n"]) c.enqueue(bytes.encode(s));
      c.close();
    }}),
  };
  vi.stubGlobal("navigator",{serial:{requestPort:async()=>port}});
  try{
    vi.resetModules();
    const {measure}=await import("../probe");
    expect(batch(await measure(new AbortController().signal)).ph).toBe(7.1);
    expect(close).toHaveBeenCalledOnce();
  }finally{vi.unstubAllGlobals();}
});
