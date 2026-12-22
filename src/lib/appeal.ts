// Appeal to the akimat / sanitary service. Facts come from our own data, never from the model.
// The LLM only phrases the letter; without network or key the template below is used.
import type { Lang } from "../i18n";
import type { Sample, Source } from "../data/region";
import { LIMITS, type Risk } from "./risk";
import type { SourceAnalysis } from "./sources";
import { independentWells } from "./independent";

/** Independent high-risk wells needed before a letter may be called a collective appeal. */
export const THRESHOLD = 5;

export type Readiness = {
  wells: Sample[]; // independent wells in range, latest sample of each
  high: Sample[];
  confirmed: number; // high-risk wells checked by a lab, a moderator or a volunteer by protocol
  repeats: number; // extra samples of the same wells, not counted
  demo: boolean;
  ready: boolean;
};

/** Only real, independent wells count towards the threshold. */
export function readiness(inRange: Sample[], scores: Map<string, Risk>): Readiness {
  const wells = independentWells(inRange);
  const high = wells.filter((s) => scores.get(s.id)?.level === "high");
  const demo = inRange.some((s) => s.mode === "demo");
  return {
    wells,
    high,
    confirmed: high.filter((s) => s.confirmed || s.trust !== "resident").length,
    repeats: inRange.length - wells.length,
    demo,
    ready: !demo && high.length >= THRESHOLD,
  };
}

export function median(xs: (number | null)[]): number | null {
  const v = xs.filter((x): x is number => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : +((v[m - 1] + v[m]) / 2).toFixed(1);
}

export type AppealFacts = {
  lang: Lang;
  status: "draft" | "final";
  to: string;
  from: string;
  area: string;
  radiusKm: number;
  total: number;
  highCount: number;
  confirmedCount: number;
  high: { label: string; particles: number | null; nitrate: number | null; index: number | null; trust: string }[];
  medianParticles: number | null;
  nitrateMeasured: number;
  maxNitrate: number | null;
  overNitrate: number;
  /** a hypothesis from the map, present only when it is reasonably stable */
  possibleSource?: { name: string; index: number; kind: string; wells: number };
  date: string;
  synthetic: boolean;
};

export function buildFacts(args: {
  lang: Lang;
  status: "draft" | "final";
  to: string;
  from: string;
  area: string;
  radiusKm: number;
  state: Readiness;
  scores: Map<string, Risk>;
  sources: SourceAnalysis;
  kindName: (s: Source) => string;
}): AppealFacts {
  const { state, scores, sources } = args;
  const high = [...state.high].sort((a, b) => (b.nitrate ?? 0) - (a.nitrate ?? 0));
  const no3 = state.wells.map((s) => s.nitrate).filter((v): v is number => v != null);
  const top = sources.ranked[0];
  const solid = top?.index != null && sources.distinct && (top.confidence === "medium" || top.confidence === "high");
  return {
    lang: args.lang,
    status: args.status,
    to: args.to,
    from: args.from,
    area: args.area,
    radiusKm: args.radiusKm,
    total: state.wells.length,
    highCount: high.length,
    confirmedCount: state.confirmed,
    high: high.slice(0, 12).map((s) => ({ label: s.label, particles: s.particlesPerL, nitrate: s.nitrate, index: scores.get(s.id)?.score ?? null, trust: s.confirmed ?? s.trust })),
    medianParticles: median(state.wells.map((s) => s.particlesPerL)),
    nitrateMeasured: no3.length,
    maxNitrate: no3.length ? Math.max(...no3) : null,
    overNitrate: no3.filter((v) => v > LIMITS.nitrate).length,
    possibleSource: solid ? { name: top.source.name[args.lang], index: top.index!, kind: args.kindName(top.source), wells: top.wells } : undefined,
    date: new Date().toLocaleDateString(args.lang === "kk" ? "kk-KZ" : args.lang === "en" ? "en-GB" : "ru-RU"),
    synthetic: state.demo,
  };
}

/** Status line on top of every letter that is not a finished collective appeal. Never left to the model. */
export function withStatus(f: AppealFacts, text: string): string {
  const L = f.lang;
  const lines: string[] = [];
  if (f.synthetic) lines.push(L === "kk" ? "[ДЕМО — СИНТЕТИКАЛЫҚ ДЕРЕКТЕР, ЖІБЕРУГЕ БОЛМАЙДЫ]" : L === "en" ? "[DEMO — SYNTHETIC DATA, NOT FOR SENDING]" : "[ДЕМО — СИНТЕТИЧЕСКИЕ ДАННЫЕ, НЕ ДЛЯ ОТПРАВКИ]");
  else if (f.status === "draft")
    lines.push(
      L === "kk"
        ? `[ЖОБА — ұжымдық растау шарты: жоғары тәуекелді ${THRESHOLD} тәуелсіз құдық, қазір ${f.highCount}]`
        : L === "en"
          ? `[DRAFT — collective confirmation needs ${THRESHOLD} independent high-risk wells, now ${f.highCount}]`
          : `[ЧЕРНОВИК — для коллективного обращения нужно ${THRESHOLD} независимых колодцев с высоким риском, сейчас ${f.highCount}]`
    );
  return lines.length ? `${lines.join("\n")}\n\n${text}` : text;
}

export function templateLetter(f: AppealFacts): string {
  const src = f.possibleSource;
  if (f.lang === "kk") {
    return `${f.to || "Ауылдық округ әкіміне"}
${f.from || "Тұрғындардан"}

ҰЖЫМДЫҚ ӨТІНІШ
ұңғымалар мен құдықтардағы ауыз судың сапасы туралы

Біз, ${f.area} тұрғындары, ${f.radiusKm} км радиуста ${f.total} құдықтағы суды үй жағдайында тексердік (сүзгі + Ніл қызылы бояуы + тест-жолақтар). ${f.highCount} құдықта тәуекел жоғары: санитарлық шектен асқан немесе индекс 60/100-ден кем емес. Оның ${f.confirmedCount} хаттама бойынша, зертханамен немесе модератормен расталған.

Негізгі деректер:
${f.medianParticles != null ? `— көрінетін бөлшектердің медианасы: ${f.medianParticles} дана/л (құрамы анықталмаған);\n` : ""}${f.maxNitrate != null ? `— нитраттар ${f.nitrateMeasured} құдықта өлшенді: ең жоғары ${f.maxNitrate} мг/л, ${f.overNitrate} құдықта 45 мг/л шектен асады;\n` : "— нитраттар өлшенбеген;\n"}${src ? `— тексеруді қажет ететін болжам: ${src.name} (${src.kind}), ${src.wells} құдық бойынша кеңістіктік сәйкестік. Бұл себептің дәлелі емес.\n` : ""}
Бұл индикативті скрининг, зертханалық талдау емес. Сондықтан сұраймыз:
1. Тізімдегі құдықтардан СЭС зертханасында сынама алуды ұйымдастыру.
2. Нәтижелерді тұрғындарға жариялау.
3. Ластану расталса, көзін анықтау және тұрғындарды ауыз сумен қамтамасыз ету шараларын қабылдау.

Қосымша: құдықтар картасы мен сынамалар кестесі.

${f.date}`;
  }
  if (f.lang === "en") {
    return `${f.to || "To the Akim of the rural district"}
${f.from || "From the residents"}

COLLECTIVE APPEAL
on drinking water quality in wells and boreholes

We, residents of ${f.area}, screened the water of ${f.total} wells within ${f.radiusKm} km at home (filter + Nile Red dye + test strips). ${f.highCount} wells are high-risk: a sanitary limit is exceeded or the index is 60/100 or more. ${f.confirmedCount} of them were tested by protocol or confirmed by a lab or a moderator.

Key findings:
${f.medianParticles != null ? `— median visible particle count: ${f.medianParticles} per litre (composition not established);\n` : ""}${f.maxNitrate != null ? `— nitrates measured in ${f.nitrateMeasured} wells: highest ${f.maxNitrate} mg/L, ${f.overNitrate} wells above the 45 mg/L limit;\n` : "— nitrates were not measured;\n"}${src ? `— hypothesis to verify: ${src.name} (${src.kind}), a spatial match over ${src.wells} wells. This does not prove the cause.\n` : ""}
This is indicative screening, not a laboratory analysis. We therefore ask you to:
1. Arrange laboratory sampling by the sanitary service at the listed wells.
2. Publish the results to residents.
3. If contamination is confirmed, establish its source and secure safe drinking water for households.

Attached: map of wells and table of samples.

${f.date}`;
  }
  return `${f.to || "Акиму сельского округа"}
${f.from || "От жителей"}

КОЛЛЕКТИВНОЕ ОБРАЩЕНИЕ
о качестве питьевой воды в скважинах и колодцах

Мы, жители: ${f.area}, проверили воду в домашних условиях (фильтр + краситель Нильский красный + тест-полоски). Колодцев в радиусе ${f.radiusKm} км: ${f.total}. Высокий риск — в ${f.highCount}: превышен санитарный предел или индекс не ниже 60 из 100. Из них проверены по протоколу, лабораторией или модератором: ${f.confirmedCount}.

Основные данные:
${f.medianParticles != null ? `— медиана видимых частиц: ${f.medianParticles} шт/л (состав не установлен);\n` : ""}${f.maxNitrate != null ? `— нитраты измерены в ${f.nitrateMeasured} колодцах: максимум ${f.maxNitrate} мг/л, предел 45 мг/л превышен в ${f.overNitrate};\n` : "— нитраты не измерялись;\n"}${src ? `— гипотеза для проверки: ${src.name} (${src.kind}), пространственное совпадение по ${src.wells} колодцам. Это не доказательство причины.\n` : ""}
Это индикативный скрининг, а не лабораторный анализ. Поэтому просим:
1. Организовать отбор проб лабораторией СЭС в перечисленных колодцах.
2. Опубликовать результаты для жителей.
3. Если загрязнение подтвердится — установить его источник и обеспечить жителей питьевой водой.

Приложение: карта колодцев и таблица проб.

${f.date}`;
}

/** Ask the serverless function for a letter; fall back to the template. */
export async function draftLetter(f: AppealFacts): Promise<{ text: string; ai: boolean }> {
  if (!navigator.onLine) return { text: withStatus(f, templateLetter(f)), ai: false };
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
    return { text: withStatus(f, json.text), ai: true };
  } catch {
    return { text: withStatus(f, templateLetter(f)), ai: false };
  }
}
