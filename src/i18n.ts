import { useStore, setState } from "./lib/store";

export type Lang = "kk" | "ru" | "en";
export const LANGS: Lang[] = ["kk", "ru", "en"];

type Entry = { ru: string; kk: string; en: string };

const D = {
  // shell
  "nav.check": { ru: "Проверить колодец", kk: "Құдықты тексеру", en: "Check a well" },
  "nav.map": { ru: "Карта проб", kk: "Сынама картасы", en: "Sample map" },
  "nav.wells": { ru: "Мои колодцы", kk: "Менің құдықтарым", en: "My wells" },
  "nav.appeal": { ru: "Обращение", kk: "Өтініш", en: "Appeal" },
  "nav.menu": { ru: "Меню", kk: "Мәзір", en: "Menu" },
  "shell.synthetic": {
    ru: "Демо: пробы на карте синтетические. Ваши замеры хранятся только на этом устройстве.",
    kk: "Демо: картадағы сынамалар синтетикалық. Сіздің өлшемдеріңіз тек осы құрылғыда сақталады.",
    en: "Demo: map samples are synthetic. Your readings stay on this device only.",
  },
  "shell.offline": { ru: "Нет сети — тест и паспорт работают офлайн", kk: "Желі жоқ — тест пен паспорт офлайн жұмыс істейді", en: "Offline — the test and passport still work" },
  "shell.lang": { ru: "Язык", kk: "Тіл", en: "Language" },
  "shell.footer": {
    ru: "Tamshy — индикативный скрининг, не лабораторный анализ. Домашний тест отбирает, какие колодцы отправить в лабораторию.",
    kk: "Tamshy — индикативті скрининг, зертханалық талдау емес. Үй тесті қай құдықты зертханаға жіберу керегін анықтайды.",
    en: "Tamshy is indicative screening, not a lab analysis. The home test picks which wells go to the lab.",
  },
  "brand.meaning": { ru: "«тамшы» — капля", kk: "тамшы", en: "“tamshy” — a drop" },

  // landing
  "hero.title": { ru: "Ваш колодец — на карте, которой ещё нет", kk: "Сіздің құдығыңыз — әлі жоқ картада", en: "Your well, on a map that doesn’t exist yet" },
  "hero.lead": {
    ru: "Домашний тест за 2–3 тыс. ₸ и фото на телефон дают оценку риска для вашей скважины. Все пробы вместе показывают, откуда идёт загрязнение.",
    kk: "2–3 мың ₸ тұратын үй тесті мен телефондағы фото сіздің ұңғымаңыздың тәуекелін бағалайды. Барлық сынама бірге ластанудың қайдан келетінін көрсетеді.",
    en: "A 2–3k ₸ home test and a phone photo give your borehole a risk estimate. All samples together show where the contamination comes from.",
  },
  "hero.cta": { ru: "Проверить колодец", kk: "Құдықты тексеру", en: "Check my well" },
  "hero.cta2": { ru: "Открыть карту проб", kk: "Сынама картасын ашу", en: "Open the sample map" },
  "hero.note": { ru: "Цена набора — оценка автора, проверьте у поставщика.", kk: "Жинақ бағасы — автордың бағасы, жеткізушіден тексеріңіз.", en: "Kit price is the author’s estimate; check with a supplier." },
  "section.caption": { ru: "Разрез I–I′. Условный профиль: полигон выше по рельефу, колодцы ниже по стоку", kk: "I–I′ қимасы. Шартты профиль: полигон жоғарыда, құдықтар ағыс бойымен төменде", en: "Section I–I′. Model profile: landfill upslope, wells downslope" },
  "section.tap": { ru: "Нажмите на колодец", kk: "Құдықты басыңыз", en: "Tap a well" },
  "legend.soil": { ru: "Почва", kk: "Топырақ", en: "Soil" },
  "legend.loam": { ru: "Суглинок", kk: "Саздақ", en: "Loam" },
  "legend.sand": { ru: "Водоносный песок", kk: "Сулы құм", en: "Aquifer sand" },
  "legend.clay": { ru: "Глина, водоупор", kk: "Саз, су өткізбейтін қабат", en: "Clay aquitard" },
  "legend.plume": { ru: "Изолинии частиц, шт/л", kk: "Бөлшек изосызықтары, дана/л", en: "Particle isolines, per L" },
  "legend.table": { ru: "Уровень воды", kk: "Су деңгейі", en: "Water table" },
  "legend.landfill": { ru: "Полигон", kk: "Полигон", en: "Landfill" },

  "how.title": { ru: "Проверка у колодца за 40 минут", kk: "Құдық басында 40 минуттық тексеру", en: "A 40‑minute check at the well" },
  "how.lead": {
    ru: "Нильский красный окрашивает частицы пластика: под синим фонариком они светятся оранжевым. Тест-полоски добавляют нитраты, жёсткость и pH — проверка полезна даже без красителя.",
    kk: "Ніл қызылы пластик бөлшектерін бояйды: көк шамның астында олар қызғылт сары жарқырайды. Тест-жолақтар нитрат, кермектік және pH қосады — бояусыз да пайдалы.",
    en: "Nile Red stains plastic particles so they glow orange under a blue torch. Test strips add nitrates, hardness and pH, so the check is useful even without the dye.",
  },
  "how.1": { ru: "Профильтровать 1 л воды через белый фильтр", kk: "1 л суды ақ сүзгіден өткізу", en: "Filter 1 L of water through a white filter" },
  "how.2": { ru: "Капнуть краситель, подождать 10 минут", kk: "Бояуды тамызып, 10 минут күту", en: "Add the dye, wait 10 minutes" },
  "how.3": { ru: "Сфотографировать под синим или УФ-фонариком", kk: "Көк немесе УК шаммен суретке түсіру", en: "Photograph under a blue or UV torch" },
  "how.4": { ru: "Опустить полоски, сверить цвет со шкалой", kk: "Жолақтарды батырып, түсін шкаламен салыстыру", en: "Dip the strips, match the colour to the scale" },

  "demo.title": { ru: "Счётчик работает прямо в браузере", kk: "Санағыш тікелей браузерде жұмыс істейді", en: "The counter runs right in the browser" },
  "demo.lead": {
    ru: "Порог яркости по методу Оцу и поиск связных областей. Никакого сервера: фото не покидает телефон. Ниже — синтетический снимок фильтра.",
    kk: "Оцу әдісімен жарықтық шегі және байланысқан аймақтарды іздеу. Сервер жоқ: фото телефоннан шықпайды. Төменде — синтетикалық сүзгі суреті.",
    en: "Otsu brightness threshold plus connected-component search. No server: the photo never leaves the phone. Below is a synthetic filter photo.",
  },
  "demo.clean": { ru: "Чистая", kk: "Таза", en: "Clean" },
  "demo.moderate": { ru: "Средняя", kk: "Орташа", en: "Moderate" },
  "demo.high": { ru: "Высокая", kk: "Жоғары", en: "High" },
  "demo.synthetic": { ru: "синтетический снимок", kk: "синтетикалық сурет", en: "synthetic photo" },

  "mapteaser.title": { ru: "Каждая семья становится датчиком", kk: "Әр отбасы датчикке айналады", en: "Every family becomes a sensor" },
  "mapteaser.lead": {
    ru: "Пробы ложатся на карту. Алгоритм ставит каждому объекту рядом индекс подозрения: падает ли загрязнение с расстоянием, выше ли объект по рельефу, сколько скважин рядом.",
    kk: "Сынамалар картаға түседі. Алгоритм жақын нысандарға күдік индексін береді: қашықтыққа қарай ластану азая ма, нысан бедер бойынша жоғары ма, жанында қанша ұңғыма бар.",
    en: "Samples land on the map. The algorithm gives every nearby object a suspicion index: does contamination fall with distance, is the object upslope, how many wells are nearby.",
  },
  "mapteaser.rank": { ru: "Индекс подозрения источников (синтетика)", kk: "Көздердің күдік индексі (синтетика)", en: "Source suspicion index (synthetic)" },

  "honest.title": { ru: "Честно о том, что умеет тест", kk: "Тест не істей алатыны туралы шынайы", en: "Honest about what the test can do" },
  "honest.1t": { ru: "Не лаборатория", kk: "Зертхана емес", en: "Not a lab" },
  "honest.1": {
    ru: "Домашний тест не заменяет анализ. Он отбирает, какие колодцы отправить в лабораторию.",
    kk: "Үй тесті талдауды алмастырмайды. Ол қай құдықты зертханаға жіберу керегін анықтайды.",
    en: "A home test does not replace an analysis. It picks which wells to send to the lab.",
  },
  "honest.2t": { ru: "Относительный риск", kk: "Салыстырмалы тәуекел", en: "Relative risk" },
  "honest.2": {
    ru: "Единой ПДК для микропластика нет, поэтому мы показываем: выше или ниже соседей, а не «норма».",
    kk: "Микропластикке бірыңғай ШРК жоқ, сондықтан «норма» емес, көршілерден жоғары не төмен екенін көрсетеміз.",
    en: "There is no legal limit for microplastics, so we show higher or lower than the neighbours, not a “norm”.",
  },
  "honest.3t": { ru: "Три уровня доверия", kk: "Сенімнің үш деңгейі", en: "Three trust levels" },
  "honest.3": {
    ru: "Житель, волонтёр по протоколу, подтверждено лабораторией. Лабораторные пробы калибруют народные.",
    kk: "Тұрғын, хаттама бойынша волонтёр, зертхана растаған. Зертханалық сынамалар халықтық өлшемдерді калибрлейді.",
    en: "Resident, volunteer by protocol, lab-confirmed. Lab samples calibrate community ones.",
  },
  "close.title": { ru: "Пять проб с высоким риском — и село пишет в акимат", kk: "Жоғары тәуекелді бес сынама — ауыл әкімдікке жазады", en: "Five high-risk samples, and the village writes to the akimat" },
  "close.lead": {
    ru: "Сайт сам соберёт отчёт с картой и черновик обращения в акимат и СЭС. Нет данных — нет действий; с данными есть с чем прийти.",
    kk: "Сайт картасы бар есеп пен әкімдік пен СЭС-ке өтініш жобасын өзі жинайды. Дерек жоқ — әрекет жоқ; дерекпен баратын жер бар.",
    en: "The site assembles a report with the map and a draft appeal to the akimat and the sanitary service. No data, no action; with data you have a case.",
  },

  // check wizard
  "check.title": { ru: "Проверка колодца", kk: "Құдықты тексеру", en: "Well check" },
  "check.step": { ru: "Шаг {n} из {total}", kk: "{total} қадамның {n}-і", en: "Step {n} of {total}" },
  "check.s1": { ru: "Колодец", kk: "Құдық", en: "Well" },
  "check.s2": { ru: "Полевой тест", kk: "Далалық тест", en: "Field test" },
  "check.s3": { ru: "Фото фильтра", kk: "Сүзгі суреті", en: "Filter photo" },
  "check.s4": { ru: "Полоски", kk: "Жолақтар", en: "Strips" },
  "check.s5": { ru: "Уровень воды", kk: "Су деңгейі", en: "Water level" },
  "check.next": { ru: "Дальше", kk: "Әрі қарай", en: "Next" },
  "check.back": { ru: "Назад", kk: "Артқа", en: "Back" },
  "check.finish": { ru: "Получить паспорт", kk: "Паспорт алу", en: "Get the passport" },
  "check.name": { ru: "Как назвать колодец", kk: "Құдықтың атауы", en: "Name for the well" },
  "check.namePh": { ru: "Например: двор, ул. Акжол 12", kk: "Мысалы: аула, Ақжол к. 12", en: "E.g. yard, Akzhol St 12" },
  "check.where": { ru: "Где колодец", kk: "Құдық қайда", en: "Where is the well" },
  "check.whereHint": { ru: "Нажмите на карту или определите место по GPS", kk: "Картаны басыңыз немесе GPS арқылы анықтаңыз", en: "Tap the map or use GPS" },
  "check.gps": { ru: "Моё место по GPS", kk: "GPS бойынша орным", en: "Use my GPS" },
  "check.gpsErr": { ru: "GPS недоступен — отметьте место на карте", kk: "GPS қолжетімсіз — орынды картадан белгілеңіз", en: "GPS unavailable — mark the spot on the map" },
  "check.depth": { ru: "Глубина скважины, м", kk: "Ұңғыма тереңдігі, м", en: "Well depth, m" },
  "check.depthHint": { ru: "Если не знаете — оставьте 15", kk: "Білмесеңіз — 15 қалдырыңыз", en: "If unsure, leave 15" },
  "check.trust": { ru: "Кто делает замер", kk: "Өлшемді кім жасайды", en: "Who takes the reading" },
  "trust.resident": { ru: "Житель", kk: "Тұрғын", en: "Resident" },
  "trust.volunteer": { ru: "Волонтёр по протоколу", kk: "Хаттама бойынша волонтёр", en: "Volunteer, by protocol" },
  "trust.lab": { ru: "Подтверждено лабораторией", kk: "Зертхана растаған", en: "Lab-confirmed" },
  "field.lead": {
    ru: "Делайте у колодца. Таймер можно поставить на паузу. Нужны: белый фильтр, воронка, мерная банка 1 л, краситель Нильский красный, синий или УФ-фонарик, тест-полоски.",
    kk: "Құдық басында жасаңыз. Таймерді тоқтатуға болады. Қажет: ақ сүзгі, құйғыш, 1 л өлшеуіш банка, Ніл қызылы бояуы, көк немесе УК шам, тест-жолақтар.",
    en: "Do it at the well. Timers can be paused. You need: a white filter, a funnel, a 1 L jar, Nile Red dye, a blue or UV torch, test strips.",
  },
  "field.t1": { ru: "Наберите ровно 1 л воды, слейте первые 10 секунд струи", kk: "Дәл 1 л су алыңыз, ағынның алғашқы 10 секундын төгіңіз", en: "Draw exactly 1 L, discard the first 10 seconds of flow" },
  "field.t2": { ru: "Пропустите воду через белый фильтр в воронке", kk: "Суды құйғыштағы ақ сүзгіден өткізіңіз", en: "Pass the water through the white filter in the funnel" },
  "field.t3": { ru: "Нанесите 3 капли красителя на фильтр", kk: "Сүзгіге 3 тамшы бояу тамызыңыз", en: "Put 3 drops of dye on the filter" },
  "field.t4": { ru: "Подождите, пока краситель впитается", kk: "Бояу сіңгенше күтіңіз", en: "Wait for the dye to soak in" },
  "field.t5": { ru: "В тёмном месте посветите синим фонариком и снимите фильтр сверху", kk: "Қараңғы жерде көк шаммен жарықтандырып, сүзгіні жоғарыдан түсіріңіз", en: "In the dark, light it with the blue torch and shoot the filter from above" },
  "field.start": { ru: "Старт", kk: "Бастау", en: "Start" },
  "field.pause": { ru: "Пауза", kk: "Үзіліс", en: "Pause" },
  "field.done": { ru: "Готово", kk: "Дайын", en: "Done" },
  "field.reset": { ru: "Сначала", kk: "Басынан", en: "Reset" },
  "photo.lead": {
    ru: "Сфотографируйте фильтр или загрузите снимок. Если фильтра нет под рукой — возьмите синтетический пример.",
    kk: "Сүзгіні суретке түсіріңіз немесе жүктеңіз. Сүзгі жоқ болса — синтетикалық мысалды алыңыз.",
    en: "Photograph the filter or upload a picture. No filter at hand? Use a synthetic example.",
  },
  "photo.take": { ru: "Снять или загрузить фото", kk: "Суретке түсіру не жүктеу", en: "Take or upload a photo" },
  "photo.examples": { ru: "Синтетические примеры", kk: "Синтетикалық мысалдар", en: "Synthetic examples" },
  "photo.threshold": { ru: "Порог свечения", kk: "Жарқырау шегі", en: "Glow threshold" },
  "photo.auto": { ru: "авто (Оцу)", kk: "авто (Оцу)", en: "auto (Otsu)" },
  "photo.count": { ru: "{n} частиц на фильтре", kk: "Сүзгіде {n} бөлшек", en: "{n} particles on the filter" },
  "photo.perL": { ru: "≈ {n} шт/л", kk: "≈ {n} дана/л", en: "≈ {n} per L" },
  "photo.rejected": { ru: "{n} пятен отброшено как пыль или блик", kk: "{n} дақ шаң не жылтыр ретінде алынып тасталды", en: "{n} spots dropped as dust or glare" },
  "photo.truth": { ru: "На синтетическом снимке нарисовано {n}", kk: "Синтетикалық суретте {n} салынған", en: "The synthetic photo has {n} drawn" },
  "photo.none": { ru: "Без фото — оценка только по полоскам", kk: "Суретсіз — тек жолақтар бойынша бағалау", en: "No photo — estimate from strips only" },
  "photo.analyzing": { ru: "Считаем частицы…", kk: "Бөлшектерді санап жатырмыз…", en: "Counting particles…" },
  "photo.error": { ru: "Не удалось открыть снимок. Попробуйте JPG или PNG.", kk: "Суретті ашу мүмкін болмады. JPG не PNG қолданып көріңіз.", en: "Couldn’t open the photo. Try a JPG or PNG." },
  "strips.lead": { ru: "Нажмите на квадрат, который ближе всего к цвету полоски через 60 секунд.", kk: "60 секундтан кейін жолақ түсіне ең жақын шаршыны басыңыз.", en: "Tap the square closest to the pad colour after 60 seconds." },
  "strips.nitrate": { ru: "Нитраты", kk: "Нитраттар", en: "Nitrates" },
  "strips.hardness": { ru: "Жёсткость", kk: "Кермектік", en: "Hardness" },
  "strips.ph": { ru: "Кислотность", kk: "Қышқылдық", en: "Acidity" },
  "strips.limit": { ru: "предел {v}", kk: "шегі {v}", en: "limit {v}" },
  "level.lead": {
    ru: "Раз в месяц опустите верёвку с метками до воды. Где колодцы мелеют, там ранний сигнал дефицита: к 2030 году Казахстану прогнозируют нехватку воды до 15 млрд м³.",
    kk: "Айына бір рет белгілері бар арқанды суға дейін түсіріңіз. Құдықтар тайыздаған жер — тапшылықтың ерте белгісі: 2030 жылға қарай Қазақстанда 15 млрд м³ дейін су тапшылығы болжанады.",
    en: "Once a month, lower a marked rope to the water. Where wells get shallower is an early deficit signal: Kazakhstan is forecast to lack up to 15 bn m³ of water by 2030.",
  },
  "level.depth": { ru: "От края до воды, м", kk: "Жиектен суға дейін, м", en: "Rim to water, m" },
  "level.skip": { ru: "Нет замера в этом месяце — оставьте поле пустым", kk: "Осы айда өлшем жоқ болса — өрісті бос қалдырыңыз", en: "No reading this month? Leave it empty" },

  // passport
  "pass.title": { ru: "Паспорт колодца", kk: "Құдық паспорты", en: "Well passport" },
  "pass.risk": { ru: "Индекс риска", kk: "Тәуекел индексі", en: "Risk index" },
  "pass.level.low": { ru: "Ниже соседей", kk: "Көршілерден төмен", en: "Below neighbours" },
  "pass.level.elevated": { ru: "Проверь ещё", kk: "Тағы тексер", en: "Check again" },
  "pass.level.high": { ru: "В лабораторию", kk: "Зертханаға", en: "Send to lab" },
  "pass.why": { ru: "Почему такой индекс", kk: "Неліктен мұндай индекс", en: "Why this index" },
  "pass.indicative": { ru: "Индикативный скрининг, не лаборатория", kk: "Индикативті скрининг, зертхана емес", en: "Indicative screening, not a lab" },
  "pass.readings": { ru: "Замеры", kk: "Өлшемдер", en: "Readings" },
  "pass.particles": { ru: "Частицы", kk: "Бөлшектер", en: "Particles" },
  "pass.nitrate": { ru: "Нитраты", kk: "Нитраттар", en: "Nitrates" },
  "pass.hardness": { ru: "Жёсткость", kk: "Кермектік", en: "Hardness" },
  "pass.ph": { ru: "pH", kk: "pH", en: "pH" },
  "pass.depth": { ru: "Глубина", kk: "Тереңдік", en: "Depth" },
  "pass.trust": { ru: "Доверие", kk: "Сенім", en: "Trust" },
  "pass.section": { ru: "Разрез у вашего колодца", kk: "Құдығыңыздағы қима", en: "Section at your well" },
  "pass.todo": { ru: "Что делать", kk: "Не істеу керек", en: "What to do" },
  "pass.cost": { ru: "Сколько это стоит за год", kk: "Бір жылға қанша тұрады", en: "What it costs per year" },
  "pass.bottled": { ru: "Бутилированная вода", kk: "Бөтелкедегі су", en: "Bottled water" },
  "pass.filter": { ru: "Фильтр, первый год", kk: "Сүзгі, бірінші жыл", en: "Filter, first year" },
  "pass.filterNext": { ru: "Фильтр, далее в год", kk: "Сүзгі, кейін жылына", en: "Filter, later per year" },
  "pass.payback": { ru: "Окупится за {n} мес.", kk: "{n} айда өзін ақтайды", en: "Pays back in {n} months" },
  "pass.noPayback": { ru: "При этих ценах фильтр не окупается", kk: "Бұл бағамен сүзгі өзін ақтамайды", en: "At these prices the filter doesn’t pay back" },
  "pass.prices": { ru: "Цены — оценка, поправьте под себя", kk: "Бағалар — болжам, өзіңізге түзетіңіз", en: "Prices are estimates; adjust them" },
  "pass.bottle19": { ru: "Бутыль 19 л, ₸", kk: "19 л бөтелке, ₸", en: "19 L bottle, ₸" },
  "pass.lpd": { ru: "Литров в день на семью", kk: "Отбасына күніне литр", en: "Litres per day" },
  "pass.filterCost": { ru: "Фильтр, ₸", kk: "Сүзгі, ₸", en: "Filter, ₸" },
  "pass.cartridge": { ru: "Картриджи в год, ₸", kk: "Жылына картридж, ₸", en: "Cartridges per year, ₸" },
  "pass.levels": { ru: "Уровень воды по месяцам", kk: "Айлар бойынша су деңгейі", en: "Water level by month" },
  "pass.levelsTrend": { ru: "За год вода ушла глубже на {d} м", kk: "Бір жылда су {d} м тереңдеді", en: "Water dropped {d} m over the year" },
  "pass.levelsStable": { ru: "Уровень стабилен", kk: "Деңгей тұрақты", en: "Level is stable" },
  "pass.print": { ru: "Сохранить PDF", kk: "PDF сақтау", en: "Save PDF" },
  "pass.onmap": { ru: "Показать на карте", kk: "Картада көрсету", en: "Show on map" },
  "pass.delete": { ru: "Удалить", kk: "Жою", en: "Delete" },
  "pass.notFound": { ru: "Такого колодца нет на этом устройстве.", kk: "Бұл құдық осы құрылғыда жоқ.", en: "This well isn’t on this device." },
  "pass.addLevel": { ru: "Добавить замер уровня", kk: "Деңгей өлшемін қосу", en: "Add a level reading" },
  "pass.relative": { ru: "Частиц больше, чем у {p}% соседей в радиусе 3 км ({k} скважин)", kk: "Бөлшектер 3 км радиустағы көршілердің {p}%-нан көп ({k} ұңғыма)", en: "More particles than {p}% of neighbours within 3 km ({k} wells)" },

  "factor.particles": { ru: "{n} частиц/л — больше, чем у {pct}% соседей ({k} скважин рядом)", kk: "{n} бөлшек/л — көршілердің {pct}%-нан көп (жанында {k} ұңғыма)", en: "{n} particles/L — more than {pct}% of {k} nearby wells" },
  "factor.nitrate": { ru: "Нитраты {v} мг/л при пределе {lim}", kk: "Нитраттар {v} мг/л, шегі {lim}", en: "Nitrates {v} mg/L against a {lim} limit" },
  "factor.source": { ru: "Выше по рельефу в {d} км: {name}, индекс подозрения {idx}", kk: "Бедер бойынша {d} км жоғарыда: {name}, күдік индексі {idx}", en: "{d} km upslope: {name}, suspicion index {idx}" },
  "factor.sourceNone": { ru: "Подозрительных объектов выше по рельефу не найдено", kk: "Бедер бойынша жоғарыда күдікті нысан табылмады", en: "No suspicious objects upslope" },
  "factor.chem": { ru: "Жёсткость {h} ммоль/л (предел {hl}), pH {ph}", kk: "Кермектік {h} ммоль/л (шегі {hl}), pH {ph}", en: "Hardness {h} mmol/L (limit {hl}), pH {ph}" },
  "factor.depth": { ru: "Скважина {d} м — мелкие колодцы уязвимее", kk: "Ұңғыма {d} м — таяз құдықтар осалырақ", en: "{d} m borehole — shallow wells are more exposed" },

  "todo.ro": { ru: "Обратный осмос: единственный бытовой способ убрать нитраты. Ставится на питьевой кран.", kk: "Кері осмос: нитраттарды кетірудің жалғыз тұрмыстық тәсілі. Ауыз су крандарына қойылады.", en: "Reverse osmosis: the only household way to remove nitrates. Fit it on the drinking tap." },
  "todo.carbon": { ru: "Угольный блок 0,5 мкм задерживает большинство частиц пластика.", kk: "0,5 мкм көмір блогы пластик бөлшектерінің көбін ұстайды.", en: "A 0.5 µm carbon block traps most plastic particles." },
  "todo.softener": { ru: "Умягчитель или картридж с ионообменной смолой — от жёсткости и накипи.", kk: "Кермектік пен қақ үшін жұмсартқыш немесе ион алмастырғыш картридж.", en: "A softener or ion-exchange cartridge for hardness and scale." },
  "todo.none": { ru: "Фильтр не нужен. Повторите тест через 3 месяца и весной, после паводка.", kk: "Сүзгі қажет емес. Тестті 3 айдан кейін және көктемде, тасқыннан кейін қайталаңыз.", en: "No filter needed. Repeat in 3 months and in spring, after the flood." },
  "todo.lab": { ru: "Отвезите пробу в лабораторию СЭС или партнёрский университет: высокий индекс — повод для настоящего анализа.", kk: "Сынаманы СЭС зертханасына немесе серіктес университетке апарыңыз: жоғары индекс — нақты талдауға себеп.", en: "Take a sample to the sanitary lab or a partner university: a high index warrants a real analysis." },
  "todo.appeal": { ru: "Рядом уже {n} проб с высоким риском — можно подать коллективное обращение.", kk: "Жанында жоғары тәуекелді {n} сынама бар — ұжымдық өтініш беруге болады.", en: "{n} high-risk samples nearby — you can file a collective appeal." },

  // map
  "map.title": { ru: "Карта проб", kk: "Сынама картасы", en: "Sample map" },
  "map.layers": { ru: "Слои", kk: "Қабаттар", en: "Layers" },
  "map.l.samples": { ru: "Пробы", kk: "Сынамалар", en: "Samples" },
  "map.l.isolines": { ru: "Изолинии частиц", kk: "Бөлшек изосызықтары", en: "Particle isolines" },
  "map.l.nitrate": { ru: "Изолинии нитратов", kk: "Нитрат изосызықтары", en: "Nitrate isolines" },
  "map.l.sources": { ru: "Возможные источники", kk: "Ықтимал көздер", en: "Possible sources" },
  "map.l.levels": { ru: "Где колодцы мелеют", kk: "Құдықтар қайда тайыздайды", en: "Where wells get shallower" },
  "map.trustFilter": { ru: "Уровень доверия", kk: "Сенім деңгейі", en: "Trust level" },
  "map.sources": { ru: "Рейтинг источников", kk: "Көздер рейтингі", en: "Source ranking" },
  "map.osm": { ru: "Загрузить объекты из OpenStreetMap", kk: "OpenStreetMap нысандарын жүктеу", en: "Load objects from OpenStreetMap" },
  "map.osmLoading": { ru: "Загружаем из OSM…", kk: "OSM-нан жүктеп жатырмыз…", en: "Loading from OSM…" },
  "map.osmDone": { ru: "Из OSM добавлено объектов: {n}", kk: "OSM-нан қосылған нысандар: {n}", en: "Added from OSM: {n}" },
  "map.osmErr": { ru: "OSM недоступен — показаны условные объекты", kk: "OSM қолжетімсіз — шартты нысандар көрсетілген", en: "OSM unavailable — model objects shown" },
  "map.idx": { ru: "индекс", kk: "индекс", en: "index" },
  "map.grad": { ru: "градиент", kk: "градиент", en: "gradient" },
  "map.up": { ru: "выше по стоку", kk: "ағыстан жоғары", en: "upslope" },
  "map.prox": { ru: "близость", kk: "жақындық", en: "proximity" },
  "map.formula": { ru: "индекс = 45% градиент + 30% выше по стоку + 25% близость", kk: "индекс = 45% градиент + 30% ағыстан жоғары + 25% жақындық", en: "index = 45% gradient + 30% upslope + 25% proximity" },
  "map.stats": { ru: "{n} проб · {h} с высоким риском · {m} ваших", kk: "{n} сынама · {h} жоғары тәуекел · {m} сіздікі", en: "{n} samples · {h} high-risk · {m} yours" },
  "map.legendRisk": { ru: "Индекс риска пробы", kk: "Сынама тәуекел индексі", en: "Sample risk index" },
  "map.open": { ru: "Открыть паспорт", kk: "Паспортты ашу", en: "Open passport" },
  "map.synthetic": { ru: "синтетика", kk: "синтетика", en: "synthetic" },
  "map.wells": { ru: "{n} скважин в радиусе 4 км", kk: "4 км радиуста {n} ұңғыма", en: "{n} wells within 4 km" },

  // wells list
  "wells.title": { ru: "Мои колодцы", kk: "Менің құдықтарым", en: "My wells" },
  "wells.empty": { ru: "Здесь появятся паспорта ваших колодцев. Первый тест займёт около 40 минут.", kk: "Мұнда құдықтарыңыздың паспорттары пайда болады. Алғашқы тест шамамен 40 минут алады.", en: "Your well passports will appear here. The first test takes about 40 minutes." },
  "wells.demo": { ru: "Или посмотрите паспорт синтетического колодца", kk: "Немесе синтетикалық құдық паспортын қараңыз", en: "Or look at a synthetic well’s passport" },

  // appeal
  "appeal.title": { ru: "Коллективное обращение", kk: "Ұжымдық өтініш", en: "Collective appeal" },
  "appeal.lead": { ru: "Когда в радиусе набирается 5+ проб с высоким риском, Tamshy собирает отчёт с картой и черновик обращения в акимат и СЭС.", kk: "Радиуста жоғары тәуекелді 5+ сынама жиналғанда, Tamshy картасы бар есеп пен әкімдік пен СЭС-ке өтініш жобасын жинайды.", en: "Once 5+ high-risk samples gather in an area, Tamshy assembles a report with the map and a draft appeal to the akimat and the sanitary service." },
  "appeal.area": { ru: "Центр участка", kk: "Аймақ орталығы", en: "Area centre" },
  "appeal.radius": { ru: "Радиус, км", kk: "Радиус, км", en: "Radius, km" },
  "appeal.count": { ru: "{h} из {n} проб в радиусе — высокий риск", kk: "Радиустағы {n} сынаманың {h}-і жоғары тәуекел", en: "{h} of {n} samples in range are high-risk" },
  "appeal.ready": { ru: "Порог 5 проб пройден — обращение можно подавать", kk: "5 сынама шегі өтті — өтініш беруге болады", en: "5-sample threshold met — the appeal can go out" },
  "appeal.notReady": { ru: "Нужно ещё {n} проб с высоким риском", kk: "Жоғары тәуекелді тағы {n} сынама керек", en: "{n} more high-risk samples needed" },
  "appeal.to": { ru: "Адресат", kk: "Алушы", en: "Addressee" },
  "appeal.toPh": { ru: "Аким сельского округа / руководитель СЭС", kk: "Ауылдық округ әкімі / СЭС басшысы", en: "Rural district akim / sanitary service head" },
  "appeal.from": { ru: "От кого", kk: "Кімнен", en: "From" },
  "appeal.fromPh": { ru: "Жители ул. Акжол, экоклуб школы №…", kk: "Ақжол к. тұрғындары, №… мектеп экоклубы", en: "Residents of Akzhol St, school no. … eco-club" },
  "appeal.generate": { ru: "Составить черновик", kk: "Жоба құрастыру", en: "Draft the letter" },
  "appeal.generating": { ru: "Составляем…", kk: "Құрастырып жатырмыз…", en: "Drafting…" },
  "appeal.ai": { ru: "Черновик написан ИИ по данным карты — проверьте факты перед отправкой.", kk: "Жобаны ЖИ карта деректері бойынша жазды — жіберер алдында фактілерді тексеріңіз.", en: "Drafted by AI from the map data — check the facts before sending." },
  "appeal.template": { ru: "Черновик собран по шаблону (без ИИ).", kk: "Жоба үлгі бойынша жиналды (ЖИ-сіз).", en: "Drafted from a template (no AI)." },
  "appeal.print": { ru: "Отчёт и обращение в PDF", kk: "Есеп пен өтініш PDF-те", en: "Report and appeal as PDF" },
  "appeal.copy": { ru: "Скопировать текст", kk: "Мәтінді көшіру", en: "Copy text" },
  "appeal.copied": { ru: "Скопировано", kk: "Көшірілді", en: "Copied" },
  "appeal.lang": { ru: "Язык письма", kk: "Хат тілі", en: "Letter language" },
  "appeal.synthetic": { ru: "Демо на синтетических данных: не отправляйте это письмо в акимат.", kk: "Синтетикалық деректердегі демо: бұл хатты әкімдікке жібермеңіз.", en: "Demo on synthetic data: do not send this letter to the akimat." },
  "appeal.table": { ru: "Пробы в отчёте", kk: "Есептегі сынамалар", en: "Samples in the report" },

  "kind.landfill": { ru: "Полигон", kk: "Полигон", en: "Landfill" },
  "kind.wastewater": { ru: "Очистные", kk: "Тазарту", en: "Wastewater" },
  "kind.industrial": { ru: "Промзона", kk: "Өнеркәсіп", en: "Industrial" },
  "kind.farmland": { ru: "Поля", kk: "Егістік", en: "Farmland" },
  "kind.livestock": { ru: "Ферма", kk: "Ферма", en: "Livestock" },

  "notfound.title": { ru: "Этого листа нет в атласе", kk: "Бұл парақ атласта жоқ", en: "This sheet isn’t in the atlas" },
  "notfound.back": { ru: "На главную", kk: "Басты бетке", en: "Back home" },
} satisfies Record<string, Entry>;

export type Key = keyof typeof D;

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  let s = D[key]?.[lang] ?? D[key]?.ru ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function useT() {
  const lang = useStore((s) => s.lang);
  return { lang, t: (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars) };
}

export function setLang(lang: Lang) {
  setState({ lang });
  document.documentElement.lang = lang;
}
