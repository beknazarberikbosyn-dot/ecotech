// Appeal to the akimat / sanitary service. Facts come from our own data, never from the model.
// The LLM only phrases the letter; without network or key the template below is used.
import type { Lang } from "../i18n";
import type { Sample, Source } from "../data/region";
import type { Risk } from "./risk";
import type { RankedSource } from "./sources";

export type AppealFacts = {
  lang: Lang;
  to: string;
  from: string;
  area: string;
  radiusKm: number;
  total: number;
  high: { label: string; particles: number; nitrate: number; score: number; trust: string }[];
  medianParticles: number;
  maxNitrate: number;
  overNitrate: number;
  topSource?: { name: string; index: number; kind: string };
  date: string;
  synthetic: boolean;
};

export function buildFacts(args: {
  lang: Lang;
  to: string;
  from: string;
  area: string;
  radiusKm: number;
  inRange: Sample[];
  scores: Map<string, Risk>;
  ranked: RankedSource[];
  kindName: (s: Source) => string;
}): AppealFacts {
  const { inRange, scores } = args;
  const high = inRange
    .filter((s) => scores.get(s.id)?.level === "high")
    .sort((a, b) => scores.get(b.id)!.score - scores.get(a.id)!.score);
  const parts = [...inRange.map((s) => s.particlesPerL)].sort((a, b) => a - b);
  const top = args.ranked.find((r) => r.index > 0);
  return {
    lang: args.lang,
    to: args.to,
    from: args.from,
    area: args.area,
    radiusKm: args.radiusKm,
    total: inRange.length,
    high: high.slice(0, 12).map((s) => ({ label: s.label, particles: s.particlesPerL, nitrate: s.nitrate, score: scores.get(s.id)!.score, trust: s.trust })),
    medianParticles: parts.length ? parts[Math.floor(parts.length / 2)] : 0,
    maxNitrate: Math.max(0, ...inRange.map((s) => s.nitrate)),
    overNitrate: inRange.filter((s) => s.nitrate > 45).length,
    topSource: top ? { name: top.source.name[args.lang], index: top.index, kind: args.kindName(top.source) } : undefined,
    date: new Date().toLocaleDateString(args.lang === "kk" ? "kk-KZ" : args.lang === "en" ? "en-GB" : "ru-RU"),
    synthetic: inRange.some((s) => !s.mine),
  };
}

export function templateLetter(f: AppealFacts): string {
  const src = f.topSource;
  if (f.lang === "kk") {
    return `${f.to || "Ауылдық округ әкіміне"}
${f.from || "Тұрғындардан"}

ҰЖЫМДЫҚ ӨТІНІШ
ұңғымалар мен құдықтардағы ауыз судың сапасы туралы

Біз, ${f.area} тұрғындары, Tamshy әдісімен (сүзгі + Ніл қызылы бояуы + тест-жолақтар) ${f.radiusKm} км радиуста ${f.total} құдықтағы суды тексердік. ${f.high.length} құдықта тәуекел индексі жоғары (60/100-ден асады).

Негізгі деректер:
— бөлшектердің медианасы: ${f.medianParticles} дана/л;
— нитраттар ең жоғары: ${f.maxNitrate} мг/л, ${f.overNitrate} құдықта 45 мг/л шектен асады;
${src ? `— ластанудың ықтимал көзі: ${src.name} (${src.kind}), күдік индексі ${src.index}/100.\n` : ""}
Бұл индикативті скрининг, зертханалық талдау емес. Сондықтан сұраймыз:
1. Тізімдегі құдықтардан СЭС зертханасында сынама алуды ұйымдастыру.
2. Нәтижелерді тұрғындарға жариялау.
3. Ластану расталса, көзді тексеру және тұрғындарды ауыз сумен қамтамасыз ету шараларын қабылдау.

Қосымша: құдықтар картасы мен сынамалар кестесі.

${f.date}`;
  }
  if (f.lang === "en") {
    return `${f.to || "To the Akim of the rural district"}
${f.from || "From the residents"}

COLLECTIVE APPEAL
on drinking water quality in wells and boreholes

We, residents of ${f.area}, tested the water of ${f.total} wells within ${f.radiusKm} km using the Tamshy method (filter + Nile Red dye + test strips). ${f.high.length} wells show a high risk index (above 60/100).

Key findings:
— median particle count: ${f.medianParticles} per litre;
— highest nitrate reading: ${f.maxNitrate} mg/L; ${f.overNitrate} wells exceed the 45 mg/L limit;
${src ? `— probable source: ${src.name} (${src.kind}), suspicion index ${src.index}/100.\n` : ""}
This is indicative screening, not a laboratory analysis. We therefore ask you to:
1. Arrange laboratory sampling by the sanitary service at the listed wells.
2. Publish the results to residents.
3. If contamination is confirmed, inspect the source and secure safe drinking water for households.

Attached: map of wells and table of samples.

${f.date}`;
  }
  return `${f.to || "Акиму сельского округа"}
${f.from || "От жителей"}

КОЛЛЕКТИВНОЕ ОБРАЩЕНИЕ
о качестве питьевой воды в скважинах и колодцах

Мы, жители: ${f.area}, проверили воду в ${f.total} колодцах в радиусе ${f.radiusKm} км по методике Tamshy (фильтр + краситель Нильский красный + тест-полоски). В ${f.high.length} колодцах индекс риска высокий (выше 60 из 100).

Основные данные:
— медиана частиц: ${f.medianParticles} шт/л;
— максимум нитратов: ${f.maxNitrate} мг/л, превышение предела 45 мг/л в ${f.overNitrate} колодцах;
${src ? `— вероятный источник: ${src.name} (${src.kind}), индекс подозрения ${src.index} из 100.\n` : ""}
Это индикативный скрининг, а не лабораторный анализ. Поэтому просим:
1. Организовать отбор проб лабораторией СЭС в перечисленных колодцах.
2. Опубликовать результаты для жителей.
3. Если загрязнение подтвердится — проверить источник и обеспечить жителей питьевой водой.

Приложение: карта колодцев и таблица проб.

${f.date}`;
}

/** Ask the serverless function for a letter; fall back to the template. */
export async function draftLetter(f: AppealFacts): Promise<{ text: string; ai: boolean }> {
  if (!navigator.onLine) return { text: templateLetter(f), ai: false };
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 45000);
    const res = await fetch(`${import.meta.env.BASE_URL}api/appeal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
      signal: ctl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { text?: string };
    if (!json.text) throw new Error("empty");
    return { text: json.text, ai: true };
  } catch {
    return { text: templateLetter(f), ai: false };
  }
}
