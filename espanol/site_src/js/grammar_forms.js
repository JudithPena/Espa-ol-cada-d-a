/* ================================================================ формы прошедших и будущих времён в свободном ответе */
// grammarForms(text) находит в испанском тексте формы пяти прошедших времён, futuro simple и ir a + инфинитив, а также ошибки в них. Нужна для заданий
// «Скажи о себе» и для пояснений к ошибкам ввода (вопросы с `mistakes`). Оцениваются только формы: ошибкой
// считается то, чего в испанском точно нет (*he escribido, *hació, *comia). Всё спорное функция не замечает.
// Возвращает {forms: [{tense, text, at, neg, who}], errors: [{text, fix, note}], soft: [{text, note}]};
// who — лица, которым подходит форма: 0 yo, 1 tú, 2 él, 3 nosotros, 4 vosotros, 5 ellos.
const GF_AR = 'hablar trabajar estudiar comprar llamar mirar escuchar viajar visitar cenar desayunar cocinar limpiar lavar duchar levantar acostar despertar preparar tomar esperar entrar quedar pasar pasear bailar cantar nadar jugar llegar pagar apagar sacar buscar tocar aparcar practicar explicar empezar almorzar cruzar organizar comenzar terminar acabar regresar ganar gastar gustar encantar encontrar olvidar dejar llevar ayudar celebrar alquilar reservar contar pensar cerrar sentar casar enamorar mudar trasladar invitar charlar enviar mandar caminar montar descansar probar recordar usar cambiar arreglar necesitar intentar presentar dibujar pintar firmar ahorrar alojar bañar peinar afeitar cuidar cortar tardar tirar robar saltar soñar mostrar volar matricular aprobar faltar enfadar preocupar alegrar llorar gritar besar abrazar felicitar regalar cargar colgar navegar entregar secar pescar colocar equivocar acercar alcanzar lanzar utilizar realizar tropezar costar quemar aterrizar despegar planchar fregar ordenar guardar calentar refugiar divorciar jubilar instalar apuntar bajar subrayar criar plantar crear sonar contestar preguntar echar enseñar acordar quitar parar tratar funcionar disfrutar cansar saludar fumar madrugar dedicar enterar imaginar comprobar chocar prestar girar escapar marchar mejorar participar entrenar asustar tranquilizar desmayar mojar resbalar pelear desear odiar nevar regar empujar atravesar avisar conectar descargar grabar graduar silenciar ladrar merendar aceptar acompañar animar apoyar aprovechar inventar mezclar esquiar acampar continuar marear frenar vomitar engordar adelgazar molestar interesar ocupar señalar rezar negar apostar examinar emocionar'.split(' ');
const GF_ER = 'comer beber correr aprender comprender vender entender perder volver nacer conocer parecer crecer meter coger recoger romper mover llover doler responder encender atender deber prometer esconder defender suspender devolver resolver ofrecer aparecer desaparecer soler convencer vencer escoger reconocer obedecer sorprender atrever morder recorrer agradecer merecer barrer coser toser depender proteger pertenecer permanecer amanecer anochecer torcer'.split(' ');
const GF_IR = 'vivir escribir abrir salir recibir subir decidir descubrir asistir compartir ocurrir discutir cubrir sufrir permitir existir añadir aburrir unir reunir partir describir interrumpir dirigir cumplir insistir aplaudir confundir repartir dividir imprimir admitir transmitir surgir exigir acudir prohibir consumir coincidir parir hundir resistir resumir inscribir'.split(' ');
// -ir с заменой гласной в 3-м лице: pedir → pidió, dormir → durmió.
const GF_IR_CHANGE = {pedir:'pid',servir:'sirv',repetir:'repit',seguir:'sigu',conseguir:'consigu',vestir:'vist',sentir:'sint',preferir:'prefir',divertir:'divirt',mentir:'mint',despedir:'despid',elegir:'elig',corregir:'corrig',medir:'mid',sugerir:'sugir',convertir:'convirt',rendir:'rind',competir:'compit',hervir:'hirv',advertir:'advirt',arrepentir:'arrepint',perseguir:'persigu',dormir:'durm',morir:'mur'};
const GF_Y = {leer:'le',creer:'cre',caer:'ca',oír:'o'};
const GF_UIR = ['construir','destruir','incluir','huir','contribuir','concluir'];
const GF_STRONG = {tener:'tuv',estar:'estuv',andar:'anduv',poder:'pud',poner:'pus',saber:'sup',haber:'hub',venir:'vin',querer:'quis',hacer:'hic',decir:'dij',traer:'traj',conducir:'conduj',traducir:'traduj',producir:'produj',obtener:'obtuv',mantener:'mantuv',proponer:'propus'};
const GF_DIPHTHONG = {cerrar:'cierr',pensar:'piens',empezar:'empiez',comenzar:'comienz',despertar:'despiert',sentar:'sient',calentar:'calient',fregar:'frieg',encender:'enciend',perder:'pierd',entender:'entiend',contar:'cuent',encontrar:'encuentr',costar:'cuest',acostar:'acuest',volver:'vuelv',devolver:'devuelv',mover:'muev',doler:'duel',llover:'lluev',jugar:'jueg',recordar:'recuerd',probar:'prueb',soñar:'sueñ',almorzar:'almuerz',mostrar:'muestr',volar:'vuel',colgar:'cuelg',dormir:'duerm',morir:'muer',sentir:'sient',preferir:'prefier',sonar:'suen',acordar:'acuerd',comprobar:'comprueb',nevar:'niev',regar:'rieg',atravesar:'atravies',merendar:'meriend',negar:'nieg',apostar:'apuest',morder:'muerd',torcer:'tuerc'};
// Другие чередования настоящего времени. В imperfecto основа та же, что в инфинитиве: *quierías, *juegaba, *pidía.
const GF_PRESENT = {...GF_DIPHTHONG,querer:'quier',poder:'pued',tener:'tien',venir:'vien',soler:'suel',pedir:'pid',servir:'sirv',repetir:'repit',seguir:'sigu',conseguir:'consigu',vestir:'vist',decir:'dic',elegir:'elig'};
const GF_PARTICIPLES = {hacer:'hecho',ver:'visto',escribir:'escrito',romper:'roto',morir:'muerto',abrir:'abierto',poner:'puesto',volver:'vuelto',decir:'dicho',cubrir:'cubierto',descubrir:'descubierto',resolver:'resuelto',devolver:'devuelto',describir:'descrito',inscribir:'inscrito',proponer:'propuesto'};
const GF_FALSE_PARTICIPLES = {hacido:'hacer',veído:'ver',veido:'ver',escribido:'escribir',rompido:'romper',morido:'morir',abrido:'abrir',ponido:'poner',volvido:'volver',decido:'decir',dicido:'decir',cubrido:'cubrir',descubrido:'descubrir',resolvido:'resolver',devolvido:'devolver',describido:'describir',inscribido:'inscribir',proponido:'proponer'};
const GF_FALSE_GERUNDS = {leiendo:['leyendo','leer'],oiendo:['oyendo','oír'],caiendo:['cayendo','caer'],creiendo:['creyendo','creer'],traiendo:['trayendo','traer'],construiendo:['construyendo','construir'],iendo:['yendo','ir'],dormiendo:['durmiendo','dormir'],moriendo:['muriendo','morir'],pediendo:['pidiendo','pedir'],deciendo:['diciendo','decir'],veniendo:['viniendo','venir'],sentiendo:['sintiendo','sentir'],serviendo:['sirviendo','servir'],seguiendo:['siguiendo','seguir'],vestiendo:['vistiendo','vestir'],repetiendo:['repitiendo','repetir'],divertiendo:['divirtiendo','divertir']};
// Особые основы futuro simple. Остальные глаголы берут целый инфинитив: comer → comeré, oír → oiré.
const GF_FUTURE = {haber:'habr',poder:'podr',saber:'sabr',querer:'querr',poner:'pondr',salir:'saldr',tener:'tendr',valer:'valdr',venir:'vendr',decir:'dir',hacer:'har',proponer:'propondr',obtener:'obtendr',mantener:'mantendr',deshacer:'deshar'};
const GF_FUTURE_ENDS = ['é', 'ás', 'á', 'emos', 'éis', 'án'];
// Формы без знака, которые совпадают с другими словами: «de veras», «la ira», «Irán», «una barrera».
const GF_NOT_FUTURE = new Set('vera veras ira iras iran barrera barreras solera soleras cosera quera queras podre'.split(' '));
const GF_IR_A = {voy:[0],vas:[1],va:[2],vamos:[3],vais:[4],van:[5]};
// Слова на -ar, -er, -ir после «voy a», которые не глаголы: «voy a ayer» никто не скажет, а «voy a Dakar» — да.
const GF_NOT_INFINITIVE = new Set('ayer bar mar hogar lugar par taller mujer azúcar alquiler altar militar escolar'.split(' '));
const GF_HABER = {he:[0],has:[1],ha:[2],hemos:[3],habéis:[4],han:[5]};
const GF_HABIA = {había:[0,2],habías:[1],habíamos:[3],habíais:[4],habían:[5]};
const GF_ESTABA = {estaba:[0,2],estabas:[1],estábamos:[3],estabais:[4],estaban:[5]};
const GF_SUBJECT = {yo:0,tú:1,él:2,ella:2,usted:2,nosotros:3,nosotras:3,vosotros:4,vosotras:4,ellos:5,ellas:5,ustedes:5};
const GF_MEANS = {yo:'«я»',tú:'«ты»',él:'«он»',ella:'«она»',usted:'вежливое «вы»',nosotros:'«мы»',nosotras:'«мы»',vosotros:'«вы» для друзей',vosotras:'«вы» для подруг',ellos:'«они»',ellas:'«они»',ustedes:'вежливое «вы» для нескольких людей'};
// Слова, после которых местоимение начинает новую часть фразы. После «como» и «que» — нет: «alguien como yo ha visto…».
const GF_CLAUSE = new Set('hoy ayer anoche pero porque cuando mientras entonces luego después también si'.split(' '));
const GF_GUSTAR = new Set('gustar encantar doler parecer costar faltar'.split(' '));
const GF_CLITICS = new Set('me te se nos os lo la los las le les'.split(' '));
const GF_ADVERBS = new Set('ya todavía aún siempre nunca también tampoco hoy ayer'.split(' '));
const GF_NEGATIVE = new Set('no nunca nadie nada tampoco jamás'.split(' '));
const GF_NOT_ABA = new Set('acaba acabas acaban graba grabas graban traba trabas traban haba habas alaba alabas alaban baba sílaba sílabas'.split(' '));
const GF_NOT_GERUND = new Set('cuando blando mando bando comando'.split(' '));
// Формы без знака ударения, которые в испанском значат другое: их ошибкой не считаем.
const GF_OTHER_WORDS = new Set('hacia sabia sabias seria serias medio media medias alegría alegrías presentía presentían venia tenias vistes bebé vení decí cree construyo destruyo incluyo huyo contribuyo concluyo cayo barrio'.split(' '));
// «Yo» без знака совпадает с существительным или другой частью речи: ошибка, только если рядом yo, me или ayer.
const GF_YO_WORDS = new Set('viaje tarde entre baile corte monte pase toque cruce firme peine alcance avance lance saque cante use tome deje cambie limpie robe salte falte grite bese cargue regale regrese compre presente alegre choque escape disfrute empuje acorde perdone'.split(' '));
const GF_NOTES = {
  accentAux: 'В этой форме haber нужен знак ударения.',
  clitic: 'Местоимение ставят перед формой haber, а не между ней и причастием.',
  no: 'No ставят перед формой haber, а не внутри пары.',
  inside: 'Между формой haber и причастием другие слова обычно не ставят.',
  ya: 'Ya обычно ставят перед формой haber или после причастия.',
  agree: 'После haber причастие не меняется: оно всегда оканчивается на -o.',
  infinitive: 'После haber нужно причастие, а не инфинитив.',
  finite: 'После haber нужно причастие, а не личная форма глагола.',
  gerundAfterHaber: 'После haber нужно причастие, а не форма на -ando или -iendo.',
  participleAccent: 'Причастия с гласной перед -ido пишутся с í.',
  gerundClitic: 'Когда местоимение присоединено к этой форме, нужен знак ударения.',
  estabaInfinitive: 'После estaba нужна форма на -ando или -iendo, а не инфинитив.',
  eraGerund: 'Процесс выражают через estar: с era такая форма не сочетается.',
  ia: 'В окончаниях -ía, -ías, -íamos, -ían знак ударения нужен во всех лицах.',
  abamos: 'В форме для nosotros ударение падает на третий слог от конца, поэтому нужен знак.',
  noAccentImperfecto: 'Здесь ударение и так падает на предпоследний слог, знак не нужен.',
  aba: 'Окончания -aba, -abas, -aban пишутся через b.',
  classIa: 'У глаголов на -er и -ir в imperfecto окончания -ía, -ías, -ían.',
  classAba: 'У глаголов на -ar в imperfecto окончания -aba, -abas, -aban.',
  iba: 'Imperfecto глагола ir пишется без h и через b.',
  stem: 'В imperfecto гласная в корне не меняется: основа та же, что в инфинитиве.',
  noHaber: 'Перед причастием нужна форма haber.',
  impersonal: 'Когда haber говорит, что что-то было или будет, форма одна, даже если предметов много.',
  accentEnding: 'В этой форме ударение падает на окончание, и его нужно отметить на письме.',
  accentStrong: 'Глаголы с особой основой в indefinido пишутся без знака ударения.',
  jota: 'После j в этой форме пишется -eron, без i.',
  present: 'Чередование гласных из настоящего времени в indefinido не сохраняется.',
  thirdOnly: 'Гласная в основе этого глагола меняется только в 3-м лице.',
  hiatus: 'В этой форме над í нужен знак ударения.',
  noHiatus: 'У глаголов на -uir в этой форме знак ударения не нужен.',
  yod: 'Между двумя гласными i в 3-м лице переходит в y.',
  car: 'Чтобы сохранить звук, в форме yo вместо c пишут qu.',
  gar: 'Чтобы сохранить звук, в форме yo после g пишут u.',
  zar: 'Перед e вместо z пишут c.',
  tuS: 'В форме tú в indefinido нет -s на конце.',
  classAr: 'У глаголов на -ar в indefinido окончания -é, -aste, -ó, -aron.',
  classEr: 'У глаголов на -er и -ir в indefinido окончания -í, -iste, -ió, -ieron.',
  futureAccent: 'В futuro simple знак ударения нужен во всех формах, кроме nosotros.',
  futureEmos: 'В форме nosotros futuro simple пишется без знака ударения.',
  futureStem: 'В futuro simple гласная в корне не меняется: основой служит инфинитив.',
  iraA: 'Между формой ir и инфинитивом нужен предлог a.',
  iraH: 'После формы ir стоит предлог a, без буквы h.',
  iraClitic: 'Местоимение ставят перед формой ir или присоединяют к инфинитиву, но не между a и инфинитивом.',
  iraFinite: 'После ir a нужен инфинитив, а не личная форма глагола.',
};
let gfTables = null;
const gfPlain = s => s.replace(/[áéíóú]/g, c => 'aeiou'['áéíóú'.indexOf(c)]);
function gfBuild() {
  const ok = new Map(), imperfect = new Map(), future = new Map(), wrong = new Map(), who = new Map(), past = {};
  const good = (form, inf, person) => { if (!ok.has(form)) ok.set(form, inf); (past[inf] ||= [])[person] ||= form; who.set(form, [...new Set([...(who.get(form) || []), person])]); };
  const bad = (form, fix, note) => { if (form !== fix && !wrong.has(form)) wrong.set(form, {fix, note}); };
  const later = [];   // неверные формы добавляем после всех верных: *sentó от sentir — верная форма от sentar
  const arStems = {}, iaStems = {};
  const yoOf = inf => {
    const stem = inf.slice(0, -2);
    return /car$/.test(inf) ? stem.slice(0, -1) + 'qué' : /gar$/.test(inf) ? stem + 'ué' : /zar$/.test(inf) ? stem.slice(0, -1) + 'cé' : stem + 'é';
  };
  for (const inf of GF_AR) {
    const s = inf.slice(0, -2), yo = yoOf(inf), forms = [yo, s + 'aste', s + 'ó', s + 'amos', s + 'asteis', s + 'aron'];
    arStems[s] = inf; forms.forEach((f, i) => good(f, inf, i));
    later.push(() => {
      bad(gfPlain(yo), yo, GF_NOTES.accentEnding);
      if (yo !== s + 'é') bad(s + 'é', yo, GF_NOTES[inf.slice(-3)]);
      bad(s + 'astes', s + 'aste', GF_NOTES.tuS);
      bad(s + 'í', yo, GF_NOTES.classAr); bad(s + 'ió', s + 'ó', GF_NOTES.classAr);
      bad(s + 'iste', s + 'aste', GF_NOTES.classAr); bad(s + 'ieron', s + 'aron', GF_NOTES.classAr);
    });
  }
  for (const inf of [...GF_ER, ...GF_IR]) {
    const s = inf.slice(0, -2), forms = [s + 'í', s + 'iste', s + 'ió', s + 'imos', s + 'isteis', s + 'ieron'];
    iaStems[s] = inf; forms.forEach((f, i) => good(f, inf, i));
    later.push(() => {
      bad(s + 'i', s + 'í', GF_NOTES.accentEnding); bad(s + 'io', s + 'ió', GF_NOTES.accentEnding);
      bad(s + 'istes', s + 'iste', GF_NOTES.tuS);
      bad(s + 'é', s + 'í', GF_NOTES.classEr); bad(s + 'ó', s + 'ió', GF_NOTES.classEr);
      bad(s + 'aste', s + 'iste', GF_NOTES.classEr); bad(s + 'aron', s + 'ieron', GF_NOTES.classEr);
    });
  }
  for (const [inf, third] of Object.entries(GF_IR_CHANGE)) {
    const s = inf.slice(0, -2);
    iaStems[s] = inf;
    [s + 'í', s + 'iste', third + 'ió', s + 'imos', s + 'isteis', third + 'ieron'].forEach((f, i) => good(f, inf, i));
    const note = `В 3-м лице у глагола ${inf} меняется гласная в основе.`;
    later.push(() => {
      bad(s + 'i', s + 'í', GF_NOTES.accentEnding); bad(third + 'io', third + 'ió', GF_NOTES.accentEnding);
      bad(s + 'istes', s + 'iste', GF_NOTES.tuS);
      bad(s + 'ió', third + 'ió', note); bad(s + 'io', third + 'ió', note); bad(s + 'ieron', third + 'ieron', note);
      ['í', 'iste', 'imos', 'isteis'].forEach(e => bad(third + e, s + e, GF_NOTES.thirdOnly));
    });
  }
  for (const [inf, s] of Object.entries(GF_Y)) {
    iaStems[s] = inf;
    [s + 'í', s + 'íste', s + 'yó', s + 'ímos', s + 'ísteis', s + 'yeron'].forEach((f, i) => good(f, inf, i));
    later.push(() => {
      bad(s + 'i', s + 'í', GF_NOTES.accentEnding);
      ['ste', 'mos', 'steis'].forEach(e => bad(s + 'i' + e, s + 'í' + e, GF_NOTES.hiatus));
      bad(s + 'yo', s + 'yó', GF_NOTES.accentEnding); bad(s + 'ió', s + 'yó', GF_NOTES.yod); bad(s + 'ieron', s + 'yeron', GF_NOTES.yod);
    });
  }
  // reír и sonreír: в 3-м лице rieron, sonrió. Форму rio («засмеялся») не берём: так же пишут río без знака.
  for (const [inf, s] of [['reír', 're'], ['sonreír', 'sonre']]) {
    iaStems[s] = inf;
    [s + 'í', s + 'íste', inf === 'reír' ? '' : 'sonrió', s + 'ímos', s + 'ísteis', s.slice(0, -1) + 'ieron'].forEach((f, i) => f && good(f, inf, i));
    later.push(() => ['ste', 'mos', 'steis'].forEach(e => bad(s + 'i' + e, s + 'í' + e, GF_NOTES.hiatus)));
  }
  for (const inf of GF_UIR) {
    const s = inf.slice(0, -2);
    iaStems[s] = inf;
    [s + 'í', s + 'iste', s + 'yó', s + 'imos', s + 'isteis', s + 'yeron'].forEach((f, i) => good(f, inf, i));
    later.push(() => {
      ['ste', 'mos', 'steis'].forEach(e => bad(s + 'í' + e, s + 'i' + e, GF_NOTES.noHiatus));
      bad(s + 'ió', s + 'yó', GF_NOTES.yod); bad(s + 'ieron', s + 'yeron', GF_NOTES.yod);
    });
  }
  for (const [inf, stem] of Object.entries(GF_STRONG)) {
    const s = inf.slice(0, -2), he = inf === 'hacer' ? 'hizo' : stem + 'o', they = stem + (/j$/.test(stem) ? 'eron' : 'ieron');
    const forms = [stem + 'e', stem + 'iste', he, stem + 'imos', stem + 'isteis', they];
    if (inf !== 'haber' && inf !== 'estar' && inf !== 'andar') iaStems[s] = inf;
    if (inf === 'estar' || inf === 'andar') arStems[s] = inf;
    forms.forEach((f, i) => good(f, inf, i));
    const note = `У глагола ${inf} в indefinido особая основа.`;
    later.push(() => {
      bad(stem + 'é', forms[0], GF_NOTES.accentStrong); bad(stem + 'ó', he, GF_NOTES.accentStrong); bad(stem + 'í', forms[0], GF_NOTES.accentStrong);
      bad(stem + 'istes', forms[1], GF_NOTES.tuS);
      if (/j$/.test(stem)) bad(stem + 'ieron', they, GF_NOTES.jota);
      if (inf === 'hacer') { bad('hizó', 'hizo', GF_NOTES.accentStrong); bad('hico', 'hizo', 'В форме él, ella перед o пишется z, а не c.'); bad('hició', 'hizo', note); }
      if (inf === 'haber') return;
      const regular = /ar$/.test(inf) ? ['é', 'aste', 'ó', null, 'asteis', 'aron'] : ['í', 'iste', 'ió', /er$/.test(inf) ? 'imos' : null, 'isteis', 'ieron'];
      regular.forEach((e, i) => { if (e && s + e !== 'esté') bad(s + e, forms[i], note); });
    });
  }
  for (const [inf, stem] of Object.entries(GF_DIPHTHONG)) {
    const own = [...ok].filter(([, v]) => v === inf).map(([f]) => f);
    later.push(() => {
      const [yo, tu, el, , , ellos] = own;
      const ends = /ar$/.test(inf) ? ['é', 'aste', 'ó', 'aron'] : ['í', 'iste', 'ió', 'ieron'];
      const soft = /gar$/.test(inf) ? stem + 'ué' : /zar$/.test(inf) ? stem.slice(0, -1) + 'cé' : null;
      [yo, tu, el, ellos].forEach((fix, i) => bad(stem + ends[i], fix, GF_NOTES.present));
      if (soft) bad(soft, yo, GF_NOTES.present);
    });
  }
  const fixed = {ir: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'], dar: ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'], ver: ['vi', 'viste', 'vio', 'vimos', 'visteis', 'vieron']};
  Object.entries(fixed).forEach(([inf, forms]) => forms.forEach((f, i) => good(f, inf, i)));
  later.push(() => {
    Object.entries({fuí: 'fui', fué: 'fue', dió: 'dio', vió: 'vio', ví: 'vi'}).forEach(([w, fix]) => bad(w, fix, 'Эта форма односложная и пишется без знака ударения.'));
    ['fuistes', 'distes', 'vistes'].forEach(w => bad(w, w.slice(0, -1), GF_NOTES.tuS));
    Object.entries({dé: 'di', dó: 'dio', daron: 'dieron', daste: 'diste'}).forEach(([w, fix]) => { if (w !== 'dé') bad(w, fix, 'Глагол dar в indefinido получает окончания глаголов на -er и -ir.'); });
  });
  // imperfecto
  for (const [s, inf] of Object.entries(iaStems)) {
    ['ía', 'ías', 'íamos', 'íais', 'ían'].forEach(e => imperfect.set(s + e, inf));
    later.push(() => {
      ['ía', 'ías', 'íamos', 'ían'].forEach(e => bad(s + gfPlain(e), s + e, GF_NOTES.ia));
      ['aba', 'abas', 'ábamos', 'aban'].forEach((e, i) => bad(s + e, s + ['ía', 'ías', 'íamos', 'ían'][i], GF_NOTES.classIa));
      ['iaba', 'iabas', 'iaban'].forEach((e, i) => bad(s + e, s + ['ía', 'ías', 'ían'][i], GF_NOTES.classIa));
    });
  }
  for (const s of Object.keys(arStems)) {
    ['aba', 'abas', 'ábamos', 'abais', 'aban'].forEach(e => imperfect.set(s + e, arStems[s]));
    later.push(() => {
      bad(s + 'abamos', s + 'ábamos', GF_NOTES.abamos);
      ['ava', 'avas', 'ávamos', 'avan'].forEach((e, i) => bad(s + e, s + ['aba', 'abas', 'ábamos', 'aban'][i], GF_NOTES.aba));
      bad(s + 'avamos', s + 'ábamos', GF_NOTES.aba);
      ['ába', 'ábas', 'ábais', 'ában'].forEach(e => bad(s + e, s + gfPlain(e), GF_NOTES.noAccentImperfecto));
      ['ía', 'ías', 'íamos', 'ían'].forEach((e, i) => bad(s + e, s + ['aba', 'abas', 'ábamos', 'aban'][i], GF_NOTES.classAba));
    });
  }
  for (const [inf, stem] of Object.entries(GF_PRESENT)) {
    const s = inf.slice(0, -2), ends = /ar$/.test(inf) ? ['aba', 'abas', 'ábamos', 'aban'] : ['ía', 'ías', 'íamos', 'ían'];
    later.push(() => ends.forEach(e => { bad(stem + e, s + e, GF_NOTES.stem); if (/^í/.test(e)) bad(stem + gfPlain(e), s + e, GF_NOTES.stem); }));
  }
  ['era', 'eras', 'éramos', 'erais', 'eran'].forEach(f => imperfect.set(f, 'ser'));
  ['iba', 'ibas', 'íbamos', 'ibais', 'iban'].forEach(f => imperfect.set(f, 'ir'));
  ['veía', 'veías', 'veíamos', 'veíais', 'veían'].forEach(f => imperfect.set(f, 'ver'));
  later.push(() => {
    bad('eramos', 'éramos', GF_NOTES.abamos); bad('ibamos', 'íbamos', GF_NOTES.abamos);
    Object.entries({éra: 'era', érais: 'erais', éran: 'eran', íba: 'iba', íbais: 'ibais', íban: 'iban'}).forEach(([w, fix]) => bad(w, fix, GF_NOTES.noAccentImperfecto));
    ['hiba', 'hibas', 'hiban'].forEach(w => bad(w, w.slice(1), GF_NOTES.iba));
    Object.entries({ivas: 'ibas', ivamos: 'íbamos', ivan: 'iban'}).forEach(([w, fix]) => bad(w, fix, GF_NOTES.iba));
    ['veia', 'veias', 'veiamos', 'veian'].forEach(w => bad(w, w.replace('i', 'í'), GF_NOTES.ia));
    Object.entries({havía: 'había', havia: 'había', havían: 'habían', havian: 'habían'}).forEach(([w, fix]) => bad(w, fix, 'Глагол haber пишется через b.'));
    Object.entries({estava: 'estaba', estavas: 'estabas', estavan: 'estaban'}).forEach(([w, fix]) => bad(w, fix, GF_NOTES.aba));
  });
  // futuro simple
  const futureOf = inf => GF_FUTURE[inf] || inf.replace(/ír$/, 'ir');
  for (const inf of new Set([...ok.values(), ...imperfect.values(), 'ser', 'ir', 'valer', 'deshacer'])) {
    const stem = futureOf(inf), plain = inf.replace(/ír$/, 'ir');
    GF_FUTURE_ENDS.forEach((e, i) => future.set(stem + e, {inf, person: i}));
    later.push(() => {
      const spoiled = [];
      if (stem !== plain) spoiled.push([plain, `У глагола ${inf} в futuro simple особая основа.`]);
      if (/ndr$|ldr$/.test(stem)) spoiled.push([stem.replace(/dr$/, 'r'), `У глагола ${inf} в futuro simple появляется d.`]);
      if (GF_PRESENT[inf]) spoiled.push([GF_PRESENT[inf] + inf.slice(-2), GF_NOTES.futureStem]);
      GF_FUTURE_ENDS.forEach((e, i) => {
        const fix = stem + e, bare = stem + gfPlain(e);
        // Hablara и hablaran — сослагательное наклонение, их не трогаем.
        if (bare !== fix && !(/ar$/.test(stem) && !GF_FUTURE[inf] && /^a/.test(gfPlain(e))) && !GF_NOT_FUTURE.has(bare)) bad(bare, fix, GF_NOTES.futureAccent);
        if (i === 3) bad(stem + 'émos', fix, GF_NOTES.futureEmos);
        for (const [root, note] of spoiled) {
          if (root + e !== 'queremos' && root + e !== 'queréis') bad(root + e, fix, note);
          if (e !== 'emos' && !GF_NOT_FUTURE.has(root + gfPlain(e)) && !/^(?:queres|quereis|quiera|quieras|quieran)$/.test(root + gfPlain(e)) && !/ar$/.test(root)) bad(root + gfPlain(e), fix, note);
        }
      });
    });
  }
  later.forEach(add => add());
  for (const form of [...wrong.keys()]) if (ok.has(form) || imperfect.has(form) || future.has(form) || GF_OTHER_WORDS.has(form)) wrong.delete(form);
  const verbs = new Set([...ok.values(), ...imperfect.values(), 'ser', 'ir']), irregular = new Map(Object.entries(GF_PARTICIPLES).map(([inf, p]) => [p, inf]));
  // Причастия знакомых глаголов: «yo comido» — пропущен haber, а «yo cuido» и «yo visto» — настоящее время.
  const participles = new Map([...irregular].filter(([p]) => p !== 'visto'));
  Object.entries(arStems).forEach(([s, inf]) => participles.set(s + 'ado', inf));
  Object.entries(iaStems).forEach(([s, inf]) => { const p = s + (/[aeo]$/.test(s) ? 'ído' : 'ido'); if (!GF_PARTICIPLES[inf] && !GF_FALSE_PARTICIPLES[p]) participles.set(p, inf); });
  return {ok, imperfect, future, futureOf, wrong, verbs, who, past, irregular, participles};
}
// Причастие: {ok:true} либо {fix, note}; null — это не причастие и не попытка его образовать.
function gfParticiple(word) {
  const {irregular} = gfTables;
  if (GF_FALSE_PARTICIPLES[word]) return {fix: GF_PARTICIPLES[GF_FALSE_PARTICIPLES[word]], note: `У глагола ${GF_FALSE_PARTICIPLES[word]} особое причастие, по общему правилу оно не образуется.`};
  const special = w => irregular.has(w) || /(?:scrito|hecho|puesto|vuelto|suelto|visto|bierto|frito|impreso)$/.test(w);
  if (special(word)) return {ok: true};
  const base = word.replace(/(?:a|os|as)$/, 'o');
  if (base !== word && special(base)) return {fix: base, note: GF_NOTES.agree};
  if (/^(?:le|o|ca|cre|tra|re|sonre)ido$/.test(word)) return {fix: word.replace(/ido$/, 'ído'), note: GF_NOTES.participleAccent};
  if (/(?:ado|ido|ído)$/.test(word) && word.length > 3 && word !== 'ruido' || word === 'ido') return {ok: true};
  if (/(?:ad|id|íd)(?:a|os|as)$/.test(word) && word.length > 4) return {fix: base, note: GF_NOTES.agree};
  return null;
}
function gfFromInfinitive(inf) {
  return GF_PARTICIPLES[inf] || (/ar$/.test(inf) ? inf.slice(0, -2) + 'ado' : /[aeo][eí]r$/.test(inf) ? inf.slice(0, -2) + 'ído' : inf.slice(0, -2) + 'ido');
}
// Инфинитив без местоимений на конце: ducharme → duchar, regalárselo → regalar.
function gfBareInfinitive(word) {
  const cut = word.match(/^(\p{L}*?[aeiáéí]r)(?:me|te|se|nos|os|lo|la|los|las|le|les){1,2}$/u)?.[1];
  if (!cut) return word;
  return gfTables.verbs.has(cut) ? cut : gfPlain(cut);
}
const gfInfinitive = word => gfTables.verbs.has(word.replace(/(?<=r)(?:me|te|se|nos)$/, ''));
// Герундий: {ok:true}, {fix, note} или null.
function gfGerund(word) {
  if (GF_NOT_GERUND.has(word)) return null;
  if (GF_FALSE_GERUNDS[word]) return {fix: GF_FALSE_GERUNDS[word][0], note: `У глагола ${GF_FALSE_GERUNDS[word][1]} в форме на -iendo меняется основа.`};
  if (/(?:ando|iendo|yendo)$/.test(word) && word.length > 4 || word === 'yendo') return {ok: true};
  if (/(?:ándo|iéndo|yéndo)(?:me|te|se|nos|os|lo|la|los|las|le|les){1,2}$/.test(word)) return {ok: true};
  const bare = word.match(/^(\p{L}*?)(ando|iendo|yendo)((?:me|te|se|nos|os|lo|la|los|las|le|les){1,2})$/u);
  if (bare) return {fix: bare[1] + {ando: 'ándo', iendo: 'iéndo', yendo: 'yéndo'}[bare[2]] + bare[3], note: GF_NOTES.gerundClitic};
  return null;
}
function grammarForms(text) {
  gfTables ||= gfBuild();
  const {ok, imperfect, future, futureOf, wrong, who, past, participles} = gfTables, source = String(text || '').normalize('NFC');
  const tokens = [...source.matchAll(/[\p{L}\p{M}]+/gu)].map(m => ({w: m[0].toLocaleLowerCase('es'), raw: m[0], at: m.index, end: m.index + m[0].length}));
  const forms = [], errors = [], soft = [];
  const joined = i => i < tokens.length && i > 0 && /^\s+$/.test(source.slice(tokens[i - 1].end, tokens[i].at));
  const slice = (a, b) => source.slice(tokens[a].at, tokens[b].end);
  const negated = i => { for (let k = i - 1; k >= 0 && k >= i - 3 && joined(k + 1); k--) if (GF_NEGATIVE.has(tokens[k].w)) return true; return false; };
  const error = (a, b, fix, note) => errors.push({text: slice(a, b), fix, note});
  const small = w => GF_CLITICS.has(w) || w === 'no' || GF_ADVERBS.has(w);
  // Местоимение-подлежащее в начале фразы перед глаголом i: {k, person, also}. Во всех спорных случаях — null.
  const subject = i => {
    let k = i - 1;
    while (k >= 0 && joined(k + 1) && small(tokens[k].w)) k--;
    if (k < 0 || !joined(k + 1) || GF_SUBJECT[tokens[k].w] === undefined) return null;
    const pronoun = tokens[k].w, before = k && joined(k) ? tokens[k - 1].w : '';
    const mine = before === 'y' && pronoun === 'yo' && !tokens.slice(Math.max(0, k - 5), k).some(t => t.w === 'entre');   // Marta y yo hemos…
    return !before || GF_CLAUSE.has(before) || mine ? {k, pronoun, person: GF_SUBJECT[pronoun], also: mine ? [3] : []} : null;
  };
  const inPerson = (verb, person) => {
    for (const set of [GF_HABER, GF_HABIA, GF_ESTABA]) if (set[verb]) return Object.keys(set).find(f => set[f].includes(person));
    if (GF_IR_A[verb]) return Object.keys(GF_IR_A)[person];
    if (future.has(verb)) return futureOf(future.get(verb).inf) + GF_FUTURE_ENDS[person];
    if (past[ok.get(verb)]) return past[ok.get(verb)][person];
    const irregular = [['era', 'eras', 'era', 'éramos', 'erais', 'eran'], ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban']].find(f => f.includes(verb));
    return irregular ? irregular[person] : /aba|ába/.test(verb) ? verb.replace(/(?:aba[sn]?|ábamos|abais)$/, ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'][person]) : verb.replace(/ía(?:s|n|mos|is)?$/, ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'][person]);
  };
  // «Yo fue», «ella he comido»: лицо глагола спорит с местоимением. «Yo me gustó» — особый случай.
  const agrees = (a, b, verb, persons, inf) => {
    const s = subject(a);
    if (!s || persons.includes(s.person) || s.also.some(p => persons.includes(p))) return true;
    const middle = source.slice(tokens[s.k].end, tokens[a].at), rest = source.slice(tokens[a].end, tokens[b].end);
    if (GF_GUSTAR.has(inf) && middle.trim().split(/\s+/).includes(['me', 'te', 'le', 'nos', 'os', 'les'][s.person])) {
      const to = {yo: 'a mí', tú: 'a ti'}[s.pronoun] || `a ${s.pronoun}`;
      error(s.k, b, to + source.slice(tokens[s.k].end, tokens[b].end), `Глагол ${inf} говорит о предмете, а человека называют через a.`);
    } else error(s.k, b, tokens[s.k].raw + middle + inPerson(verb, s.person) + rest, `${tokens[s.k].raw} — это ${GF_MEANS[s.pronoun]}, а форма говорит о другом лице.`);
    return false;
  };
  const personsOf = w => GF_HABER[w] || GF_HABIA[w] || GF_ESTABA[w] || GF_IR_A[w] || (future.has(w) && [future.get(w).person]) || who.get(w) || (/(?:aba|ía|era|iba)$/.test(w) ? [0, 2] : /s$/.test(w) ? /mos$/.test(w) ? [3] : /is$/.test(w) ? [4] : [1] : [5]);
  const form = (tense, a, b = a) => {
    const verb = tokens[a].w, persons = personsOf(verb), last = tokens[b].w, inf = ok.get(verb) || imperfect.get(verb) || future.get(verb)?.inf || participles.get(last);
    if (!(a === b && /^hab/.test(verb)) && !agrees(a, b, verb, persons, inf)) return;
    forms.push({tense, text: slice(a, b), at: tokens[a].at, neg: negated(a), who: persons});
  };
  // Инфинитив после «voy a»: знакомый глагол или любое слово на -ar, -er, -ir с местоимениями на конце.
  const toInfinitive = k => {
    if (!joined(k)) return null;
    const {w, raw} = tokens[k], bare = gfBareInfinitive(w);
    return gfTables.verbs.has(bare) || /^\p{L}+(?:ar|er|[ií]r)$/u.test(bare) && raw === w && !GF_NOT_INFINITIVE.has(bare) ? bare : null;
  };
  for (let i = 0; i < tokens.length; i++) {
    if (GF_IR_A[tokens[i].w]) {   // voy a comer
      const verb = tokens[i].w, next = joined(i + 1) ? tokens[i + 1].w : '';
      if (next === 'a' || next === 'ha' || next === 'á') {
        let j = i + 2;
        while (joined(j) && GF_CLITICS.has(tokens[j].w)) j++;
        if (toInfinitive(j)) {
          const between = tokens.slice(i + 2, j).map(t => t.w);
          if (between.length) error(i, j, `${between.join(' ')} ${verb} a ${tokens[j].w}`, GF_NOTES.iraClitic);
          else if (next !== 'a') error(i, j, `${verb} a ${tokens[j].w}`, GF_NOTES.iraH);
          else form('ir_a', i, j);
          i = j; continue;
        }
        if (j === i + 2 && joined(j) && future.has(tokens[j].w)) { error(i, j, `${verb} a ${future.get(tokens[j].w).inf}`, GF_NOTES.iraFinite); i = j; continue; }
      } else if (next && gfTables.verbs.has(gfBareInfinitive(next))) { error(i, i + 1, `${verb} a ${next}`, GF_NOTES.iraA); i++; continue; }
      continue;
    }
    const {w} = tokens[i], accentless = {habeis: 'habéis', habia: 'había', habias: 'habías', habiamos: 'habíamos', habian: 'habían', hé: 'he', há: 'ha', hás: 'has', hán: 'han'}[w];
    const aux = accentless || w, haber = GF_HABER[aux] ? 'perfecto' : GF_HABIA[aux] ? 'pluscuamperfecto' : null;
    if (haber) {
      const between = [];
      let j = i + 1;
      while (joined(j) && (GF_CLITICS.has(tokens[j].w) || tokens[j].w === 'no' || GF_ADVERBS.has(tokens[j].w))) between.push(tokens[j++]);
      const target = joined(j) ? tokens[j].w : '', participle = target && gfParticiple(target), infinitive = target && gfInfinitive(target);
      const things = participle?.note === GF_NOTES.agree && ['había', 'habían'].includes(aux) && !between.length;   // había comida — «была еда»
      if (participle && !things && (participle.ok || between.length === 0 || between.every(t => t.w !== 'la' && t.w !== 'las' && t.w !== 'los'))) {
        const right = participle.fix || target;
        const words = between.map(t => t.w), ya = words.join() === 'ya';   // he ya comido — редкий, но верный порядок
        if (between.length && !ya) {
          const note = words.every(x => GF_CLITICS.has(x)) ? 'clitic' : words.every(x => x === 'no') ? 'no' : 'inside';
          error(i, j, `${words.join(' ')} ${aux} ${right}`, GF_NOTES[note]);
        } else if (participle.fix) error(i, j, `${aux} ${right}`, participle.note);
        else if (accentless) error(i, j, `${aux} ${right}`, /^h[éá]/.test(w) ? 'Эта форма haber односложная и пишется без знака ударения.' : GF_NOTES.accentAux);
        else if (target === 'habido' && ['han', 'habían'].includes(aux)) error(i, j, `${aux.slice(0, -1)} habido`, GF_NOTES.impersonal);
        else {
          form(haber, i, j);
          if (ya) soft.push({text: slice(i, j), note: GF_NOTES.ya});
        }
        i = j; continue;
      }
      if (!between.length && target && target !== 'de') {
        const bare = target.replace(/(?<=r)(?:me|te|se|nos)$/, '');
        if (infinitive) { error(i, j, `${aux} ${gfFromInfinitive(bare)}`, GF_NOTES.infinitive); i = j; continue; }
        if (gfGerund(target)?.ok) { error(i, j, `${aux} + причастие`, GF_NOTES.gerundAfterHaber); i = j; continue; }
        if (haber === 'perfecto' && (ok.has(target) && !/(?:amos|imos)$/.test(target) || wrong.has(target))) {
          const inf = ok.get(target) || ok.get(wrong.get(target).fix);
          error(i, j, `${aux} ${inf ? gfFromInfinitive(inf) : '+ причастие'}`, GF_NOTES.finite); i = j; continue;
        }
      }
      if (haber === 'pluscuamperfecto') {
        if (accentless) error(i, i, aux, GF_NOTES.ia);
        else if (aux === 'habían' && target && target !== 'de' && !things) error(i, i, 'había', GF_NOTES.impersonal);
        else form('imperfecto', i);
      } else if (w === 'habeis') error(i, i, 'habéis', GF_NOTES.accentAux);
      continue;
    }
    if (GF_ESTABA[w] || w === 'estabamos') {
      let j = i + 1;
      while (joined(j) && GF_ADVERBS.has(tokens[j].w)) j++;
      const target = joined(j) ? tokens[j].w : '', gerund = target && gfGerund(target), right = w === 'estabamos' ? 'estábamos' : w;
      if (gerund) {
        if (gerund.fix) error(i, j, `${right} ${gerund.fix}`, gerund.note);
        else if (right !== w) error(i, j, `${right} ${target}`, GF_NOTES.abamos);
        else form('estaba', i, j);
        i = j; continue;
      }
      if (j === i + 1 && target && gfInfinitive(target)) {
        const inf = target.replace(/(?:me|te|se|nos)$/, ''), stem = inf.slice(0, -2);
        const known = Object.values(GF_FALSE_GERUNDS).find(([, v]) => v === inf)?.[0];
        error(i, j, `${right} ${known || stem + (/ar$/.test(inf) ? 'ando' : 'iendo')}`, GF_NOTES.estabaInfinitive); i = j; continue;
      }
      if (right !== w) error(i, i, right, GF_NOTES.abamos); else form('imperfecto', i);
      continue;
    }
    if (['era', 'eras', 'éramos', 'eran'].includes(w) && joined(i + 1) && gfGerund(tokens[i + 1].w)?.ok) {
      error(i, i + 1, `${{era: 'estaba', eras: 'estabas', éramos: 'estábamos', eran: 'estaban'}[w]} ${tokens[i + 1].w}`, GF_NOTES.eraGerund); i++; continue;
    }
    if (w === 'hubieron') { error(i, i, 'hubo', GF_NOTES.impersonal); continue; }
    if (future.has(w)) {
      const target = joined(i + 1) ? tokens[i + 1].w : '';
      if (/^habr/.test(w) && target && gfParticiple(target)?.ok) { form('futuro', i, i + 1); i++; continue; }   // habrá llegado
      if (w === 'habrán') { error(i, i, 'habrá', GF_NOTES.impersonal); continue; }
      form('futuro', i);
      let k = i - 1;
      while (k >= 0 && joined(k + 1) && small(tokens[k].w)) k--;
      if (k >= 0 && joined(k + 1) && tokens[k].w === 'cuando') soft.push({text: slice(k, i), note: 'О будущем после cuando ставят сослагательное наклонение, а не futuro. В вопросе «когда» пишется cuándo.'});
      continue;
    }
    const before = i && joined(i) ? tokens[i - 1].w : '';
    if (participles.has(w)) {   // «yo comido», «me levantado», «hoy trabajado»: пропущен haber
      const s = subject(i);
      if (s) error(s.k, i, `${source.slice(tokens[s.k].at, tokens[i].at)}${Object.keys(GF_HABER)[s.person]} ${w}`, GF_NOTES.noHaber);
      else if (['me', 'te', 'se', 'nos', 'os'].includes(before) || before === 'hoy' && !(i > 1 && joined(i - 1))) error(i - 1, i, `${before} + haber + ${w}`, GF_NOTES.noHaber);
      continue;
    }
    if (w === 'hacia' && joined(i + 1) && ['frío', 'frio', 'calor', 'viento', 'buen', 'mal'].includes(tokens[i + 1].w)) { error(i, i, 'hacía', GF_NOTES.ia); continue; }
    if (w === 'iva' && joined(i + 1) && ['a', 'al'].includes(tokens[i + 1].w)) { error(i, i, 'iba', GF_NOTES.iba); continue; }
    if (imperfect.has(w) || /^\p{L}{2,}(?:aba|abas|ábamos|abais|aban)$/u.test(w) && !GF_NOT_ABA.has(w) && !wrong.has(w)) { form('imperfecto', i); continue; }
    if (ok.has(w)) {
      // «Вино» и «костюм» — не глаголы: перед ними артикль или предлог.
      if (['vino', 'traje'].includes(w) && ['el', 'un', 'de', 'del', 'con', 'mi', 'tu', 'su', 'este', 'ese'].includes(before)) continue;
      form('indefinido', i); continue;
    }
    if (!wrong.has(w)) continue;
    const {fix, note} = wrong.get(w);
    if (/e$/.test(w) && fix === w.slice(0, -1) + 'é') {   // *trabaje: это и сослагательное, и существительное вроде viaje
      const near = tokens.slice(Math.max(0, i - 5), i).map(t => t.w), next = tokens[i + 1]?.w;
      // «Ayer entre las ocho y las nueve», «ayer tarde» — обычные слова, а не формы entrar и tardar.
      if (GF_YO_WORDS.has(w) && !(w === 'entre' || w === 'tarde' ? ['yo', 'me'] : ['yo', 'me', 'ayer', 'anoche']).includes(before)) continue;
      if (next === 'usted' || near.some(x => ['que', 'ojalá', 'quizá', 'quizás', 'cuando'].includes(x))) continue;
    }
    error(i, i, fix, note);
  }
  for (const m of source.matchAll(/[^.!?\n]+/g)) {   // ayer и другие закрытые отрезки: в Испании с ними indefinido
    const inside = forms.filter(f => f.at >= m.index && f.at < m.index + m[0].length);
    const marker = m[0].match(/(?<!que |desde )(?<![\p{L}])(ayer|anteayer|anoche|la semana pasada|el (?:mes|año|verano|fin de semana) pasado|en (?:19|20)\d\d|hace (?:un|una|dos|tres|cuatro|cinco|diez|muchos|\d+) (?:día|semana|mes|año)(?:s|es)?)(?![\p{L}])/iu);
    const perfect = inside.find(f => f.tense === 'perfecto');
    if (marker && perfect && !inside.some(f => f.tense === 'indefinido')) soft.push({text: perfect.text, note: `С «${marker[1].toLowerCase()}» в Испании обычно говорят в indefinido: этот отрезок времени уже закончился.`});
  }
  return {forms, errors, soft};
}
