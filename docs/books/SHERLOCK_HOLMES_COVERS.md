# Обложки серии Sherlock Holmes

Серия размещена в **English → Books → C2**. Оглавление собрания задаёт состав четырёх романов и пяти сборников. У каждого произведения есть обложка с названием. У всех 56 рассказов отдельные сюжетные иллюстрации. Цвет титульной плашки связывает рассказы одного сборника.

## Макет обложки

- Формат 2:3. В основе живописная сцена в духе иллюстрированного приключенческого издания. Для каждой книги, сборника и отдельного рассказа выбери узнаваемый сюжетный мотив без спойлера.
- Палитра насыщенная. Используй сочетания синего, тёмной бирюзы, бордового и зелёного с ярким янтарным светом. Оставляй светлые детали и ясные контуры, читаемые на миниатюре.
- Если в сцене есть фигуры в полный рост, у каждой должны быть чётко видны ноги и обувь. Отражения и тени остаются под фигурами. Размещай ключевые детали выше титульной плашки.
- Название, имя автора, надпись **Sherlock Holmes**, золотистая рамка и цветная плашка собираются на сайте. Исходная иллюстрация хранится без надписей. В карточке название также выведено обычным текстом.
- Иллюстрации хранятся в `content/english-books/sherlock-holmes/assets/`. Состав серии, цвета и имена файлов заданы в `catalog.json` и метаданных опубликованных книг. Оформление меняется в `functions/_sherlock-covers.js`.
- При добавлении разбора сохрани текущий идентификатор произведения и обложку в каталоге. Проверь, что название помещается на миниатюре и на мобильной странице.

## Промпты ImageGen

Иллюстрации выполнены встроенным инструментом ImageGen. Команды для повторения стиля и правки первой обложки приведены ниже.

### A Study in Scarlet

> Original illustration for a colorful Victorian detective adventure book cover, A Study in Scarlet by Arthur Conan Doyle. Portrait 2:3 full-bleed artwork. Late Victorian London at blue hour, wet cobblestones and tall brick townhouses with glowing amber windows. Sherlock Holmes, tall and lean in a dark teal Inverness-style overcoat and black period hat, and Dr. Watson, in a russet overcoat, walking urgently toward a shadowed townhouse behind iron railings. Three-quarter view, both faces midframe, one warm lantern pools onto their coats, red reflections from a curtain, sweeping indigo storm clouds. Richly colored hand-painted oil illustration with narrative energy, deep sapphire and petrol blue, glowing honey-gold lights, burgundy and warm copper highlights, realistic faces and clothing, vivid readable tonal contrast. Elegant illustrated collector's edition atmosphere with the liveliness of painted adventure-book covers. Keep the bottom quarter atmospheric and simple for title placement. Create a new composition with original characters' likenesses. Illustration only, no lettering, typography, border, plaque, logos, gore or mockup.

### Иллюстрации романов и сборников

> Eight VIVIDLY COLORED Victorian detective-adventure cover illustrations in a strict 4-column by 2-row asset atlas, wide landscape. Exactly 8 equal rectangular tiles, no outer margin, no gutters or frames, exact quarter-width boundaries and a halfway-height boundary; every picture is independent and fills only its own tile. In this richly colored oil-painted book illustration style, give each tile an easy-to-read centered scene with a bright focal point and strong vintage color contrast, cobalt night skies, jewel-toned shadows, gold lamplight, saturated russet and burgundy, mossy greens. Detailed late-Victorian atmosphere and realistic period clothes. TOP row left to right: 1. Thames steam launch cutting across crimson and gold river reflections after sunset; 2. a dark hound silhouetted on a purple heather-covered moor with silver moonlight and green mist, an adventure illustration; 3. Birlstone manor with amber lit windows across a teal moat, copper trees under a storm sky; 4. a late Victorian London railway carriage window with an elegant teal-clad passenger, red upholstery and brass lights. BOTTOM left to right: 5. Baker Street room with a rich golden violin and a sealed red envelope, by a cobalt window; 6. Victorian desk with open detective’s notebook, ink and glowing table lamp, emerald walls and burgundy curtains; 7. a large golden knocker on a wine-red Victorian door flanked by blue stone, warm dusk illumination; 8. open Victorian leather dispatch case and brass key in warm sunlight on a blue-and-green patterned cloth. Expressive painted covers, no text, no lettering, no numerals, no typography, no external frames, no page mockup.

### Правка фигур на A Study in Scarlet

> Edit the supplied portrait illustration for A Study in Scarlet. Preserve the same vivid blue-and-amber Victorian oil painting, facing direction, both faces, windblown teal Inverness cape, russet overcoat, lamp, window, street and railings. Correct the anatomy and ground contact of both men, especially the larger Sherlock Holmes in the foreground. Below the hem of his cape clearly paint TWO distinct fully visible trouser legs, each connected to the correct hip, AND TWO fully visible black leather Victorian lace-up boots, with light catching the edges. His nearer front leg steps forward diagonally to the lower right with the full boot clearly grounding on wet cobblestones; his other leg trails left and behind with a separate readable boot, not hidden by the cape or Watson. Paint Watson’s stride with two readable boots behind him as well. Keep all four boots above the bottom 20% as actual solid objects, with simple open wet pavement below for an eventual title. No part of either leg dissolves into reflections, smoke, shadows or ground. Preserve realistic proportions and foot size, use a very subtle warm reflection directly beneath each solid boot, and ensure stable depth, clear positive/negative space and physically coherent movement. Preserve original portrait 2:3 canvas. No text or decorative frame.


### Сюжетные иллюстрации рассказов

Общий промпт для семи листов исходной живописи. В каждом листе восемь ячеек слева направо, сначала верхний ряд, затем нижний.

> Wide 2:1 landscape illustration SOURCE ATLAS of exactly EIGHT independent Victorian mystery oil paintings, each belongs to a different Sherlock Holmes story. Exact evenly spaced 4 COLUMNS by 2 ROWS, square cells, no gaps, no margins, no frames. Upper and lower row meet at exactly half-height, columns at exactly quarter-widths. Fill each independent square edge to edge. Each scene rendered as a vivid, richly colored hand-painted Victorian adventure book illustration. Saturated jewel colors: petrol blue, ruby, emerald, violet and warm amber gaslight. Expressive oil brushwork, realistic period detail, strong value separation, a large clear focal motif centered in the upper middle of each cell, visible separate feet whenever a whole person is shown. Keep each scene strictly in its own cell, with fresh compositions and a markedly different setting from adjacent cells. Illustration ONLY, no words, no letters, no digits, no labels, no cover layout, no glyphs except the stick figure clue where specified. The list below describes positions, never render their names.

#### Лист 1

- `a-scandal-in-bohemia` — TOP left: Irene Adler in jewel-green evening dress holding a small Victorian portrait photograph by her dressing mirror, gold backstage lights.
- `the-red-headed-league` — TOP second: a vivid copper-haired pawnbroker in an ink-blue waistcoat copying an encyclopedia with a quill at a lonely red office desk.
- `a-case-of-identity` — TOP third: Victorian young woman in plum and round spectacles holding typewritten letters beside an empty wedding carriage outside a church.
- `the-boscombe-valley-mystery` — TOP right: Holmes examining a footprint on the bank of a still blue pond beneath russet woods, distant farmhouse.
- `the-five-orange-pips` — BOTTOM left: five separate pale orange seeds next to an opened cream envelope and a sliced orange, storm at a cobalt window.
- `the-man-with-the-twisted-lip` — BOTTOM second: Victorian wife in blue in a riverside passage looking up at a startled gentleman at an upper window, amber brick.
- `the-blue-carbuncle` — BOTTOM third: brilliant deep-blue gemstone on emerald velvet with old black bowler hat and white Christmas goose visible behind it.
- `the-speckled-band` — BOTTOM right: a narrow bell-pull beside a Victorian bed, moonlit shutters, a young woman in pale nightdress turning at a mysterious whistle.

#### Лист 2

- `the-engineers-thumb` — TOP left: a vast cast-iron hydraulic press in a Victorian workshop, young engineer studying it by lantern, teal iron and copper.
- `the-noble-bachelor` — TOP second: white bridal bouquet and veil left on a rich burgundy chair, open church door revealing an empty sunlit stone path.
- `the-beryl-coronet` — TOP third: a gleaming gold coronet set with sea-green beryls lying in an open velvet-lined case on a banker's walnut desk.
- `the-copper-beeches` — TOP right: young governess in vivid blue dress at a country-house window surrounded outdoors by flaming copper beech leaves.
- `silver-blaze` — BOTTOM left: a powerful racehorse with a striking white blaze down its face on a windswept Dartmoor track, distant red racing flag at sunrise, proper horse anatomy.
- `the-yellow-face` — BOTTOM second: a pale yellow human face barely visible at a window of an ivy-covered cottage, man watching from the garden at dusk.
- `the-stockbrokers-clerk` — BOTTOM third: a young Victorian office clerk opening a job-offer envelope at a ledger desk, violet shadows and cyan window light.
- `the-gloria-scott` — BOTTOM right: a three-masted nineteenth-century sailing ship pitching on an Atlantic swell beneath a crimson dusk sky.

#### Лист 3

- `the-musgrave-ritual` — TOP left: Holmes measuring the long shadow of an ancient oak across a manor lawn, hand holding old ritual parchment, warm autumn light.
- `the-reigate-squires` — TOP second: two ragged pieces of a handwritten note side by side on a country policeman's desk, brass lamp, manor courtyard in mist.
- `the-crooked-man` — TOP third: closed French windows in a Victorian colonel's drawing room, tipped-over chair and military uniform brass buttons catching warm light.
- `the-resident-patient` — TOP right: a nervous gray-haired Victorian man peering down the moody staircase of a medical practice, doctor's leather bag in doorway.
- `the-greek-interpreter` — BOTTOM left: a Victorian interpreter seated at one end of a table communicating with an enigmatic stranger across candlelight, no abuse or injury.
- `the-naval-treaty` — BOTTOM second: oval gas lamp over an open red dispatch folder and empty document tray in a Victorian Foreign Office, sea-blue darkness outside.
- `the-final-problem` — BOTTOM third: massive Swiss Reichenbach Falls plunging into a turquoise gorge, Holmes and Watson tiny on a distant walking path, no fall depiction.
- `the-empty-house` — BOTTOM right: shadowed unoccupied townhouse interior looking across to the amber glow of 221B Baker Street, one silhouette watching the opposite drawing room.

#### Лист 4

- `the-norwood-builder` — TOP left: Holmes with lantern exploring a smoking pile of timber beside a brick Norwood house at violet dusk, no bodies.
- `the-dancing-men` — TOP second: a sequence of different dancing stick-figure drawings on a scrap of cream paper, Norfolk garden and manor beyond.
- `the-solitary-cyclist` — TOP third: Victorian woman riding a period bicycle on a green Surrey lane, another cyclist far behind, autumn gold and blues.
- `the-priory-school` — TOP right: a solemn stone boarding school at dawn above moorland, open wrought iron gate, winding path and cool green hills.
- `black-peter` — BOTTOM left: weathered captain's sea chest inside a woodland cabin arranged like a ship's quarters, maritime charts and golden lantern, storm-blue forest beyond.
- `charles-augustus-milverton` — BOTTOM second: a blackmailer in Victorian evening clothes and round glasses sorting private letters beside an iron safe in a rich red study.
- `the-six-napoleons` — BOTTOM third: one intact white plaster Napoleon bust beside broken fragments on a workbench, indigo shelving and gold spotlight.
- `the-three-students` — BOTTOM right: Victorian college examination papers on an oak desk by a Gothic window, purple dusk in a quadrangle and a single pencil.

#### Лист 5

- `the-golden-pince-nez` — TOP left: gold pince-nez spectacles resting on an illuminated blue-green carpet in shadows of a scholar's desk, close-up.
- `the-missing-three-quarter` — TOP second: period leather rugby ball and maroon striped jersey on a wet pavilion bench at an empty Cambridge pitch, mist and sunrise.
- `the-abbey-grange` — TOP third: manor dining room after a disturbance, overturned chair, ruby wine in glasses, French doors to a dark blue garden, no people.
- `the-second-stain` — TOP right: burgundy stain on a rich Edwardian rug with one corner lifted by a gloved hand, sealed official envelope to the side.
- `wisteria-lodge` — BOTTOM left: deserted country lodge covered in cascading lavender wisteria, open door and a lone gentleman looking from the gate.
- `the-cardboard-box` — BOTTOM second: small closed brown cardboard parcel with string and a postmark on a green parlour table, apprehensive Victorian woman just behind, parcel sealed.
- `the-red-circle` — BOTTOM third: one striking red circle stamped on a small white note in a London boarding-house window, ruby curtains and wet slate roofs.
- `the-bruce-partington-plans` — BOTTOM right: rolled secret naval blueprint with a period submarine outline beside an Underground railway entrance, cobalt ironwork and amber signal lamp.

#### Лист 6

- `the-dying-detective` — TOP left: pale alert Holmes reclining in his Baker Street bed, Watson leaning in, golden oil lamp and deep plum bedding.
- `the-disappearance-of-lady-frances-carfax` — TOP second: abandoned blue travelling trunk and an unanswered letter in a hotel room overlooking a lake at a magenta sunset.
- `the-devils-foot` — TOP third: isolated Cornish stone cottage on a headland, scattered playing cards visible at an orange window, green ocean, no injuries.
- `his-last-bow` — TOP right: vintage motorcar with glowing lamps outside an English coastal house, two well-dressed silhouettes, cobalt evening before WWI.
- `the-illustrious-client` — BOTTOM left: young aristocratic woman in crimson dress weighing a wedding letter in a lavish drawing room, dark portrait of her suitor on the mantel.
- `the-blanched-soldier` — BOTTOM second: a worried former soldier in an Edwardian coat looks up at a pale former comrade briefly seen at a country-house window, autumn gold and blue night.
- `the-mazarin-stone` — BOTTOM third: spectacular clear yellow diamond gleaming on cobalt velvet on a Baker Street side table, warm gaslight and burgundy drapery.
- `the-three-gables` — BOTTOM right: English cottage with three prominent front gables, purchase contract on a garden table among rose-red flowers.

#### Лист 7

- `the-sussex-vampire` — TOP left: worried mother bending protectively over a cradle, another anxious figure watches from dim doorway, teal moonlight and candles, no blood.
- `the-three-garridebs` — TOP second: eccentric collector's cabinet with coins, fossils and pressed specimens, silver-haired antiquarian holding an inheritance letter near a bay window.
- `the-problem-of-thor-bridge` — TOP third: Holmes on a narrow stone bridge over a turquoise pond, autumn woods, warm dawn, ripples, no body.
- `the-creeping-man` — TOP right: worried secretary at a warmly lit window noticing an odd figure crouched beside ivy and a garden wall, Edwardian night.
- `the-lions-mane` — BOTTOM left: stormy Sussex beach, crashing turquoise surf against sharp black rocks, one discarded towel on a boulder, white chalk cliffs, no visible animal.
- `the-veiled-lodger` — BOTTOM second: woman in a burgundy hat and black face veil by a boarding-house fireplace, faded vintage circus poster with a big top, no injuries.
- `shoscombe-old-place` — BOTTOM third: estate groom leading a chestnut racehorse past a ruined stone arch in an English park, copper dawn, grounded realistic figures.
- `the-retired-colourman` — BOTTOM right: retired paint seller at his moss-green front door, fresh green paint and cobalt tins, Holmes watching from down the lane.

#### Отдельные иллюстрации вместо первоначальных ячеек

- `the-five-orange-pips` — Square oil-painted Victorian mystery book illustration in the saturated Sherlock Holmes series style. Close-up of five pale ivory-orange seeds on dark glossy walnut, in the exact flat pattern of the FACE OF A DIE SHOWING FIVE: four at the corners of a tight square and exactly one in its center. Five distinct seeds, each pointed, with clear dark space separating every seed from the others. The seeds are the main large subject and easy to count from above; all five in the central upper half of the painting. At upper-left is half a blood orange on a small blue plate, at upper-right an open cream envelope. Behind the table an indigo rain-beaten Victorian window and subtle warm amber candlelight outside the seed cluster. Rich oil paint, saturated warm copper and cool stormy blues, realistic seed shapes, crisp silhouettes. Include only FIVE seeds in the entire illustration. No dice, no diagrams, no writing, no digits, no frame.
- `the-greek-interpreter` — Square vividly colored Victorian oil-paint book illustration for The Greek Interpreter. London's late Victorian countryside, inside a subdued English manor library, no exotic or foreign décor. Scene at a private walnut table: on the left a short middle-aged Greek interpreter with dark hair and a trimmed moustache, dressed in an ordinary slate-blue London three-piece suit, leaning forward and asking a quiet question. Across the table on the right a worried Greek gentleman in a plain charcoal Victorian jacket, white collar and no headwear. Behind them one indistinct shadow in a dark English suit. A single candle between them illuminates faces and hands with amber light against blue glass and green wallpaper. Moody, elegant suspense, vividly oil-painted like a vintage adventure book, portrait-level realism, historically English furnishings. No turbans, no oriental palace or domes, no hats, no gore, no wounds, no typography or frame. Center the table and faces above the bottom quarter.
- `the-musgrave-ritual` — Square painterly Victorian detective adventure cover art for The Musgrave Ritual. In a sunlit English manor lawn, an enormous recognisable ancient oak casts a sharply defined long dark shadow through golden fallen leaves. Holmes, seen head to toe in a dark teal Victorian coat, thoughtfully follows the shadow's line and measures it with a plain yardstick, realistic proportions and two visible grounded boots. A stone country house in background. Saturated blue and autumn copper, green grass, warm afternoon sunlight, detailed illustrative oils. Key scene centered in the upper-middle, simple grass at bottom. No occult symbols, no papers, no text, no numbers, no frame, flat printable art.
