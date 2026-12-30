# VFXLab 3.8 — spațiu de lucru unificat


## Interfață refăcută (3.8)

Browser: biblioteca, scena și inspectorul rămân accesibile permanent pe desktop. Butoanele Efect / Personaj / Scenă derulează inspectorul la secțiune, fără să ascundă celelalte setări. Pe mobil, bara fixă Efecte / Scenă / Setări / NUI permite revenirea din orice panou. Selectarea unui efect revine la scenă; X și Escape închid panourile. Linkurile spre editor și arhiva veche se deschid separat. Pachetul complet FiveM este disponibil permanent în antet.

Editorul NUI nu pornește automat overlay-ul. Run afișează overlay-ul și închide editorul; Închide overlay și Escape îl opresc fără să șteargă sursa. Biblioteca nativă și setările au coloane separate și derulare independentă; butoanele Play / Stop rămân vizibile.

## Finisare Kinetic (3.8)

Aura superioară folosește arce scurte în jurul umerilor și antebrațelor, cu particule apropiate de corp. Sunt eliminate tijele lungi verticale și fumul de pe umeri. Gleznele păstrează comportamentul din 3.7. Nu se introduce încă o etapă nouă de erupție din teren la contact.

Toate cele cinci profiluri de încălțăminte Kinetic au chevroane cu vârful către degete și un bot luminos complet. Profilul desculț păstrează pernițele anatomice. Selectorul browser afișează acum categoria folosită efectiv la randare, inclusiv valoarea inițială Sport. Texturile celorlalte familii nu sunt schimbate în această versiune.

Testul `python3 footsteps/tests/kinetic-pattern.py` citește pixelii PNG-urilor și verifică orientarea profilului și alfa botului. Testul `node cloak/tests/workspace-browser.cjs` verifică navigarea reală în ambele variante browser, la desktop și mobil, plus revenirea din overlay-ul NUI.

## Kinetic Resonance — un singur efect combinat

Kinetic Drift și Ground Resonance sunt combinate în aceeași resursă VFXLab. În joc: `/vfxlab` → **Trails** → **Kinetic Resonance · Drift + Ground** → **Play & hide**, apoi mergi. Selectorul Auto păstrează detectarea încălțămintei existentă. `/vfxstop` oprește efectul. Nu sunt necesare alte resurse, SQL, conturi, reward sau taste globale noi.

La partea superioară: arce translucide auriu-cyan scurte pe umeri și antebrațe, plus particule mici care se desprind de umeri și antebrațe. La glezne: ceață energetică joasă, scântei și fire scurte care leagă piciorul de ultimul său contact cu solul. Urmele folosesc contururile anatomice existente și oglindire L/R, cu vârful în direcția gleznă–degete. Nu sunt markere GTA și nu se generează pași după un interval arbitrar.

Micro-aura este aproximată cu benzi și particule pe oase. Nu extrage conturul real al unei geci custom, nu refractă fundalul și nu modifică alpha, materialele sau hainele personajului. Pantalonii și restul corpului rămân curați. Browserul are o cameră inițială mai apropiată pentru acest efect; camera poate fi schimbată manual.

`footsteps/kinetic.js`, `styles.js`, `trail-core.js` și PNG-urile au aceiași octeți în browser și resource. Ambele adaptoare consumă aceleași quad-uri, UV-uri, culori și animații; în FiveM se folosesc aceleași triunghiuri texturate ca la Ember. Nu sunt folosite PTFX stock, shadere FXC, outline-uri SDK sau bloom disponibil doar în browser. Efectul din Lab este o previzualizare locală.

Verificarea compară comenzile efective ale adaptorului nativ simulat cu geometria Three.js, inclusiv culorile RGBA cuantizate la 8 biți. Teste: `node cloak/tests/kinetic-parity.cjs`, `node lab/tests/ember-auto-test.cjs`, `node lab/tests/step-styles.cjs`, `python3 lab/tests/run-lua.py`. Scena WebGL este verificată pe rig-urile M/F, repaus/mers și schimbare de efect. Limita este de 64 de quad-uri pentru aură plus cele zece urme; particulele au o limită fixă și se curăță la Stop, schimbare de model, teleportare sau salt de timp.

Această paritate a datelor nu este o validare pixel cu pixel în GTA. Hainele, oasele, animațiile, terenul, camera și compoziția culorilor diferă între motoare. Aspectul nativ necesită test în joc. Nu este declarată o valoare resmon măsurată.

### Actualizare după schimbarea manifestului

În consola serverului, oprește resursa. Înlocuiește întregul folder `fivemro_native_vfx_tester` cu cel din arhivă, apoi:

```text
refresh
ensure fivemro_native_vfx_tester
```

La oprire: `stop fivemro_native_vfx_tester`. **Refresh este necesar pentru a reciti lista scripturilor din manifest.** Toate cele 30 de intrări native și efectele anterioare rămân în același meniu.

## Predator inclus în aceeași resursă (3.6)

Predator este acum inclus în `fivemro_native_vfx_tester`, nu se mai instalează separat. Înlocuiește folderul resursei din 3.5 cu cel din arhivă și rulează `restart fivemro_native_vfx_tester` în consola serverului. Accesul existent `add_ace group.admin command.vfxlab allow` este suficient pentru test. Nu sunt necesare alte linii ensure, granturi, SQL, conturi sau recompense.

În joc: `/vfxlab` → categoria **Predator** → **Predator · Native cloak** → profil Adaptiv / Siluetă → **Activează și închide**. Butonul **Dezactivează** și `/vfxstop` opresc efectul propriu și restaurează opacitatea. **F7** sau `/predator` comută modul; `/predatormenu` deschide aceeași fereastră VFXLab cu Predator selectat. `/predatorstatus` afișează diagnosticul în F8/chat.

Acesta este testul nativ cu alpha dinamic și PTFX stock `core / ent_amb_foundry_heat_haze`, nu shaderul de refracție din browser. Adaptiv folosește alpha 0/51/102 pentru repaus/mers/alergare când PTFX pornește; Siluetă folosește 51/102/153. Dacă efectul termic nu este disponibil, alpha rămâne minimum 51. Conturul PTFX din jurul trunchiului nu coincide exact cu poligoanele hainelor sau accesoriilor.

Alpha urmărește ped-ul, arma curentă și obiectele atașate recursiv. Starea este sincronizată pentru observatorii aflați în raza configurată. Atacul întrerupe modul pentru 30 s, damage pentru 5 s; dacă rămâne armat, modul revine la expirare. Moartea, vehiculul și apa îl opresc. Stop curăță doar efectul propriu, păstrând redarea celorlalți jucători; oprirea resursei restaurează toate entitățile urmărite local și oprește PTFX-urile create de ea.

Configurația este în `predator/config.lua`. Modulul folosește nume și evenimente separate de Ember și de rendererul world, iar focusul NUI este deținut exclusiv de panoul VFXLab. Dacă ai instalat anterior resursa standalone `fivemro_predator_native`, oprește-o înainte de această versiune, pentru a evita două scripturi care modifică același alpha.

Verificări: teste Lua 5.4 pentru accesul VFXLab, meniu, rutarea a 29 de efecte, activare/dezactivare, profiluri, cooldown, observatori, accesorii, respawn și restaurare la Stop; test Chromium pentru categoria Predator, butoane, profil și status. Aceste verificări simulează API-urile FiveM. Nu s-a efectuat o rulare în GTA pentru această livrare; pornirea/aspectul PTFX necesită test în joc.

Pașii sunt incluși în același resource `fivemro_native_vfx_tester`, împreună cu celelalte efecte VFXLab. Nu mai necesită cele două resurse Ember separate. Sunt opt familii: Ember, Blood, Mud, Wet, Poison/GreenSlime, Smoke, Gold și Kinetic. Variantele istorice Ember rămân disponibile și nu reprezintă tipuri suplimentare. Nu este adăugat Snow.

## Instalare / actualizare

1. În consola serverului, oprește vechile module înainte de înlocuire:

   ```text
   stop fivemro_ember_steps_preview
   stop fivemro_ember_steps_v2_preview
   stop fivemro_native_vfx_tester
   ```

2. Păstrează backupurile în afara `resources`. Înlocuiește folderul `fivemro_native_vfx_tester` cu cel din arhivă.
3. Elimină vechile linii `ensure` pentru cele două module Ember. În `server.cfg` rămân:

   ```cfg
   ensure fivemro_native_vfx_tester
   add_ace group.admin command.vfxlab allow
   ```

4. În consola serverului:

   ```text
   refresh
   ensure fivemro_native_vfx_tester
   ```

5. În joc: `/vfxlab` → Blood Steps (sau alt tip nou / Ember V3) → **Auto · metadata încălțăminte** → **Play & hide**, apoi mergi. Schimbă încălțămintea în garderoba existentă: următorii pași își schimbă automat patternul. `/vfxstop` oprește efectul.

Nu este necesar `vfx_footsteps_preview_enabled`. Nu sunt necesare alte resurse sau comenzi de asociere a tălpilor. Selectorul manual din Lab rămâne pentru compararea vizuală a patternurilor; pentru detectare se alege Auto. Tipurile noi folosesc aceeași detectare ca Ember V3.

## Cum funcționează Auto

La fiecare 350 ms se verifică modelul personajului și componenta 6: colecție, drawable și textură. O schimbare cere din joc hash-ul articolului și denumirea GXT prin `GET_HASH_NAME_FOR_COMPONENT` și `GET_SHOP_PED_COMPONENT`. Clasificatorul alege una dintre cele cinci categorii existente pe baza denumirii: sport, bocanc tactic, bocanc de lucru, pantof elegant sau desculț. Metadatele sunt memorate temporar; cele indisponibile sunt recerute după două secunde. Nu se citesc vechile asocieri KVP.

Este o clasificare după denumirea din metadate, nu o extragere a geometriei tălpii. Regulile recunosc denumiri uzuale în engleză și unele echivalente în română, franceză, germană, spaniolă și portugheză; denumirile generice sau alte limbi pot rămâne neclasificate. Încălțămintea custom fără metadate utile, sandalele și alte forme neacoperite folosesc patternul neutru, bazat pe masca netedă a pantofului. Nu se atribuie arbitrar adidași și nu se schimbă înfățișarea personajului.

Nu este garantată clasificarea fiecărui model GTA/DLC sau custom. Pentru o talpă individuală identică vizual ar fi necesară o mască specifică acelui model. Panoul arată denumirea detectată și categoria, inclusiv fallback-ul neutru. F8: `vfxemberinspect` afișează diagnosticul complet.

Urmele deja create păstrează patternul și se estompează normal. Contactele în curs de calcul ale încălțămintei vechi sunt anulate. Corecția stânga/dreapta este inclusă. Se păstrează limita de zece urme, fumul, scânteile și contactele pe pantă.

## Verificări

Testele automate verifică logica folosind API-uri FiveM simulate: schimbarea modelului, colecției, drawable-ului și texturii; clasificare, fallback și reîncercarea metadatelor; toate cele patru variante, dispariția urmelor și Stop. Testele Lua verifică citirea structurii metadata și rutarea celor 29 de preseturi prin Lab. Testul Chromium verifică selectorul Auto și afișarea denumirii detectate.

Acestea nu reprezintă o rulare în GTA. Citirea metadatelor și aspectul final necesită verificare pe build-ul FiveM al serverului.

## Surse tehnice

- Cfx: https://docs.fivem.net/docs/scripting-manual/using-new-game-features/collection-based-natives/
- Structura metadata documentată de autor: https://gist.github.com/root-cause/3b80234367b0c856d60bf5cb4b826f86

Textele, măștile și randarea Ember provin din proiectul existent; arhiva nu include modele GTA, shadere FXC sau date descărcate din cataloage terțe.

## Cele opt familii

| Tip | Aspect | Durata maximă a unei urme |
|---|---|---|
| Ember | Jar, urmă carbonizată, fum cald și scântei existente | 7,2 s |
| Blood | Amprentă de sânge, transfer fragmentat, mici stropi și culoare care se închide | 28 s |
| Mud | Depunere brună, profil de talpă și granule | 24 s |
| Wet | Amprentă umedă închisă, translucență și uscare | 10 s |
| Poison / GreenSlime | Slime verde și trei bule mici care se ridică | 14 s |
| Smoke | Urmă neagră de funingine și patru fire de fum întunecat | 12 s |
| Gold | Talpă aurie, șase fulgi care urcă în spirală, sclipesc și se sting | 10 s |
| Kinetic | Aură auriu-cyan, ceață la glezne și urme luminoase | 9,5 s |

Se păstrează cel mult zece urme, astfel că cele vechi pot fi eliminate înaintea duratei maxime dacă mergi continuu. Închiderea panoului păstrează efectul; Stop îl oprește. Schimbarea stilului șterge urmele stilului anterior. Schimbarea încălțămintei păstrează urmele deja depuse, iar pașii noi primesc noua talpă.

Acestea sunt efecte vizuale locale în VFXLab. Nu sunt activate automat de răni, bălți, noroi, vreme sau obiecte și nu modifică starea personajului. Wet și Snow nu trebuie confundate: Wet este apă transferată pe o suprafață, iar Snow nu este inclus. Nu sunt adăugate sisteme de cont sau recompense.

## Aceleași date în browser și FiveM

`footsteps/styles.js` și `footsteps/v3/trail-core.js` au copii identice byte cu byte în modulul nativ. PNG-urile pentru cele șase tipuri noi au aceiași octeți în ambele variante. Sunt 72 de amprente rafinate de 512 × 1024 px (șase tipuri × șase forme de talpă × două variații de transfer), plus cinci texturi pentru fum, bule, fulgi și pelicula/fragmentele Blood. Nu sunt simple recolorări ale texturilor incandescente Ember. Același modul calculează straturile, culoarea, transparența, durata, geometria și mișcarea particulelor; adaptoarele browser și FiveM le desenează în motoarele lor.

Contactele și animațiile browser sunt procedurale. În FiveM se folosesc oasele și raycast-urile reale, ca înainte. Iluminarea, fundalul și transparența depind de motor; versiunea nouă necesită verificare vizuală ingame.

Teste suplimentare: `node tests/step-styles.cjs`, `node tests/ember-auto-test.cjs`. Verificarea vizuală Chromium este în sursele proiectului: `cloak/tests/roleplay-steps.cjs`.

## Finisarea tălpilor și Blood Adhesion (3.3)

Cele șase familii noi au măști de talpă cu contur complet, vârf și călcâi vizibile. Profilul bocancilor este în interiorul siluetei, nu izolat sub formă de dungi. Contururile sunt desenate la rezoluție mai mare și reduse cu antialiasing la 512 × 1024. Granulația binară per pixel a fost înlocuită cu variație continuă de presiune. La desculț, degetele, pernița, bolta laterală și călcâiul formează o amprentă anatomică mai clară. Ember păstrează texturile și randarea existente.

Blood adaugă o etapă vizuală la desprinderea piciorului: până la trei benzi elastice între amprentă și picior, urmate de mici fragmente roșiatice de sânge/țesut. Poziția se calculează din mișcarea osului degetelor, după plantarea tălpii. În FiveM sunt citite coordonatele reale ale ped-ului. În browser se urmăresc oasele modelului cu mersul procedural existent. Același `blood-peel.js` calculează geometria și mișcarea în ambele variante.

Efectul folosește triunghiuri texturate prin același renderer FiveM ca Ember. Este o iluzie vizuală de peliculă și fragmente; nu desprinde geometria reală a personajului, nu schimbă sănătatea, viteza sau hainele. Nu sunt necesare shadere, fișiere FXC sau modificări în clientul GTA.

Benzile se rup când piciorul se îndepărtează, se ridică sau revine pe sol. Fragmentele cad pe planul de contact și se estompează în cel mult șase secunde; sunt maximum 24 de fragmente și șase benzi active. Stop, teleportarea și schimbarea stilului curăță efectul. Schimbarea încălțămintei anulează benzile vechi și păstrează fragmentele deja depuse. Nu sunt adăugate sisteme de cont sau recompense.

Verificări suplimentare: `node tests/blood-peel.cjs`. API-urile sunt aceleași primitive de desenare folosite de resource; aspectul și alinierea pe ped-urile serverului trebuie verificate ingame.

Texturile HD ale tipurilor noi sunt create în memoria grafică doar când sunt desenate prima dată, nu toate la pornirea resource-ului. Texturile Ember existente rămân preîncărcate.

## Alinierea urmelor pe sol (3.4)

Browserul calcula anterior centrul sub gleznă și orientarea după corp. Pe rig-urile M/F testate, diferența față de contactul nativ ajungea la 6,35 cm și 2,36 grade. Browserul folosește acum aceeași funcție de contact ca FiveM: direcția gleznă–degete proiectată pe sol, cu centrul la 9 cm în spatele punctului lovit sub degete. Formula nativă rămâne numeric aceeași; implementarea este comună pentru a evita diferențele viitoare.

Nu sunt inversate din nou texturile. Testele verifică vârful înainte, marginea interioară spre celălalt picior, toate profilurile și tipurile de pași. Testul sursă `cloak/tests/ground-alignment.cjs` folosește oasele rig-urilor M/F locale la mers/alergare și patru orientări, și compară geometria desenată cu piciorul care a lăsat urma. Mersul din browser rămâne procedural. Nu s-a efectuat o rulare GTA/FiveM pentru această versiune.

## Forme distincte pentru stângul și dreptul (3.5)

Contururile anterioare de bocanc erau aproape simetrice: oglindirea schimba aproximativ 1% din silueta PNG. Corecția de contact din 3.4 nu rezolva forma desenată. În 3.5, sport, bocanc tactic, bocanc de lucru, pantof elegant și fallback-ul neutru au contururi originale asimetrice: bolta medială intră spre interior, marginea laterală este mai plină, iar vârful este rotunjit asimetric. Oglindirea în renderer produce perechea stâng/drept. Măștile de desculț păstrează cele cinci degete.

Aceleași contururi sunt folosite la Blood, Mud, Wet, Poison, Smoke, Gold și Ember V3. Ember V3 are texturi sport/neutru distincte; variantele istorice Ember V1/V2/V2.2 păstrează arta lor. Detectarea încălțămintei, dimensiunile urmelor și alinierea rămân cele existente. Nu se extrage geometria reală a fiecărui pantof.

Testul sursă `python3 footsteps/tests/sole-shape.py` verifică alfa PNG-urilor efective, independent de UV-uri: bolta de pe partea medială trebuie să fie mai pronunțată decât pe exterior, iar silueta să difere vizibil de propria oglindire. Se verifică și prezența celor cinci pernițe de deget la desculț. Testele geometrice și de contact rămân active. Aspectul nativ nu a fost verificat printr-o rulare GTA/FiveM în această sesiune.
