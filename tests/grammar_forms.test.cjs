// Проверка форм прошедших и будущих времён в свободном ответе. Запуск: node --test tests/grammar_forms.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync('espanol/site_src/js/grammar_forms.js', 'utf8'), ctx);
const scan = text => JSON.parse(vm.runInContext(`JSON.stringify(grammarForms(${JSON.stringify(text)}))`, ctx));
const tenses = text => scan(text).forms.map(f => f.tense);

test('верные фразы не помечаются ошибками', () => {
  const good = [
    'Hoy he trabajado mucho y no he comido en casa. ¿Y tú?', 'Me he levantado tarde y he perdido el autobús.', 'Hemos hecho una tarta y la hemos comido.',
    '¿Has visto mis llaves? Las he dejado en la mesa.', 'He estado en Madrid una vez.', 'Ha habido muchos problemas esta semana.',
    'Ayer fui al cine y vi una película muy buena.', 'El sábado me levanté tarde, desayuné y salí con mis amigos.', 'Nací en 1990 y viví diez años en Kiev.',
    'Hicimos una tarta para el cumpleaños y vinieron todos.', 'Busqué el móvil, saqué las llaves y pagué el taxi.', 'Mi abuelo murió en 2010.', 'Construiste una casa. Leíste un libro.',
    'De pequeño vivía en un pueblo, tenía un perro y jugaba al fútbol.', 'Había mucha gente y hacía frío.', 'Había comida para todos y había mucho ruido.', 'Íbamos a la playa todos los días; éramos felices.',
    'Ayer a las ocho estaba cenando con mi familia.', 'Estaba duchándome cuando sonó el teléfono.', 'Estábamos leyendo. Estaba todavía durmiendo.', 'El salón estaba espectacular.',
    'Cuando llegué, el banco ya había cerrado.', 'No había estudiado y no lo entendí.', 'Todavía no nos habíamos acostado.', 'Había muertos en la calle.',
    'El viaje fue largo. Por la tarde fuimos al baile.',
    // лицо и haber: здесь всё верно или решать нельзя
    'Yo no fui al cine. Mi hermano y yo fuimos al parque.', 'Marta y yo hemos comido. Tú y yo ya lo habíamos hablado.', 'Entre tú y yo ha habido problemas.', 'Alguien como yo ha visto eso.',
    'Ella me gustó. Tú me gustabas. A mí me ha gustado la película.', 'Yo vivía allí y él también vivía allí.', '¿Usted ha comido ya? Ustedes han llegado tarde.', 'Yo visto a mi hija y yo cuido el jardín. Yo pido un café.',
    'Fui yo quien lo hizo.', 'Yo decido, yo olvido, yo nado.', 'Lo dicho, dicho está.', 'Cuando ella llamó, nosotros estábamos cenando.', 'Un viaje organizado. Me gusta el pan tostado.', 'Me gusta el vino tinto y tengo un traje nuevo.', 'Mi familia vive en Andalucía, cerca de una panadería.', 'Hacia las ocho cenamos.',
    // entre, tarde, barrio и choque похожи на формы без знака ударения
    'Ayer entre las ocho y las nueve estaba cenando. Ayer tarde sonó el móvil.', 'Ayer hubo un choque en mi barrio, pero no contesté.', 'Nos reímos mucho y Ana sonrió.', 'Cumplí veinte años y me inscribí en un curso.',
  ];
  for (const text of good) assert.deepEqual(scan(text).errors, [], text);
});

test('время каждой формы определяется', () => {
  assert.deepEqual(tenses('Hoy he comido tarde.'), ['perfecto']);
  assert.deepEqual(tenses('Ayer comí tarde y me acosté.'), ['indefinido', 'indefinido']);
  assert.deepEqual(tenses('Antes comía en casa y veía la tele.'), ['imperfecto', 'imperfecto']);
  assert.deepEqual(tenses('A las ocho estaba cenando.'), ['estaba']);
  assert.deepEqual(tenses('Ya había comido.'), ['pluscuamperfecto']);
  assert.deepEqual(tenses('Estaba durmiendo y sonó el móvil, pero no contesté.'), ['estaba', 'indefinido', 'indefinido']);
  assert.deepEqual(tenses('Mis primos se rieron. Siempre se reían.'), ['indefinido', 'imperfecto']);
  assert.deepEqual(tenses('Me gusta el vino.'), []);
  assert.equal(scan('No he dormido bien.').forms[0].neg, true);
  assert.equal(scan('Todavía no lo he visto.').forms[0].neg, true);
  assert.equal(scan('He dormido bien.').forms[0].neg, false);
});

test('у каждой формы известно лицо', () => {
  const who = text => scan(text).forms.map(f => f.who.join());
  assert.deepEqual(who('Hoy he comido y Ana ha dormido. Hemos salido. ¿Habéis cenado? Has visto. Han venido.'), ['0', '2', '3', '4', '1', '5']);
  assert.deepEqual(who('Ayer trabajé, comió, fuimos, hicisteis, dijeron, viste.'), ['0', '2', '3', '4', '5', '1']);
  assert.deepEqual(who('Vivía, jugabas, éramos, erais, iban, estaba leyendo, habíamos comido.'), ['0,2', '1', '3', '4', '5', '0,2', '3']);
});

test('типичные ошибки находятся, и для каждой есть исправление и пояснение', () => {
  const wrong = {
    // perfecto
    'he escribido': 'he escrito', 'hemos hacido': 'hemos hecho', 'ha ponido': 'ha puesto', 'has volvido': 'has vuelto', 'ha morido': 'ha muerto', 'he visto': null,
    'he me levantado': 'me he levantado', 'he no comido': 'no he comido', 'he siempre comido': 'siempre he comido', 'he ya escribido': 'he escrito', 'hemos comprada': 'hemos comprado', 'ha hecha': 'ha hecho',
    'he comer': 'he comido', 'hemos hacer': 'hemos hecho', 'he comí': 'he comido', 'habeis cerrado': 'habéis cerrado', 'he leido': 'he leído', 'hemos trabajando': 'hemos + причастие', 'han habido': 'ha habido',
    'he inscribido': 'he inscrito',
    // indefinido
    'llegé': 'llegué', 'buscé': 'busqué', 'empezé': 'empecé', 'jugé': 'jugué', 'comi': 'comí', 'escribio': 'escribió', 'hablastes': 'hablaste', 'fuistes': 'fuiste', 'trabaje mucho': 'trabajé',
    'fué': 'fue', 'dió': 'dio', 'hizó': 'hizo', 'tuvé': 'tuve', 'hací': 'hice', 'hació': 'hizo', 'tenió': 'tuvo', 'podió': 'pudo', 'andó': 'anduvo', 'tradució': 'tradujo',
    'dijieron': 'dijeron', 'dormió': 'durmió', 'pedieron': 'pidieron', 'durmí': 'dormí', 'sintiste': 'sentiste', 'leió': 'leyó', 'leiste': 'leíste', 'construíste': 'construiste',
    'cierré': 'cerré', 'empiecé': 'empecé', 'juegué': 'jugué', 'vuelvió': 'volvió', 'trabajió': 'trabajó', 'viví': null, 'hubieron muchos problemas': 'hubo', 'suenó el móvil': 'sonó', 'nos reimos': 'reímos', 'ayer viaje': 'viajé', 'yo entre en casa': 'entré',
    // imperfecto
    'comia': 'comía', 'viviamos': 'vivíamos', 'trabajabamos': 'trabajábamos', 'eramos': 'éramos', 'ibamos': 'íbamos', 'veia': 'veía', 'hiba': 'iba', 'trabajava': 'trabajaba', 'comaba': 'comía', 'trabajía': 'trabajaba', 'teniaba': 'tenía', 'habían muchas personas': 'había', 'hacia frío': 'hacía',
    'quierías': 'querías', 'juegaba': 'jugaba', 'nos acuestábamos': 'acostábamos', 'tienían': 'tenían', 'tienia': 'tenía', 'puedía': 'podía', 'pidía': 'pedía', 'vienían': 'venían', 'trabajábais': 'trabajabais', 'érais': 'erais',
    // лицо спорит с местоимением; пропущен haber
    'Yo fue al cine': 'Yo fui', 'Ayer ella fui al parque': 'ella fue', 'yo no lo hizo': 'yo no lo hice', 'Nosotros comieron': 'Nosotros comimos', 'pero tú trabajé': 'tú trabajaste', 'Yo ha comido': 'Yo he comido', 'ellos ha llegado': 'ellos han llegado',
    'Marta y yo ha comido': 'yo he comido', 'Yo vivían allí': 'Yo vivía', 'Tú era alto': 'Tú eras', 'ellas estaba leyendo': 'ellas estaban leyendo', 'Nosotros había salido': 'Nosotros habíamos salido', 'Yo me gustó la película': 'a mí me gustó', 'Yo me ha gustado': 'a mí me ha gustado',
    'yo comido mucho': 'yo he comido', 'Yo no hecho nada': 'Yo no he hecho', 'me levantado tarde': 'me + haber + levantado', 'Hoy trabajado en casa': 'hoy + haber + trabajado',
    // estar + gerundio
    'estaba leiendo': 'estaba leyendo', 'estaba dormiendo': 'estaba durmiendo', 'estabamos cenando': 'estábamos cenando', 'estaba trabajar': 'estaba trabajando', 'estaba duchandome': 'estaba duchándome', 'era trabajando': 'estaba trabajando',
    // pluscuamperfecto
    'habia comido': 'había comido', 'había escribido': 'había escrito', 'había me duchado': 'me había duchado', 'habían vuelta': null, 'habiamos cenado': 'habíamos cenado', 'habías comida': 'habías comido', 'había cerrar': 'había cerrado',
  };
  for (const [text, fix] of Object.entries(wrong)) {
    const {errors} = scan(text);
    if (fix === null) { assert.deepEqual(errors, [], text); continue; }
    assert.equal(errors.length, 1, `${text}: ${JSON.stringify(errors)}`);
    assert.equal(errors[0].fix, fix, text);
    assert.ok(errors[0].note.length > 15, text);
    assert.ok(!errors[0].note.includes(fix), `${text}: пояснение не должно подсказывать готовую форму`);
  }
});

test('слова ayer и hace dos años с perfecto дают мягкую подсказку, а не ошибку', () => {
  for (const text of ['Ayer he comido en casa.', 'Hace dos años he estado en Roma.', 'He nacido en 1990.']) {
    const r = scan(text);
    assert.deepEqual(r.errors, [], text);
    assert.equal(r.soft.length, 1, text);
  }
  for (const text of ['He ya comido.', 'Rosa se había ya duchado.']) {   // порядок редкий, но верный (RAE, NGLE 23.1k)
    const r = scan(text);
    assert.deepEqual(r.errors, [], text);
    assert.equal(r.soft.length, 1, text);
    assert.equal(r.forms.length, 1, text);
  }
  for (const text of ['Hoy he comido en casa.', 'Ayer comí en casa y hoy he comido en un bar.', 'He trabajado más que la semana pasada.', 'He vivido aquí desde hace dos años.'])
    assert.deepEqual(scan(text).soft, [], text);
});

test('futuro simple и ir a + инфинитив узнаются вместе с лицом', () => {
  assert.deepEqual(tenses('Mañana trabajaré y luego comeremos.'), ['futuro', 'futuro']);
  assert.deepEqual(tenses('Voy a comer. Me voy a duchar. Vamos a verlo. Va a llover.'), ['ir_a', 'ir_a', 'ir_a', 'ir_a']);
  assert.deepEqual(tenses('Será músico y tendrá un gato. Habrá llegado ya.'), ['futuro', 'futuro', 'futuro']);
  assert.deepEqual(scan('Diré, harás, pondrá, saldremos, vendréis, querrán. Voy a ir y van a venir.').forms.map(f => f.who.join()), ['0', '1', '2', '3', '4', '5', '0', '5']);
  assert.equal(scan('No voy a salir.').forms[0].neg, true);
  assert.deepEqual(tenses('Voy a la playa. Vamos a Dakar. Van al bar.'), []);   // движение, а не план
});

test('верные фразы о будущем не помечаются ошибками', () => {
  for (const text of ['Si hablara español, viajaría a Perú. Quería que me esperaras.', 'De veras, la ira no ayuda. La barrera está cerrada.', 'Queremos ir al mar. ¿Queréis venir?', 'Te llamaré cuando llegue.', 'No sé cuándo vendrá ni si lloverá.',
    'Mis padres y yo iremos a España.', 'Voy a regalárselo. Vamos a acostarnos pronto.', 'En el año 3000 habrá coches que volarán.', 'Oiré la radio y me reiré.', 'Mi primo vive en Irán.'])
    assert.deepEqual(scan(text).errors, [], text);
});

test('ошибки в формах будущего находятся, и для каждой есть исправление', () => {
  const wrong = {'poderé': 'podré', 'mañana teneré tiempo': 'tendré', 'ella veniré': 'vendré', 'haceré': 'haré', 'deciré': 'diré', 'salré': 'saldré', 'ponerán': 'pondrán', 'vuelveré': 'volveré', 'entienderás': 'entenderás', 'comerémos': 'comeremos',
    'mañana llamare': 'llamaré', 'tendras': 'tendrás', 'sera': 'será', 'habrán muchos robots': 'habrá', 'voy comer': 'voy a comer', 'voy ha comer': 'voy a comer', 'voy a me duchar': 'me voy a duchar', 'voy a comeré': 'voy a comer', 'yo irá': 'yo iré', 'Yo va a comer': 'Yo voy a comer'};
  for (const [text, fix] of Object.entries(wrong)) {
    const {errors} = scan(text);
    assert.equal(errors.length, 1, `${text}: ${JSON.stringify(errors)}`);
    assert.equal(errors[0].fix, fix, text); assert.ok(errors[0].note.length > 10, text);
  }
});

test('futuro после cuando даёт мягкую подсказку', () => {
  assert.equal(scan('Cuando llegaré a casa, te llamaré.').soft[0].text, 'Cuando llegaré');
  assert.deepEqual(scan('¿Cuándo llegarás?').soft, []);
});
