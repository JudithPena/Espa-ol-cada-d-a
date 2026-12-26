/* ================================================================ та же фраза в другой записи */
// Ученик часто пишет верный ответ чуть иначе, чем автор: «Hola, …», «Yo vivo…» вместо «Vivo…», «…, por favor»,
// «Mañana trabajo» вместо «Trabajo mañana», «32 años» вместо «treinta y dos años», всю фразу вместо пропуска.
// Здесь это описано один раз для всего курса. Правило: разбирается только то, что не меняет ни смысл, ни
// грамматику; слово, которого требует условие (gracias, por favor, артикль), остаётся обязательным.
const AF = (() => {
  const set = s => new Set(s.split(" "));
  const NUM = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split(" ");
  const TENS = { 3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa" };
  const HUND = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
  const words = n => n < 30 ? NUM[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? " y " + NUM[n % 10] : "")
    : n === 100 ? "cien" : n < 1000 ? HUND[Math.floor(n / 100)] + (n % 100 ? " " + words(n % 100) : "")
    : (n < 2000 ? "mil" : words(Math.floor(n / 1000)) + " mil") + (n % 1000 ? " " + words(n % 1000) : "");
  // Одно слово в двух написаниях.
  const SAME = { ud: "usted", vd: "usted", uds: "ustedes", vds: "ustedes", sr: "señor", sra: "señora", srta: "señorita", dr: "doctor", dra: "doctora",
                 quizás: "quizá", quizas: "quiza", kyiv: "kiev", kiiv: "kiev", quiosco: "kiosco", yogurt: "yogur" };
  const canon = t => (" " + t.split(" ").map(w => SAME[w] || w).join(" ") + " ")
    .replace(/ a (d[oó]nde) /g, " a$1 ").replace(/ en seguida /g, " enseguida ").replace(/ así que /g, " así que ").trim();
  // hablara = hablase, tuviera = tuviese: обе формы Imperfecto de Subjuntivo верны всегда.
  const NOT_VERB = set("para clara cara rara vara primera segunda espera manera madera cartera carretera camarera soltera frontera cualquiera afuera");
  const toSe = t => t.split(" ").map(w => w.length < 5 || NOT_VERB.has(w) ? w
    : w.replace(/^(.*(?:a|ie|[yjñ]e|u?e|[áé]))r(a|as|amos|ais|an)$/, (m, stem, end) => stem + "s" + end.replace(/^a/, "e"))).join(" ");

  // Кто говорит и кому: слова, по которым видно «ты» или «вы».
  const TU = /(^| )(tú|te|ti|tu|tus|contigo|puedes|podrías|tienes|quieres|sabes|eres|estás|vas|dime|dame|ponme|vives|haces|vienes|oye)( |$)/;
  const USTED = /(^| )(usted|ustedes|señor|señora|puede|podría|pueden|podrían|tiene|tienen|sabe|quiere|deme|póngame|dígame|tráigame|le|su|sus)( |$)/;
  const cyr = w => new RegExp(`(^|[^а-яё])(${w})(?![а-яё])`, "i");
  const RU = { yo: cyr("я|меня|мне|мной|мой|моя|моё|мои|себе"), él: cyr("он|его|ему"), ella: cyr("она|её|ей"), ellos: cyr("они|их|им"),
               usted: /«вы»|на вы(?![а-яё])|usted/i, formal: cyr("вы|вас|вам|ваш|ваша|ваше|ваши") };
  const CLITIC = set("no ya también tampoco siempre nunca casi solo me te se lo la le los las les nos os normalmente hoy ahora aún todavía");
  const YO_IRR = set("sé he hube fui vi di hice puse quise vine dije tuve estuve pude supe traje anduve conduje traduje");
  const EL_IRR = set("puso hizo quiso vino dijo tuvo estuvo pudo supo trajo anduvo condujo tradujo hubo cupo produjo redujo propuso supuso mantuvo obtuvo detuvo contuvo deshizo impuso compuso expuso sostuvo distrajo introdujo contrajo");
  const YO_OR_EL = /(aba|ía|iera|[yj]era|[^p]ara|iese|ase)$|^(iba|era|haya|esté|sea|vaya)$/;
  const person = v => v === "es" || EL_IRR.has(v) ? "él" : YO_IRR.has(v) || /(o|oy|é|í)$/.test(v) && !/^(no|lo|yo|como|cuando|pero|aquí|allí|así|café|sí)$/.test(v) ? "yo"
    : /(mos)$/.test(v) ? "nosotros" : /([áéí]is|ís|steis)$/.test(v) ? "vosotros" : /(as|es|ás|és|ste)$/.test(v) ? "tú"
    : /n$/.test(v) ? "ellos" : /[aáeéó]$/.test(v) ? "él" : "";
  // Не личная форма глагола: инфинитив, герундий, причастие, приказ со слитным местоимением, существительное.
  const PRESENT_IDO = set("mido pido decido olvido coincido despido divido impido cuido descuido resido presido");
  const NOT_PERSONAL = /[aeií]r(se|me|te|nos|os|lo|la|le|los|las|les)?$|(ando|iendo|yendo)$|[^n]ado$|(ada|id[oa]s?|ados|adas)$|[áéíóú][a-zñü]*(me|te|se|lo|la|le|nos|los|las|les)$/;
  const isVerb = (v, sure) => {
    if (YO_IRR.has(v) || PRESENT_IDO.has(v) || YO_OR_EL.test(v) && !sure) return true;
    if (NOT_PERSONAL.test(v)) return false;
    const pos = WORDS.get(FORMS[v])?.pos || WORDS.get(v)?.pos;
    return pos ? pos === "verb" : !sure && !COMMON_ES.has(v);
  };
  const LIKE_VERB = /^(gust|encant|duel|dol|interes|parec|apetec|qued|import|molest|falt|cuest)/;
  const PRON = { yo: "yo", tú: "tú", nosotros: "nosotros", nosotras: "nosotros", vosotros: "vosotros", vosotras: "vosotros",
                 él: "él", ella: "él", usted: "él", ellos: "ellos", ellas: "ellos", ustedes: "ellos" };
  // Подлежащее-местоимение согласовано с соседним глаголом: только тогда его можно и сказать, и опустить.
  function agrees(ws, i, ru, sure) {
    let j = i + 1;
    while (j < ws.length - 1 && CLITIC.has(ws[j])) j++;
    const want = PRON[ws[i]], next = ws[j] || "", prev = ws[i - 1] || "";
    if (PRON[ws[i + 1]] || LIKE_VERB.test(next) && ws.slice(i + 1, j).some(w => /^(me|te|le|nos|os|les)$/.test(w))) return false;
    const fits = v => v && isVerb(v, sure) && (person(v) === want && !(want === "yo" && ws[j - 1] === "se") || want === "él" && YO_OR_EL.test(v) || want === "yo" && YO_OR_EL.test(v) && RU.yo.test(ru));
    return fits(next) || i > 0 && fits(prev);
  }
  const withoutPron = (t, ru, may, sure) => {
    const ws = t.split(" "), out = [];
    ws.forEach((w, i) => { if (PRON[w] && ws.length > 1 && may(w) && agrees(ws, i, ru, sure)) out.push(ws.filter((_, k) => k !== i).join(" ")); });
    return out;
  };
  const LIKE = "(?:gust|encant|duel|dol|interes|parec|apetec|qued|import|molest|falt|cuest|da|cae|va)";
  const MI = new RegExp(`^((?:s[ií]|no|pero|pues) )?a (?:mí|ti|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes) ((?:no |también |tampoco |ya )?(?:me|te|le|nos|os|les) ${LIKE})`);
  const withoutMi = t => MI.test(t) ? [t.replace(MI, "$1$2")] : [];

  // Обстоятельство времени свободно стоит в начале и в конце простой фразы.
  const WHEN = ("hoy|ahora|ahora mismo|mañana|mañana por la mañana|mañana por la tarde|mañana por la noche|ayer|anoche|anteayer|normalmente|generalmente|a veces|"
    + "a menudo|todos los días|cada día|cada semana|esta mañana|esta tarde|esta noche|esta semana|este mes|este año|este verano|este fin de semana|los fines de semana|"
    + "la semana que viene|el año pasado|el mes pasado|la semana pasada|el mes que viene|el año que viene|en verano|en invierno|en otoño|en primavera|"
    + "por la mañana|por la tarde|por la noche|después|luego|también|"
    + ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"].map(d => `el ${d}|los ${/s$/.test(d) ? d : d + "s"}`).join("|")).split("|").sort((a, b) => b.length - a.length);
  function moved(t) {
    if (/(^| )(y|pero|porque|que|si|cuando|aunque|o|ni|sino|como)( |$)/.test(t)) return [];
    const pre = t.match(/^(sí|no(?= no )) /)?.[0] || "", body = t.slice(pre.length), out = [];
    for (const w of WHEN) {
      if (body.startsWith(w + " ") && body.split(" ").length - w.split(" ").length >= 1) { out.push(pre + body.slice(w.length + 1) + " " + w); break; }
    }
    for (const w of WHEN) {
      if (body.endsWith(" " + w)) { out.push(pre + w + " " + body.slice(0, -w.length - 1)); break; }
    }
    return out;
  }
  return { set, words, canon, toSe, TU, USTED, RU, PRON, agrees, withoutPron, withoutMi, moved };
})();

// Метки автора в also: {nombre}, {lugar}, {hora}, {fecha} — любое имя, место, время или дата в этой части ответа.
const AF_MONTHS = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre";
const AF_NUM = `(?:\\d{1,2}|${[...Array(60).keys()].slice(1).map(n => wFlat(AF.words(n))).sort((a, b) => b.length - a.length).join("|")}|una|veintiuna)`;
const AF_MARK = {
  nombre: "[a-zñü]+(?: [a-zñü]+)?", lugar: "(?:(?:el|la|los|las) )?[a-zñü]+(?: [a-zñü]+){0,2}",
  hora: `(?:a la una|a la 1|a las ${AF_NUM})(?: (?:y|menos) (?:media|cuarto|${AF_NUM})| \\d{2})?(?: en punto)?(?: de la (?:manana|mañana|tarde|noche))?`,
  fecha: `(?:primero|${AF_NUM}) de (?:${AF_MONTHS})`,
};
function matchesMark(pattern, typed) {
  const marks = [];
  const rx = wNormMarks(pattern).split(/\{(\w+)\}/).map((part, i) => i % 2 ? (marks.push(part), `(${AF_MARK[part]})`) : part.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("");
  const m = wFlat(wNorm(typed)).match(new RegExp(`^${rx}$`));
  // Имя и место — слово, которого нет в курсе как обычного: «Me llamo bien» именем не считается.
  return !!m && marks.every((k, i) => !["nombre", "lugar"].includes(k)
    || m[i + 1].split(" ").some(w => !["de", "el", "la", "los", "las"].includes(w) && !(FORMS[w] || COMMON_ES.has(w) || WORDS.get(w)?.srs)));
}
const wNormMarks = p => wFlat(p.split(/(\{\w+\})/).map((x, i) => i % 2 ? x : (/^\s/.test(x) ? " " : "") + wNorm(x) + (/\s$/.test(x) ? " " : "")).join(""));

// Пропуск: ученик написал слово вместе с соседними словами фразы или всю фразу целиком.
function aroundGap(st, got, all) {
  const text = String(st.q || "").replace(/<[^>]*>/g, " ").replace(/\([^)]*\)/g, " "), at = text.search(/_{2,}/);
  if (at < 0) return null;
  const latin = s => wNorm(s).split(" ").filter(Boolean);
  const before = latin(text.slice(0, at).split(/[А-Яа-яЁё→=]/).pop()), after = latin(text.slice(at).replace(/^_+/, "").split(/[А-Яа-яЁё→=]|_{2,}/)[0]);
  const gw = got.split(" ");
  for (const x of all) {
    const xw = wNorm(x).split(" "), extra = gw.length - xw.length;
    if (extra < 1) continue;
    for (let l = Math.min(extra, before.length); l >= 0; l--) {
      const r = extra - l;
      if (r > after.length) break;
      const full = [...before.slice(before.length - l), ...xw, ...after.slice(0, r)].join(" ");
      if (wFlat(full) === wFlat(got) && !accentChangesMeaning(full, got)) return { ok: true, almost: full !== got, match: x };
    }
  }
  return null;
}

// Необязательные слова вокруг фразы. Каждое снимается, только если подходит и к вопросу, и к найденному ответу.
function trims(raw, st, all) {
  const strip = s => String(s || "").replace(/<[^>]*>/g, " ");
  const line = st.line ? strip(st.line[1]) : "", q = strip(st.q), ru = q + " " + (st.line ? strip(st.line[2]) : ""), scene = line + " " + q;
  const asked = scene.match(/¿[^?]*\?/g) || [], last = asked[asked.length - 1] || "";
  const yesNo = !!last && !/^¿(?:[^,?]*, ?)?(?:a|de|con|en|por|para|desde|hasta)? ?(?:qué|quién|quiénes|cuál|cuáles|cómo|cuándo|cuánt[oa]s?|dónde|adónde)(?![a-záéíóúñ])/i.test(last);
  const names = new Set((scene.match(/(?<![a-záéíóúñ])[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+/g) || []).map(wNorm));
  const long = a => a.split(" ").length >= 3, isQ = a => /[¿?]/.test(a.raw);
  const please = a => all.some(x => /por favor/i.test(x)) || /попрос|закаж|пожалуйст|просьб/i.test(ru) || /(camarer|dependient|vendedor)[oa]?:/i.test(scene)
    || isQ(a) && /(^| )(puede|podría|puedes|podrías|pone|trae|da|dice|dónde|cuánto|hora|hay|tiene|nombre|teléfono|escribe|importa|importaría)( |$)/.test(a.t);
  const talk = !!st.line || asked.length > 0 || /спрос|ответьте|попрос|позовите|обратитесь|привет|здравствуй|собеседник|прохож/i.test(ru);
  const hello = a => long(a.t) && (talk || isQ(a)) && !/^(hola|adiós|hasta|buen[oa]s|chao|nos vemos|gracias|muchas|perdón)( |$)/.test(a.t);
  const OPEN = [
    [/^(?:hola|buenos días|buenas tardes|buenas noches|buenas|perdón|bueno|pues|vale|claro) /, hello],
    [/^(?:perdone|disculpe|oiga) /, a => hello(a) && (isQ(a) || please(a)) && !AF.TU.test(a.t)],
    [/^(?:perdona|disculpa|oye|mira) /, a => hello(a) && (isQ(a) || please(a)) && !AF.USTED.test(a.t) && !AF.RU.formal.test(ru)],
    [/^(?:señor|señora|señorita) /, a => long(a.t) && !AF.TU.test(a.t)],
    [/^sí /, a => yesNo && !/^(no|sí|hola|tampoco|nunca|nada|nadie|ningun[oa]|todavía no|aún no)( |$)/.test(a.t)],
    [/^no (?=no )/, () => yesNo],
    [/^por favor /, please],
  ];
  const CLOSE = [[/ por favor$/, please], [/ (?:muchas )?gracias$/, a => !!last && !isQ(a) && long(a.t)]];
  // Обращение по имени из условия: «Ana, …», «…, Ana».
  const call = raw.match(/^\s*[¿¡]?([A-Za-zÁÉÍÓÚÑáéíóúñ]+(?: [A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)\s*,/)?.[1], tail = raw.match(/,\s*([A-Za-zÁÉÍÓÚÑáéíóúñ]+(?: [A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)\s*[?!.]*\s*$/)?.[1];
  const named = w => !!w && wNorm(w).split(" ").every(x => names.has(x) || ["señor", "señora", "don", "doña"].includes(x)) && wNorm(w).split(" ").some(x => names.has(x) || /^señora?$/.test(x));
  const first = { t: wNorm(raw), need: [] }, out = [first];
  if (named(call)) out.push({ t: first.t.slice(wNorm(call).length + 1), need: [a => long(a.t)] });
  if (named(tail)) out.push({ t: first.t.slice(0, -wNorm(tail).length - 1), need: [a => long(a.t)] });
  // por favor можно поставить в начало, в середину и в конец просьбы.
  if (/(^| )por favor /.test(first.t)) out.push({ t: first.t.replace(/(^| )por favor /, "$1") + " por favor", need: [] });
  for (let i = 0; i < out.length && out.length < 24; i++) {
    const c = out[i];
    for (const [rx, ok] of [...OPEN, ...CLOSE]) {
      const t = c.t.replace(rx, "").trim();
      if (t && t !== c.t) out.push({ t, need: [...c.need, ok] });
    }
  }
  return { list: out, ru: q + " " + (st.line ? strip(st.line[2]) : "") };
}

// Ответ, равный одному из принимаемых: { ok, almost?, match } или null.
function sameAnswer(st, typed, all) {
  if (st.as || st.accents === "strict") return null;
  const got = wNorm(typed), marks = all.filter(x => x.includes("{"));
  const mark = marks.find(x => matchesMark(x, typed));
  if (mark) return { ok: true, match: typed.trim() };
  all = all.filter(x => !x.includes("{"));
  const gap = /_{2,}/.test(String(st.q || ""));
  if (gap) { const r = aroundGap(st, got, all); if (r) return r; }
  const dictation = !!st.say && all.some(x => ` ${wNorm(st.say)} `.includes(` ${wNorm(x)} `));
  const free = !gap && !dictation, q = String(st.q || "") + " " + (st.format || "");
  const { list, ru } = free ? trims(typed, st, all) : { list: [{ t: got, need: [] }], ru: q };
  // Все записи принимаемых ответов: ключ — без ударений, значение — запись и ответ, от которого она произошла.
  const forms = new Map(), one = all.every(x => !wNorm(x).includes(" "));
  const put = (t, a) => { const k = wFlat(t); if (!forms.has(k)) forms.set(k, { ...a, form: t }); };
  for (const raw of all) {
    const t = AF.canon(wNorm(raw)), a = { raw, t };
    const own = [t];
    if (free && !one) {
      if (!/местоимен|pronombre|подлежащ|sujeto/i.test(q)) own.push(...AF.withoutPron(t, ru, w => /^(yo|tú|nosotr[oa]s|vosotr[oa]s)$/.test(w)));
      own.push(...own.flatMap(AF.withoutMi));
      own.push(...own.flatMap(AF.moved));
    }
    for (const f of own) { put(f, a); const s = AF.toSe(f); if (s !== f) put(s, a); }
  }
  const usted = w => !/^usted/.test(w) || AF.RU.usted.test(ru) || AF.RU.formal.test(ru) || all.some(x => AF.USTED.test(wNorm(x)));
  const third = w => /^(él|ella|ellos|ellas)$/.test(w) ? AF.RU[w === "ellas" ? "ellos" : w].test(ru) || ` ${wNorm(q)} `.includes(` ${w} `) : true;
  // В пропуске местоимение уместно, только если он открывает фразу или оно подсказано: «(yo) ___».
  const opens = !gap || !/[a-záéíóúñ][^А-Яа-яЁё.!?…¿¡»→]*$/i.test(q.replace(/<[^>]*>/g, " ").split(/_{2,}/)[0].replace(/\([^)]*\)/g, " "));
  const digits = /\d/.test(got) && !/\d/.test(String(st.q || "")) && !/словами|прописью|буквами|en letras|con letras/i.test(q) && all.some(x => wNorm(x).split(" ").length > 2);
  for (const c of list) {
    const base = AF.canon(c.t), tries = [base];
    if (digits) tries.push(...tries.map(t => t.replace(/\d+/g, n => +n < 10000 ? AF.words(+n) : n)));
    if (digits) tries.push(...tries.map(t => t.replace(/uno(?= [a-zñ])/g, "un").replace(/veintiun(?= )/g, "veintiún")), ...tries.map(t => t.replace(/uno(?= [a-zñ])/g, "una").replace(/cientos(?= )/g, "cientas")));
    if (!dictation) {
      if (opens) tries.push(...tries.flatMap(t => AF.withoutPron(t, ru, w => usted(w) && third(w), !free || one)));
      if (free) { tries.push(...tries.flatMap(AF.withoutMi)); tries.push(...tries.flatMap(AF.moved)); }
    }
    for (const t of tries) {
      const f = forms.get(wFlat(t));
      if (!f || !c.need.every(ok => ok(f)) || accentChangesMeaning(f.form, t)) continue;
      return { ok: true, ...(f.form === t ? {} : { almost: true }), match: f.raw };
    }
  }
  return null;
}
