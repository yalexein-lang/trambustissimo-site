"use strict";
const Museum = (() => {
  const timelord = c => archetypes(["Timelord"])(c)||named(/timelord|signore del tempo|^Time Maiden$|Fanciulla del Tempo|Empty Machine|Infinite Machine|Infinite Light|Ein Sof|Macchina Zero Ein/i)(c);
  const exhibitions = [
    {id:"timelords",group:"Universi",name:"I Signori del Tempo — Timelord",description:"I dieci Signori del Tempo, Sephylon, la Fanciulla del Tempo, le tre trappole Ein e le forme correlate. La famiglia di Z-one in Yu-Gi-Oh! 5D’s.",match:timelord,editorial:true,journey:"timelords"},
    {id:"dragons",group:"Bestiario",name:"Atlante dei draghi",description:"Un confronto tra i draghi delle diverse generazioni, dalla tradizione fantastica alle forme meccaniche e cosmiche.",match:c=>c.kind==="monster"&&c.race==="Drago"},
    {id:"machines",group:"Bestiario",name:"Macchine e automi",description:"Corpi artificiali, tecnologia e mostri meccanici: una raccolta per tipo di carta.",match:c=>c.kind==="monster"&&c.race==="Macchina"},
    {id:"spirits",group:"Bestiario",name:"Spiriti e presenze",description:"Creature Spirit: un percorso dedicato a questo particolare tipo di mostro.",match:c=>c.category?.includes("spirit")},
    {id:"dinosaurs",group:"Bestiario",name:"Il mondo preistorico",description:"Dinosauri attraverso le generazioni del gioco.",match:c=>c.kind==="monster"&&c.race==="Dinosauro"},
    {id:"rituals",group:"Meccaniche",name:"Rituali",description:"Mostri Rituale e le carte Magia Rituale: due facce di una stessa meccanica.",match:c=>c.category?.includes("ritual")||(c.kind==="spell"&&c.race==="Rituale")},
    {id:"fusion",group:"Meccaniche",name:"Forme e metamorfosi",description:"Le carte Mostro Fusione, ordinate per prima pubblicazione TCG documentata.",match:c=>c.category?.includes("fusion")},
    {id:"toons",group:"Universi",name:"L'estetica Toon",description:"Una selezione basata sul tipo Toon e sul relativo archetipo.",match:c=>c.category?.includes("toon")||/toon/i.test(c.archetype||"")},
    {id:"worldlegacy",group:"Universi",name:"World Legacy",description:"Punto di partenza per esplorare i gruppi associati a questo universo narrativo; non è una cronologia canonica.",match:archetypes(["World Legacy","World Chalice","Mekk-Knight","Knightmare","Crusadia","Orcust","Guardragon"]),editorial:true},
    {id:"albaz",group:"Universi",name:"Albaz e Branded",description:"Percorso esplorativo tra famiglie associate ad Albaz; la selezione non implica che ogni carta partecipi alla stessa vicenda.",match:archetypes(["Branded","Despia","Dogmatika","Tri-Brigade","Springans","Swordsoul","Icejade","Bystial"]),editorial:true},
    {id:"gagagigo",group:"Universi",name:"Gagagigo",description:"Indice delle carte che richiamano Gagagigo nel nome inglese o italiano. Le relazioni narrative richiedono una verifica editoriale.",match:c=>/gagagigo|giga gigo|gogiga/i.test([c.name,c.englishName].join(" ")),editorial:true},
    {id:"keys",group:"Motivi",name:"Chiavi e custodi",description:"Ricerca esplorativa per parole nel titolo delle carte; non indica necessariamente la presenza di una chiave nell'illustrazione.",match:c=>/\b(chiav[ei]|keys?|keykeeper)\b/i.test([c.name,c.englishName].join(" ")),editorial:true},
    {id:"books",group:"Motivi",name:"Libri e conoscenza",description:"Carte con riferimenti nominali a libri, tomi e grimori. Un punto di partenza per una futura mostra iconografica.",match:c=>/\b(libr[oi]|books?|tomes?|grimoires?|grimor[io])\b/i.test([c.name,c.englishName].join(" ")),editorial:true},
    {id:"swords",group:"Motivi",name:"Spade e lame",description:"Oggetti e figure individuati tramite riferimenti a spade e lame nel nome.",match:c=>/\b(spad[ae]|lam[ae]|swords?|blades?)\b/i.test([c.name,c.englishName].join(" ")),editorial:true}
    ,{id:"spellcasters",group:"Bestiario",name:"Maghi, streghe e incantatori",description:"Come cambia l'iconografia degli Incantatori nelle diverse epoche del catalogo.",match:c=>c.kind==="monster"&&/incantator|spellcaster/i.test(c.race||"")}
    ,{id:"warriors",group:"Bestiario",name:"Guerrieri e armature",description:"Un atlante visivo di guerrieri e combattenti; appartenenza basata sul Tipo, non sulla storia.",match:c=>c.kind==="monster"&&/guerrier|warrior/i.test(c.race||"")}
    ,{id:"zombies",group:"Bestiario",name:"Morti viventi",description:"Creature Zombie, dai primi mostri alle successive reinterpretazioni.",match:c=>c.kind==="monster"&&/zombie/i.test(c.race||"")}
    ,{id:"cyberse",group:"Bestiario",name:"Creature digitali",description:"Il tipo Cyberso come chiave di lettura dell'immaginario informatico.",match:c=>c.kind==="monster"&&/cybers|cyberse/i.test(c.race||"")}
    ,{id:"synchro",group:"Meccaniche",name:"L'arrivo dei Synchro",description:"Un'esplorazione delle carte Synchro attraverso la loro prima apparizione TCG documentata.",match:c=>c.category?.includes("synchro")}
    ,{id:"xyz",group:"Meccaniche",name:"Le costellazioni Xyz",description:"Mostri Xyz a confronto: illustrazioni, ranghi e famiglie.",match:c=>c.category?.includes("xyz")}
    ,{id:"pendulum",group:"Meccaniche",name:"Il Pendulum e le sue forme",description:"I mostri Pendulum raccolti in un atlante per epoche e archetipi.",match:c=>c.category?.includes("pendulum")}
    ,{id:"links",group:"Meccaniche",name:"Geometrie Link",description:"Come i mostri Link hanno introdotto nuove convenzioni visive nelle carte.",match:c=>c.category?.includes("link")}
    ,{id:"blueeyes",group:"Icone",name:"Le molte vite del Drago Bianco",description:"Le carte che nominano Blue-Eyes o Drago Bianco Occhi Blu; non tutte raffigurano lo stesso soggetto.",match:named(/blue[ -]?eyes|occhi blu/i),editorial:true}
    ,{id:"red eyes",group:"Icone",name:"L'universo Red-Eyes",description:"Evoluzioni e carte che richiamano il Drago Nero Occhi Rossi.",match:named(/red[ -]?eyes|occhi rossi/i),editorial:true}
    ,{id:"kuriboh",group:"Icone",name:"Le metamorfosi di Kuriboh",description:"Le numerose varianti e derivazioni nominali di Kuriboh.",match:named(/kuriboh/i),editorial:true}
    ,{id:"hero",group:"Universi",name:"EROI in trasformazione",description:"Elemental HERO, Destiny HERO e altre famiglie HERO, esplorate come sottogruppi distinti.",match:c=>/\bhero\b|\beroe\b|\beroi\b/i.test([c.archetype,c.englishName,c.name].join(" ")),editorial:true}
    ,{id:"numbers",group:"Motivi",name:"Il catalogo dei Number",description:"I mostri con numero nel titolo: una selezione nominale, non una raccolta certificata completa.",match:named(/\bnumber\s*(?:c\s*|s\s*)?\d+|\bnumero\s*\d+/i),editorial:true}
  ];
  function archetypes(names) { const set=new Set(names.map(s=>s.toLowerCase()));return c=>set.has((c.archetype||"").toLowerCase()); }
  function named(pattern){return c=>pattern.test([c.name,c.englishName].join(" "));}
  const exactNames=names=>{const keys=new Set(names.map(s=>s.toLowerCase()));return c=>[c.name,c.englishName].some(n=>keys.has(String(n||"").toLowerCase()))};
  const trivia=name=>"https://yugipedia.com/wiki/Card_Trivia%3A"+encodeURIComponent(name.replace(/ /g,"_"));
  const journeys=[
    {id:"timelords",name:"Z-one e i Signori del Tempo",description:"Un percorso tematico attraverso i Timelord di 5D’s, le loro evocazioni e i richiami alla mistica ebraica. Non è una cronologia degli episodi.",chapters:[
      ["I dieci Signori del Tempo","Metaion, Lazion, Zaphion, Sadion, Kamion, Michion, Hailon, Raphion, Gabrion e Sandaion.",c=>timelord(c)&&named(/metaion|lazion|zaphion|sadion|kamion|michion|hailon|raphion|gabrion|sandaion/i)(c)],
      ["La Fanciulla e le tre macchine","Fanciulla del Tempo, Macchina Zero Ein, Macchina Infinita Ein Sof e Luce Infinita Ein Sof Ohr.",c=>timelord(c)&&named(/Time Maiden|Fanciulla del Tempo|Empty Machine|Infinite Machine|Infinite Light|Ein Sof|Macchina Zero Ein/i)(c)],
      ["Sephylon e le forme correlate","Il Signore del Tempo Finale e le altre forme Timelord, incluso il mostro Synchro.",c=>timelord(c)&&!named(/metaion|lazion|zaphion|sadion|kamion|michion|hailon|raphion|gabrion|sandaion|Time Maiden|Fanciulla del Tempo|Empty Machine|Infinite Machine|Infinite Light|Ein Sof|Macchina Zero Ein/i)(c)]
    ]},
    {id:"albaz",name:"Albaz e il mondo Branded",description:"Un itinerario tra le famiglie del catalogo, dal nucleo Albaz alle altre fazioni. I capitoli sono tematici, non una sequenza canonica di eventi.",source:"https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&pid=2000001544000&rp=99999",chapters:[
      ["Albaz e le Fusioni","Carte nominate Albaz e mostri Fusione con riferimenti ad Albaz nel testo.",c=>named(/albaz/i)(c)||(c.category?.includes("fusion")&&/albaz/i.test([c.effectText,c.description].join(" ")))],
      ["Dogmatika e Despia","Due famiglie da confrontare attraverso nomi, date e riferimenti testuali.",archetypes(["Dogmatika","Despia"])],
      ["Le altre fazioni","Tri-Brigade, Springans, Swordsoul e Icejade, raccolte come nuclei distinti.",archetypes(["Tri-Brigade","Springans","Swordsoul","Icejade"])],
      ["Branded e Bystial","Altre carte della famiglia Branded e i Bystial.",archetypes(["Branded","Bystial"])]
    ]},
    {id:"worldlegacy",name:"World Legacy: il mondo e le sue fazioni",description:"Una mappa per famiglie, da leggere insieme alle schede e ai riferimenti interni delle singole carte.",source:"https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=13062&ope=2&request_locale=en",chapters:[
      ["World Chalice","Il nucleo World Chalice.",archetypes(["World Chalice"])],
      ["Le reliquie","Le carte classificate World Legacy.",archetypes(["World Legacy"])],
      ["Mekk-Knight e Knightmare","Due famiglie di mostri in confronto.",archetypes(["Mekk-Knight","Knightmare"])],
      ["Crusadia, Orcust e Guardragon","Altri gruppi inclusi nel percorso esplorativo.",archetypes(["Crusadia","Orcust","Guardragon"])]
    ]},
    {id:"skystriker",name:"Sky Striker: figure, armature e supporto",description:"Distingui i personaggi nominati, le forme Link e il resto della famiglia, senza presumere una cronologia narrativa.",source:"https://img.yugioh-card.com/en/downloads/product_guides/L26D/en/Sky_Striker_guide.pdf",chapters:[
      ["Raye e Roze","Carte il cui nome richiama direttamente Raye o Roze.",c=>archetypes(["Sky Striker"])(c)&&named(/\b(raye|roze)\b/i)(c)],
      ["Le forme Link","I mostri Link dell'archetipo.",c=>archetypes(["Sky Striker"])(c)&&c.category?.includes("link")],
      ["Tecnologie e supporti","Le Magie e Trappole dell'archetipo.",c=>archetypes(["Sky Striker"])(c)&&["spell","trap"].includes(c.kind)]
    ]},
    {id:"gagagigo",name:"Gagagigo: forme e apparizioni",description:"Confronta le forme nominate e alcune apparizioni del personaggio nelle illustrazioni, documentate da una fonte comunitaria. L'ordine è tematico.",source:"https://yugipedia.com/wiki/Card_Trivia%3AOath_of_Companionship",sourceLabel:"Riferimento comunitario",chapters:[
      ["Gagagigo","La forma con il nome semplice.",c=>[c.name,c.englishName].some(n=>/^gagagigo$/i.test(n||""))],
      ["Forme Giga e Gogiga","Carte con nomi che richiamano Giga o Gogiga insieme a Gagagigo.",named(/(?:giga|gogiga)\s+gagagigo/i)],
      ["Altre forme","Altri nomi che contengono Gagagigo.",c=>named(/gagagigo/i)(c)&&![c.name,c.englishName].some(n=>/^gagagigo$/i.test(n||""))&&!named(/(?:giga|gogiga)\s+gagagigo/i)(c)],
      ["Incontri e apparizioni","Carte disponibili nel catalogo le cui illustrazioni sono associate a Gagagigo dalle fonti comunitarie.",named(/familiar-possessed\s*-\s*eria|subspace battle|oath of companionship/i)]
    ]},
    {id:"visas",name:"Visas Starfrost e i mondi spezzati",description:"Un itinerario tra le famiglie collegate al viaggio di Visas, basato sulla sintesi del Valuable Book EX 3. I capitoli organizzano le carte per ambiente, non per data degli eventi.",source:"https://yugipedia.com/wiki/The_Valuable_Book_EX_3_card_storylines",sourceLabel:"Traduzione comunitaria del lore",chapters:[
      ["Il viaggiatore","Visas, Veda e le carte che nominano Visas.",c=>archetypes(["Visas","Veda"])(c)||named(/\bvisas\b/i)(c)],
      ["Scareclaw","Le creature del primo mondo del percorso.",archetypes(["Scareclaw"])],
      ["Tearlaments","La famiglia associata al mondo acquatico.",archetypes(["Tearlaments"])],
      ["Kashtira","Una fazione distinta legata al viaggio.",archetypes(["Kashtira"])],
      ["Mannadium","Il nucleo Mannadium e le sue carte.",archetypes(["Mannadium"])]
    ]},
    {id:"duelterminal",name:"Duel Terminal: tribù e draghi",description:"Una selezione introduttiva delle famiglie del mondo Duel Terminal. Le carte dell'Ice Barrier e dei Fabled sono un punto di accesso alla storia dei tre draghi.",source:"https://yugipedia.com/wiki/The_Valuable_Book_EX_card_storylines",sourceLabel:"Traduzione comunitaria del lore",chapters:[
      ["Ice Barrier","Il gruppo Ice Barrier e le forme dei suoi draghi.",archetypes(["Ice Barrier"])],
      ["Fabled","Le carte della famiglia Fabled, citata tra gli invasori.",archetypes(["Fabled"])],
      ["Tre draghi","Brionac, Gungnir e Trishula: le figure dell'Ice Barrier e i nomi che le richiamano.",named(/\b(brionac|gungnir|trishula)\b/i)],
      ["Il sigillo","Carte che richiamano i draghi e il loro sigillo, con riferimento alla vicenda illustrata.",exactNames(["Void Trap Hole","Prior of the Ice Barrier","Magic Triangle of the Ice Barrier","Freezing Chains of the Ice Barrier"])]
    ]},
    {id:"charmers",name:"Charmers: le figure e i loro familiari",description:"Confronta le figure elementali con i piccoli mostri che le accompagnano nelle illustrazioni e con le rispettive forme successive.",source:trivia("Eria the Water Charmer"),sourceLabel:"Fonte comunitaria di partenza",chapters:[
      ["Acqua: Eria e Gigobyte","La figura dell'acqua, il suo familiare e le forme correlate.",named(/\b(eria|gigobyte|jigabyte|gagigobyte|gagagigo)\b/i)],
      ["Vento: Wynn e Petit Dragon","Wynn, il piccolo drago e i suoi richiami.",c=>named(/\b(wynn|petit dragon|ranryu|rasenryu)\b/i)(c)],
      ["Terra: Aussa","Aussa e il familiare Archfiend Marmot of Nefariousness.",named(/\b(aussa|archfiend marmot of nefariousness|nefarious archfiend|nefariouser archfiend)\b/i)],
      ["Fuoco: Hiita","Hiita, Fox Fire e Inari Fire.",named(/\b(hiita|fox fire|inari fire)\b/i)],
      ["Altri elementi e arti","Dharc, Lyna e carte della famiglia Charmer o Familiar-Possessed.",c=>named(/\b(dharc|lyna)\b/i)(c)||archetypes(["Charmer","Familiar-Possessed"])(c)]
    ]},
    {id:"sangan",name:"Sangan: un viaggio sfortunato",description:"Una breve storia raccontata attraverso scene sparse fra varie Magie e Trappole, secondo la ricostruzione comunitaria che rimanda al Master Guide 4.",source:trivia("Sangan"),sourceLabel:"Fonte comunitaria",chapters:[
      ["Il protagonista","La carta Sangan, punto di partenza del percorso.",exactNames(["Sangan"])],
      ["Un viaggio in autobus","Le due carte del bus in cui la fonte riconosce il personaggio.",exactNames(["Tour Bus From the Underworld","Tour Bus To Forbidden Realms"])],
      ["Un passaggio condiviso","La scena del viaggio in auto.",exactNames(["Shared Ride"])],
      ["Il malinteso","Tre carte legate alle disavventure successive, da confrontare come scene illustrate.",exactNames(["Mistake","Mistaken Accusation","Mistaken Arrest"])]
    ]},
    {id:"goblin",name:"Goblin of Greed: il furto e il controllo",description:"Un piccolo racconto iconografico: gli oggetti e i personaggi sono riconosciuti in una scena di furto e in quella collegata del controllo al castello.",source:trivia("Goblin Thief"),sourceLabel:"Fonte comunitaria",chapters:[
      ["Il ladro e gli oggetti","I riferimenti visivi individuati dalla fonte: il goblin, Supply e Jar of Greed.",exactNames(["Goblin of Greed","Supply","Jar of Greed"])],
      ["Il furto","La carta che riunisce i motivi della scena.",exactNames(["Goblin Thief"])],
      ["Il posto di controllo","Una scena successiva secondo la fonte comunitaria.",exactNames(["The Forceful Checkpoint"])]
    ]},
    {id:"magicians",name:"Dark Magician: maestro e allieva",description:"Una raccolta per confrontare le figure dei due maghi, le loro trasformazioni e le carte che ne riprendono l'immagine.",source:trivia("Dark Magician Girl"),sourceLabel:"Fonte comunitaria di partenza",chapters:[
      ["Le due figure","Dark Magician e Dark Magician Girl.",exactNames(["Dark Magician","Dark Magician Girl"])],
      ["Forme e reinterpretazioni","Varianti che riprendono i nomi dei due maghi.",c=>named(/\bdark magician\b/i)(c)&&!exactNames(["Dark Magician","Dark Magician Girl"])(c)],
      ["Scene condivise","Una scelta di carte che raffigurano i due maghi secondo le fonti iconografiche.",exactNames(["Magician Navigation","Dark Magic Inheritance","Magician's Salvation","The Dark Magicians"])],
      ["L'allieva nelle illustrazioni","Altre scene con Dark Magician Girl identificate dalla fonte.",exactNames(["Dark Burning Attack","Dark Burning Magic","Dark Magical Curtain","Magicians' Combination","Magicians' Defense","Bond Between Teacher and Student"])]
    ]},
    {id:"summoning",name:"Storia delle evocazioni dall'Extra Deck",description:"Un percorso storico-comparativo sulle categorie di carte, ordinato per l'introduzione generale delle meccaniche e non per le date delle singole carte.",chapters:[
      ["L'età delle Fusioni","Le prime forme di fusione e le successive reinterpretazioni.",c=>c.category?.includes("fusion")],
      ["L'età dei Synchro","L'introduzione dei mostri Synchro.",c=>c.category?.includes("synchro")],
      ["L'età degli Xyz","I mostri Xyz e i loro Ranghi.",c=>c.category?.includes("xyz")],
      ["L'età dei Pendulum","Carte Pendulum e ibridi con altre categorie.",c=>c.category?.includes("pendulum")],
      ["L'età dei Link","I mostri Link e le nuove geometrie della carta.",c=>c.category?.includes("link")]
    ]},
    {id:"dragons-history",name:"Draghi attraverso le generazioni",description:"Un itinerario iconografico per confrontare i principali gruppi di draghi. Le tappe sono tematiche, non costituiscono un albero genealogico.",chapters:[
      ["Il Drago Bianco","Le carte nominate Blue-Eyes e Occhi Blu.",named(/blue[ -]?eyes|occhi blu/i)],
      ["Il Drago Nero","Le carte nominate Red-Eyes e Occhi Rossi.",named(/red[ -]?eyes|occhi rossi/i)],
      ["I draghi Synchro","L'incontro tra il Tipo Drago e i mostri Synchro.",c=>/drago|dragon/i.test(c.race||"")&&c.category?.includes("synchro")],
      ["I draghi Xyz","Il Tipo Drago tra le carte Xyz.",c=>/drago|dragon/i.test(c.race||"")&&c.category?.includes("xyz")],
      ["I draghi Link","Il Tipo Drago tra le carte Link.",c=>/drago|dragon/i.test(c.race||"")&&c.category?.includes("link")]
    ]},
    {id:"hero-evolution",name:"Le famiglie HERO",description:"Un'esplorazione comparata delle varie linee HERO. La suddivisione segue i nomi degli archetipi, non un racconto unico.",chapters:[
      ["Elemental HERO","Le carte nominate Elemental HERO.",named(/elemental hero|eroe elementale/i)],
      ["Destiny HERO","Le carte nominate Destiny HERO.",named(/destiny hero|eroe del destino/i)],
      ["Evil HERO","Le carte nominate Evil HERO.",named(/evil hero|eroe malvagio/i)],
      ["Masked HERO","Le carte nominate Masked HERO.",named(/masked hero|eroe mascherato/i)],
      ["Vision HERO","Le carte nominate Vision HERO.",named(/vision hero|eroe visione/i)]
    ]},
    {id:"kuriboh-forms",name:"Kuriboh: una piccola genealogia visiva",description:"Variazioni nominali e trasformazioni di una delle figure più riconoscibili del gioco; il percorso non postula parentele narrative.",chapters:[
      ["Kuriboh originale","La carta da cui parte il confronto.",exactNames(["Kuriboh"])],
      ["Kuriboh alato","Winged Kuriboh e le sue versioni.",named(/winged kuriboh|kuriboh alato/i)],
      ["Kuriboh nelle nuove forme","Altre varianti, comprese forme con nuovi prefissi e suffissi.",c=>named(/kuriboh/i)(c)&&!named(/winged kuriboh|kuriboh alato/i)(c)&&!exactNames(["Kuriboh"])(c)]
    ]}
  ];
  // Curated comparisons: explicit titles and catalog families, not asserted canon.
  const curatedRoutes=[
    ["exodia","Exodia: il corpo frammentato","Dalle cinque parti del Proibito alle reinterpretazioni della figura.",[
      ["Le cinque parti","Il corpo originale distribuito su cinque carte.",exactNames(["Exodia the Forbidden One","Right Arm of the Forbidden One","Left Arm of the Forbidden One","Right Leg of the Forbidden One","Left Leg of the Forbidden One"])],
      ["Il Proibito ritorna","Le altre carte che nominano Exodia.",c=>named(/exodia/i)(c)&&!exactNames(["Exodia the Forbidden One"])(c)],
      ["Il nuovo immaginario","Le carte della famiglia Millennium, da confrontare con il nucleo originale.",archetypes(["Millennium","Exodia"])]
    ]],
    ["ojama","Ojama: una commedia in carte","Una lettura comparativa dei personaggi e delle scene comiche della famiglia Ojama.",[
      ["Il trio","I tre mostri originali.",exactNames(["Ojama Green","Ojama Yellow","Ojama Black"])],
      ["Altri personaggi","Le ulteriori figure della famiglia.",exactNames(["Ojama Blue","Ojama Red","Ojama Pink","Ojama King","Ojama Knight","Ojama Emperor"])],
      ["Luoghi e situazioni","Magie e Trappole che nominano Ojama.",c=>c.kind!=="monster"&&named(/ojama/i)(c)]
    ]],
    ["sixsamurai","I Sei Samurai: generazioni e identità","Confronto fra le diverse denominazioni dei samurai e le carte di supporto.",[
      ["I Sei Samurai","La prima famiglia nominale.",named(/the six samurai/i)],
      ["I Samurai Leggendari","La linea Legendary Six Samurai.",named(/legendary six samurai/i)],
      ["I Samurai Segreti","La linea Secret Six Samurai.",named(/secret six samurai/i)],
      ["Luoghi e tecniche","Magie e Trappole associate nel catalogo.",c=>c.kind!=="monster"&&archetypes(["Six Samurai"])(c)]
    ]],
    ["duelterminal-expanded","Duel Terminal: atlante delle fazioni","Un confronto fra famiglie del mondo Duel Terminal; le tappe non rappresentano una cronologia canonica.",[
      ["Le prime tribù","X-Saber, Mist Valley e Flamvell.",archetypes(["X-Saber","Mist Valley","Flamvell"])],
      ["Guerre e invasioni","Worm, Ally of Justice e Genex.",archetypes(["Worm","Ally of Justice","Genex"])],
      ["Le nuove fazioni","Gusto, Gishki, Gem-Knight e Laval.",archetypes(["Gusto","Gishki","Gem-Knight","Laval"])],
      ["Le grandi trasformazioni","Shaddoll, Qliphort, Nekroz e Infernoid.",archetypes(["Shaddoll","Qliphort","Nekroz","Infernoid"])],
      ["Altri nuclei","Ritual Beast, Tellarknight e Zefra.",archetypes(["Ritual Beast","Tellarknight","Zefra"])]
    ]],
    ["dogmatika-visual","Maschere, chiese e teatro","Un confronto estetico fra Dogmatika, Despia e il teatro delle loro carte.",[
      ["Dogmatika","Figure e istituzioni della famiglia.",archetypes(["Dogmatika"])],
      ["Despia","Personaggi e scenografie della famiglia.",archetypes(["Despia"])],
      ["Il teatro","Carte nominate Theater o Theatre della famiglia Branded o Despia.",c=>archetypes(["Branded","Despia"])(c)&&named(/theat[er]+|teatro/i)(c)]
    ]],
    ["ghosts","Le ragazze fantasma","Una selezione di sei mostri Tuner noti per la loro estetica e per gli effetti dalla mano.",[
      ["Fiori e primavera","Ghost Ogre e Ash Blossom.",exactNames(["Ghost Ogre & Snow Rabbit","Ash Blossom & Joyous Spring"])],
      ["Dimore e spiriti","Ghost Belle e Ghost Sister.",exactNames(["Ghost Belle & Haunted Mansion","Ghost Sister & Spooky Dogwood"])],
      ["Inverno e autunno","Ghost Reaper e Ghost Mourner.",exactNames(["Ghost Reaper & Winter Cherries","Ghost Mourner & Moonlit Chill"])]
    ]],
    ["endymion","Endymion e la magia dei contatori","Confronto fra famiglie magiche e carte che richiamano i Segnalini Magia.",[
      ["La cittadella","Le carte che nominano Endymion.",named(/endymion/i)],
      ["Mythical Beast","La famiglia delle creature mitiche.",archetypes(["Mythical Beast"])],
      ["I segnalini","Carte che menzionano esplicitamente Spell Counter o Segnalino Magia.",c=>/spell counters?|segnalin[oi] magia/i.test([c.effectText,c.description].join(" "))]
    ]],
    ["egyptian","Divinità e reliquie","Le tre divinità egizie e le loro reinterpretazioni nominali.",[
      ["Obelisk","Le carte che nominano Obelisk.",named(/obelisk/i)],
      ["Slifer","Le carte che nominano Slifer.",named(/slifer/i)],
      ["Ra","Le forme del Drago Alato di Ra.",named(/winged dragon of ra|drago alato di ra/i)],
      ["Le divinità a confronto","Il trio originale.",exactNames(["Obelisk the Tormentor","Slifer the Sky Dragon","The Winged Dragon of Ra"])]
    ]]
  ];
  for(const [id,name,description,chapters] of curatedRoutes){
    journeys.push({id,name,description:description+" Selezione editoriale per nomi e metadati.",chapters});
    exhibitions.push({id:"route-"+id,group:"Universi",name,description,editorial:true,journey:id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,description,match] of [
    ["castles","Castelli e fortezze","Architetture richiamate nei titoli.",named(/castle|fortress|citadel|castell|fortezz|cittadell/i)],
    ["moon","Lune e cieli notturni","Motivi lunari nei nomi delle carte.",named(/\bmoon\b|moonlight|moonlit|\bluna\b|lunare/i)],
    ["mirror","Specchi e riflessi","Specchi e riflessi evocati nei titoli.",named(/mirror|reflection|specchi|rifless/i)],
    ["puppets","Marionette e bambole","Figure artificiali individuate dai titoli.",named(/puppet|doll|marionett|bambol/i)],
    ["ocean","Oceani e abissi","Creature marine selezionate per Tipo.",c=>c.kind==="monster"&&/pesce|fish|aqua|acqua|sea serpent|serpente marino/i.test(c.race||"")],
    ["plants","Giardini e foreste","Mostri di Tipo Pianta.",c=>c.kind==="monster"&&/pianta|plant/i.test(c.race||"")],
    ["insects","Il mondo degli insetti","Mostri di Tipo Insetto.",c=>c.kind==="monster"&&/insett|insect/i.test(c.race||"")],
    ["early","Le origini del TCG","Carte con prima pubblicazione TCG documentata nel 2002 o 2003.",c=>/^200[23]-/.test(c.releaseDate||"")],
    ["normal","Prima degli effetti","Mostri Normali e la tradizione del testo descrittivo.",c=>c.kind==="monster"&&c.frame==="normal"]
  ])exhibitions.push({id,group:id==="early"||id==="normal"?"Storia":id==="ocean"||id==="plants"||id==="insects"?"Bestiario":"Motivi",name,description,match,editorial:true});
  const additionalWorlds=[
    ["world-chalice","World Legacy: il calice e le reliquie","Confronto fra le reliquie e le famiglie del mondo World Legacy.",[["Il calice",["World Chalice"]],["Le reliquie",["World Legacy"]],["Le macchine",["Mekk-Knight","Knightmare"]],["Le altre fazioni",["Crusadia","Orcust","Guardragon"]]]],
    ["diabellstar","Diabellstar e il mondo Sinful Spoils","Atlante delle famiglie associate a questo universo, senza ricostruire una cronologia canonica.",[["Le streghe",["Diabell","Diabellstar"]],["I tesori",["Sinful Spoils"]],["Le fiamme",["Snake-Eye"]],["La foresta",["White Forest"]],["Le creature",["Azamina","Goblin Biker"]]]],
    ["icefire","Fuoco e ghiaccio","Confronto fra famiglie caratterizzate da opposti motivi elementali.",[["Ghiaccio",["Ice Barrier","Icejade"]],["Fuoco",["Flamvell","Laval","Volcanic"]],["Fenici e rinascite",["Fire King"]]]],
    ["machines","L'immaginario delle macchine","Dalle macchine industriali ai robot da combattimento.",[["Ingranaggi",["Ancient Gear","Gadget"]],["Robot",["Machina","Karakuri"]],["Macchine futuristiche",["Cyber Dragon","Cyberdark"]],["Altre macchine",["Speedroid","Superheavy Samurai"]]]],
    ["myths","Mitologie a confronto","Famiglie ispirate a tradizioni mitologiche diverse; non implica un universo narrativo comune.",[["Nordica",["Nordic","Aesir"]],["Egitto",["Hieratic"]],["Giappone",["Shinobird","Mayakashi","Shiranui"]],["Divinità e mostri",["Sacred Beast","Wicked God"]]]],
    ["performers","Il circo e il palcoscenico","Un itinerario estetico attraverso famiglie di artisti e spettacoli.",[["Il circo",["Performapal"]],["Le marionette",["Performage","Gimmick Puppet"]],["Il teatro",["Abyss Actor"]],["La musica",["Melodious","Orcust"]]]],
    ["fairytales","Fiabe, libri e racconti","Famiglie che richiamano la letteratura fantastica e la fiaba.",[["Il libro",["Spellbook","Prophecy"]],["Le fiabe",["Golden Castle of Stromberg","Fairy Tail"]],["Il bosco",["Naturia","Sylvan"]],["Le creature incantate",["Dream Mirror","Dreaming Nemleria"]]]],
    ["food","La tavola fantastica","Cibo, cucina e creature commestibili come motivi ludici.",[["Il ristorante",["Nouvelles"]],["Il sushi",["Gunkan"]],["I dolci",["Madolche"]],["Altri motivi vegetali",["Naturia"]]]],
    ["space","Viaggio nello spazio","Una lettura comparativa dell'immaginario cosmico.",[["Galassie",["Galaxy","Photon"]],["Costellazioni",["Constellar","Tellarknight"]],["Pianeti e invasori",["Alien","Kozmo"]],["Altre creature cosmiche",["B.E.S."]]]],
    ["water-worlds","Regni sommersi","Confronto fra famiglie acquatiche e ambienti marini.",[["I popoli del mare",["Mermail","Atlantean"]],["Le profondità",["Deep Sea","Ghoti"]],["Creature e spiriti",["Marincess","Aquaactress"]]]]
  ];
  for(const [id,name,description,groups] of additionalWorlds){
    const chapters=groups.map(([title,families])=>[title,"Famiglie del catalogo: "+families.join(", ")+".",archetypes(families)]);
    journeys.push({id,name,description,chapters});
    exhibitions.push({id:"route-"+id,group:"Universi",name,description,editorial:true,journey:id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,description,match] of [
    ["sun","Sole e luce","Motivi solari nei titoli.",named(/\bsun\b|solar|\bsole\b|solare/i)],
    ["books","Libri e grimori","Oggetti scritti nei titoli.",named(/book|grimoire|tome|libro|grimorio/i)],
    ["clocks","Orologi e tempo","Motivi temporali nei titoli.",named(/clock|time|orologi|tempo/i)],
    ["masks","Maschere","Maschere e figure mascherate nei titoli.",named(/mask|mascher/i)],
    ["trains","Treni e ferrovie","Motivi ferroviari nei titoli.",named(/train|railroad|railway|treno|ferrovi/i)],
    ["music","Musica e strumenti","Motivi musicali nei titoli.",named(/music|symphon|orchestra|melod|musica|sinfon/i)],
    ["rituals","L'arte del Rituale","Mostri Rituale nel catalogo.",c=>c.category?.includes("ritual")],
    ["tokens","Pedine e creature effimere","Carte con frame Token.",c=>c.frame==="token"],
    ["early-synchro","L'epoca Synchro 2008–2010","Mostri Synchro con prima uscita TCG documentata in questo periodo.",c=>c.category?.includes("synchro")&&/^20(08|09|10)-/.test(c.releaseDate||"")],
    ["early-xyz","L'epoca Xyz 2011–2013","Mostri Xyz con prima uscita TCG documentata in questo periodo.",c=>c.category?.includes("xyz")&&/^201[123]-/.test(c.releaseDate||"")]
  ])exhibitions.push({id:"extra-"+id,group:/^early/.test(id)?"Storia":id==="rituals"||id==="tokens"?"Meccaniche":"Motivi",name,description,match,editorial:true});
  const historicalRoutes=[
    ["classic-strategies","Strategie delle origini","Una selezione di carte emblematiche dei primi anni, non una ricostruzione di liste da torneo.",[
      ["Risorse e vantaggio",["Pot of Greed","Graceful Charity","Painful Choice","Upstart Goblin"]],
      ["Rimozioni",["Raigeki","Dark Hole","Heavy Storm","Harpie's Feather Duster"]],
      ["Il controllo",["Mirror Force","Torrential Tribute","Solemn Judgment","Imperial Order"]],
      ["Il cimitero",["Monster Reborn","Premature Burial","Call of the Haunted"]]]],
    ["goat","Memorie del Goat Format","Carte rappresentative del formato storico del 2005; non è una lista completa di legalità.",[
      ["Il nucleo Goat",["Scapegoat","Metamorphosis","Thousand-Eyes Restrict","Tsukuyomi"]],
      ["Mostri e risorse",["Magician of Faith","Dekoichi the Battlechanted Locomotive","Sangan","Sinister Serpent"]],
      ["Chaos",["Black Luster Soldier - Envoy of the Beginning","Chaos Sorcerer","Thunder Dragon"]],
      ["Risposte",["Book of Moon","Ring of Destruction","Dust Tornado","Sakuretsu Armor"]]]],
    ["edison","Memorie dell'Edison Format","Carte rappresentative del formato del 2010, senza certificare legalità o frequenze nei tornei.",[
      ["Synchro",["Stardust Dragon","Black Rose Dragon","Brionac, Dragon of the Ice Barrier","Goyo Guardian"]],
      ["Motori",["Debris Dragon","Dandylion","Quickdraw Synchron","Junk Synchron"]],
      ["Risposte",["Bottomless Trap Hole","Dimensional Prison","Royal Oppression","Trap Dustshoot"]]]],
    ["handtraps","La risposta dalla mano","Come diverse carte consentono di intervenire senza essere già sul Terreno.",[
      ["Le difese",["Kuriboh","Battle Fader","Swift Scarecrow","Gorz the Emissary of Darkness"]],
      ["Interruzioni",["Effect Veiler","Droll & Lock Bird",'Maxx "C"',"Ash Blossom & Joyous Spring"]],
      ["Nuove risposte",["Nibiru, the Primal Being","Dimension Shifter","Infinite Impermanence","Ghost Belle & Haunted Mansion"]]]],
    ["alternate-wins","Vincere diversamente","Carte che propongono condizioni di vittoria alternative.",[
      ["Assemblare",["Exodia the Forbidden One","Destiny Board"]],
      ["Attendere",["Final Countdown"]],
      ["Condizioni speciali",["Exodius the Ultimate Forbidden Lord","Venominaga the Deity of Poisonous Snakes","Ghostrick Angel of Mischief","Number 88: Gimmick Puppet of Leo"]]]],
    ["anime-icons","Le icone delle serie animate","Una selezione di mostri emblematici delle generazioni dell'anime.",[
      ["Duel Monsters",["Dark Magician","Blue-Eyes White Dragon","Red-Eyes Black Dragon"]],
      ["GX",["Elemental HERO Neos","Cyber Dragon","Ancient Gear Golem"]],
      ["5D's",["Stardust Dragon","Red Dragon Archfiend","Black Rose Dragon"]],
      ["ZEXAL",["Number 39: Utopia","Galaxy-Eyes Photon Dragon"]],
      ["ARC-V",["Odd-Eyes Pendulum Dragon","Dark Rebellion Xyz Dragon","Clear Wing Synchro Dragon","Starving Venom Fusion Dragon"]],
      ["VRAINS",["Decode Talker","Firewall Dragon","Borreload Dragon"]]]],
    ["art-variants","Una carta, molte immagini","Confronto fra carte iconiche dotate di più identificativi di illustrazione nel catalogo.",[
      ["I draghi",["Blue-Eyes White Dragon","Red-Eyes Black Dragon","Cyber Dragon"]],
      ["I maghi",["Dark Magician","Dark Magician Girl"]],
      ["Altre icone",["Kuriboh","Elemental HERO Neos","Stardust Dragon"]]]]
  ];
  for(const [id,name,description,groups] of historicalRoutes){
    const chapters=groups.map(([title,names])=>[title,"Selezione: "+names.join(", ")+".",id==="art-variants"?c=>exactNames(names)(c)&&new Set(c.printIds||[]).size>1:exactNames(names)]);
    journeys.push({id,name,description,chapters});
    exhibitions.push({id:"route-"+id,group:"Storia",name,description,editorial:true,journey:id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,description,match] of [
    ["zero-atk","La forza dello zero","Mostri con ATK pari a zero.",c=>c.kind==="monster"&&c.atk===0],
    ["high-atk","Colossi da 4000 ATK","Mostri con almeno 4000 ATK stampati.",c=>c.kind==="monster"&&c.atk>=4000],
    ["level-one","Piccoli protagonisti","Mostri di Livello 1, esclusi Xyz e Link.",c=>c.kind==="monster"&&c.levelValue===1&&!c.category?.some(x=>x==="xyz"||x==="link")],
    ["flip","Il mistero delle carte coperte","Mostri con categoria Flip.",c=>c.category?.includes("flip")],
    ["field","I mondi sul Terreno","Magie Terreno.",c=>c.kind==="spell"&&/terreno|field/i.test(c.race||"")],
    ["counter","La risposta decisiva","Trappole Contro-Trappola.",c=>c.kind==="trap"&&/contro|counter/i.test(c.race||"")],
    ["alternate-art","Galleria delle varianti","Carte con più identificativi di illustrazione.",c=>new Set(c.printIds||[]).size>1],
    ["early-pendulum","La prima epoca Pendulum","Carte Pendulum con prima uscita TCG documentata tra 2014 e 2016.",c=>c.pendulum&&/^201[456]-/.test(c.releaseDate||"")],
    ["early-link","La prima epoca Link","Carte Link con prima uscita TCG documentata tra 2017 e 2019.",c=>c.category?.includes("link")&&/^201[789]-/.test(c.releaseDate||"")]
  ])exhibitions.push({id:"history-"+id,group:/^early|alternate-art/.test(id)?"Storia":"Meccaniche",name,description,match});
  const culturalRoutes=[
    ["japanese-folklore","Yōkai e folklore giapponese","Un confronto fra famiglie che evocano spiriti, creature e tradizioni giapponesi.",[["Spiriti e trasformazioni",["Mayakashi","Shiranui"]],["Creature e presenze",["Yosenju","Shinobird"]],["Guerrieri e leggende",["Ninja","Six Samurai"]]]],
    ["arthurian","La materia arturiana","Cavalieri, armi e figure della tradizione arturiana reinterpretati nel gioco.",[["Cavalieri",["Noble Knight"]],["Armi",["Noble Arms"]],["Reinterpretazioni",["Infernoble Knight"]]]],
    ["gothic","Il museo dell'orrore gotico","Affinità estetiche fra vampiri, fantasmi e creature mostruose.",[["Vampiri",["Vampire"]],["Fantasmi",["Ghostrick"]],["Incubi e creature",["Dark World","Archfiend"]],["Creature mutate",["Myutant","Vendread"]]]],
    ["sciencefiction","Fantascienza e mondi artificiali","Un itinerario comparativo attraverso tecnologia, alieni e identità artificiali.",[["Invasioni",["Alien","Worm"]],["Corpi artificiali",["Genex","Cubic"]],["Reti digitali",["@Ignister","Mathmech"]],["Città futuristiche",["S-Force","SPYRAL"]]]],
    ["miniature","Il mondo in miniatura","Creature e oggetti dall'estetica giocattolo.",[["Giocattoli",["Fluffal","Toy"]],["Animali in miniatura",["Melffy"]],["Bambole",["Doll Monster","Gimmick Puppet"]]]],
    ["alchemy","Alchimia e trasformazione","Famiglie che richiamano esperimenti, sostanze e trasformazioni magiche.",[["Alchimia",["Magistus"]],["Cristalli",["Gem-Knight","Crystal Beast"]],["Esperimenti",["Chemicritter","Myutant"]]]],
    ["military","Macchine da guerra e strategie","Confronto fra famiglie con motivi militari, tecnologici e strategici.",[["Mezzi",["Machina","Infinitrack"]],["Operazioni",["Sky Striker","SPYRAL"]],["Flotte",["Kozmo","B.E.S."]]]],
    ["animals","Animali fantastici e compagni","Creature animali reinterpretate come personaggi e famiglie.",[["Gatti e piccoli animali",["Purrely","Melffy"]],["Creature alate",["Blackwing","Lyrilusc"]],["Bestie mistiche",["Mythical Beast","Majespecter"]]]],
    ["western","Frontiere e duelli","Un confronto estetico fra pistoleri, esploratori e macchine.",[["Pistoleri",["Magical Musket"]],["Frontiere",["Springans"]],["Altri pistoleri",["Infernity"]]]],
    ["dreams","Sogni, sonno e incubi","Un confronto fra famiglie che evocano il sogno e il mondo notturno.",[["Sogno",["Dream Mirror","Dreaming Nemleria"]],["Notte",["Lunalight"]],["Incubi",["Knightmare","Tindangle"]]]]
  ];
  for(const [id,name,description,groups] of culturalRoutes){
    const chapters=groups.map(([title,families])=>[title,"Famiglie selezionate: "+families.join(", ")+".",archetypes(families)]);
    journeys.push({id:"culture-"+id,name,description:description+" Affinità curatoriali, non un racconto canonico comune.",chapters});
    exhibitions.push({id:"culture-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"culture-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,pattern] of [
    ["wings","Ali e piume",/\bwings?\b|feather|pium|\bali\b|alato/i],
    ["crowns","Corone e sovrani",/crown|king|queen|coron|\bre\b|regina/i],
    ["eyes","Occhi e sguardi",/\beyes?\b|occhi/i],
    ["gates","Porte e portali",/\bgates?\b|portal|portale|cancello/i],
    ["ruins","Rovine e antiche civiltà",/ruin|relic|ancient|rovine|reliqui|antico/i],
    ["snow","Neve e inverno",/snow|winter|frost|neve|inverno|gelo/i],
    ["desert","Deserti e sabbie",/desert|sand|deserto|sabbia/i],
    ["stars","Stelle e costellazioni",/\bstars?\b|constellation|stellar|stell|costell/i],
    ["shadows","Ombre e oscurità",/shadow|darkness|ombra|oscurit/i],
    ["crystals","Cristalli e gemme",/crystal|\bgems?\b|cristall|gemm/i],
    ["gardens","Giardini incantati",/garden|flower|blossom|giardin|fior/i],
    ["labyrinths","Labirinti e prigioni",/labyrinth|maze|prison|labirint|prigion/i]
  ])exhibitions.push({id:"motif-"+id,group:"Motivi",name,description:"Riferimenti nominali nel catalogo: la presenza effettiva del motivo nell'illustrazione richiede verifica.",match:named(pattern),editorial:true});
  const characterRoutes=[
    ["grepher","Dai Grepher: identità e trasformazioni",[
      ["Il guerriero",["Warrior Dai Grepher","Dai Grepher"]],
      ["La via oscura",["Dark Grepher","Dark Lucius LV4","Dark Lucius LV6","Dark Lucius LV8"]],
      ["Figure a confronto",["D.D. Warrior Lady","D.D. Warrior","D.D. Assailant"]]]],
    ["freed","Freed e i guerrieri",[
      ["Il generale",["Freed the Matchless General","Freed the Brave Wanderer"]],
      ["Il capitano",["Marauding Captain"]],
      ["Compagni e battaglie",["Reinforcement of the Army","The Warrior Returning Alive","Command Knight"]]]],
    ["buster","Buster Blader e il piccolo drago",[
      ["Il cacciatore",["Buster Blader","Buster Blader, the Destruction Swordmaster"]],
      ["Il compagno",["Buster Whelp of the Destruction Swordsman","Dragon Buster Destruction Sword"]],
      ["Le trasformazioni",["Buster Dragon","Buster Blader, the Dragon Destroyer Swordsman","Dark Paladin"]],
      ["Le scene",["Destruction Swordsman Fusion","Prologue of the Destruction Swordsman","Destruction Sword Memories"]]]],
    ["silent","I guerrieri silenziosi",[
      ["Il mago",["Silent Magician LV4","Silent Magician LV8","Silent Magician","Silent Magician Zero"]],
      ["Lo spadaccino",["Silent Swordsman LV3","Silent Swordsman LV5","Silent Swordsman LV7","Silent Swordsman","Silent Swordsman Zero"]],
      ["Le tecniche",["Silent Burning","Silent Sword Slash"]]]],
    ["horus","Horus: forme e reinterpretazioni",[
      ["Le forme LV",["Horus the Black Flame Dragon LV4","Horus the Black Flame Dragon LV6","Horus the Black Flame Dragon LV8"]],
      ["Le reinterpretazioni",["Horus the Black Flame Deity","Imsety, Glory of Horus","Hapi, Guidance of Horus","Duamutef, Blessing of Horus","Qebehsenuef, Protection of Horus"]],
      ["Le reliquie",["King's Sarcophagus","Canopic Protector","Walls of the Imperial Tomb"]]]],
    ["jinzo","Jinzo e il corpo artificiale",[
      ["Il prototipo",["Jinzo","Jinzo - Jector","Jinzo - Returner"]],
      ["Altre forme",["Jinzo - Lord","Jinzo the Machine Menace","Jinzo - Layered"]],
      ["Il supporto",["Psychic Bounder","Psychic Wave","Law of the Cosmos"]]]],
    ["relinquished","Relinquished e gli occhi del mostro",[
      ["Il rituale",["Relinquished","Black Illusion Ritual"]],
      ["Le fusioni",["Thousand-Eyes Restrict","Millennium-Eyes Restrict"]],
      ["Il supporto",["Relinquished Fusion","Millennium-Eyes Illusionist","Illusionist Faceless Magician"]]]],
    ["yubel","Yubel e le metamorfosi",[
      ["La figura originale",["Yubel","Yubel - Terror Incarnate","Yubel - The Ultimate Nightmare"]],
      ["Nuove forme",["Spirit of Yubel","Phantom of Yubel","Yubel - The Loving Defender Forever"]],
      ["Scene e supporto",["Nightmare Pain","Eternal Favorite","Nightmare Throne"]]]],
    ["armed","Armed Dragon: crescita e variazioni",[
      ["Le forme LV",["Armed Dragon LV3","Armed Dragon LV5","Armed Dragon LV7","Armed Dragon LV10"]],
      ["La serie Thunder",["Armed Dragon Thunder LV3","Armed Dragon Thunder LV5","Armed Dragon Thunder LV7","Armed Dragon Thunder LV10"]],
      ["Ibridazioni",["Armed Dragon Catapult Cannon","Armed Dragon LV10 White","Dark Armed Dragon"]]]],
    ["neos","Neos e i visitatori dello spazio",[
      ["Il protagonista",["Elemental HERO Neos","Elemental HERO Spirit of Neos"]],
      ["I compagni",["Neo-Spacian Aqua Dolphin","Neo-Spacian Air Hummingbird","Neo-Spacian Dark Panther","Neo-Spacian Flare Scarab","Neo-Spacian Grand Mole","Neo-Spacian Glow Moss"]],
      ["Le fusioni",["Elemental HERO Aqua Neos","Elemental HERO Air Neos","Elemental HERO Dark Neos","Elemental HERO Flare Neos","Elemental HERO Grand Neos","Elemental HERO Glow Neos"]]]]
  ];
  for(const [id,name,groups] of characterRoutes){
    const description="Confronto fra carte nominate esplicitamente, forme e figure associate. L'ordine dei capitoli non certifica una sequenza narrativa.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"character-"+id,name,description,chapters});
    exhibitions.push({id:"character-show-"+id,group:"Personaggi",name,description,editorial:true,journey:"character-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["pots","Le giare e i vasi",["Pot of Greed","Pot of Avarice","Pot of Duality","Pot of Desires","Pot of Extravagance","Pot of Prosperity","Jar of Greed","Morphing Jar","Cyber Jar","Fiber Jar"]],
    ["mirror-force","Gli specchi della difesa",["Mirror Force","Storming Mirror Force","Drowning Mirror Force","Blazing Mirror Force","Quaking Mirror Force","Radiant Mirror Force","Mirror Force Launcher"]],
    ["holes","Trappole e voragini",["Trap Hole","Bottomless Trap Hole","Floodgate Trap Hole","Treacherous Trap Hole","Time-Space Trap Hole","Void Trap Hole","Network Trap Hole"]],
    ["solemn","Il giudizio solenne",["Solemn Judgment","Solemn Warning","Solemn Strike","Solemn Scolding","Solemn Wishes","Solemn Authority"]],
    ["polymerization","Le immagini della fusione",["Polymerization","Super Polymerization","Ultra Polymerization","Greater Polymerization","Fusion Substitute","De-Fusion"]],
    ["books-moon","I libri del giorno e della notte",["Book of Moon","Book of Taiyou","Book of Eclipse","Book of Lunar Eclipse","Book of Life","Book of Secret Arts"]],
    ["gadgets","Ingranaggi colorati",["Green Gadget","Red Gadget","Yellow Gadget","Gold Gadget","Silver Gadget","Platinum Gadget"]],
    ["chess","La scacchiera",["Terrorking Archfiend","Desrook Archfiend","Darkbishop Archfiend","Shadowknight Archfiend","Infernalqueen Archfiend","Vilepawn Archfiend"]]
  ])exhibitions.push({id:"micro-"+id,group:"Microcollezioni",name,description:"Selezione manuale di carte da confrontare per motivi, nomi e funzioni; non implica una relazione narrativa documentata.",match:exactNames(names),editorial:true});
  const focusedRoutes=[
    ["stardust","Stardust Dragon: le forme della luce",[
      ["Origini",["Stardust Dragon","Stardust Xiaolong","Stardust Phantom"]],
      ["Evoluzioni",["Shooting Star Dragon","Shooting Quasar Dragon","Cosmic Blazar Dragon"]],
      ["Nuove forme",["Stardust Chronicle Spark Dragon","Stardust Sifr Divine Dragon","Shooting Majestic Star Dragon"]]]],
    ["archfiend-dragon","Red Dragon Archfiend: il potere del re",[
      ["Il drago",["Red Dragon Archfiend","Red Dragon Archfiend/Assault Mode","Scarlight Red Dragon Archfiend"]],
      ["Evoluzioni",["Red Nova Dragon","Red Supernova Dragon","Hot Red Dragon Archfiend King Calamity"]],
      ["Risonanze",["Red Resonator","Crimson Resonator","Soul Resonator"]]]],
    ["utopia","Utopia e le sue possibilità",[
      ["Il numero 39",["Number 39: Utopia","Number C39: Utopia Ray","Number 39: Utopia Roots"]],
      ["Nuove forme",["Number S39: Utopia the Lightning","Number 39: Utopia Beyond","Ultimate Dragonic Utopia Ray"]],
      ["Il futuro",["Number F0: Utopic Future","Number F0: Utopic Draco Future"]]]],
    ["black-luster","Black Luster Soldier: il guerriero rituale",[
      ["Il rituale",["Black Luster Soldier","Black Luster Ritual"]],
      ["Caos",["Black Luster Soldier - Envoy of the Beginning","Black Luster Soldier - Envoy of the Evening Twilight"]],
      ["Reinterpretazioni",["Black Luster Soldier - Super Soldier","Black Luster Soldier - Legendary Swordsman","Black Luster Soldier - Soldier of Chaos"]]]],
    ["chaos","Luce e oscurità: il mondo Chaos",[
      ["Le origini",["Chaos Emperor Dragon - Envoy of the End","Chaos Sorcerer","Black Luster Soldier - Envoy of the Beginning"]],
      ["Le nuove creature",["Chaos Dragon Levianeer","Chaos Valkyria","The Chaos Creator"]],
      ["Nuove meccaniche",["Chaos Angel","Chaos Ruler, the Chaotic Magical Dragon","Chaos Beast"]]]],
    ["harpies","Le Arpie e il loro stormo",[
      ["Le protagoniste",["Harpie Lady","Harpie Lady 1","Harpie Lady 2","Harpie Lady 3","Harpie Lady Sisters"]],
      ["Compagni",["Harpie's Pet Dragon","Harpie's Pet Baby Dragon","Harpie's Pet Phantasmal Dragon"]],
      ["Scene e tecniche",["Elegant Egotist","Harpies' Hunting Ground","Harpie's Feather Duster","Harpie's Feather Storm"]]]],
    ["recovery","Il ritorno dal cimitero",[
      ["Magie",["Monster Reborn","Premature Burial","Soul Charge"]],
      ["Trappole",["Call of the Haunted","Oasis of Dragon Souls","Back to the Front"]],
      ["Mostri",["Junk Synchron","Debris Dragon","Red-Eyes Darkness Metal Dragon"]]]],
    ["virus","Virus e contaminazione",[
      ["Le origini",["Crush Card Virus","Deck Devastation Virus","Eradicator Epidemic Virus"]],
      ["Nuove varianti",["Full Force Virus","Grinning Grave Virus"]],
      ["Supporto alle Trappole",["Lilith, Lady of Lament","Trap Trick","Labrynth Barrage"]]]]
  ];
  for(const [id,name,groups] of focusedRoutes){
    const description="Selezione manuale per confrontare forme, funzioni e riferimenti. Non costituisce una cronologia narrativa verificata.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"focus-"+id,name,description,chapters});
    exhibitions.push({id:"focus-show-"+id,group:id==="recovery"||id==="virus"?"Microcollezioni":"Personaggi",name,description,editorial:true,journey:"focus-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["storms","Tempeste e distruzione",["Heavy Storm","Harpie's Feather Duster","Mystical Space Typhoon","Twin Twisters","Cosmic Cyclone","Lightning Storm"]],
    ["swords-light","Le spade della luce",["Swords of Revealing Light","Swords of Concealing Light","Swords of Burning Light","Swordsman of Revealing Light"]],
    ["cylinders","Cilindri e riflessi",["Magic Cylinder","Magic Cylinders","Dimension Wall","Mirror Force"]],
    ["fissures","Crepe dimensionali",["Dimensional Fissure","Macro Cosmos","Different Dimension Ground","Dimension Shifter"]],
    ["messengers","Pace e protezione",["Messenger of Peace","Level Limit - Area B","Gravity Bind","Threatening Roar","Waboku"]],
    ["coins","Il lancio della moneta",["Time Wizard","Barrel Dragon","Blowback Dragon","Twin-Barrel Dragon","Second Coin Toss"]],
    ["dice","Il destino dei dadi",["Dice Jar","Graceful Dice","Skull Dice","Dice Re-Roll","That Six"]],
    ["exchange","Scambi e controllo",["Exchange","Creature Swap","Change of Heart","Snatch Steal","Mind Control","Enemy Controller"]],
    ["kuriboh-defense","Difese inattese",["Kuriboh","Winged Kuriboh","Battle Fader","Swift Scarecrow","Rainbow Kuriboh"]],
    ["dragon-eggs","Uova e piccoli draghi",["The White Stone of Legend","The White Stone of Ancients","Black Dragon's Chick","Kidmodo Dragon","Baby Dragon"]]
  ])exhibitions.push({id:"focus-micro-"+id,group:"Microcollezioni",name,description:"Confronto editoriale di carte selezionate per funzione o motivo; non implica una relazione narrativa.",match:exactNames(names),editorial:true});
  const collectorRoutes=[
    ["starter","Le carte con cui abbiamo iniziato","Edizioni appartenenti ai prodotti introduttivi.",[
      ["Starter Deck",/starter deck/i],["Structure Deck",/structure deck/i],["Speed Duel",/speed duel/i]]],
    ["promo","Il mondo delle promozionali","Carte associate a prodotti promozionali secondo il nome dell'edizione.",[
      ["Videogiochi",/video game|duelist of the roses|forbidden memories|world championship 20[0-9][0-9] video game/i],
      ["Riviste",/shonen jump|v jump|magazine/i],["Eventi",/sneak peek|participation|prize card/i]]],
    ["collector","L'oggetto da collezione","Carte apparse in prodotti speciali e commemorativi.",[
      ["Tin",/\btins?\b/i],["Anniversari",/anniversary/i],["Collezioni",/legendary collection|premium gold|rarity collection/i]]],
    ["rarity","Le finiture della carta","Confronto fra carte con edizioni di rarità diverse; non certifica la finitura dell'immagine mostrata.",[
      ["Comune e rara",null,"common","rare"],["Super e ultra",null,"super","ultra"],["Segreta",null,"secret"],["Altre finiture",null,"special"]]]
  ];
  for(const [id,name,description,groups] of collectorRoutes){
    const chapters=groups.map(([title,pattern,...rarities])=>[title,"Selezione basata sulle edizioni documentate nel catalogo.",c=>(c.editions||[]).some(e=>pattern?pattern.test(e.set||""):rarities.includes(e.group))]);
    journeys.push({id:"collect-"+id,name,description,chapters});
    exhibitions.push({id:"collect-show-"+id,group:"Collezionismo",name,description,journey:"collect-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  const strategyRoutes=[
    ["lightsworn","Lightsworn e la luce", [["I guerrieri",["Lightsworn"]],["Il drago",["Judgment Dragon","Punishment Dragon"]],["Le nuove forme",["Twilightsworn"]]]],
    ["darkworld","Dark World e i suoi abitanti",[["Il mondo oscuro",["Dark World"]],["Il confronto",["Fabled"]],["Altre creature",["Danger!"]]]],
    ["gravekeepers","I Custodi di Tombe",[["I custodi",["Gravekeeper's"]],["Il luogo",["Necrovalley"]],["Il confronto rituale",["Hieratic"]]]],
    ["blackwing","Blackwing: lo stormo",[["Lo stormo",["Blackwing"]],["Le evoluzioni",["Assault Blackwing"]],["Il confronto",["Raidraptor"]]]],
    ["burningabyss","Burning Abyss: viaggio nell'abisso",[["I demoni",["Burning Abyss"]],["Il viaggio",["Dante, Traveler of the Burning Abyss","Virgil, Rock Star of the Burning Abyss"]],["Le altre figure",["Beatrice, Lady of the Eternal","Dante, Pilgrim of the Burning Abyss"]]]],
    ["shaddoll","Shaddoll: ombre e fili",[["Le marionette",["Shaddoll"]],["Le fusioni",["El Shaddoll Winda","El Shaddoll Construct","El Shaddoll Shekhinaga"]],["Altri fili",["Shaddoll Fusion","El Shaddoll Fusion","Resh Shaddoll Incarnation"]]]],
    ["dragonrulers","I quattro sovrani elementali",[["I sovrani",["Blaster, Dragon Ruler of Infernos","Tidal, Dragon Ruler of Waterfalls","Tempest, Dragon Ruler of Storms","Redox, Dragon Ruler of Boulders"]],["Le forme minori",["Burner, Dragon Ruler of Sparks","Stream, Dragon Ruler of Droplets","Lightning, Dragon Ruler of Drafts","Reactan, Dragon Ruler of Pebbles"]],["Altre forme",["Eclipse, Dragon Ruler of Catastrophes","Disaster, Dragon Ruler of All Apocalypses"]]]],
    ["trickstar","Trickstar: il palcoscenico digitale",[["Le interpreti",["Trickstar"]],["Il palco",["Trickstar Light Stage","Trickstar Festival"]],["Il confronto musicale",["Melodious"]]]]
  ];
  for(const [id,name,groups] of strategyRoutes){
    const chapters=groups.map(([title,names])=>[title,"Selezione: "+names.join(", ")+".",c=>archetypes(names)(c)||exactNames(names)(c)]);
    const description="Confronto fra famiglie e carte selezionate; non rappresenta una lista competitiva o una cronologia canonica.";
    journeys.push({id:"strategy-"+id,name,description,chapters});
    exhibitions.push({id:"strategy-show-"+id,group:"Universi",name,description,editorial:true,journey:"strategy-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,pattern] of [
    ["tins","Le carte delle Tin",/\btins?\b/i],
    ["anniversary","Anniversari del gioco",/anniversary/i],
    ["duelist-packs","Duelist Pack",/duelist pack/i],
    ["legendary","Legendary Collection",/legendary collection/i],
    ["tournament","Tournament Pack e OTS",/tournament pack|\bots\b/i],
    ["gold","Le collezioni Gold",/gold series|premium gold|maximum gold/i]
  ])exhibitions.push({id:"edition-"+id,group:"Collezionismo",name,description:"Carte con almeno un'edizione documentata in questa famiglia di prodotti.",match:c=>(c.editions||[]).some(e=>pattern.test(e.set||""))});
  const placeRoutes=[
    ["cities","Città e metropoli",[
      ["La città degli eroi",["Skyscraper","Skyscraper 2 - Hero City"]],
      ["La città delle macchine",["Geartown","Machina Armored Unit"]],
      ["La città nascosta",["The Hidden City","Subterror Cave Clash"]]]],
    ["temples","Templi e santuari",[
      ["Il cielo",["The Sanctuary in the Sky","The Sanctum of Parshath"]],
      ["Il deserto",["Necrovalley","Temple of the Kings","Hidden Temples of Necrovalley"]],
      ["Altri santuari",["Temple of the Mind's Eye"]]]],
    ["forests","Foreste e radure",[
      ["La foresta classica",["Forest","Sangan","Witch of the Black Forest"]],
      ["Il bosco incantato",["Naturia Forest","Naturia Sacred Tree","Sylvan Charity"]],
      ["Le radure",["Melffy Hide-and-Seek","Melffy Staring Contest"]]]],
    ["underworld","Viaggio nell'oltretomba",[
      ["Il viaggio",["Tour Guide From the Underworld","Tour Bus From the Underworld","Tour Bus To Forbidden Realms"]],
      ["Il mondo dei morti",["Zombie World","Necroworld Banshee","Doomking Balerdroch"]],
      ["I confini",["Dark World Dealings","The Gates of Dark World","Gateway to Chaos"]]]],
    ["labrynth","Il castello di Labrynth",[
      ["Le signore",["Lovely Labrynth of the Silver Castle","Lady Labrynth of the Silver Castle"]],
      ["I servitori",["Arianna the Labrynth Servant","Ariane the Labrynth Servant","Arias the Labrynth Butler"]],
      ["Gli arredi",["Labrynth Chandraglier","Labrynth Stovie Torbie","Labrynth Cooclock"]],
      ["Il castello",["Labrynth Labyrinth","Welcome Labrynth","Big Welcome Labrynth"]]]],
    ["plunder","Pirati e navi fantastiche",[
      ["L'equipaggio",["Whitebeard, the Plunder Patroll Helm","Redbeard, the Plunder Patroll Matey","Blackeyes, the Plunder Patroll Seaguide"]],
      ["Le navi",["Plunder Patrollship Brann","Plunder Patrollship Moerk","Plunder Patrollship Lys","Plunder Patrollship Jord"]],
      ["Il porto",["Plunder Patroll Shipyarrrd","Plunder Patroll Booty"]]]],
    ["artifacts","Reliquie e armi leggendarie",[
      ["Le armi",["Artifact Moralltach","Artifact Beagalltach","Artifact Scythe","Artifact Lancea"]],
      ["Le reliquie",["Artifact Aegis","Artifact Caduceus","Artifact Labrys"]],
      ["Il santuario",["Artifact Sanctum","Artifact Ignition","Artifact Durendal"]]]],
    ["egypt-relics","L'immaginario delle tombe egizie",[
      ["Le tombe",["Necrovalley","Gravekeeper's Spy","Gravekeeper's Commandant"]],
      ["Le reliquie",["Gold Sarcophagus","King's Sarcophagus","Canopic Protector"]],
      ["Le figure",["Spirit of the Pharaoh","Pharaonic Protector","Pharaonic Guardian Sphinx"]]]],
    ["classic-myth","Creature della mitologia classica",[
      ["Il labirinto",["Battle Ox","Mystic Horseman","Rabid Horseman","Labyrinth Wall"]],
      ["La Gorgone",["Gorgon, Empress of the Evil Eyed","Medusa, Watcher of the Evil Eye"]],
      ["Creature alate",["Harpie Lady","Griffon Wing"]]]],
    ["magic-objects","Oggetti magici e strumenti",[
      ["Anelli",["Ring of Destruction","Ring of Defense","Ring of Magnetism"]],
      ["Bacchette",["Wonder Wand","Bound Wand","Magician's Rod"]],
      ["Libri",["Book of Moon","Book of Life","Spellbook of Secrets"]],
      ["Amuleti",["Amulet of Ambition","Amulet Dragon"]]]]
  ];
  for(const [id,name,groups] of placeRoutes){
    const description="Itinerario comparativo attraverso luoghi, oggetti e figure selezionati per affinità tematica. Non certifica un universo narrativo comune.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"place-"+id,name,description,chapters});
    exhibitions.push({id:"place-show-"+id,group:"Luoghi e simboli",name,description,editorial:true,journey:"place-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,pattern] of [
    ["bridges","Ponti e passaggi",/\bbridges?\b|pont[ei]|passaggio/i],
    ["towers","Torri e osservatori",/tower|observatory|torr[ei]|osservatorio/i],
    ["islands","Isole e arcipelaghi",/island|isola|isole/i],
    ["mountains","Montagne e vette",/mountain|summit|montagn|vetta/i],
    ["volcanoes","Vulcani e lava",/volcan|lava|vulcan/i],
    ["ships","Navi e flotte",/\bships?\b|fleet|nave|navi|flotta/i],
    ["doors","Porte e serrature",/\bdoors?\b|\blocks?\b|porta|serratur/i],
    ["rings","Anelli e cerchi",/\brings?\b|\bcircles?\b|anell|cerchi/i],
    ["bells","Campane e rintocchi",/\bbells?\b|campan/i],
    ["statues","Statue e idoli",/statue|idol|statu|idol/i],
    ["thrones","Troni e palazzi",/throne|palace|tron[oi]|palazz/i],
    ["maps","Mappe e tesori",/\bmaps?\b|treasure|mapp|tesor/i]
  ])exhibitions.push({id:"place-motif-"+id,group:"Luoghi e simboli",name,description:"Raccolta nominale: la presenza effettiva del motivo nell'illustrazione richiede verifica.",match:named(pattern),editorial:true});
  const sagaRoutes=[
    ["cyber","Cyber Dragon e le macchine da fusione",[
      ["Prototipi",["Cyber Dragon","Cyber Dragon Core","Cyber Dragon Herz","Cyber Dragon Nachster"]],
      ["Fusioni",["Cyber Twin Dragon","Cyber End Dragon","Chimeratech Overdragon","Chimeratech Fortress Dragon"]],
      ["L'altra via",["Cyberdark Horn","Cyberdark Edge","Cyberdark Keel","Cyberdark Dragon","Cyberdark End Dragon"]]]],
    ["ancientgear","Gli ingranaggi dell'antichità",[
      ["I colossi",["Ancient Gear Golem","Ancient Gear Gadjiltron Dragon","Ancient Gear Reactor Dragon"]],
      ["Fusioni",["Ultimate Ancient Gear Golem","Chaos Ancient Gear Giant","Ancient Gear Megaton Golem"]],
      ["Officine",["Ancient Gear Castle","Geartown","Ancient Gear Fortress","Ancient Gear Workshop"]]]],
    ["ojama-abc","Macchine modulari e combinazioni",[
      ["XYZ",["X-Head Cannon","Y-Dragon Head","Z-Metal Tank","XYZ-Dragon Cannon"]],
      ["VW",["V-Tiger Jet","W-Wing Catapult","VW-Tiger Catapult","VWXYZ-Dragon Catapult Cannon"]],
      ["ABC",["A-Assault Core","B-Buster Drake","C-Crush Wyvern","ABC-Dragon Buster"]]]],
    ["toon","Il libro delle caricature",[
      ["Il libro",["Toon World","Toon Kingdom","Toon Table of Contents","Toon Bookmark"]],
      ["I classici",["Blue-Eyes Toon Dragon","Toon Summoned Skull","Toon Mermaid"]],
      ["Nuove caricature",["Toon Black Luster Soldier","Toon Dark Magician","Toon Cyber Dragon"]]]],
    ["fortune","Il ciclo delle Fortune Lady",[
      ["Luce e oscurità",["Fortune Lady Light","Fortune Lady Dark"]],
      ["Gli elementi",["Fortune Lady Fire","Fortune Lady Water","Fortune Lady Wind","Fortune Lady Earth"]],
      ["Tempo e futuro",["Fortune Lady Every","Fortune Lady Past","Fortune's Future","Fortune Lady Calling"]]]],
    ["lv","Crescita e livelli",[
      ["Insetti",["Ultimate Insect LV1","Ultimate Insect LV3","Ultimate Insect LV5","Ultimate Insect LV7"]],
      ["Spadaccini",["Mystic Swordsman LV2","Mystic Swordsman LV4","Mystic Swordsman LV6"]],
      ["Maghi",["Dark Mimic LV1","Dark Mimic LV3","Allure Queen LV3","Allure Queen LV5","Allure Queen LV7"]],
      ["Strumenti",["Level Up!","Level Down!?","Level Modulation"]]]],
    ["crystal","Le sette gemme",[
      ["Le prime gemme",["Crystal Beast Ruby Carbuncle","Crystal Beast Amethyst Cat","Crystal Beast Emerald Tortoise"]],
      ["Le altre gemme",["Crystal Beast Topaz Tiger","Crystal Beast Amber Mammoth","Crystal Beast Cobalt Eagle","Crystal Beast Sapphire Pegasus"]],
      ["L'arcobaleno",["Rainbow Dragon","Rainbow Dark Dragon","Ultimate Crystal Rainbow Dragon Overdrive"]]]],
    ["earthbound","I geoglifi degli Immortali",[
      ["Figure",["Earthbound Immortal Aslla piscu","Earthbound Immortal Ccapac Apu","Earthbound Immortal Ccarayhua"]],
      ["Altri immortali",["Earthbound Immortal Chacu Challhua","Earthbound Immortal Cusillu","Earthbound Immortal Uru","Earthbound Immortal Wiraqocha Rasca"]],
      ["Reinterpretazioni",["Earthbound Prisoner Ground Keeper","Earthbound Servant Geo Gremlin","Earthbound Servant Geo Grasha"]]]],
    ["meklord","Meklord e la caccia ai Synchro",[
      ["Imperatori",["Meklord Emperor Wisel","Meklord Emperor Skiel","Meklord Emperor Granel"]],
      ["Eserciti",["Meklord Army of Wisel","Meklord Army of Skiel","Meklord Army of Granel"]],
      ["Combinazioni",["Meklord Astro Mekanikle","Meklord Astro Dragon Asterisk","Meklord Astro Dragon Triskelion"]]]],
    ["sacred","Le Bestie Sacre",[
      ["Le tre bestie",["Uria, Lord of Searing Flames","Hamon, Lord of Striking Thunder","Raviel, Lord of Phantasms"]],
      ["Servitori",["Dark Beckoning Beast","Chaos Summoning Beast","Dark Summoning Beast"]],
      ["Unione",["Armityle the Chaos Phantasm","Armityle the Chaos Phantasm - Phantom of Fury","Dimension Fusion Destruction"]]]]
  ];
  for(const [id,name,groups] of sagaRoutes){
    const description="Selezione manuale di forme e carte associate, organizzata per confronto tematico.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"saga-"+id,name,description,chapters});
    exhibitions.push({id:"saga-show-"+id,group:"Personaggi",name,description,editorial:true,journey:"saga-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["exodia-parts","I cinque frammenti di Exodia",["Exodia the Forbidden One","Right Arm of the Forbidden One","Left Arm of the Forbidden One","Right Leg of the Forbidden One","Left Leg of the Forbidden One"]],
    ["destiny-board","Le lettere del destino",["Destiny Board",'Spirit Message "I"','Spirit Message "N"','Spirit Message "A"','Spirit Message "L"']],
    ["gods","Le tre divinità egizie",["Slifer the Sky Dragon","Obelisk the Tormentor","The Winged Dragon of Ra"]],
    ["wicked","Le tre divinità malvagie",["The Wicked Avatar","The Wicked Dreadroot","The Wicked Eraser"]],
    ["legendary-dragons","I draghi leggendari",["The Eye of Timaeus","The Fang of Critias","The Claw of Hermos","Legendary Knight Timaeus","Legendary Knight Critias","Legendary Knight Hermos"]],
    ["magnet","I guerrieri magnetici",["Alpha The Magnet Warrior","Beta The Magnet Warrior","Gamma The Magnet Warrior","Valkyrion the Magna Warrior","Berserkion the Electromagna Warrior"]],
    ["gate-guardian","I guardiani della porta",["Sanga of the Thunder","Kazejin","Suijin","Gate Guardian","Gate Guardians Combined"]],
    ["parshath","I cavalieri del cielo",["Airknight Parshath","Neo-Parshath, the Sky Paladin","Avenging Knight Parshath","Sacred Arch-Airknight Parshath"]]
  ])exhibitions.push({id:"saga-micro-"+id,group:"Microcollezioni",name,description:"Selezione manuale di carte da osservare insieme.",match:exactNames(names),editorial:true});
  const expansionRoutes=[
    ["origins","Le prime espansioni del TCG",["Legend of Blue Eyes White Dragon","Metal Raiders","Spell Ruler","Pharaoh's Servant"]],
    ["classic","L'età delle strategie classiche",["Labyrinth of Nightmare","Legacy of Darkness","Pharaonic Guardian","Magician's Force","Dark Crisis","Invasion of Chaos"]],
    ["gx","L'epoca GX",["Soul of the Duelist","Rise of Destiny","Flaming Eternity","The Lost Millennium","Cybernetic Revolution","Elemental Energy"]],
    ["synchro","La rivoluzione Synchro",["The Duelist Genesis","Crossroads of Chaos","Crimson Crisis","Raging Battle","Ancient Prophecy","Stardust Overdrive"]],
    ["xyz","La rivoluzione Xyz",["Generation Force","Photon Shockwave","Order of Chaos","Galactic Overlord","Return of the Duelist","Abyss Rising"]],
    ["pendulum","La rivoluzione Pendulum",["Duelist Alliance","The New Challengers","Secrets of Eternity","Crossed Souls","Clash of Rebellions","Dimension of Chaos"]],
    ["link","La rivoluzione Link",["Code of the Duelist","Circuit Break","Extreme Force","Flames of Destruction","Cybernetic Horizon","Soul Fusion"]],
    ["modern","Una nuova generazione",["Rise of the Duelist","Phantom Rage","Blazing Vortex","Lightning Overdrive","Dawn of Majesty","Burst of Destiny"]]
  ];
  for(const [id,name,sets] of expansionRoutes){
    const description="Esplorazione delle espansioni TCG attraverso le edizioni registrate nel catalogo; include anche eventuali ristampe.";
    const chapters=sets.map(set=>[set,"Carte presenti nell'espansione secondo i metadati disponibili.",c=>(c.editions||[]).some(e=>String(e.set||"").toLowerCase()===set.toLowerCase())]);
    journeys.push({id:"expansion-"+id,name,description,chapters});
    exhibitions.push({id:"expansion-show-"+id,group:"Storia",name,description,journey:"expansion-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["skull","Le incarnazioni di Summoned Skull",["Summoned Skull","Archfiend's Awakening","Archfiend's Manifestation","Archfiend's Call","Archfiend's Ascent"]],
    ["gaia","Gaia e il cavaliere del drago",["Gaia The Fierce Knight","Curse of Dragon","Gaia the Dragon Champion","Gaia the Magical Knight","Gaia the Magical Knight of Dragons"]],
    ["celtic","Il guerriero celtico",["Celtic Guardian","Obnoxious Celtic Guard","Celtic Guard of Noble Arms"]],
    ["retrains","Classici reinterpretati",["Dark Magician of Chaos","Magician of Black Chaos MAX","Celtic Guard of Noble Arms","Lord of D.","The King of D."]],
    ["sphinx","Le sfingi",["Andro Sphinx","Sphinx Teleia","Theinen the Great Sphinx","Guardian Sphinx","Hieracosphinx","Criosphinx"]],
    ["monarch","I monarchi elementali",["Mobius the Frost Monarch","Thestalos the Firestorm Monarch","Zaborg the Thunder Monarch","Granmarg the Rock Monarch","Raiza the Storm Monarch","Caius the Shadow Monarch"]],
    ["gadgets-ancient","I gadget dell'antichità",["Ancient Gear Gadget","Ancient Gear Gadjiltron Dragon","Ancient Gear Gadjiltron Chimera","Ancient Gear Golem"]],
    ["ritual-classics","I rituali delle origini",["Hungry Burger","Crab Turtle","Performance of Sword","Skull Guardian","Dokurorider","Javelin Beetle"]],
    ["fusion-classics","Fusioni dimenticate",["Flame Swordsman","Karbonala Warrior","Darkfire Dragon","Fusionist","Charubin the Fire Knight","Rare Fish"]],
    ["normal-classics","Mostri normali delle origini",["Mystical Elf","Giant Soldier of Stone","Battle Ox","La Jinn the Mystical Genie of the Lamp","Axe Raider","Crawling Dragon"]]
  ])exhibitions.push({id:"retro-"+id,group:"Microcollezioni",name,description:"Selezione manuale per il confronto fra carte classiche e forme associate.",match:exactNames(names),editorial:true});
  const oddRoutes=[
    ["union","Mostri che diventano equipaggiamenti",[["Union",["Dark Blade","Pitch-Dark Dragon","Y-Dragon Head","Z-Metal Tank"]],["Supporto",["Formation Union","Roll Out!","Combination Attack","Union Hangar"]]]],
    ["gemini","La seconda evocazione",[["Gemelli",["Phoenix Gearfried","Elemental HERO Neos Alius","Dark Valkyria","Blazewing Butterfly"]],["Supporto",["Supervise","Gemini Spark","Gemini Ablation","Unleash Your Power!"]]]],
    ["spirit","Il ritorno alla mano",[["Spiriti classici",["Yata-Garasu","Asura Priest","Tsukuyomi","Hino-Kagu-Tsuchi"]],["Nuove forme",["Shinobaron Peacock","Shinobaroness Peacock","Aratama","Nikitama"]]]],
    ["trapmonsters","Trappole che prendono vita",[["Le origini",["Embodiment of Apophis","Metal Reflect Slime","Stronghold the Moving Fortress"]],["Nuove forme",["The Phantom Knights of Shade Brigandine","Paleozoic Canadia","Paleozoic Dinomischus"]]]],
    ["contact","Fusioni senza Polimerizzazione",[["Neos",["Elemental HERO Aqua Neos","Elemental HERO Grand Neos","Elemental HERO Air Neos"]],["Gladiatori",["Gladiator Beast Gyzarus","Gladiator Beast Heraklinos","Gladiator Beast Domitianus"]]]],
    ["special","Evocazioni particolari",[["Condizioni speciali",["Theinen the Great Sphinx","Valkyrion the Magna Warrior","Gate Guardian"]],["Mostri e Magie",["Dark Sage","Time Wizard","Dark Magician","Dark Magic Curtain"]]]],
    ["equip","Armi e guerrieri",[["Gearfried",["Gearfried the Iron Knight","Gearfried the Swordmaster","Release Restraint"]],["Ben Kei",["Armed Samurai - Ben Kei","United We Stand","Mage Power"]]]],
    ["mimic","Imitazioni e copie",[["Nomi",["Phantom of Chaos","Elemental HERO Prisma","King of the Swamp"]],["Effetti",["Copycat","The Tyrant Neptune","Supreme King Dragon Starving Venom"]]]]
  ];
  for(const [id,name,groups] of oddRoutes){
    const description="Selezione comparativa di carte e supporti; consultare il testo individuale per le condizioni esatte.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"odd-"+id,name,description,chapters});
    exhibitions.push({id:"odd-show-"+id,group:"Meccaniche",name,description,editorial:true,journey:"odd-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,match] of [
    ["union","Atlante Union",c=>c.category?.includes("union")],
    ["gemini","Atlante dei Gemelli",c=>c.category?.some(x=>x==="dual"||x==="gemini")],
    ["tuner","Accordatori",c=>c.category?.includes("tuner")],
    ["unknown-atk","La forza indeterminata",c=>c.kind==="monster"&&c.atk===null&&c.stats?.some(s=>s==="ATK ?")],
    ["defenders","Difensori da 3000 DEF",c=>c.kind==="monster"&&c.def>=3000],
    ["level12","Il dodicesimo livello",c=>c.kind==="monster"&&c.levelValue===12&&!c.category?.some(x=>x==="xyz"||x==="link")],
    ["rank1","Il primo rango",c=>c.category?.includes("xyz")&&c.levelValue===1],
    ["rank12","Il dodicesimo rango",c=>c.category?.includes("xyz")&&c.levelValue===12]
  ])exhibitions.push({id:"odd-stat-"+id,group:"Meccaniche",name,description:"Raccolta basata sui tipi e sulle statistiche documentate nel catalogo.",match});
  const curiosityRoutes=[
    ["upside","Il duello sottosopra","Carte che alterano l'organizzazione del mazzo o delle risorse.",[
      ["Il mazzo rovesciato",["Convulsion of Nature","Archfiend's Oath","Mind Crush"]],
      ["Scambio con il cimitero",["Exchange of the Spirit","Keldo the Sacred Protector","Mudora the Sword Oracle","Gravekeeper's Trap"]],
      ["Scambi di mano",["Exchange","Gift Exchange"]]]],
    ["games","Giochi dentro il gioco","Effetti che richiamano altri giochi o prove di fortuna.",[
      ["Sasso, carta, forbici",["Transmission Gear"]],
      ["Dadi",["Dice Jar","Dice Re-Roll","That Six"]],
      ["Monete",["Time Wizard","Second Coin Toss","Barrel Dragon"]]]],
    ["food","Il banchetto dei duellanti","Un confronto fra carte gastronomiche.",[
      ["Il menu",["Hungry Burger","Hamburger Recipe","Nouvelles Restaurant 'At Table'"]],
      ["Dolci",["Madolche Puddingcess","Madolche Magileine","Madolche Queen Tiaramisu"]],
      ["Sushi",["Gunkan Suship Shari","Gunkan Suship Ikura","Gunkan Suship Uni"]]]],
    ["tiny","Piccoli mostri, grandi contrasti","Figure minute e loro reinterpretazioni.",[
      ["Scheletri",["Skull Servant","King of the Skull Servants","Wightprince","Wightprincess"]],
      ["Insetti",["Petit Moth","Cocoon of Evolution","Great Moth","Perfectly Ultimate Great Moth"]],
      ["Piccoli guerrieri",["Jerry Beans Man","Mokey Mokey","Mokey Mokey King"]]]],
    ["gifts","Doni per l'avversario","Carte che offrono risorse o trasferiscono mostri.",[
      ["Mostri donati",["Lava Golem","Volcanic Queen","Santa Claws"]],
      ["Scambi",["Creature Swap","Gift Exchange","Exchange"]],
      ["Risorse",["Upstart Goblin","Dark Bribe","The Gift of Greed"]]]],
    ["zones","La geometria del duello","Carte che interagiscono con posizioni e colonne.",[
      ["Colonne",["Infinite Impermanence","Mekk-Knight Purple Nightfall","Mekk-Knight Blue Sky"]],
      ["Spostamenti",["Senet Switch","Rampaging Rhynos","Storm Shooter"]],
      ["Zone",["Ground Collapse","Ojama King","Ojama Knight"]]]]
  ];
  for(const [id,name,description,groups] of curiosityRoutes){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"curiosity-"+id,name,description,chapters});
    exhibitions.push({id:"curiosity-show-"+id,group:"Curiosità",name,description,editorial:true,journey:"curiosity-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["goblins","La commedia dei goblin",["Upstart Goblin","Goblin of Greed","Goblin Thief","Goblin Attack Force","Goblin Elite Attack Force"]],
    ["ojama","Il trio Ojama",["Ojama Green","Ojama Yellow","Ojama Black","Ojama King","Ojama Knight","Ojama Country"]],
    ["shapes","Forme geometriche",["Shapesnatch","Mystical Shine Ball","Sphere Kuriboh","The Winged Dragon of Ra - Sphere Mode"]],
    ["mushrooms","Funghi e creature bizzarre",["Mushroom Man","Mushroom Man #2","Man-Eater Bug","Man-Eater Bug"]],
    ["sleep","Dormire durante il duello",["Sleeping Giant Thud","Interrupted Kaiju Slumber","Dreaming Nemleria"]],
    ["questions","Domande e risposte",["Question","Reversal Quiz","Mind Haxorz"]],
    ["peace","Tregue e armistizi",["Ceasefire","Threatening Roar","One Day of Peace","Waboku"]],
    ["self","Autodistruzione",["Self-Destruct Button","Ring of Destruction","Destruction of Destiny","Final Destiny"]]
  ])exhibitions.push({id:"curiosity-micro-"+id,group:"Curiosità",name,description:"Selezione editoriale per affinità di nome, funzione o tema.",match:exactNames(names),editorial:true});
  const artRoutes=[
    ["localization","Illustrazioni attraverso le frontiere",[
      ["Monster Reborn","Due disegni regionali, successivamente distribuiti anche negli altri mercati. Fonte: https://yugipedia.com/wiki/Artwork",["Monster Reborn"]],
      ["Le Arpie","Modifiche ai costumi nelle edizioni internazionali. Fonti: https://yugipedia.com/wiki/Card_Artworks:Harpie_Lady e https://yugipedia.com/wiki/Card_Artworks:Harpie_Girl",["Harpie Lady","Harpie Girl"]],
      ["Dark Magician Girl","Variazioni dei simboli e del costume. Fonte: https://yugipedia.com/wiki/Card_Artworks:Dark_Magician_Girl",["Dark Magician Girl"]]]],
    ["media","Dal manga alla carta",[
      ["Dark Magician","Una versione del disegno del manga è stata pubblicata nel TCG in Battle of Chaos. Fonte: https://yugipedia.com/wiki/Card_Artworks:Dark_Magician",["Dark Magician"]],
      ["Dark Magician Girl","Confronto fra interpretazioni della figura nei diversi media. Fonte: https://yugipedia.com/wiki/Card_Artworks:Dark_Magician_Girl",["Dark Magician Girl"]],
      ["Dark Paladin","La prima edizione TCG ha avuto una variante di stampa errata. Fonte: https://yugipedia.com/wiki/Artwork",["Dark Paladin"]]]],
    ["opposites","Opposizioni simboliche",[
      ["Luce e tenebra","Confronto tematico.",["Light and Darkness Dragon","Darkness Metal, the Dragon of Dark Steel","Light End Dragon","Dark End Dragon"]],
      ["Fuoco e ghiaccio","Confronto tematico.",["Fire King High Avatar Garunix","Ice Barrier","Blaster, Dragon Ruler of Infernos","Tidal, Dragon Ruler of Waterfalls"]],
      ["Vita e morte","Confronto tematico.",["Monster Reborn","Monster Reincarnation","Soul Release","Call of the Haunted"]]]],
    ["zera","Le vie del guerriero Zera",[
      ["Il guerriero","Forme e carte associate.",["Warrior of Zera","Zera the Mant"]],
      ["Luce","Confronto delle forme.",["Archlord Zerato","Angel of Zera","The Sanctuary in the Sky"]],
      ["Oscurità","Confronto delle forme.",["Mazera DeVille","Pandemonium"]]]],
    ["kozaky","Il laboratorio di Kozaky",[
      ["Lo scienziato","Carte selezionate.",["Kozaky","Giant Kozaky"]],
      ["Esperimenti","Carte selezionate.",["Kozaky's Self-Destruct Button","Kozaky's Research"]],
      ["Altri laboratori","Confronto tematico, non legame narrativo.",["Magical Scientist","Cyber-Stein","Brain Research Lab"]]]],
    ["revolution","Rivolta e resistenza",[
      ["Il popolo","Carte richieste dalla combinazione Huge Revolution.",["People Running About","Oppressed People","United Resistance"]],
      ["La rivolta","Carte selezionate.",["Huge Revolution","The Huge Revolution is Over"]],
      ["Altre rivolte","Confronto tematico.",["Reinforcement of the Army","The Warrior Returning Alive"]]]]
  ];
  for(const [id,name,groups] of artRoutes){
    const description=id==="localization"||id==="media"?"Percorso con riferimenti documentari comunitari; le immagini regionali non sono necessariamente disponibili nel catalogo.":"Confronto editoriale, non cronologia narrativa certificata.";
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"art-study-"+id,name,description,chapters});
    exhibitions.push({id:"art-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"art-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["lostart","Lost Art: casi documentati",["Monster Reborn","Harpie Lady","Harpie Girl","Dark Magician Girl"]],
    ["mirror","Specchi e duplicazioni",["Mirror Force","Mirror Wall","Mirror of Oaths","Mirror of the Ice Barrier"]],
    ["scientists","Scienziati e invenzioni",["Kozaky","Magical Scientist","Cyber-Stein","Brain Research Lab"]],
    ["gradius","Astronavi Gradius",["Gradius","Gradius' Option","Victory Viper XX03","Lord British Space Fighter","Jade Knight"]],
    ["berserk","Macchine B.E.S.",["B.E.S. Big Core","B.E.S. Big Core MK-2","B.E.S. Big Core MK-3","B.E.S. Tetran","B.E.S. Crystal Core"]],
    ["flame","Il guerriero delle fiamme",["Flame Swordsman","Blue Flame Swordsman","Fighting Flame Swordsman","Ultimate Flame Swordsman"]]
  ])exhibitions.push({id:"art-study-micro-"+id,group:"Arte e cultura",name:id==="lostart"?"Illustrazioni regionali: casi documentati":name,description:id==="lostart"?"Casi di variazione regionale descritti nel percorso Illustrazioni attraverso le frontiere; non tutte le carte sono necessariamente promozionali Lost Art.":"Selezione comparativa di carte.",match:exactNames(names),editorial:true});
  const loreStudies=[
    ["relics","Le sette reliquie del mondo","Le reliquie e le fazioni associate secondo Master Guide 6. Fonte: https://yugipedia.com/wiki/World_Legacy",[
      ["Calice e foresta",["World Legacy - \"World Chalice\"","World Legacy Discovery","Chosen by the World Chalice"]],
      ["Armatura e ombre",["World Legacy - \"World Armor\"","World Legacy in Shadow"]],
      ["Scudo e rovine",["World Legacy - \"World Shield\"","World Legacy Scars"]],
      ["Bacchetta e torre",["World Legacy - \"World Wand\"","Orcustrated Babel"]],
      ["Arca e corona",["World Legacy - \"World Ark\"","World Legacy - \"World Crown\""]],
      ["Lancia e chiave",["World Legacy - \"World Lance\"","World Legacy - \"World Key\"","Lib the World Key Blademaster"]]]],
    ["witches","Le streghe della Foresta Bianca","Il passato di Diabellstar e Diabellze, ricostruito in Valuable Book EX5. Fonte: https://yugipedia.com/wiki/White_Forest",[
      ["Le giovani streghe",["Astellar of the White Forest","Elzette of the White Forest"]],
      ["Le compagne",["Silvy of the White Forest","Rucia of the White Forest","Diabell, Queen of the White Forest"]],
      ["Le identità adulte",["Diabellstar the Black Witch","Diabellze the Original Sinkeeper","Diabellze the White Witch"]]]],
    ["curses","Le Spoglie del Peccato","Reliquie maledette e figure associate. Fonte: https://yugipedia.com/wiki/Sinful_Spoils",[
      ["Silvera e Rciela",["Sinful Spoils of Betrayal - Silvera","Sinful Spoils of Doom - Rciela","Silvy of the White Forest","Rucia of the White Forest"]],
      ["Snake-Eye e Morrian",["Sinful Spoils of Subversion - Snake-Eye","Sinful Spoils of Slumber - Morrian"]],
      ["Azamina",["Queen Azamina","Azamina Ilia Silvia","Azamina Mu Rcielago","Azamina Moa Regina"]],
      ["La vendetta",["Diabellstar Vengeance","Snake-Eyes Vengeance Dragon"]]]],
    ["broken","I mondi frammentati di Visas","Le famiglie narrative associate a Visas secondo Valuable Book EX3 e EX4. Fonte: https://yugipedia.com/wiki/Visas",[
      ["Scareclaw",["Visas Starfrost","Scareclaw Reichheart","Primitive Planet Reichphobia"]],
      ["Tearlaments",["Tearlaments Reinoheart","Primeval Planet Perlereino","Tearlaments Kitkallos"]],
      ["Kashtira",["Kashtira Riseheart","Pressured Planet Wraitsoth","Kashtira Arise-Heart"]],
      ["Mannadium",["Mannadium Riumheart","Peaceful Planet Calarium","Mannadium Prime-Heart"]],
      ["Veda",["Veda Kalanta","Veda Kalarcanum","Visas Samsara"]]]]
  ];
  for(const [id,name,description,groups] of loreStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"lore-study-"+id,name,description,chapters});
    exhibitions.push({id:"lore-study-show-"+id,group:"Universi",name,description,editorial:true,journey:"lore-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["orcust","La musica delle macchine",["Orcust","Orcust Knightmare","Orcustrated Babel"]],
    ["mekk","I cavalieri cromatici",["Mekk-Knight"]],
    ["crusadia","I cavalieri Crusadia",["Crusadia"]],
    ["azamina","Le figure di Azamina",["Azamina"]],
    ["veda","Il mistero di Veda",["Veda"]],
    ["mannadium","Il mondo Mannadium",["Mannadium"]]
  ])exhibitions.push({id:"lore-study-family-"+id,group:"Universi",name,description:"Raccolta per famiglia di carte, complementare agli itinerari narrativi.",match:c=>archetypes(names)(c)||exactNames(names)(c),editorial:true});
  const dtStudies=[
    ["gusto","Gusto: il popolo del vento","Gusto",[
      ["La tribù",["Kamui, Hope of Gusto","Reeze, Whirlwind of Gusto","Winda, Priestess of Gusto"]],
      ["L'unione con gli animali",["Daigusto Eguls","Daigusto Gulldos","Daigusto Falcos"]],
      ["L'alleanza Vylon",["Reeze, Whirlwind of Gusto","Vylon Sphere","Daigusto Sphreez"]],
      ["L'eredità",["Pilica, Descendant of Gusto","Ritual Beast Tamer Elder","Ritual Beast Tamer Lara"]]]],
    ["gishki","Gishki: il potere dello specchio","Gishki",[
      ["Noellia e i suoi discepoli",["Gishki Noellia","Gishki Ariel","Gishki Avance","Gishki Emilia"]],
      ["Rituali",["Gishki Aquamirror","Evigishki Mind Augus","Evigishki Tetrogre"]],
      ["Una nuova tribù",["Nekroz of Brionac","Nekroz of Trishula","Nekroz of Sophia"]]]],
    ["gem","Gem-Knight: i guerrieri minerali","Gem-Knight",[
      ["I guerrieri",["Gem-Knight Crystal","Gem-Knight Garnet","Gem-Knight Sapphire"]],
      ["L'alleanza",["Vylon Prism","Gem-Knight Prismaura","Gem-Knight Pearl"]],
      ["Trasformazioni",["Gem-Knight Zirconia","Fragment Fusion","Gem-Knight Master Diamond"]]]],
    ["vylon","Vylon: macchine celesti","Vylon",[
      ["Le armi autonome",["Vylon Vanguard","Vylon Epsilon","Vylon Omega"]],
      ["Il potenziamento delle tribù",["Vylon Sphere","Vylon Prism","Vylon Tetra","Vylon Element"]],
      ["La corruzione",["Vylon Pentachloro","Vylon Tesseract","Vylon Stigma","Vylon Disigma"]]]],
    ["infection","Evilswarm: anatomia della corruzione","Duel_Terminal_Master_Guide_card_storylines",[
      ["Il risveglio",["Steelswarm Hercules","Infestation Infection","Infestation Pandemic"]],
      ["Le creature corrotte",["Mist Valley Apex Avian","Evilswarm Thunderbird","Ally of Justice Catastor","Evilswarm Golem","Locomotion R-Genex","Evilswarm Coppelia"]],
      ["I draghi",["Brionac, Dragon of the Ice Barrier","Gungnir, Dragon of the Ice Barrier","Trishula, Dragon of the Ice Barrier","Evilswarm Bahamut","Evilswarm Ophion","Evilswarm Ouroboros"]]]],
    ["stars","Constellar: i cavalieri delle stelle","Duel_Terminal_Master_Guide_card_storylines",[
      ["I cavalieri",["Constellar Kaus","Constellar Virgo","Constellar Leonis"]],
      ["I comandanti",["Constellar Omega","Constellar Pleiades"]],
      ["La battaglia finale",["Constellar Ptolemy M7","Sophia, Goddess of Rebirth"]]]]
  ];
  for(const [id,name,source,groups] of dtStudies){
    const description="Itinerario basato sulle ricostruzioni del Duel Terminal Master Guide. Fonte comunitaria: https://yugipedia.com/wiki/"+source;
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"dt-study-"+id,name,description,chapters});
    exhibitions.push({id:"dt-study-show-"+id,group:"Universi",name,description,editorial:true,journey:"dt-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const family of ["Worm","Fabled","Genex","Naturia","Jurrac","Dragunity","Laval","Steelswarm","Yang Zing","Infernoid","Zefra","Ritual Beast"])exhibitions.push({id:"dt-family-"+family.toLowerCase().replace(/ /g,"-"),group:"Universi",name:"Duel Terminal: "+family,description:"Raccolta della fazione nel mondo Duel Terminal. Fonte: https://yugipedia.com/wiki/Duel_Terminal",match:archetypes([family]),editorial:true});
  const albazStudies=[
    ["ecclesia","Ecclesia: dalla fede alla libertà","Ecclesia",[
      ["Dogmatika",["Dogmatika Ecclesia, the Virtuous","The Virtuous Vestals"]],
      ["Il viaggio",["Branded Bond","Albion the Shrouded Dragon","Incredible Ecclesia, the Virtuous"]],
      ["La crisi",["Branded in Central Dogmatika","Blazing Cartesia, the Virtuous"]],
      ["La rinascita",["Guiding Quem, the Virtuous","Branded in White"]]]],
    ["fleurdelis","Fleurdelis: il giuramento della cavaliera","The_Valuable_Book_EX_3_card_storylines",[
      ["La cavaliera",["Dogmatika Fleurdelis, the Knighted","Dogmatika Punishment"]],
      ["La spada",["The Iris Swordsoul","Branded Retribution"]],
      ["L'ultimo giuramento",["Despian Luluwalilith","Swordsoul Punishment"]]]],
    ["springans","Kitt e i cercatori del deserto","Albaz",[
      ["L'inventrice",["Tri-Brigade Kitt","Springans Kitt"]],
      ["Il deserto",["Great Sand Sea - Gold Golgonda","Springans Rockey","Springans Captain Sargas"]],
      ["Le macchine",["Springans Ship - Exblowrer","Springans Merrymaker","Gigantic \"Champion\" Sargas"]]]],
    ["despia","Despia: il teatro della caduta","The_Valuable_Book_EX_2_card_storylines",[
      ["La trasformazione",["Dogmatika Maximus","Dramaturge of Despia","Despia, Theater of the Branded"]],
      ["Gli attori",["Aluber the Jester of Despia","Despian Tragedy","Despian Comedy"]],
      ["Le forme",["Despian Quaeritis","Despian Proskenion","Masquerade the Blazing Dragon"]]]],
    ["summit","Il santuario delle spade","The_Valuable_Book_EX_2_card_storylines",[
      ["La montagna",["Swordsoul Sacred Summit","Swordsoul of Mo Ye","Swordsoul of Taia"]],
      ["I maestri",["Swordsoul Grandmaster - Chixiao","Swordsoul Supreme Sovereign - Chengying"]],
      ["Il conflitto",["Swordsoul Strategist Longyuan","Swordsoul Sinister Sovereign - Qixing Longyuan","Mirrorjade the Iceblade Dragon"]]]],
    ["icejade","Icejade: il regno cristallino","The_Valuable_Book_EX_3_card_storylines",[
      ["Il regno",["Icejade Cenote Enion Cradle","Icejade Kosmochlor","Icejade Aegirine"]],
      ["Le creature",["Icejade Creation Kingfisher","Icejade Creation Aegirocassis"]],
      ["La lotta",["Icejade Gymir Aegirine","Icejade Curse","Icejade Erosion"]]]],
    ["dragons","Albaz e le forme draconiche","Albaz",[
      ["Le prime forme",["Fallen of Albaz","Titaniklad the Ash Dragon","Brigrand the Glory Dragon"]],
      ["Il viaggio",["Sprind the Irondash Dragon","Albion the Branded Dragon","Albion the Shrouded Dragon"]],
      ["Le trasformazioni",["Mirrorjade the Iceblade Dragon","Alba-Lenatus the Abyss Dragon","Albion the Sanctifire Dragon"]]]],
    ["finale","La battaglia conclusiva","The_Valuable_Book_EX_3_card_storylines",[
      ["L'antagonista",["Aluber the Jester of Despia","The Bystial Lubellion","Bystial Dis Pater"]],
      ["L'alleanza",["Gigantic \"Champion\" Sargas","Tri-Brigade Roar","Swordsoul Punishment"]],
      ["La conclusione",["Albion the Sanctifire Dragon","Branded Etude","Branded Regained"]]]]
  ];
  for(const [id,name,source,groups] of albazStudies){
    const description="Selezione tematica ispirata alla ricostruzione narrativa: https://yugipedia.com/wiki/"+source+". Le carte di contesto non implicano necessariamente una successione cronologica.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"albaz-study-"+id,name,description,chapters});
    exhibitions.push({id:"albaz-study-show-"+id,group:"Universi",name,description,editorial:true,journey:"albaz-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const family of ["Tri-Brigade","Springans","Swordsoul","Icejade","Bystial","Despia","Dogmatika","Branded"])exhibitions.push({id:"albaz-family-"+family.toLowerCase(),group:"Universi",name:"Il mondo di Albaz: "+family,description:"Raccolta per famiglia di carte, complementare ai percorsi narrativi.",match:archetypes([family]),editorial:true});
  const worldStudies=[
    ["magic","Le istituzioni della magia","Confronto tematico fra scuole e sistemi magici.",[
      ["La cittadella",["Endymion, the Master Magician","Magical Citadel of Endymion","Endymion, the Mighty Master of Magic"]],
      ["La biblioteca",["Spellbook Magician of Prophecy","High Priestess of Prophecy","The Grand Spellbook Tower"]],
      ["Gli apprendisti",["Servant of Endymion","Magister of Endymion","Reflection of Endymion"]]]],
    ["dracoslayer","Luster Pendulum e la maledizione","Il viaggio del protagonista e le sue forme. Fonte: https://yugipedia.com/wiki/Dracoslayer",[
      ["Il conflitto",["Luster Pendulum, the Dracoslayer","Vector Pendulum, the Dracoverlord","Draco Face-Off"]],
      ["Le alleanze",["Ignister Prominence, the Blasting Dracoslayer","Majester Paladin, the Ascending Dracoslayer","Dinoster Power, the Mighty Dracoslayer"]],
      ["La trasformazione",["Master Pendulum, the Dracoslayer","Lector Pendulum, the Dracoverlord","Master Peace, the True Dracoslayer"]]]],
    ["true","I sovrani del drago","Forme e famiglie associate. Fonte: https://yugipedia.com/wiki/Dracoslayer",[
      ["I sovrani elementali",["True King Agnimazud, the Vanisher","True King Bahrastos, the Fathomer","True King Lithosagym, the Disaster"]],
      ["Il regno",["Dragonic Diagram","True Draco Heritage","Disciples of the True Dracophoenix"]],
      ["I cavalieri",["Ignis Heat, the True Dracowarrior","Majesty Maiden, the True Dracocaster","Dinomight Knight, the True Dracofighter"]],
      ["Il confronto finale",["True King of All Calamities","Master Peace, the True Dracoslaying King"]]]],
    ["raye","Raye e Roze: due destini","Percorso ispirato al Master Guide 6 e al Valuable Book EX 6. Fonte: https://yugipedia.com/wiki/Sky_Striker",[
      ["Raye e le armature",["Sky Striker Ace - Raye","Sky Striker Ace - Kagari","Sky Striker Ace - Shizuku","Sky Striker Ace - Hayate","Sky Striker Ace - Kaina"]],
      ["La rivale",["Sky Striker Ace - Roze","Sky Striker Ace - Zeke"]],
      ["Tecnologia",["Sky Striker Mobilize - Engage!","Sky Striker Mecha - Widow Anchor","Sky Striker Mecha - Hornet Drones"]],
      ["Una nuova alleanza",["Sky Striker Ace - H.A.M.P.","Sky Striker Ace - Azalea","Sky Striker Ace - Camellia"]]]],
    ["twins","Identità digitali e doppie vite","Confronto fra le identità e le carte di supporto.",[
      ["Le protagoniste",["Live☆Twin Ki-sikil","Live☆Twin Lil-la"]],
      ["Le identità alternative",["Evil★Twin Ki-sikil","Evil★Twin Lil-la","Evil★Twin Ki-sikil & Lil-la"]],
      ["Il mondo digitale",["Live☆Twin Home","Live☆Twin Sunny's Snitch","Evil★Twin's Trouble Sunny"]]]],
    ["punk","Neon, musica e velocità","Confronto estetico fra famiglie distinte, non una saga comune.",[
      ["Il palcoscenico",["Noh-P.U.N.K. Ze Amin","Gagaku-P.U.N.K. Wa Gon","Ukiyoe-P.U.N.K. Sharakusai"]],
      ["Lo spettacolo",["Ukiyoe-P.U.N.K. Amazing Dragon","P.U.N.K. JAM Dragon Drive","P.U.N.K. JAM Extreme Session"]],
      ["Le corse",["Gold Pride - Captain Carrie","Gold Pride - Leon","Gold Pride - Roller Baller"]]]]
  ];
  for(const [id,name,description,groups] of worldStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"world-study-"+id,name,description,chapters});
    exhibitions.push({id:"world-study-show-"+id,group:"Universi",name,description,editorial:true,journey:"world-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const family of ["Dracoslayer","Dracoverlord","True Draco","True King","Igknight","Majespecter","Dinomist","Amorphage","Metalfoes","Crystron","Zoodiac","Live☆Twin","Evil★Twin","P.U.N.K.","Gold Pride"])exhibitions.push({id:"world-study-family-"+family.toLowerCase().replace(/[^a-z0-9]+/g,"-"),group:"Universi",name:"Atlante: "+family,description:"Raccolta per famiglia di carte, complementare ai percorsi.",match:archetypes([family]),editorial:true});
  const culturalStudies=[
    ["fairy","Principesse e fiabe riscritte","Riferimenti letterari delle Fairy Tail: https://yugipedia.com/wiki/Fairy_Tail",[
      ["Fiabe europee",["Fairy Tail - Snow","Fairy Tail - Rella","Fairy Tail - Sleeper"]],
      ["La principessa della luna",["Fairy Tail - Luna"]],
      ["Altre fiabe: confronto",["Golden Castle of Stromberg","Glife the Phantom Bird","Hexe Trude","Iron Hans","Iron Knight"]]]],
    ["cosmic","Lovecraft e le entità cosmiche","Riferimenti al ciclo di Cthulhu: https://yugipedia.com/wiki/Entity",[
      ["Elder Gods",["Elder Entity Norden","Elder Entity N'tss"]],
      ["Great Old Ones",["Old Entity Cthugua","Old Entity Hastorr"]],
      ["Outer Gods",["Outer Entity Azathot","Outer Entity Nyarla"]],
      ["Testi e oggetti proibiti",["Dreamland","Forbidden Apocrypha","Forbidden Trapezohedron"]]]],
    ["virtual","Identità e architetture digitali","Confronto fra famiglie distinte.",[
      ["Virtual World",["Virtual World Mai-Hime - Lulu","Virtual World Kirin - Lili","Virtual World Kyubi - Shenshen"]],
      ["@Ignister",["Achichi @Ignister","Pikari @Ignister","The Arrival Cyberse @Ignister"]],
      ["Codice e calcolo",["Decode Talker","Accesscode Talker","Mathmech Circular","Geomathmech Final Sigma"]]]],
    ["botany","Erbari fantastici","Confronto botanico fra famiglie distinte.",[
      ["Fiori",["Rikka Petal","Rikka Queen Strenna","Teardrop the Rikka Queen"]],
      ["Profumi",["Aromage Jasmine","Aromage Rosemary","Aromaseraphy Sweet Marjoram"]],
      ["Alberi",["Sunseed Genius Loci","Sunavalon Dryas","Sunavalon Dryatrentiay"]]]],
    ["kozmo","Da Oz alle stelle","Lettura comparativa dei riferimenti a Oz e Star Wars: https://yugipedia.com/wiki/Kozmo",[
      ["I compagni di viaggio",["Kozmo Farmgirl","Kozmo Tincan","Kozmo Strawman","Kozmo Scaredy Lion"]],
      ["Le streghe",["Kozmo Goodwitch","Kozmo Wickedwitch","Kozmoll Dark Lady"]],
      ["Astronavi",["Kozmo Sliprider","Kozmo Forerunner","Kozmo Dark Destroyer","Kozmo Dark Planet"]],
      ["La città e le armi",["Kozmotown","Kozmo Lightsword","Kozmojo"]]]],
    ["east","Spiriti e arti marziali","Confronto fra famiglie distinte di ispirazione orientale.",[
      ["Tenyi",["Tenyi Spirit - Ashuna","Tenyi Spirit - Vishuda","Monk of the Tenyi"]],
      ["Mayakashi",["Hajun, the Winged Mayakashi","Dakki, the Graceful Mayakashi","Yuki-Onna, the Ice Mayakashi"]],
      ["Shiranui",["Shiranui Solitaire","Shiranui Spectralsword","Shiranui Sunsaga"]]]]
  ];
  for(const [id,name,description,groups] of culturalStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"culture-study-"+id,name,description,chapters});
    exhibitions.push({id:"culture-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"culture-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const family of ["Fairy Tail","Dream Mirror","Subterror","Virtual World","@Ignister","Code Talker","Mathmech","Rikka","Aroma","Sunavalon","Therion","Kozmo","Starry Knight","Galaxy","Photon","Tenyi","Mayakashi","Shiranui","Yosenju"])exhibitions.push({id:"culture-study-family-"+family.toLowerCase().replace(/[^a-z0-9]+/g,"-"),group:"Universi",name:"Atlante: "+family,description:"Raccolta per famiglia di carte, complementare ai percorsi culturali.",match:archetypes([family]),editorial:true});
  const heritageStudies=[
    ["kingdoms","Il Romanzo dei Tre Regni","Corrispondenze con il romanzo cinese: https://yugipedia.com/wiki/Ancient_Warriors",[
      ["Shu Han: Liu Bei, Guan Yu e Zhang Fei",["Ancient Warriors - Virtuous Liu Xuan","Ancient Warriors - Loyal Guan Yun","Ancient Warriors - Valiant Zhang De","Ancient Warriors - Ingenious Zhuge Kong"]],
      ["Wu: Sun Quan e Zhou Yu",["Ancient Warriors - Masterful Sun Mou","Ancient Warriors - Graceful Zhou Gong","Ancient Warriors - Eccentric Lu Jing"]],
      ["Wei: Cao Cao e i suoi generali",["Ancient Warriors - Ambitious Cao De","Ancient Warriors - Fearsome Zhang Yuan","Ancient Warriors - Deceptive Jia Wen"]],
      ["Dong Zhuo e Lü Bu",["Ancient Warriors - Savage Don Ying","Ancient Warriors - Rebellious Lu Feng"]],
      ["Episodi del romanzo",["Ancient Warriors Saga - Three Visits","Ancient Warriors Saga - Sun-Liu Alliance","Ancient Warriors Saga - Borrowing of Arrows"]]]],
    ["tarot","Gli arcani maggiori","I riferimenti ai tarocchi delle Arcana Force: https://yugipedia.com/wiki/Arcana_Force",[
      ["Dal Matto all'Imperatore",["Arcana Force 0 - The Fool","Arcana Force I - The Magician","Arcana Force III - The Empress","Arcana Force IV - The Emperor"]],
      ["Amore, viaggio e forza",["Arcana Force VI - The Lovers","Arcana Force VII - The Chariot","Arcana Force VIII - Strength"]],
      ["Destino e trasformazione",["Arcana Force X - The Wheel of Fortune","Arcana Force XII - The Hanged Man","Arcana Force XIV - Temperance"]],
      ["Luna, sole e mondo",["Arcana Force XVIII - The Moon","Arcana Force XIX - The Sun","Arcana Force XXI - The World"]]]],
    ["norse","Dei, rune e valchirie","Confronto mitologico fra famiglie distinte.",[
      ["Gli Asi",["Odin, Father of the Aesir","Thor, Lord of the Aesir","Loki, Lord of the Aesir"]],
      ["Creature mitiche",["Gullfaxe of the Nordic Beasts","Tanngrisnir of the Nordic Beasts","Fenrir the Nordic Wolf","Jormungardr the Nordic Serpent"]],
      ["Valchirie",["Valkyrie Brunhilde","Valkyrie Sigrun","Valkyrie Erda","Ride of the Valkyries"]]]],
    ["music","La sala da concerto","Confronto musicale fra famiglie distinte.",[
      ["Melodious",["Mozarta the Melodious Maestra","Shopina the Melodious Maestra","Schuberta the Melodious Maestra"]],
      ["Orcust",["Orcust Harp Horror","Orcust Cymbal Skeleton","Orcust Brass Bombard"]],
      ["Strumenti e spettacolo",["Symphonic Warrior Guitaar","Symphonic Warrior Miccs","Symphonic Warrior Drumss"]]]],
    ["kaiju","Mostri giganti e cinema fantastico","Confronto iconografico, non una saga condivisa.",[
      ["Kaiju",["Gameciel, the Sea Turtle Kaiju","Dogoran, the Mad Flame Kaiju","Thunder King, the Lightningstrike Kaiju"]],
      ["La città minacciata",["Kyoutou Waterfront","Interrupted Kaiju Slumber","Kaiju Capture Mission"]],
      ["Altri giganti",["Super Anti-Kaiju War Machine Mecha-Dogoran","Super Anti-Kaiju War Machine Mecha-Thunder-King","Jizukiru, the Star Destroying Kaiju"]]]],
    ["alchemy","Metalli e metamorfosi","Confronto tematico fra alchimia, metallurgia e trasmutazione.",[
      ["Alchimisti",["Alchemy Cycle","Alchemist of Black Spells","Golden Homunculus"]],
      ["Metalli",["Metalfoes Goldriver","Metalfoes Silverd","Metalfoes Steelen","Metalfoes Volflame"]],
      ["La trasmutazione",["Fullmetalfoes Fusion","Metalfoes Fusion","Metalfoes Mithrilium"]]]]
  ];
  for(const [id,name,description,groups] of heritageStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"heritage-study-"+id,name,description,chapters});
    exhibitions.push({id:"heritage-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"heritage-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const family of ["Ancient Warriors","Arcana Force","Nordic","Aesir","Valkyrie","Melodious","Symphonic Warrior","Kaiju","Danger!","Gimmick Puppet","Karakuri","Performapal"])exhibitions.push({id:"heritage-family-"+family.toLowerCase().replace(/[^a-z0-9]+/g,"-"),group:"Arte e cultura",name:"Atlante culturale: "+family,description:"Raccolta per famiglia di carte; confronto culturale.",match:archetypes([family]),editorial:true});
  const cosmosStudies=[
    ["stars","Atlante del cielo stellato","Corrispondenze astronomiche documentate: https://yugipedia.com/wiki/Tellarknight",[
      ["Triangolo estivo: Deneb, Altair e Vega",["Satellarknight Deneb","Satellarknight Altair","Satellarknight Vega","Stellarknight Delteros"]],
      ["Triangolo invernale: Betelgeuse, Procione e Sirio",["Satellarknight Betelgeuse","Satellarknight Procyon","Satellarknight Sirius","Stellarknight Triverr"]],
      ["Ammassi stellari",["Constellar Pleiades","Constellar Hyades","Constellar Praesepe","Constellar Ptolemy M7"]]]],
    ["creation","Creazione e distruzione","Lettura simbolica comparativa, non una cosmologia condivisa.",[
      ["Creazione",["The Creator","The Creator Incarnate","Sophia, Goddess of Rebirth"]],
      ["Distruzione",["Ruin, Queen of Oblivion","Demise, King of Armageddon","Dark Hole"]],
      ["Rinascita",["Monster Reborn","The World Legacy","World Legacy Succession"]]]],
    ["time","Il tempo e la finitudine","Lettura simbolica delle immagini e dei nomi.",[
      ["Il tempo",["Time Wizard","Time Machine","Time Thief Redoer"]],
      ["La memoria",["Memory of an Adversary","Memory Crush King","Memory Loss"]],
      ["L'immortalità",["Immortal Ruler","Immortal Phoenix Gearfried","The Immortal of Thunder"]]]],
    ["cryptids","Bestiario dell'ignoto","Confronto di creature leggendarie.",[
      ["Creature dei boschi",["Danger! Bigfoot!","Danger! Dogman!","Danger! Mothman!"]],
      ["Creature acquatiche",["Danger! Nessie!","Danger! Ogopogo!"]],
      ["Altri misteri",["Danger!? Tsuchinoko?","Danger!? Jackalope?","Danger! Chupacabra!"]]]],
    ["automata","Dall'automa al robot","Confronto tecnologico e iconografico.",[
      ["Automi",["Karakuri Merchant mdl 177 \"Inashichi\"","Karakuri Shogun mdl 00 \"Burei\""]],
      ["Robot",["Roboyarou","Robolady","Super Roboyarou","Super Robolady"]],
      ["Macchine intelligenti",["Machina Gearframe","Machina Fortress","Machina Citadel"]]]],
    ["mediterranean","Miti del Mediterraneo","Confronto mitologico, non legame narrativo.",[
      ["Eroi e mostri",["Hercules Beetle","Battle Ox","Gorgon, Empress of the Evil Eyed"]],
      ["Il mondo sotterraneo",["Dark Ruler Ha Des","Mythical Beast Cerberus"]],
      ["Il pantheon",["The Agent of Creation - Venus","The Agent of Mystery - Earth","Master Hyperion"]]]]
  ];
  for(const [id,name,description,groups] of cosmosStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"cosmos-study-"+id,name,description,chapters});
    exhibitions.push({id:"cosmos-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"cosmos-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const family of ["tellarknight","Time Thief","Machina","Chronomaly","Ancient Gear","Deskbot","Morphtronic","Appliancer","Digital Bug","Mythical Beast","The Agent","Evil Eye"])exhibitions.push({id:"cosmos-family-"+family.toLowerCase().replace(/[^a-z0-9]+/g,"-"),group:"Arte e cultura",name:"Atlante: "+family,description:"Raccolta per famiglia di carte.",match:archetypes([family]),editorial:true});
  const cameoStudies=[
    ["wight","Alla ricerca di Skull Servant","https://yugipedia.com/wiki/Master_Guide_3_card_storylines",[
      ["Il protagonista e il sosia","Confronta i colori dei mantelli.",["Skull Servant","The Wandering Doomed"]],
      ["La famiglia","I personaggi della serie Wight.",["King of the Skull Servants","The Lady in Wight","Wightmare","Wightprince","Wightprincess"]],
      ["Presenze nascoste","Cerca lo scheletro nelle illustrazioni.",["Spirit Caller","Pride of the Weak","Chthonian Blast"]],
      ["Dettagli difficili","In Dark Eruption cerca vicino alla luna; in Zombie Master osserva il basso a sinistra.",["Dark Eruption","Zombie Master","Self-Mummification"]]]],
    ["marron","Le molte vite del cane Marron","https://yugipedia.com/wiki/Card_Trivia:Outstanding_Dog_Marron",[
      ["Il cane smarrito","Marron compare anche nei manifesti di ricerca.",["Outstanding Dog Marron","Where Arf Thou?"]],
      ["Le controparti","Varianti oscura, meccanica e scheletrica, non necessariamente in ordine narrativo.",["Mad Dog of Darkness","Mecha-Dog Marron","Skull Dog Marron"]],
      ["Una nuova compagnia","Mary sostiene Marron attraverso il suo effetto.",["Outstanding Dog Mary","Outstanding Dog Marron"]]]],
    ["holiday","Una vacanza della famiglia Wight","https://yugipedia.com/wiki/Card_Trivia:There_Can_Be_Only_One",[
      ["I viaggiatori","Riconosci i membri della famiglia.",["King of the Skull Servants","The Lady in Wight","Wightprince","Skull Dog Marron"]],
      ["I controlli","Le due scene sembrano collegate; la successione non è confermata.",["Quarantine","There Can Be Only One"]]]],
    ["costumes","Travestimenti da Lightsworn","https://yugipedia.com/wiki/Card_Trivia:Wightlord",[
      ["I modelli","Confronta armatura, mantello e postura.",["Jain, Lightsworn Paladin","Ryko, Lightsworn Hunter"]],
      ["La citazione","Wightlord e il cane riprendono elementi dei due Lightsworn.",["Wightlord","Skull Dog Marron"]]]]
  ];
  for(const [id,name,source,groups] of cameoStudies){
    const description="Indagine sulle illustrazioni e sui personaggi ricorrenti. Fonte: "+source;
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"cameo-study-"+id,name,description,chapters});
    exhibitions.push({id:"cameo-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"cameo-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["wight","Camei di Skull Servant",["Brutal Retribution","Dark Eruption","Fusion Draft","Monster Rebone","Phantom Bind","Pride of the Weak","Self-Mummification","Skeletal Swarm","Spirit Caller","Tri-Wight","Zombie Master","Ante","BIG Win!?"]],
    ["dog","Camei di Skull Dog Marron",["Monster Rebone","Quarantine","There Can Be Only One","Wightprince","Wightprincess","Wightlord"]],
    ["wightfamily","Ritratti della famiglia Wight",["Skull Servant","King of the Skull Servants","The Lady in Wight","Wightmare","Wightprince","Wightprincess","Wightbaking","Wightlord","Wight Reanimator"]]
  ])exhibitions.push({id:"cameo-micro-"+id,group:"Arte e cultura",name,description:"Selezione di presenze e ritratti documentati: https://yugipedia.com/wiki/Card_Trivia:"+ (id==="dog"?"Skull_Dog_Marron":"Skull_Servant"),match:exactNames(names),editorial:true});
  const arcadeStudies=[
    ["itsu","Quattro uomini di carta","https://yugipedia.com/wiki/Itsu",[
      ["I quattro protagonisti","Personaggi colorati provenienti da Sexy Parodius.",["Aitsu","Koitsu","Soitsu","Doitsu"]],
      ["La squadra al lavoro","Cerca i quattro personaggi nella squadra di artificieri.",["A-Team: Trap Disposal Unit"]],
      ["Scavi e cadute","Riconosci le figure ricorrenti nelle scene di scavo.",["Fossil Dig","Fossil Excavation","Geological Survey","Gravity Collapse"]]]],
    ["mokey","La strana vita di Mokey Mokey","https://yugipedia.com/wiki/Master_Guide_1_card_storylines",[
      ["Un angelo distratto","Il protagonista e la sua collera.",["Mokey Mokey","Mokey Mokey Smackdown"]],
      ["La moltiplicazione","La proliferazione e la fusione degli angeli.",["Human-Wave Tactics","Mokey Mokey King"]],
      ["La fabbrica","Il Master Guide collega la produzione degli angeli alla fabbrica.",["Dark Factory of Mass Production"]],
      ["Una reinterpretazione","Una carta di supporto successiva, non un episodio del racconto originale.",["Mokey Mokey Adrift"]]]],
    ["boxing","La palestra dei goblin","https://yugipedia.com/wiki/Master_Guide_1_card_storylines",[
      ["Il campione","Master of Oz è presentato come pugile leggendario.",["Master of Oz"]],
      ["Il nuovo talento","Des Kangaroo e la sua tecnica.",["Des Kangaroo","Continuous Destruction Punch"]],
      ["La fusione","I materiali della carta Master of Oz.",["Big Koala","Des Kangaroo","Master of Oz"]]]]
  ];
  for(const [id,name,source,groups] of arcadeStudies){
    const description="Microstorie e riferimenti iconografici. Fonte: "+source;
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"arcade-study-"+id,name,description,chapters});
    exhibitions.push({id:"arcade-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"arcade-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["paper","Aerei di carta",["Aitsu","Koitsu","Soitsu","Doitsu"]],
    ["excavation","Gli itsu negli scavi",["Fossil Dig","Fossil Excavation","Geological Survey","Gravity Collapse"]],
    ["angels","Angeli fuori dagli schemi",["Mokey Mokey","Mokey Mokey King","Mokey Mokey Adrift","Mokey Mokey Smackdown"]],
    ["factory","Fabbriche e produzione seriale",["Dark Factory of Mass Production","Dark Factory of More Production","Machine Duplication"]],
    ["boxing","Il ring dei mostri",["Master of Oz","Des Kangaroo","Continuous Destruction Punch","Battlin' Boxer Lead Yoke"]]
  ])exhibitions.push({id:"arcade-micro-"+id,group:"Arte e cultura",name,description:"Selezione iconografica e tematica; non implica una storia comune.",match:exactNames(names),editorial:true});
  const classicStudies=[
    ["inpachi","Inpachi: legno, cenere e metallo","Trasformazioni e apparizioni documentate: https://yugipedia.com/wiki/Inpachis",[
      ["Il tronco animato","Il numero 18 identifica il personaggio.",["Inpachi","Double Attack"]],
      ["Le fiamme","Il personaggio incendiato compare anche nelle scene di battaglia.",["Blazing Inpachi","Backfire","Two-Man Cell Battle","Unified Front"]],
      ["Le ceneri","La forma carbonizzata.",["Charcoal Inpachi"]],
      ["La ricostruzione","Kozaky ricostruisce il personaggio in forma meccanica.",["Kozaky","Woodborg Inpachi","Kickfire","Memory of an Adversary"]]]],
    ["dimensions","Guerrieri oltre le dimensioni","Confronto fra carte D.D.; non una cronologia narrativa certificata.",[
      ["I guerrieri","Confronta le figure e le meccaniche di esilio.",["D.D. Warrior","D.D. Warrior Lady","D.D. Assailant"]],
      ["Le soglie","Carte che rappresentano il passaggio dimensionale.",["Different Dimension Gate","Dimension Wall","Dimensional Fissure"]],
      ["Il ritorno","Meccaniche di recupero delle carte bandite.",["Return from the Different Dimension","D.D.R. - Different Dimension Reincarnation","Escape from the Dark Dimension"]]]],
    ["arcade","Sala giochi: astronavi e nemici","Confronto iconografico delle carte a tema sparatutto.",[
      ["Le astronavi","Confronta i velivoli.",["Gradius","Victory Viper XX03","Lord British Space Fighter","Blue Thunder T-45"]],
      ["I nemici","Macchine della serie B.E.S.",["B.E.S. Big Core","B.E.S. Tetran","B.E.S. Crystal Core"]],
      ["Potenziamenti","Carte di supporto alle astronavi.",["Gradius' Option","Power Capsule","Cyclon Laser"]]]]
  ];
  for(const [id,name,description,groups] of classicStudies){
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"classic-study-"+id,name,description,chapters});
    exhibitions.push({id:"classic-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"classic-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["inpachi","Le quattro forme di Inpachi",["Inpachi","Blazing Inpachi","Charcoal Inpachi","Woodborg Inpachi"]],
    ["battle","Inpachi nelle scene di battaglia",["Double Attack","Backfire","Two-Man Cell Battle","Unified Front","Kickfire","Memory of an Adversary"]],
    ["banished","Ritorno dall'esilio",["D.D.R. - Different Dimension Reincarnation","Return from the Different Dimension","Escape from the Dark Dimension"]],
    ["rescue","La squadra di soccorso",["Rescue Cat","Rescue Rabbit","Rescue Hamster","Rescue Ferret","RESCUE-ACE Hydrant"]],
    ["food","Mostri commestibili",["Jerry Beans Man","Hungry Burger","Mystic Tomato","Bean Soldier","Mushroom Man"]]
  ])exhibitions.push({id:"classic-study-micro-"+id,group:"Arte e cultura",name,description:"Selezione comparativa; le associazioni tematiche non implicano una storia comune.",match:exactNames(names),editorial:true});
  const legacyStudies=[
    ["elf","Le metamorfosi del Guardiano Celtico","Fonte: https://yugipedia.com/wiki/Card_Trivia:Celtic_Guardian",[
      ["L'originale e le reinterpretazioni","Confronta le quattro versioni.",["Celtic Guardian","Obnoxious Celtic Guard","Celtic Guard of Noble Arms","Celtic Mystic"]],
      ["Apparizioni secondarie","Cerca il guerriero elfico nelle scene.",["Hero's Guild","Summoning Clock","Superior Protector","Triggered Summon"]],
      ["Ritorno al manga","Celtic Mystic riprende anche la difesa di Mystical Elf.",["Celtic Mystic","Mystical Elf","Mind Scan","Spell Shattering Sword"]]]],
    ["ox","Due rivali: il guerriero e il toro","Fonte: https://yugipedia.com/wiki/Card_Trivia:Enraged_Battle_Ox",[
      ["Yugi e Kaiba","Confronta i mostri originali.",["Celtic Guardian","Battle Ox"]],
      ["Nuove forme","Due fra le prime reinterpretazioni dei mostri classici.",["Obnoxious Celtic Guard","Enraged Battle Ox"]],
      ["Scene condivise","Triggered Summon raffigura le due figure.",["Triggered Summon","Rage of the Beasts","New Recruit"]]]],
    ["goblin","Cronache di una squadra sfortunata","Fonte: https://yugipedia.com/wiki/Card_Trivia:Goblin_Attack_Force",[
      ["Le squadre","Varianti della formazione originale.",["Goblin Attack Force","Goblin Elite Attack Force","Goblin Recon Squad","Goblin Black Ops","Goblin Decoy Squad","Goblin Marauding Squad"]],
      ["La rivalità","Le illustrazioni mostrano il conflitto con Marauding Captain.",["Marauding Captain","Assault on GHQ","Prepare to Strike Back"]],
      ["Incidenti e disavventure","Riconosci i goblin nelle scene comiche.",["Earthquake","Hammer Shot","Micro Ray","Lose 1 Turn","Foolish Trap Hole"]],
      ["I rifornimenti","Backup Squad prosegue la scena di Supply Squad.",["Supply Squad","Backup Squad"]]]],
    ["jobs","Il lavoro nel mondo dei mostri","Confronto tematico, non una storia condivisa.",[
      ["Mercanti e artigiani","Figure professionali.",["Magical Merchant","Karakuri Merchant mdl 177 \"Inashichi\""]],
      ["Medicina e ricerca","Figure professionali.",["Injection Fairy Lily","Magical Scientist","Kozaky"]],
      ["Cucina e servizio","Figure professionali.",["Chef's Special Recipe","Poissoniere de Nouvelles","Madolche Butlerusk","Madolche Messengelato"]]]]
  ];
  for(const [id,name,description,groups] of legacyStudies){
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"legacy-study-"+id,name,description,chapters});
    exhibitions.push({id:"legacy-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"legacy-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["elves","Genealogia degli elfi",["Celtic Guardian","Obnoxious Celtic Guard","Celtic Guard of Noble Arms","Celtic Mystic","Mystical Elf"]],
    ["goblin","Le disavventure dei goblin",["3D Bio Scanner","Attraffic Control","Attention!","Back to Square One","Cell Explosion Virus","Disposable Learner Device","Gravity Gain","Imperial Manners","Mass Hypnosis","Massivemorph","Tyrant's Tantrum"]],
    ["supplies","Logistica e rifornimenti",["Supply","Supply Squad","Backup Squad","Reinforcement of the Army"]],
    ["cooks","Cuochi e camerieri",["Madolche Butlerusk","Madolche Messengelato","Poissoniere de Nouvelles","Chef's Special Recipe"]],
    ["cards","Carte dentro le carte",["Mind Scan","Spell Shattering Sword","Magical Hats","Chaos Magical Hats"]]
  ])exhibitions.push({id:"legacy-study-micro-"+id,group:"Arte e cultura",name,description:"Selezione comparativa; le fonti delle associazioni documentate sono nei percorsi collegati.",match:exactNames(names),editorial:true});
  const sceneStudies=[
    ["death-t","Il primo scontro fra Yugi e Kaiba","Carte associate al duello Death-T del manga. Fonte: https://yugipedia.com/wiki/Card_Appearances:Dark_Magician",[
      ["Il mago e il giudice","Dark Magician affronta Judge Man.",["Dark Magician","Judge Man"]],
      ["Il drago","Il terzo Blue-Eyes sconfigge il mago.",["Blue-Eyes White Dragon","Dark Magician"]],
      ["La vittoria impossibile","I cinque frammenti di Exodia.",["Exodia the Forbidden One","Left Arm of the Forbidden One","Right Arm of the Forbidden One","Left Leg of the Forbidden One","Right Leg of the Forbidden One"]]]],
    ["pegasus","Il duello delle illusioni","Carte associate al duello dell'anime contro Pegasus, non necessariamente riproduzioni dei fotogrammi. Fonte: https://yugipedia.com/wiki/Card_Appearances:Dark_Magician",[
      ["Nascondigli","Yugi nasconde il mago nei cappelli.",["Dark Magician","Magical Hats","Toon Summoned Skull"]],
      ["Il mondo dei Toon","Confronta le carte del duello.",["Toon World","Mirror Force","Relinquished"]],
      ["Il rituale","Il mago lascia spazio a Magician of Black Chaos.",["Mystic Box","Brain Control","Dark Magic Ritual","Magician of Black Chaos"]]]],
    ["timewizard","Il duello contro Joey","Carte associate al duello dell'anime. Fonte: https://yugipedia.com/wiki/Card_Appearances:Dark_Magician",[
      ["Le illusioni","I cappelli e il cerchio magico.",["Magical Hats","Spellbinding Circle","Black Skull Dragon"]],
      ["Il tempo","Time Wizard trasforma i due mostri.",["Time Wizard","Baby Dragon","Thousand Dragon","Dark Magician","Dark Sage"]]]],
    ["parody","Originali e reinterpretazioni comiche","Confronto fra carte classiche e varianti, senza postulare una storia comune.",[
      ["Il drago", "Confronta nomi e disegni.",["Blue-Eyes White Dragon","Blue-Eyes Toon Dragon","Blue-Eyes Ultimate Dragon","Blue-Eyes Shining Dragon"]],
      ["Il teschio","Confronta le forme.",["Summoned Skull","Toon Summoned Skull","Archfiend's Awakening"]],
      ["Le anfore","Confronta espressioni e funzioni.",["Pot of Greed","Pot of Generosity","Pot of Avarice","Pot of Extravagance"]]]]
  ];
  for(const [id,name,description,groups] of sceneStudies){
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"scene-study-"+id,name,description,chapters});
    exhibitions.push({id:"scene-study-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"scene-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["mind","I poteri della mente",["Mind Crush","Mind Control","Brain Control","Mind Scan"]],
    ["hats","Il gioco dei cappelli",["Magical Hats","Spellbinding Circle","Dark Magician","Mystic Box"]],
    ["toon","Ritratti deformati",["Toon Summoned Skull","Blue-Eyes Toon Dragon","Toon Mermaid","Toon Dark Magician Girl"]],
    ["ritual","Il rituale del mago",["Dark Magic Ritual","Magician of Black Chaos","Magician of Chaos","Chaos Form"]],
    ["clock","Invecchiamento e trasformazione",["Time Wizard","Dark Sage","Baby Dragon","Thousand Dragon","Time Wizard of Tomorrow"]]
  ])exhibitions.push({id:"scene-study-micro-"+id,group:"Arte e cultura",name,description:"Selezione comparativa di carte.",match:exactNames(names),editorial:true});
  const animeStudies=[
    ["signers","I sei draghi dei Signer","https://yugipedia.com/wiki/Signer",[
      ["Yusei e Jack",["Stardust Dragon","Red Dragon Archfiend"]],
      ["Akiza e Luna",["Black Rose Dragon","Ancient Fairy Dragon"]],
      ["Crow e Leo",["Black-Winged Dragon","Life Stream Dragon"]]]],
    ["jack","Jack Atlas: il re della velocità","https://www.yugioh.com/characters/jack-atlas",[
      ["I primi duelli",["Dark Resonator","Mad Archfiend","Red Dragon Archfiend"]],
      ["I Golem",["Small Piece Golem","Medium Piece Golem","Big Piece Golem","Multiple Piece Golem"]],
      ["Evoluzioni e supporti TCG",["Red Nova Dragon","Scarred Dragon Archfiend","Red Supernova Dragon"]]]],
    ["shark","Shark e i numeri degli abissi","https://yugipedia.com/wiki/Signature_card",[
      ["Le prime carte simbolo",["Black Ray Lancer","Number 32: Shark Drake"]],
      ["Le evoluzioni",["Number C32: Shark Drake Veiss","Number 73: Abyss Splash"]],
      ["Nash",["Number 101: Silent Honor ARK","Number C101: Silent Honor DARK"]]]],
    ["yugi","Yugi e Atem: due identità","https://yugipedia.com/wiki/Signature_card",[
      ["Atem",["Dark Magician","Dark Magician Girl","Black Luster Soldier"]],
      ["Yugi",["Gandora the Dragon of Destruction","Silent Magician LV8","Silent Swordsman LV7"]],
      ["Il legame",["Kuriboh","Exodia the Forbidden One"]]]]
  ];
  for(const [id,name,source,groups] of animeStudies){
    const description="Selezione delle carte simbolo e dei supporti TCG; non una lista completa dei mazzi anime. Fonte: "+source;
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"anime-study-"+id,name,description,chapters});
    exhibitions.push({id:"anime-study-show-"+id,group:"Universi",name,description,editorial:true,journey:"anime-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["akiza","Akiza: rose e spine",["Black Rose Dragon","Rose Tentacles","Twilight Rose Knight","Black Garden","Rose Lover"]],
    ["luna","Luna: spiriti della foresta",["Ancient Fairy Dragon","Kuribon","Regulus","Sunlight Unicorn"]],
    ["leo","Leo: piccoli automi",["Power Tool Dragon","Life Stream Dragon","Morphtronic Celfon","Morphtronic Boomboxen"]],
    ["crow","Crow: ali nere",["Black-Winged Dragon","Blackwing - Gale the Whirlwind","Blackwing - Bora the Spear","Blackwing Armor Master"]],
    ["kite","Kite: luce galattica",["Galaxy-Eyes Photon Dragon","Photon Thrasher","Photon Crusher","Neo Galaxy-Eyes Photon Dragon"]],
    ["astral","Astral: il futuro dei Numeri",["Number 39: Utopia","Number C39: Utopia Ray","Number 99: Utopic Dragon","Number F0: Utopic Future"]]
  ])exhibitions.push({id:"anime-study-micro-"+id,group:"Universi",name,description:"Selezione curatoriale di carte simbolo e supporti; non un mazzo anime certificato.",match:exactNames(names),editorial:true});
  const screenStudies=[
    ["zane","Zane: le due facce del Cyber Style",[
      ["Cyber Dragon",["Cyber Dragon","Cyber Twin Dragon","Cyber End Dragon"]],
      ["Cyberdark",["Cyberdark Horn","Cyberdark Edge","Cyberdark Keel","Cyberdark Dragon"]],
      ["Supporti moderni",["Cyberdark End Dragon","Cyber Dragon Infinity"]]]],
    ["chazz","Chazz: tre famiglie, un duellante",[
      ["Ojama",["Ojama Yellow","Ojama Green","Ojama Black","Ojama King"]],
      ["Armed Dragon",["Armed Dragon LV3","Armed Dragon LV5","Armed Dragon LV7"]],
      ["Macchine",["X-Head Cannon","Y-Dragon Head","Z-Metal Tank","XYZ-Dragon Cannon"]]]],
    ["aster","Aster e gli eroi del destino",[
      ["Gli eroi",["Destiny HERO - Diamond Dude","Destiny HERO - Malicious","Destiny HERO - Dasher"]],
      ["Il destino",["Destiny HERO - Plasma","Destiny HERO - Dogma"]],
      ["Supporti moderni",["Destiny HERO - Dystopia","Destiny HERO - Destroyer Phoenix Enforcer"]]]],
    ["arcv","I quattro draghi dimensionali",[
      ["Yuya",["Odd-Eyes Pendulum Dragon"]],
      ["Yuto",["Dark Rebellion Xyz Dragon"]],
      ["Yugo",["Clear Wing Synchro Dragon"]],
      ["Yuri",["Starving Venom Fusion Dragon"]],
      ["La convergenza",["Supreme King Z-ARC"]]]],
    ["vrains","Duellanti della rete",[
      ["Playmaker",["Decode Talker","Firewall Dragon"]],
      ["Revolver",["Borreload Dragon","Borrelsword Dragon"]],
      ["Soulburner",["Salamangreat Heatleo","Salamangreat Sunlight Wolf"]],
      ["Blue Angel",["Trickstar Holly Angel","Trickstar Candina"]]]]
  ];
  for(const [id,name,groups] of screenStudies){
    const description="Selezione curatoriale di carte simbolo e supporti TCG, non una lista completa dei mazzi anime."+(["zane","chazz","aster"].includes(id)?" Profili ufficiali: https://www.konami.com/yugioh/duel_links/en/series/gx/":"");
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"screen-study-"+id,name,description,chapters});
    exhibitions.push({id:"screen-show-"+id,group:"Universi",name,description,editorial:true,journey:"screen-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["alexis","Alexis: angeli cibernetici",["Cyber Blader","Cyber Angel Benten","Cyber Angel Idaten","Cyber Angel Dakini"]],
    ["jesse","Jesse: i sette cristalli",["Crystal Beast Ruby Carbuncle","Crystal Beast Amethyst Cat","Crystal Beast Emerald Tortoise","Crystal Beast Topaz Tiger","Crystal Beast Amber Mammoth","Crystal Beast Cobalt Eagle","Crystal Beast Sapphire Pegasus","Rainbow Dragon"]],
    ["bastion","Bastion: chimica e duelli",["Water Dragon","Hydrogeddon","Oxygeddon","Bonding - H2O"]],
    ["syrus","Syrus: veicoli in miniatura",["Steamroid","Drillroid","Submarineroid","Super Vehicroid Jumbo Drill"]],
    ["crowler","Crowler: ingranaggi antichi",["Ancient Gear Golem","Ancient Gear Beast","Ancient Gear Soldier"]],
    ["dark","I Dark Signer",["Earthbound Immortal Ccapac Apu","Earthbound Immortal Aslla piscu","Earthbound Immortal Uru","Earthbound Immortal Ccarayhua","Earthbound Immortal Wiraqocha Rasca"]],
    ["sora","Sora: peluche e lame",["Fluffal Bear","Edge Imp Sabres","Frightfur Bear","Frightfur Tiger"]],
    ["shun","Shun: rapaci della resistenza",["Raidraptor - Vanishing Lanius","Raidraptor - Force Strix","Raidraptor - Ultimate Falcon"]]
  ])exhibitions.push({id:"screen-micro-"+id,group:"Universi",name,description:"Selezione curatoriale di carte associate ai personaggi, con eventuali supporti TCG.",match:exactNames(names),editorial:true});
  const cinemaStudies=[
    ["dsod","The Dark Side of Dimensions",[
      ["Yugi e i nuovi maghi",["Apple Magician Girl","Lemon Magician Girl","Palladium Oracle Mahad","Gandora-X the Dragon of Demolition"]],
      ["Kaiba e i draghi",["Neo Blue-Eyes Ultimate Dragon","Blue-Eyes Alternative White Dragon","Deep-Eyes White Dragon","Blue-Eyes Chaos MAX Dragon"]],
      ["Aigami e i Cubic",["Vijam the Cubic Seed","Crimson Nova the Dark Cubic Lord","Crimson Nova Trinity the Dark Cubic Lord"]],
      ["Le difese dimensionali",["Dimension Sphinx","Dimension Guardian","Dimension Mirage","Dimension Reflector"]]]],
    ["marik","Marik: ombre e immortalità",[
      ["Il dio",["The Winged Dragon of Ra","The Winged Dragon of Ra - Sphere Mode","The Winged Dragon of Ra - Immortal Phoenix"]],
      ["Le trappole",["Nightmare Wheel","Metal Reflect Slime","Jam Defender"]],
      ["I mostri",["Lava Golem","Helpoemer","Dark Jeroid"]]]],
    ["bakura","Bakura: spiriti e oscurità",[
      ["Il mondo degli spiriti",["Dark Necrofear","Dark Spirit of the Silent","Dark Sanctuary"]],
      ["Il messaggio finale",["Destiny Board","Spirit Message \"I\"","Spirit Message \"N\"","Spirit Message \"A\"","Spirit Message \"L\""]],
      ["Reinterpretazioni TCG",["Curse Necrofear","Dark Spirit of Malice","Dark Spirit of Banishment"]]]],
    ["dartz","Dartz e il sigillo",[
      ["Il sigillo",["The Seal of Orichalcos"]],
      ["I mostri",["Orichalcos Shunoros","Divine Serpent Geh"]],
      ["I draghi leggendari",["The Eye of Timaeus","The Fang of Critias","The Claw of Hermos"]]]],
    ["paradox","Bonds Beyond Time: draghi corrotti",[
      ["Le versioni Malefic",["Malefic Blue-Eyes White Dragon","Malefic Red-Eyes Black Dragon","Malefic Stardust Dragon"]],
      ["Il mondo Malefic",["Malefic World","Malefic Parallel Gear"]],
      ["Il drago finale",["Malefic Paradox Dragon","Malefic Truth Dragon"]]]]
  ];
  for(const [id,name,groups] of cinemaStudies){
    const description=id==="dsod"?"Selezione dal film e dal Movie Pack. Fonte: https://yugipedia.com/wiki/The_Dark_Side_of_Dimensions_Movie_Pack":"Selezione tematica di carte associate ai personaggi e reinterpretazioni TCG; non un mazzo anime certificato.";
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"cinema-study-"+id,name,description,chapters});
    exhibitions.push({id:"cinema-show-"+id,group:"Universi",name,description,editorial:true,journey:"cinema-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["mai","Mai: arpie e amazzoni",["Harpie Lady","Harpie Lady Sisters","Harpie's Pet Dragon","Amazoness Swords Woman"]],
    ["mako","Mako: il mare",["The Legendary Fisherman","Fortress Whale","Umi","Torrential Tribute"]],
    ["weevil","Weevil: insetti e metamorfosi",["Petit Moth","Cocoon of Evolution","Great Moth","Perfectly Ultimate Great Moth"]],
    ["rex","Rex: dinosauri",["Two-Headed King Rex","Serpent Night Dragon","Uraby","Megazowler"]],
    ["espa","Espa Roba: illusioni psichiche",["Jinzo","Cyber Raider","Amplifier"]],
    ["pyramid","Pyramid of Light",["Pyramid of Light","Andro Sphinx","Sphinx Teleia","Theinen the Great Sphinx","Blue-Eyes Shining Dragon"]],
    ["magicians","Le ragazze maghe del cinema",["Berry Magician Girl","Apple Magician Girl","Kiwi Magician Girl","Lemon Magician Girl","Chocolate Magician Girl"]]
  ])exhibitions.push({id:"cinema-micro-"+id,group:"Universi",name,description:"Selezione curatoriale di carte e supporti TCG.",match:exactNames(names),editorial:true});
  exhibitions.push({id:"cinema-movie-pack",group:"Universi",name:"Movie Pack: The Dark Side of Dimensions",description:"Edizioni del Movie Pack e sue varianti. Fonte: https://yugipedia.com/wiki/The_Dark_Side_of_Dimensions_Movie_Pack",editorial:true,match:c=>(c.editions||[]).some(e=>/dark side of dimensions movie pack/i.test(e.set||""))});
  const editionMatch=pattern=>c=>(c.editions||[]).some(e=>pattern.test(e.set||""));
  const authorStudies=[
    ["takahashi","La firma di Kazuki Takahashi","Carte con almeno una illustrazione firmata; la miniatura del catalogo può mostrare una stampa diversa. Fonte: https://yugipedia.com/wiki/Kazuki_Takahashi",[
      ["Il decimo anniversario",exactNames(["Blue-Eyes White Dragon","Red-Eyes Black Dragon","Summoned Skull","Celtic Guardian","Gyakutenno Megami","Buster Blader","Jinzo","Shiba-Warrior Taro","Dark Magician Girl"])],
      ["Maghi e divinità",exactNames(["Dark Magician","Obelisk the Tormentor","Slifer the Sky Dragon","The Winged Dragon of Ra"])],
      ["Il ventesimo anniversario",exactNames(["Blue-Eyes Alternative Ultimate Dragon","Exodia, the Legendary Defender","Magician of Black Chaos MAX","Palladium Oracle Mana","Red-Eyes Alternative Black Dragon","Neo Kaiser Glider"])],
      ["Esclusive OCG documentate",exactNames(["Holactie the Creator of Light","Magi Magi ☆ Magician Gal","Ankuriboh","True Exodia"])]]],
    ["games","Dal videogioco alla carta fisica","Selezione per nome dell'edizione disponibile nel catalogo.",[
      ["Game Boy e Game Boy Advance",editionMatch(/dark duel stories|eternal duelist soul|worldwide edition|sacred cards|reshef of destruction/i)],
      ["PlayStation",editionMatch(/forbidden memories|duelists of the roses|capsule monster coliseum|tag force/i)],
      ["PC",editionMatch(/power of chaos/i)],
      ["Nintendo DS",editionMatch(/nightmare troubadour|spirit caller|world championship 200[789]|stardust accelerator|reverse of arcadia|over the nexus/i)]]],
    ["anniversary","Tre generazioni di anniversari","Selezione per edizione; non identifica automaticamente la singola variante grafica.",[
      ["Dieci anni",editionMatch(/^anniversary pack$/i)],
      ["Venti anni",editionMatch(/20th anniversary|2019 gold sarcophagus/i)],
      ["Venticinque anni",editionMatch(/25th anniversary|quarter century/i)]]]
  ];
  for(const [id,name,description,groups] of authorStudies){
    const chapters=groups.map(([title,match])=>[title,"Selezione delle carte presenti nel catalogo per questo capitolo.",match]);
    journeys.push({id:"author-study-"+id,name,description,chapters});
    exhibitions.push({id:"author-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"author-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,pattern] of [
    ["yap","Anniversary Pack 2008",/^anniversary pack$/i],
    ["gold","Gold Sarcophagus Tin 2019",/2019 gold sarcophagus/i],
    ["artbox","Monster Art Box",/monster art box/i],
    ["jump","Promozionali Shonen Jump",/shonen jump|shōnen jump|v jump/i],
    ["pc","Promozionali Power of Chaos",/power of chaos/i],
    ["ps","Promozionali Forbidden Memories",/forbidden memories/i],
    ["gba","Promozionali Eternal Duelist Soul",/eternal duelist soul/i],
    ["quarter","Quarter Century",/quarter century|25th anniversary/i]
  ])exhibitions.push({id:"author-edition-"+id,group:"Arte e cultura",name,description:"Carte con almeno una edizione corrispondente nei dati disponibili; non necessariamente la stampa mostrata in anteprima.",match:editionMatch(pattern),editorial:true});
  const foilMatch=pattern=>c=>(c.editions||[]).some(e=>pattern.test(e.name||""));
  const printStudies=[
    ["foil","Anatomia delle rarità","Fonte ufficiale: https://www.yugioh-card.com/en/about/glossary-of-yu-gi-oh-terms/",[
      ["Super Rare: illustrazione olografica",foilMatch(/^super rare$/i)],
      ["Ultra Rare: titolo dorato",foilMatch(/^ultra rare$/i)],
      ["Secret Rare: trama riflettente",foilMatch(/^secret rare$/i)],
      ["Ultimate Rare: rilievo",foilMatch(/ultimate rare/i)],
      ["Ghost Rare: immagine spettrale",foilMatch(/ghost rare/i)]]],
    ["luxury","Le nuove tecniche di stampa","Fonte: https://www.yugioh-card.com/eu/product/25th-anniversary-rarity-collection/",[
      ["Platino",foilMatch(/platinum secret/i)],
      ["Quarto di secolo",foilMatch(/quarter century secret/i)],
      ["Collector",foilMatch(/collector.s rare/i)],
      ["Starlight",foilMatch(/starlight/i)]]],
    ["prizes","Dai tornei alle vetrine","Selezione per edizione; le carte premio non coincidono con le confezioni commemorative. Fonte: https://yugipedia.com/wiki/Yu-Gi-Oh!_World_Championship_prize_cards",[
      ["Campionati mondiali",editionMatch(/world championship.*prize|world championship prize/i)],
      ["Shonen Jump Championship",editionMatch(/shonen jump championship/i)],
      ["Championship Series",editionMatch(/championship series.*prize/i)],
      ["Organized Play",editionMatch(/tournament pack|champion pack|turbo pack|astral pack|ots tournament pack/i)]]],
    ["newart","Dalla cornice all'arte estesa","Fonte: https://www.yugioh-card.com/eu/product/rarity-collection-5/",[
      ["La prima collezione",editionMatch(/^25th anniversary rarity collection$/i)],
      ["La seconda collezione",editionMatch(/rarity collection ii$/i)],
      ["Bonanza e Stampede",editionMatch(/quarter century (bonanza|stampede)/i)],
      ["Il debutto delle extended art",editionMatch(/rarity collection 5/i)]]]
  ];
  for(const [id,name,description,groups] of printStudies){
    const chapters=groups.map(([title,match])=>[title,"Carte con almeno una stampa corrispondente; l'anteprima può mostrare una variante diversa.",match]);
    journeys.push({id:"print-study-"+id,name,description,chapters});
    exhibitions.push({id:"print-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"print-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,pattern] of [
    ["ghost","Ghost Rare",/ghost rare/i],["ultimate","Ultimate Rare",/ultimate rare/i],["starlight","Starlight Rare",/starlight/i],["platinum","Platinum Secret Rare",/platinum secret/i],["collector","Collector's Rare",/collector.s rare/i],["gold","Gold Rare",/gold rare/i],["extra","Extra Secret Rare",/extra secret/i]
  ])exhibitions.push({id:"print-foil-"+id,group:"Arte e cultura",name,description:"Carte con almeno una stampa della rarità indicata.",match:foilMatch(pattern),editorial:true});
  for(const [id,name,pattern] of [
    ["wcs","Premi dei mondiali",/world championship.*prize/i],["ots","OTS Tournament Pack",/ots tournament pack/i],["turbo","Turbo Pack",/turbo pack/i],["astral","Astral Pack",/astral pack/i],["champion","Champion Pack",/champion pack/i]
  ])exhibitions.push({id:"print-event-"+id,group:"Arte e cultura",name,description:"Selezione dinamica per edizione.",match:editionMatch(pattern),editorial:true});
  const philologyStudies=[
    ["psct","2011: la grammatica degli effetti","Fonte ufficiale: https://www.yugioh-card.com/en/play/psct/",[
      ["Nuova terminologia","Confronta le formule di esilio e uscita dal Terreno.",exactNames(["Plaguespreader Zombie","Reborn Tengu","Marauding Captain"])],
      ["Condizioni e punteggiatura","I due punti separano le condizioni; il punto e virgola distingue attivazione e risoluzione.",exactNames(["Sangan","Stardust Dragon"])],
      ["Le congiunzioni","Gli esempi ufficiali illustrano sequenza e dipendenza degli effetti.",exactNames(["Heraldry Change","Ignition Beast Volcannon"])]]],
    ["errata","Quando cambia una carta","Fonte ufficiale: https://www.yugioh-card.com/eu/it/play/aggiornato-testo-della-carta-2/",[
      ["Scambio dei mazzi","Exchange of the Spirit ha acquisito ulteriori condizioni e limiti.",exactNames(["Exchange of the Spirit"])],
      ["Danno reciproco","Ring of Destruction ha ricevuto nuove restrizioni di attivazione.",exactNames(["Ring of Destruction"])],
      ["Il mago del caos","Consulta il testo aggiornato nella banca dati ufficiale.",exactNames(["Dark Magician of Chaos"])]]],
    ["bestiary","Bestiario fantastico","Confronto iconografico, non una genealogia storica delle illustrazioni.",[
      ["Grifoni e ippogrifi","Creature composite alate.",exactNames(["Griffore","Gryphon Wing"])],
      ["Chimere e manticore","Creature ibride.",exactNames(["Chimera the Flying Mythical Beast","Manticore of Darkness","Manticore of Smashing"])],
      ["Basilischi e draghi","Creature rettiliane.",exactNames(["Fabled Gallabas","Crawling Dragon","Luster Dragon"])]]],
    ["alchemy","Metalli, elementi e trasmutazione","Confronto tematico fra famiglie di carte.",[
      ["La materia","Metalli e creature artificiali.",exactNames(["Metalfoes Goldriver","Metalfoes Silverd"])],
      ["La trasformazione","Fusione e conversione.",exactNames(["Metalfoes Fusion","Fullmetalfoes Fusion","Alchemy Cycle"])],
      ["La ricerca","Figure di studiosi e sperimentatori.",exactNames(["Helios - The Primordial Sun","Macro Cosmos","Alchemist of Black Spells"])]]]
  ];
  for(const [id,name,description,groups] of philologyStudies){
    const chapters=groups.map(([title,note,match])=>[title,note,match]);
    journeys.push({id:"philology-"+id,name,description,chapters});
    exhibitions.push({id:"philology-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"philology-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,pattern] of [
    ["lob","Legend of Blue Eyes White Dragon",/^legend of blue eyes white dragon$/i],
    ["mrd","Metal Raiders",/^metal raiders$/i],
    ["mrl","Magic Ruler e Spell Ruler",/^(magic|spell) ruler$/i],
    ["psv","Pharaoh's Servant",/^pharaoh.s servant$/i],
    ["lon","Labyrinth of Nightmare",/^labyrinth of nightmare$/i],
    ["lod","Legacy of Darkness",/^legacy of darkness$/i]
  ])exhibitions.push({id:"philology-edition-"+id,group:"Arte e cultura",name,description:"Carte presenti nell'espansione secondo i metadati; non identifica la prima tiratura.",match:editionMatch(pattern),editorial:true});
  const literaryStudies=[
    ["dante","Dante: dai Malebranche a Beatrice","Riferimenti letterari all'Inferno. Fonte: https://yugipedia.com/wiki/Burning_Abyss",[
      ["Il viaggio",["Dante, Traveler of the Burning Abyss","Virgil, Rock Star of the Burning Abyss"]],
      ["La quinta bolgia",["Alich, Malebranche of the Burning Abyss","Barbar, Malebranche of the Burning Abyss","Calcab, Malebranche of the Burning Abyss","Farfa, Malebranche of the Burning Abyss"]],
      ["Malacoda e i suoi demoni",["Malacoda, Netherlord of the Burning Abyss","Graff, Malebranche of the Burning Abyss","Scarm, Malebranche of the Burning Abyss"]],
      ["Il pellegrino e Beatrice",["Dante, Pilgrim of the Burning Abyss","Beatrice, Lady of the Eternal"]]]],
    ["arthur","Artù: sovranità e spade","Riferimenti al ciclo arturiano. Fonte: https://yugipedia.com/wiki/Noble_Knight",[
      ["Il sovrano",["Noble Knight Artorigus","Artorigus, King of the Noble Knights","Sacred Noble Knight of King Artorigus"]],
      ["I cavalieri",["Noble Knight Gawayn","Noble Knight Medraut","Noble Knight Borz","Noble Knight Peredur"]],
      ["Le armi",["Noble Arms - Caliburn","Noble Arms - Gallatin","Noble Arms - Excaliburn"]],
      ["Avalon",["Avalon","Lady of the Lake","Merlin"]]]],
    ["architecture","Architetture immaginarie","Confronto curatoriale, senza attribuzione a edifici storici specifici.",[
      ["Castelli",["Castle of Dark Illusions","Golden Castle of Stromberg","Castle of Dragon Souls"]],
      ["Templi",["Temple of the Kings","Temple of the Six","Temple of the Mind's Eye"]],
      ["Città e rovine",["Ancient City - Rainbow Ruins","The Hidden City","Necrovalley"]]]],
    ["seasons","Il ciclo delle stagioni","Confronto tematico fra paesaggi, piante e fenomeni naturali.",[
      ["Fioritura",["Rose Lover","Cherry Inmato","Naturia Camellia"]],
      ["Calore e raccolto",["Solar Flare Dragon","Naturia Sunflower","Naturia Pumpkin"]],
      ["Neve e gelo",["Snowman Eater","Snow Dragon","Cold Wave"]]]]
  ];
  for(const [id,name,description,groups] of literaryStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"literary-study-"+id,name,description,chapters});
    exhibitions.push({id:"literary-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"literary-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["tombs","Tombe e necropoli",["Necrovalley","Pyramid of Wonders"]],
    ["funeral","Riti funerari",["Book of Life","Monster Reborn","Call of the Haunted","Premature Burial"]],
    ["armor","Armature animate",["Armored Zombie","Armored Lizard","Armored Cybern","Armored Bee"]],
    ["fairy","Fiabe e metamorfosi",["Fairy Tail - Snow","Fairy Tail - Rella","Fairy Tail - Luna","Fairy Tail - Sleeper"]],
    ["mirror","Specchi delle fiabe",["Mirror of Oaths","Mirror of Yata","Mirror of the Ice Barrier"]],
    ["winter","Paesaggi invernali",["Snowman Eater","Snow Dragon","Cold Wave","Frozen Rose"]]
  ])exhibitions.push({id:"literary-micro-"+id,group:"Arte e cultura",name,description:"Selezione comparativa di motivi iconografici.",match:exactNames(names),editorial:true});
  const imaginationStudies=[
    ["lovecraft","Lovecraft: orrore cosmico","Riferimenti al ciclo di Cthulhu. Fonte: https://yugipedia.com/wiki/Entity",[
      ["Divinità antiche",["Elder Entity N'tss","Elder Entity Norden"]],
      ["Grandi Antichi",["Old Entity Cthugua","Old Entity Hastorr"]],
      ["Divinità esterne",["Outer Entity Azathot","Outer Entity Nyarla"]],
      ["Oggetti e luoghi proibiti",["Dreamland","Forbidden Apocrypha","Forbidden Trapezohedron"]]]],
    ["persia","Simurgh: l'uccello della Persia","Il nome rimanda al Simurgh mitologico; Elborz alla catena montuosa iraniana. Fonte: https://yugipedia.com/wiki/Simorgh",[
      ["Le origini",["Simorgh, Bird of Divinity","Dark Simorgh"]],
      ["Gli uccelli",["Simorgh, Bird of Beginning","Simorgh, Bird of Bringing","Simorgh, Bird of Calamity","Simorgh, Bird of Protection"]],
      ["Il regno",["Simorgh, Lord of the Storm","Simorgh, Bird of Sovereignty","Elborz, the Sacred Lands of Simorgh"]]]],
    ["scientists","Scienziati e sovrani delle dimensioni","Riferimenti onomastici alla storia della scienza e ai conquistatori. Fonte: https://yugipedia.com/wiki/D/D",[
      ["Astronomia",["D/D Savant Copernicus","D/D Savant Galilei","D/D Savant Kepler"]],
      ["Fisica",["D/D Savant Newton","D/D Savant Einstein","D/D Savant Dirac"]],
      ["Conquistatori",["D/D/D Flame King Genghis","D/D/D Gust King Alexander","D/D/D Wave King Caesar"]]]],
    ["mutation","Il laboratorio fuori controllo","Trasformazioni dei soggetti sperimentali. Fonte: https://yugipedia.com/wiki/Myutant",[
      ["I soggetti",["Myutant Mutant","Myutant M-05","Myutant ST-46","Myutant GB-88","Myutant Evolution Lab"]],
      ["L'assimilazione",["Myutant Beast","Myutant Mist","Myutant Arsenal"]],
      ["La fusione",["Myutant Synthesis","Myutant Ultimus","Myutant Fusion","Myutant Cry"]]]],
    ["music","Dal palcoscenico all'orchestra","Confronto tematico fra famiglie musicali.",[
      ["Le cantanti",["Aria the Melodious Diva","Elegy the Melodious Diva","Mozarta the Melodious Maestra"]],
      ["Gli strumenti",["Symphonic Warrior Guitaar","Symphonic Warrior Miccs","Symphonic Warrior Basses"]],
      ["Il concerto",["Orcust Harp Horror","Orcust Cymbal Skeleton","Orcustrion"]]]]
  ];
  for(const [id,name,description,groups] of imaginationStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"imagination-"+id,name,description,chapters});
    exhibitions.push({id:"imagination-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"imagination-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["elders","Gli dei di Lovecraft",["Elder Entity N'tss","Elder Entity Norden","Old Entity Cthugua","Old Entity Hastorr","Outer Entity Azathot","Outer Entity Nyarla"]],
    ["books","Libri proibiti",["Forbidden Apocrypha","Spellbook of Secrets","Book of Moon","Book of Eclipse"]],
    ["physics","Fisici e astronomi",["D/D Savant Newton","D/D Savant Kepler","D/D Savant Galilei","D/D Savant Copernicus","D/D Savant Einstein"]],
    ["experiments","Esperimenti mostruosi",["Myutant Evolution Lab","Kozaky","Magical Scientist","Giant Kozaky"]],
    ["strings","Strumenti a corda",["Orcust Harp Horror","Symphonic Warrior Guitaar","Symphonic Warrior Basses"]],
    ["percussion","Percussioni",["Orcust Cymbal Skeleton","Symphonic Warrior Drumss"]],
    ["machines","Macchine del tempo",["Time Thief Redoer","Time Machine","Time Wizard","Time Thief Regulator"]]
  ])exhibitions.push({id:"imagination-micro-"+id,group:"Arte e cultura",name,description:"Selezione comparativa; non implica una storia condivisa.",match:exactNames(names),editorial:true});
  const cosmologyStudies=[
    ["geometry","Geometria dell'impossibile","Tindangle combina riferimenti ai segugi di Tindalos e alla geometria. Fonte: https://yugipedia.com/wiki/Tindangle",[
      ["Angoli e poliedri",["Tindangle Acute Cerberus","Tindangle Base Gardna","Tindangle Angel"]],
      ["Geometria del triangolo",["Gergonne's End","Nagel's Protection","Morley's Shield","Lemoine Point"]],
      ["Percorsi e triangolazioni",["Euler's Circuit","Tindangle Delaunay"]],
      ["Orrore cosmico",["Tindangle Hound","Tindangle Dholes","Tindangle Jhrelth"]]]],
    ["hermetic","Ermetismo e sapienza magica","Il nome Magistus richiama Ermete Trismegisto. Fonte: https://yugipedia.com/wiki/Magistus",[
      ["I maghi",["Zoroa, the Magistus of Flame","Rilliona, the Magistus of Verre","Endymion, the Magistus of Mastery","Crowley, the Magistus of Grimoires"]],
      ["Gli spiriti",["Ninaruru, the Magistus Glass Goddess","Vahram, the Magistus Divinity Dragon","Aiwass, the Magistus Spell Spirit"]],
      ["Le arti magiche",["Trismagistus","Magistus Invocation","Magistus Theurgy"]]]],
    ["horus","I quattro figli di Horus","Riferimenti alle divinità associate ai vasi canopi. Fonte: https://yugipedia.com/wiki/Horus",[
      ["I quattro custodi",["Imsety, Glory of Horus","Duamutef, Blessing of Horus","Hapi, Guidance of Horus","Qebehsenuef, Protection of Horus"]],
      ["Il sepolcro",["King's Sarcophagus","Walls of the Imperial Tomb","Canopic Protector"]],
      ["La divinità",["Horus the Black Flame Deity","Horus the Black Flame Dragon LV8"]]]],
    ["dystopia","Futuri industriali","Confronto curatoriale fra ambienti industriali e macchine ostili.",[
      ["La fabbrica",["Dark Factory of Mass Production","Ancient Gear Factory","Machine Assembly Line"]],
      ["La sorveglianza",["System Down","Cyber Network","Firewall Dragon"]],
      ["La rovina",["World Legacy's Collapse","Dark Hole","Destruction of Destiny"]]]]
  ];
  for(const [id,name,description,groups] of cosmologyStudies){
    const chapters=groups.map(([title,names])=>[title,"Carte selezionate: "+names.join(", ")+".",exactNames(names)]);
    journeys.push({id:"cosmology-"+id,name,description,chapters});
    exhibitions.push({id:"cosmology-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"cosmology-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["triangles","Geometria del triangolo",["Gergonne's End","Nagel's Protection","Morley's Shield","Lemoine Point"]],
    ["canopic","I custodi dei vasi canopi",["Imsety, Glory of Horus","Duamutef, Blessing of Horus","Hapi, Guidance of Horus","Qebehsenuef, Protection of Horus"]],
    ["hermetic","Gli spiriti dei Magistus",["Aiwass, the Magistus Spell Spirit","Vahram, the Magistus Divinity Dragon","Ninaruru, the Magistus Glass Goddess"]],
    ["space","Esploratori dello spazio",["Kozmo Farmgirl","Kozmo Tincan","Kozmo Sliprider","Kozmo Dark Destroyer"]],
    ["metaphys","Corpi trascendenti",["Metaphys Horus","Metaphys Daedalus","Metaphys Nephthys","Metaphys Tyrant Dragon"]],
    ["apocalypse","Immagini della fine",["Final Destiny","Dark Hole","Armageddon Knight","World Legacy's Collapse"]]
  ])exhibitions.push({id:"cosmology-micro-"+id,group:"Arte e cultura",name,description:"Selezione comparativa di carte; non implica una storia comune.",match:exactNames(names),editorial:true});
  const identityStudies=[
    ["perpetua","Perpetua: una vita fuori dal tempo","Fonte: https://yugipedia.com/wiki/Time_Thief",[
      ["Infanzia e adolescenza","Due salvataggi in momenti diversi.",["Time Thief Hack","Time Thief Flyback"]],
      ["Incontrare se stessa","La giovane Perpetua riceve aiuto dalla propria versione adulta.",["Time Thief Adjuster","Time Thief Perpetua"]],
      ["La missione","La tecnologia temporale e il lavoro della squadra.",["Time Thief Startup","Time Thief Power Reserve","Time Thief Retrograde"]]]],
    ["dream","Le porte dei sogni","Riferimenti alle porte di corno e avorio e alle divinità oniriche greco-romane. Fonte: https://yugipedia.com/wiki/Dream_Mirror",[
      ["Due porte","Due mondi opposti.",["Dream Mirror of Joy","Dream Mirror of Terror"]],
      ["Il doppio","Le due forme di Ikelos.",["Ikelos, the Dream Mirror Mara","Ikelos, the Dream Mirror Sprite","Dream Mirror Hypnagogia"]],
      ["La figura del sogno","Le forme di Oneiros.",["Oneiros, the Dream Mirror Erlking","Oneiros, the Dream Mirror Tormentor"]]]],
    ["number","Il codice della realtà","Numeron e il potere di riscrivere il duello in ZEXAL. Fonte: https://yugipedia.com/wiki/Numeron",[
      ["Le quattro porte","La sequenza numerica.",["Number 1: Numeron Gate Ekam","Number 2: Numeron Gate Dve","Number 3: Numeron Gate Trini","Number 4: Numeron Gate Catvari"]],
      ["La rete","Il codice e la convocazione.",["Numeron Network","Numeron Calling"]],
      ["Oltre il mille","Le forme Numerounius.",["Number C1000: Numerounius","Number iC1000: Numerounius Numerounia"]]]],
    ["memory","Memoria, perdita e ritorno","Confronto tematico, non una trama condivisa.",[
      ["Ricordo", "Carte che evocano la memoria.",["Memory of an Adversary","Memories of Hope","Memory Loss"]],
      ["Ritorno", "Carte associate al recupero del passato.",["Monster Reborn","Time Machine","Rebirth Judgment"]],
      ["Oblio", "Carte associate alla cancellazione.",["Mind Crush","Mind Drain","Memory Loss"]]]]
  ];
  for(const [id,name,description,groups] of identityStudies){
    const chapters=groups.map(([title,note,names])=>[title,note,exactNames(names)]);
    journeys.push({id:"identity-study-"+id,name,description,chapters});
    exhibitions.push({id:"identity-show-"+id,group:"Arte e cultura",name,description,editorial:true,journey:"identity-study-"+id,match:c=>chapters.some(ch=>ch[2](c))});
  }
  for(const [id,name,names] of [
    ["perpetua","Le età di Perpetua",["Time Thief Hack","Time Thief Flyback","Time Thief Adjuster","Time Thief Perpetua","Time Thief Startup"]],
    ["dream","Sogni veri e falsi",["Dream Mirror of Joy","Dream Mirror of Terror","Dream Mirror Hypnagogia"]],
    ["gates","Le quattro porte Numeron",["Number 1: Numeron Gate Ekam","Number 2: Numeron Gate Dve","Number 3: Numeron Gate Trini","Number 4: Numeron Gate Catvari"]],
    ["memory","Frammenti di memoria",["Memory of an Adversary","Memories of Hope","Memory Loss"]],
    ["double","Doppi e imitazioni",["Copycat","Doppelwarrior","Clone Duplication","The Dark - Hex-Sealed Fusion"]],
    ["time","Orologi e ritorni",["Time Machine","Time Wizard","Time Thief Retrograde","Time Thief Flyback"]]
  ])exhibitions.push({id:"identity-micro-"+id,group:"Arte e cultura",name,description:"Selezione curatoriale di carte.",match:exactNames(names),editorial:true});
  const visualLinks=[
    ["Gagagigo","Familiar-Possessed - Eria","L'apparizione è segnalata nella prima illustrazione della carta.","https://yugipedia.com/wiki/Card_Trivia%3AFamiliar-Possessed_-_Eria"],
    ["Gagagigo","Subspace Battle","La fonte individua Gagagigo tra le figure della scena.","https://yugipedia.com/wiki/Card_Artworks%3ASubspace_Battle"],
    ["Gogiga Gagagigo","Oath of Companionship","La fonte riconosce questa forma nell'illustrazione.","https://yugipedia.com/wiki/Card_Trivia%3AOath_of_Companionship"],
    ["Marauding Captain","Oath of Companionship","La fonte riconosce il capitano nella stessa scena.","https://yugipedia.com/wiki/Card_Trivia%3AOath_of_Companionship"],
    ...["Mistake","Mistaken Accusation","Mistaken Arrest","Shared Ride","Tour Bus From the Underworld","Tour Bus To Forbidden Realms"].map(name=>["Sangan",name,"Il personaggio è identificato nell'immagine dalla fonte.",trivia("Sangan")]),
    ...["Goblin of Greed","Supply","Jar of Greed"].map(name=>[name,"Goblin Thief","La figura o un suo oggetto caratteristico è riconosciuto nella scena.",trivia("Goblin Thief")]),
    ["Goblin of Greed","The Forceful Checkpoint","Il goblin compare nella scena del controllo.",trivia("Goblin Thief")],
    ["Eria the Water Charmer","Gigobyte","La creatura accompagna Eria nell'illustrazione.",trivia("Eria the Water Charmer")],
    ["Eria the Water Charmer","Spiritual Water Art - Aoi","Eria è riconosciuta nella scena.",trivia("Eria the Water Charmer")],
    ["Wynn the Wind Charmer","Petit Dragon","Il piccolo drago è il familiare raffigurato con Wynn.",trivia("Wynn the Wind Charmer")],
    ["Wynn the Wind Charmer","Spiritual Wind Art - Miyabi","La fonte riconosce Wynn nell'immagine.",trivia("Wynn the Wind Charmer")],
    ["Aussa the Earth Charmer","Archfiend Marmot of Nefariousness","Il familiare compare accanto ad Aussa.",trivia("Aussa the Earth Charmer")],
    ["Aussa the Earth Charmer","Spiritual Earth Art - Kurogane","L'immagine è associata ad Aussa.",trivia("Aussa the Earth Charmer")],
    ["Hiita the Fire Charmer","Fox Fire","Il familiare raffigurato accanto a Hiita.",trivia("Hiita the Fire Charmer")],
    ["Hiita the Fire Charmer","Spiritual Fire Art - Kurenai","La fonte riconosce Hiita nell'illustrazione.",trivia("Hiita the Fire Charmer")],
    ...["Magician Navigation","Dark Magic Inheritance","Magician's Salvation","The Dark Magicians"].flatMap(name=>["Dark Magician","Dark Magician Girl"].map(figure=>[figure,name,"La fonte identifica entrambi i maghi nella scena.",trivia(name)])),
    ...["Dark Burning Attack","Dark Burning Magic","Dark Magical Curtain","Magicians' Combination","Magicians' Defense","Bond Between Teacher and Student"].map(name=>["Dark Magician Girl",name,"La fonte identifica l'allieva nell'immagine.",trivia("Dark Magician Girl")])
  ];
  const narrativeLinks=[
    ["Goblin Thief","The Forceful Checkpoint","La fonte ricostruisce le due scene come episodi collegati.",trivia("Goblin Thief")],
    ["Tour Bus From the Underworld","Tour Bus To Forbidden Realms","Entrambe appartengono al racconto del viaggio di Sangan secondo la fonte.",trivia("Sangan")],
    ["Shared Ride","Mistaken Arrest","Due scene associate alle disavventure di Sangan.",trivia("Sangan")],
    ["Mistake","Mistaken Accusation","Scene incluse nella stessa ricostruzione narrativa comunitaria.",trivia("Sangan")],
    ["Mistaken Accusation","Mistaken Arrest","Scene collegate alla vicenda di Sangan.",trivia("Sangan")]
  ];
  // Exact, unambiguous title matches only. Quoted labels can still be ambiguous
  // between a card and an archetype; those matches are not asserted as references.
  const titleKey=s=>String(s||"").normalize("NFKC").replace(/[‘’]/g,"'").replace(/[‐‑–—]/g,"-").replace(/\s+/g," ").trim().toLowerCase();
  function relationIndex(cards){
    const titles=new Map(),byId=new Map(),archetypesByName=new Map(),out=new Map(),incoming=new Map(),firstSets=new Map();
    const add=(map,key,value)=>{if(!map.has(key))map.set(key,new Set());map.get(key).add(value)};
    for(const c of cards){
      const id=String(c.id);byId.set(id,c);
      for(const name of [c.name,c.englishName])if(name)add(titles,titleKey(name),id);
      if(c.archetype)add(archetypesByName,titleKey(c.archetype),id);
      if(c.firstSet&&c.releaseDate)add(firstSets,c.firstSet,id);
    }
    for(const c of cards){
      const id=String(c.id),text=[c.effectText,c.pendulumText,c.description].filter(Boolean).join("\n");
      for(const m of text.matchAll(/"([^"\r\n]{2,130})"|“([^”\r\n]{2,130})”|«([^»\r\n]{2,130})»/g)){
        const key=titleKey(m[1]||m[2]||m[3]),ids=titles.get(key);
        if(!ids||ids.size!==1||archetypesByName.has(key))continue;
        const target=ids.values().next().value;if(target===id)continue;
        add(out,id,target);add(incoming,target,id);
      }
    }
    function editorialIndex(links){
    const visual=new Map();
    for(const [a,b,note,url] of links){
      const aa=titles.get(titleKey(a)),bb=titles.get(titleKey(b));
      if(aa?.size!==1||bb?.size!==1)continue;
      const x=aa.values().next().value,y=bb.values().next().value;
      if(x===y)continue;
      for(const [from,to] of [[x,y],[y,x]]){if(!visual.has(from))visual.set(from,[]);visual.get(from).push({card:byId.get(to),note,url})}
    }return visual;}
    const visual=editorialIndex(visualLinks),narrative=editorialIndex(narrativeLinks);
    const resolve=ids=>[...(ids||[])].map(id=>byId.get(id)).filter(Boolean);
    const sorted=xs=>xs.sort(dateSort);
    function groups(card){
      const id=String(card.id);
      return [
        ...(narrative.has(id)?[{id:"narrative",name:"Scene narrative collegate",note:"Episodi della medesima vicenda secondo fonti secondarie. Non sono necessariamente consecutivi.",cards:narrative.get(id).map(v=>v.card),evidence:narrative.get(id)}]:[]),
        ...(visual.has(id)?[{id:"visual",name:"Presenze nelle illustrazioni",note:"Connessioni editoriali segnalate nelle fonti comunitarie, distinte dai riferimenti testuali.",cards:visual.get(id).map(v=>v.card),evidence:visual.get(id)}]:[]),
        {id:"out",name:"Titoli citati",note:"Nomi completi tra virgolette nel testo disponibile, corrispondenti a una sola carta del catalogo.",cards:sorted(resolve(out.get(id)))},
        {id:"in",name:"Carte che citano questa carta",note:"Corrispondenze nominali inverse individuate nel testo delle altre carte.",cards:sorted(resolve(incoming.get(id)))},
        {id:"family",name:"Stesso archetipo",note:"Appartenenza ricavata dal campo archetipo; non è una prova di relazione narrativa.",cards:sorted(resolve(archetypesByName.get(titleKey(card.archetype))).filter(c=>String(c.id)!==id))},
        {id:"set",name:"Stessa prima espansione",note:"Prima pubblicazione documentata nello stesso prodotto TCG; relazione storica, non narrativa.",cards:sorted(resolve(firstSets.get(card.releaseDate?card.firstSet:"")).filter(c=>String(c.id)!==id))}
      ];
    }
    return {byId,groups,edges:[...out.values()].reduce((n,s)=>n+s.size,0),visualEdges:[...visual.values()].reduce((n,s)=>n+s.length,0)/2,narrativeEdges:[...narrative.values()].reduce((n,s)=>n+s.length,0)/2};
  }
  const dateSort=(a,b)=>(a.releaseDate||"9999").localeCompare(b.releaseDate||"9999")||a.name.localeCompare(b.name,"it");
  const year=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||"")?d.slice(0,4):"";
  const promo=e=>/promo|participation|sneak peek|tournament|championship|prize|giveaway/i.test(e.set||"");
  function groupBy(items,key) { const map=new Map();for(const x of items){const k=key(x);if(!map.has(k))map.set(k,[]);map.get(k).push(x)}return map; }
  function index(catalog) {
    const cards=catalog.cards.slice().sort(dateSort);
    function lazy(obj,key,compute){Object.defineProperty(obj,key,{enumerable:true,configurable:true,get(){const value=compute();Object.defineProperty(obj,key,{value,enumerable:true});return value}});return obj}
    const matches=new WeakMap();
    const select=match=>{if(!matches.has(match))matches.set(match,cards.filter(match));return matches.get(match)};
    const result={cards,shows:exhibitions.map(e=>lazy({...e},"cards",()=>select(e.match))),
      journeys:journeys.map(j=>({...j,chapters:j.chapters.map(([name,description,match])=>lazy({name,description},"cards",()=>select(match)))}))};
    lazy(result,"sets",()=>{const sets=new Map();for(const c of cards)for(const name of new Set((c.editions||[]).map(e=>e.set))){if(!sets.has(name))sets.set(name,[]);sets.get(name).push(c)}return sets});
    lazy(result,"years",()=>groupBy(catalog.expansions,e=>year(e.date)));
    lazy(result,"variants",()=>cards.filter(c=>new Set(c.printIds||[]).size>1));
    lazy(result,"reprints",()=>cards.filter(c=>new Set((c.editions||[]).map(e=>e.set)).size>1));
    lazy(result,"promos",()=>cards.filter(c=>(c.editions||[]).some(promo)));
    lazy(result,"relations",()=>relationIndex(cards));
    return result;
  }
  let cachedCatalog,cached,mode="shows",chosen="",filter="",limit=60;
  let gallerySort="featured",galleryLimit=12,journeyView="chapters";
  let showGroup="Tutte",cardLayout="grid",cardColumns=0, galleryLayout="grid";
  try{galleryLayout=localStorage.getItem("duello-museum-gallery")||"grid"}catch{}
  try{cardLayout=localStorage.getItem("duello-museum-layout")||"grid";cardColumns=Math.max(0,Math.min(8,Number(localStorage.getItem("duello-museum-columns")||localStorage.getItem("duello-search-columns"))||0))}catch{}
  function gridZoom(grid,root){
    let gesture=null,suppress=0,wheel=0;
    const current=()=>cardColumns||getComputedStyle(grid).gridTemplateColumns.split(" ").length||2;
    const apply=()=>{if(cardColumns)grid.style.setProperty("--museum-columns",cardColumns);};
    const resize=(n,anchor)=>{const top=anchor?.getBoundingClientRect().top;cardColumns=Math.max(1,Math.min(8,n));apply();if(anchor)root.scrollTop+=anchor.getBoundingClientRect().top-top;try{localStorage.setItem("duello-museum-columns",String(cardColumns))}catch{}};
    const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
    const anchor=(x,y)=>document.elementFromPoint(x,y)?.closest(".museum-gridcard")||[...grid.children].sort((a,b)=>Math.abs(a.getBoundingClientRect().top-y)-Math.abs(b.getBoundingClientRect().top-y))[0];
    grid.addEventListener("touchstart",e=>{if(e.touches.length!==2)return;const [a,b]=e.touches;gesture={d:dist(e.touches),n:current(),anchor:anchor((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)};e.preventDefault()},{passive:false});
    grid.addEventListener("touchmove",e=>{if(!gesture||e.touches.length!==2)return;e.preventDefault();const n=Math.max(1,Math.min(8,Math.round(gesture.n*gesture.d/Math.max(1,dist(e.touches)))));if(n!==current())resize(n,gesture.anchor)},{passive:false});
    const end=e=>{if(gesture&&e.touches.length<2){gesture=null;suppress=performance.now()+350}};
    grid.addEventListener("touchend",end);grid.addEventListener("touchcancel",end);
    grid.addEventListener("click",e=>{if(gesture||performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation()}},true);
    grid.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();if(performance.now()-wheel<110)return;wheel=performance.now();resize(current()+(e.deltaY>0?1:-1),anchor(e.clientX,e.clientY))},{passive:false});
    apply();return resize;
  }
  const num=n=>n.toLocaleString("it-IT");
  const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
  function button(txt,fn,cls="secondary"){const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b}
  function link(label,url){const a=el("a","museum-source",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
  const faceVisibility=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){faceVisibility.unobserve(entry.target);entry.target.loadFace?.()}},{rootMargin:"180px"});
  function render(root,catalog,actions){
    root.querySelectorAll(".museum-face-shell").forEach(n=>faceVisibility?.unobserve(n));actions.clearFaces?.(root);root.replaceChildren();
    const hero=el("header","museum-hero"),heading=el("div");
    heading.append(el("h1","","Museo storico"),el("p","","Esplora la storia del catalogo, i suoi universi e le tracce delle diverse epoche."));
    hero.append(heading);root.append(hero);
    if(!catalog){root.append(el("p","museum-empty",actions.state==="error"?"Catalogo non disponibile. Ricarica la pagina per riprovare.":"Caricamento del catalogo…"));return;}
    if(cachedCatalog!==catalog){cachedCatalog=catalog;cached=index(catalog)}
    const d=cached;
    const metrics=el("div","museum-hero-metrics");for(const [n,label] of [[d.shows.length,"Mostre"],[d.journeys.length,"Percorsi"],[d.journeys.reduce((n,j)=>n+j.chapters.length,0),"Capitoli"]]){const m=el("div");m.append(el("strong","",num(n)),el("small","",label));metrics.append(m)}hero.append(metrics);
    const nav=el("nav","museum-tabs");
    const reset=(next,id="")=>{if(next==="journeys"&&id&&!id.includes("/")&&id!==chosen.split("/")[0])journeyView="chapters";mode=next;chosen=id;filter="";limit=60;galleryLimit=12;render(root,catalog,actions)};
    for(const [id,title] of [["shows","Mostre"],["journeys","Percorsi"],["atlas","Atlante relazioni"],["timeline","Cronologia TCG"],["prints","Stampe e ristampe"],["families","Archetipi"]]){
      const b=button(title,()=>reset(id));b.setAttribute("aria-pressed",String(mode===id));nav.append(b);
    }
    root.append(nav);
    const content=el("div","museum-content");root.append(content);
    const toolbar=el("div","museum-toolbar");content.append(toolbar);
    const input=el("input");input.type="search";input.placeholder=mode==="timeline"&&!chosen?"Cerca un'espansione…":mode==="shows"&&!chosen?"Cerca una mostra…":mode==="families"&&!chosen?"Cerca un archetipo…":mode==="atlas"&&!chosen?"Cerca una carta per nome o ID…":mode==="journeys"&&!chosen?"Cerca un percorso…":"Cerca nei risultati…";input.value=filter;input.setAttribute("aria-label",input.placeholder);
    const body=el("div");content.append(body);
    toolbar.append(input);
    const sources=el("footer","museum-sources");sources.append(el("span","","Fonti: metadati del catalogo YGOPRODeck. Le mostre esplorative sono selezioni editoriali, non ricostruzioni ufficiali."),link("Database ufficiale TCG","https://www.db.yugioh-card.com/yugiohdb/?request_locale=it"));root.append(sources);
    function italianFace(c,small=false){
      const wrap=el("div","museum-face-shell");wrap.setAttribute("aria-label",c.name);
      const load=()=>{if(wrap.isConnected&&!wrap.firstChild)wrap.append(actions.face(c,small))};
      if(faceVisibility)faceVisibility.observe(wrap);else requestAnimationFrame(load);
      wrap.loadFace=load;return wrap
    }
    function showCards(title,description,cards){
      body.append(el("h2","museum-title",title));if(description)body.append(el("p","museum-note",description));
      const matches=cards.filter(c=>norm([c.name,c.englishName,c.archetype,c.id].join(" ")).includes(norm(filter)));
      const tools=el("div","museum-actions");tools.append(el("span","",num(matches.length)+" carte"));
      if(matches.length)tools.append(button("Sfoglia",()=>actions.open(matches,title,0)),button("Salva come collezione",()=>actions.save(matches,title),"primary"));
      if(matches.length){for(const [id,label] of [["grid","Griglia"],["carousel","Carosello"],["list","Elenco"]]){const toggle=button(label,()=>{cardLayout=id;try{localStorage.setItem("duello-museum-layout",id)}catch{}paint()});toggle.setAttribute("aria-pressed",String(cardLayout===id));tools.append(toggle)}}
      body.append(tools);
      if(cardLayout==="carousel"&&matches.length){
        const track=el("div","museum-cardcarousel");body.append(track);
        for(const [i,c] of matches.slice(0,limit).entries()){const b=button("",()=>actions.open(matches,title,i),"museum-gridcard");b.setAttribute("aria-label",c.name);b.append(italianFace(c));track.append(b)}
        carouselControls(track,tools);if(matches.length>limit)body.append(button("Mostra altre carte",()=>{const left=track.scrollLeft;limit+=60;paint();body.querySelector(".museum-cardcarousel").scrollLeft=left}));return;
      }
      if(cardLayout==="grid"&&matches.length){
        const grid=el("div","museum-imagegrid");body.append(grid);
        for(const [i,c] of matches.slice(0,limit).entries()){
          const b=button("",()=>actions.open(matches,title,i),"museum-gridcard");b.setAttribute("aria-label",c.name);b.title=c.name;
          b.append(italianFace(c));
          grid.append(b);
        }
        const resize=gridZoom(grid,root);
        tools.append(button("−",()=>resize((cardColumns||getComputedStyle(grid).gridTemplateColumns.split(" ").length)+1)),button("+",()=>resize((cardColumns||getComputedStyle(grid).gridTemplateColumns.split(" ").length)-1)));
        if(matches.length>limit)body.append(button("Mostra altre carte",()=>{limit+=60;paint()}));return;
      }
      const list=el("div","museum-cardlist");
      for(const [i,c] of matches.slice(0,limit).entries()){
        const row=el("div","museum-cardrow"),main=button(c.name,()=>actions.open(matches,title,i),"museum-cardname");
        const info=el("span","museum-cardmeta",[c.releaseDate||"Data non disponibile",c.firstSet,c.archetype].filter(Boolean).join(" · "));
        const identity=el("div","museum-cardidentity");
        if(c.thumbnail){const wrap=el("div","museum-thumb");wrap.append(italianFace(c,true));identity.append(wrap)}
        identity.append(main);const rowActions=el("div","museum-row-actions");rowActions.append(button("Relazioni",()=>reset("atlas",String(c.id)),"secondary"));if(c.source)rowActions.append(link("Scheda ufficiale",c.source));row.append(identity,info,rowActions);list.append(row);
      }
      if(!matches.length)list.append(el("p","museum-empty","Nessuna carta corrispondente."));
      body.append(list);
      if(matches.length>limit)body.append(button("Mostra altre carte",()=>{limit+=60;paint()}));
    }
    function carouselControls(track,tools){
      const move=n=>track.scrollBy({left:n*Math.max(160,track.clientWidth*.8),behavior:"smooth"});
      const prev=button("‹",()=>move(-1)),next=button("›",()=>move(1));prev.setAttribute("aria-label","Scorri indietro");next.setAttribute("aria-label","Scorri avanti");tools.append(prev,next);
    }
    function galleryItems(items){
      const bar=el("div","museum-gallerybar"),sort=el("select");sort.setAttribute("aria-label","Ordina raccolte");
      for(const [id,label] of [["featured","Ordine curatoriale"],["az","Titolo A–Z"],["size","Più carte"]]){const opt=el("option","",label);opt.value=id;sort.append(opt)}sort.value=gallerySort;sort.onchange=()=>{gallerySort=sort.value;galleryLimit=12;paint()};
      bar.append(el("span","",num(items.length)+" raccolte"),sort);body.append(bar);
      return [...items].sort((a,b)=>gallerySort==="az"?a.name.localeCompare(b.name,"it"):gallerySort==="size"?b.cards.length-a.cards.length:0);
    }
    function galleryMore(total){if(total>galleryLimit)body.append(button("Mostra altre raccolte · "+galleryLimit+"/"+total,()=>{galleryLimit+=12;paint()}))}
    function gallery(container){
      const bar=el("div","museum-gallerybar");
      for(const [id,label] of [["grid","Griglia"],["carousel","Carosello"]]){const b=button(label,()=>{galleryLayout=id;try{localStorage.setItem("duello-museum-gallery",id)}catch{}paint()});b.setAttribute("aria-pressed",String(galleryLayout===id));bar.append(b)}
      if(galleryLayout==="carousel"){container.classList.add("museum-gallerycarousel");carouselControls(container,bar)}
      body.append(bar,container);
    }
    function tile(title,subtitle,count,click,kind,cards=[]){
      const b=button("",click,"museum-tile");if(kind)b.append(el("span","museum-category",kind));
      const previews=el("div","museum-preview");for(const c of cards.filter(c=>c.thumbnail).slice(0,3)){previews.append(italianFace(c,true))}if(previews.children.length)b.append(previews);
      b.append(el("h3","",title),el("p","",subtitle.replace(/\s*(?:Fonte(?: ufficiale)?|Profili ufficiali):\s*https?:\/\/\S+/gi,"")),el("span","museum-count",count));return b;
    }
    const unique=cards=>[...new Map(cards.map(c=>[c.id,c])).values()];
    function relationTile(c){
      const b=button("",()=>reset("atlas",String(c.id)),"atlas-card");
      if(c.thumbnail){const wrap=el("div","museum-thumb");wrap.append(italianFace(c,true));b.append(wrap)}
      const text=el("span","atlas-cardtext");text.append(el("strong","",c.name),el("small","",[c.archetype,c.releaseDate].filter(Boolean).join(" · ")));b.append(text);return b;
    }
    function showAtlas(){
      const card=d.relations.byId.get(chosen);
      if(!card){
        body.append(el("p","museum-note",[num(d.relations.edges)+" riferimenti nominali",num(d.relations.visualEdges)+" legami iconografici",num(d.relations.narrativeEdges)+" legami narrativi"].join(" · ")+". Seleziona una carta per esplorare i collegamenti."));
        const q=norm(filter),matches=d.cards.filter(c=>!q||norm([c.name,c.englishName,c.id,c.archetype].join(" ")).includes(q));
        const grid=el("div","atlas-grid");for(const c of matches.slice(0,limit))grid.append(relationTile(c));body.append(grid);
        if(!matches.length)body.append(el("p","museum-empty","Nessuna carta trovata."));
        if(matches.length>limit)body.append(button("Mostra altre carte",()=>{limit+=60;paint()}));
        return;
      }
      const head=el("header","atlas-focus");
      if(card.thumbnail){const wrap=el("div","museum-thumb");wrap.append(italianFace(card,true));head.append(wrap)}
      const info=el("div");info.append(el("h2","museum-title",card.name),el("p","museum-note",[card.releaseDate||"Data non documentata",card.archetype,card.firstSet].filter(Boolean).join(" · ")));
      const actionsEl=el("div","museum-actions");actionsEl.append(button("Apri carta",()=>actions.open([card],card.name,0)));if(card.source)actionsEl.append(link("Fonte ufficiale",card.source));info.append(actionsEl);head.append(info);body.append(head);
      for(const group of d.relations.groups(card)){
        const matches=group.cards.filter(c=>norm([c.name,c.englishName,c.id,c.archetype].join(" ")).includes(norm(filter)));
        const section=el("section","atlas-group"),heading=el("h3","",group.name);heading.append(el("span","",num(matches.length)));section.append(heading,el("p","museum-note",group.note));
        const grid=el("div","atlas-grid");for(const c of matches.slice(0,limit))grid.append(relationTile(c));section.append(grid);
        if(group.evidence){const evidence=el("div","atlas-evidence");for(const e of group.evidence.filter(e=>matches.includes(e.card))){const row=el("p","museum-note");row.append(el("strong","",e.card.name+" · "),el("span","",e.note+" "),link("Fonte comunitaria",e.url));evidence.append(row)}section.append(evidence)}
        if(!matches.length)section.append(el("p","museum-note","Nessun collegamento trovato."));
        if(matches.length) {const buttons=el("div","museum-actions");buttons.append(button("Sfoglia",()=>actions.open(matches,group.name+" · "+card.name,0)),button("Salva raccolta",()=>actions.save(matches,group.name+" · "+card.name)));if(matches.length>limit)buttons.append(button("Mostra altre",()=>{limit+=60;paint()}));section.append(buttons)}
        body.append(section);
      }
      const paths=d.journeys.filter(j=>j.chapters.some(ch=>ch.cards.some(c=>c.id===card.id)));
      if(paths.length){const section=el("section","atlas-group");section.append(el("h3","","Percorsi editoriali"));for(const path of paths)section.append(button(path.name,()=>reset("journeys",path.id)));body.append(section)}
    }
    function showJourneys(){
      const [pathId,chNo]=chosen.split("/"),path=d.journeys.find(j=>j.id===pathId);
      if(!path){
        const grid=el("div","museum-grid");for(const p of d.journeys.filter(p=>!filter||norm([p.name,p.description,...p.chapters.flatMap(ch=>[ch.name,ch.description])].join(" ")).includes(norm(filter))).slice(0,galleryLimit)){const cards=unique(p.chapters.flatMap(ch=>ch.cards));grid.append(tile(p.name,p.description,p.chapters.length+" capitoli · "+num(cards.length)+" carte",()=>reset("journeys",p.id),"Percorso tematico",cards))}if(!grid.children.length)grid.append(el("p","museum-empty","Nessun percorso trovato."));gallery(grid);galleryMore(d.journeys.filter(p=>!filter||norm([p.name,p.description,...p.chapters.flatMap(ch=>[ch.name,ch.description])].join(" ")).includes(norm(filter))).length);return;
      }
      if(chNo!==undefined&&path.chapters[Number(chNo)]){const ch=path.chapters[Number(chNo)],nav=el("div","museum-actions");nav.append(button("← "+path.name,()=>reset("journeys",path.id)));if(Number(chNo)>0)nav.append(button("Capitolo precedente",()=>reset("journeys",path.id+"/"+(Number(chNo)-1))));if(Number(chNo)<path.chapters.length-1)nav.append(button("Capitolo successivo",()=>reset("journeys",path.id+"/"+(Number(chNo)+1))));if(path.source)nav.append(link(path.sourceLabel||"Riferimento ufficiale",path.source));body.append(nav);if(!ch.cards.length){body.append(el("h2","museum-title",ch.name),el("p","museum-note",ch.description),el("p","museum-empty","Le carte di questo capitolo non sono presenti nel catalogo disponibile. Consulta la fonte del percorso per approfondire."));return}showCards(ch.name,ch.description,ch.cards);return}
      const cards=unique(path.chapters.flatMap(ch=>ch.cards));
      const viewTools=el("div","museum-actions museum-journey-view");
      for(const [id,label] of [["chapters","Capitoli"],["all","Tutte le carte"]]){
        const b=button(label,()=>{journeyView=id;limit=60;paint()});
        b.setAttribute("aria-pressed",String(journeyView===id));viewTools.append(b)
      }
      body.append(viewTools);
      if(journeyView==="all"){showCards(path.name,path.description,cards);return}
      const cover=el("div","museum-detail-cover");for(const c of cards.filter(c=>c.thumbnail).slice(0,5)){cover.append(italianFace(c,true))}if(cover.children.length)body.append(cover);
      const related=d.shows.find(s=>s.journey===path.id);if(related)body.append(button("Esplora la mostra completa",()=>reset("shows",related.id)));
      body.append(el("h2","museum-title",path.name),el("p","museum-note",path.description));
      const tools=el("div","museum-actions");tools.append(el("span","",num(cards.length)+" carte distinte"));if(cards.length)tools.append(button("Salva tutto il percorso",()=>actions.save(cards,path.name),"primary"));if(path.source)tools.append(link(path.sourceLabel||"Riferimento ufficiale",path.source));body.append(tools);
      const list=el("div","journey-list");for(const [i,ch] of path.chapters.entries()){if(!norm([ch.name,ch.description,...ch.cards.map(c=>c.name+" "+(c.englishName||""))].join(" ")).includes(norm(filter)))continue;const section=el("section","journey-step"),marker=el("span","journey-marker",String(i+1));section.append(marker,tile(ch.name,ch.description,ch.cards.length?num(ch.cards.length)+" carte":"Non presente nel catalogo",()=>reset("journeys",path.id+"/"+i),"Capitolo",ch.cards));list.append(section)}if(!list.children.length)list.append(el("p","museum-empty","Nessun capitolo corrispondente."));gallery(list);
    }
    function paint(){
      body.querySelectorAll(".museum-face-shell").forEach(n=>faceVisibility?.unobserve(n));actions.clearFaces?.(body);body.replaceChildren();let q=norm(filter);
      if(mode==="shows"){
        const show=d.shows.find(s=>s.id===chosen);
        if(show){
          const intro=el("div","museum-curator-note");intro.append(el("strong","",show.editorial?"Selezione esplorativa":"Selezione per metadati"),el("p","",show.editorial?"La raccolta usa corrispondenze nominali e criteri editoriali, non conferma relazioni narrative o apparizioni nelle illustrazioni.":"Le carte sono selezionate usando tipo, categoria o archetipo presenti nel catalogo; possono esserci lacune nei metadati."));body.append(intro);
          if(show.journey)body.append(button("Visita il percorso a capitoli",()=>reset("journeys",show.journey),"primary"));
          showCards(show.name,show.description,show.cards);return
        }
        const categories=["Tutte",...new Set(d.shows.map(s=>s.group))];
        const filters=el("div","museum-filters");for(const group of categories){const b=button(group,()=>{showGroup=group;galleryLimit=12;paint()},"museum-filter");b.setAttribute("aria-pressed",String(group===showGroup));filters.append(b)}body.append(filters);
        const grid=el("div","museum-grid");
        const matches=galleryItems(d.shows.filter(s=>(showGroup==="Tutte"||s.group===showGroup)&&norm(s.name+" "+s.group+" "+s.description).includes(q)));
        for(const s of matches.slice(0,galleryLimit))grid.append(tile(s.name,s.description,num(s.cards.length)+" carte",()=>reset("shows",s.id),s.group+(s.editorial?" · Esplorativa":""),s.cards));
        if(!grid.children.length)grid.append(el("p","museum-empty","Nessuna mostra trovata."));gallery(grid);galleryMore(matches.length);
      }else if(mode==="atlas"){showAtlas();
      }else if(mode==="journeys"){showJourneys();
      }else if(mode==="timeline"){
        const set=catalog.expansions.find(e=>e.name===chosen);
        if(set){showCards(set.name,set.date?"Data TCG: "+set.date:"Data non documentata",(d.sets.get(set.name)||[]));return}
        const years=[...d.years.keys()].sort((a,b)=>(b||"0000").localeCompare(a||"0000"));
        let visible=0;
        for(const y of years){const sets=d.years.get(y).filter(e=>norm(e.name+" "+e.code+" "+e.date).includes(q)).sort((a,b)=>(a.date||"").localeCompare(b.date||"")||a.name.localeCompare(b.name));if(!sets.length)continue;
          visible+=sets.length;const section=el("section","museum-year"),title=el("h2","",y||"Data non disponibile");title.append(el("span","",num(sets.length)+" prodotti"));section.append(title);
          const list=el("div","museum-setlist");for(const e of sets){const b=button("",()=>reset("timeline",e.name),"museum-set");b.append(el("span","",e.name),el("small","",[e.date,e.code,num(d.sets.get(e.name)?.length||0)+" carte"].filter(Boolean).join(" · ")));list.append(b)}section.append(list);body.append(section);
        }if(!visible)body.append(el("p","museum-empty","Nessuna espansione trovata."));
      }else if(mode==="prints"){
        const groups=[["variants","Illustrazioni e varianti","Carte con più identificativi immagine nel catalogo; non tutte le varianti sono opere alternative.",d.variants],["reprints","Ristampe","Carte presenti in almeno due prodotti distinti.",d.reprints],["promos","Carte promozionali","Selezione indicativa ricavata dai nomi dei prodotti; non costituisce un elenco ufficiale completo.",d.promos]];
        const group=groups.find(g=>g[0]===chosen);if(group){showCards(group[1],group[2],group[3]);return}
        const grid=el("div","museum-grid");for(const [id,name,desc,cards] of groups.filter(g=>norm(g[1]+" "+g[2]).includes(q)))grid.append(tile(name,desc,num(cards.length)+" carte",()=>reset("prints",id),"",cards));body.append(grid);
      }else{
        const groups=groupBy(d.cards.filter(c=>c.archetype),c=>c.archetype);
        if(groups.has(chosen)){showCards(chosen,"Appartenenza secondo il campo archetipo del catalogo.",groups.get(chosen));return}
        const matches=[...groups].filter(([name])=>norm(name).includes(q)).sort((a,b)=>a[0].localeCompare(b[0],"it"));
        const grid=el("div","museum-familylist");for(const [name,cards] of matches.slice(0,limit))grid.append(button(name+" · "+num(cards.length),()=>reset("families",name),"museum-set"));body.append(grid);if(matches.length>limit)body.append(button("Mostra altri archetipi",()=>{limit+=60;paint()}));if(!matches.length)body.append(el("p","museum-empty","Nessun archetipo trovato."));
      }
    }
    if(chosen)toolbar.prepend(button("← Indietro",()=>reset(mode)));
    if(mode==="shows"&&!chosen)toolbar.append(el("span","museum-toolbar-note",num(d.shows.length)+" mostre"));
    if(mode==="journeys"&&!chosen)toolbar.append(el("span","museum-toolbar-note",num(d.journeys.length)+" percorsi · "+num(d.journeys.reduce((n,j)=>n+j.chapters.length,0))+" capitoli"));
    input.addEventListener("input",()=>{filter=input.value;limit=60;galleryLimit=12;paint()});
    paint();
  }
  function selectCard(id){mode="atlas";chosen=String(id);filter="";limit=60;}
  return {render,index,relationIndex,selectCard};
})();
