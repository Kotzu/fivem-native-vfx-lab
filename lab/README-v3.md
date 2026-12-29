# FiveM.ro VFX Lab 3.0

22 de preseturi locale în /vfxlab. Cele 16 animații istorice au fost eșantionate la 60 Hz din fișierele originale, cu texturi PNG, poziții în milimetri, rotații și RGBA pe 8 biți. Blink V7 și Reward V7 sunt procedurale. Toate folosesc triunghiuri texturate 3D în FiveM. Cele 4 variante Ember folosesc resursele de contact cu solul. Interfața NUI controlează redarea. Nu se încarcă fișiere YPT în joc. Nu se modifică bani, inventar, viață sau poziția jucătorului.

## Actualizare de la 2.0 sau 2.1
Dacă ai deja cele două resurse Ember din Lab 2, păstrează-le. În consola serverului rulează:

    stop fivemro_native_vfx_tester

Mută vechiul folder al testerului în afara resurselor. Copiază folderul fivemro_native_vfx_tester din ZIP în locul lui, fără subfolder suplimentar. În consolă:

    refresh
    ensure fivemro_native_vfx_tester

Nu dubla liniile ensure din fișierele cfg. Nu ai nevoie de vfx_lab_allow_experimental_ypt sau de un folder stream. Nu înlocui profilurile personalizate din shoe-map.js.

## Instalare nouă
Copiază cele 3 foldere fivemro_* în resources/[local]. Păstrează tests și README în afară. Configurează o singură dată în cfg:

    ensure fivemro_ember_steps_preview
    ensure fivemro_ember_steps_v2_preview
    ensure fivemro_native_vfx_tester
    add_ace group.admin command.vfxlab allow

Folosește grupul ACE care corespunde contului tău. Fără dependență de framework. Comanda vfxlab folosește ACE. Redarea e locală, pentru test.

## Comparare
În joc folosește /vfxlab, alege efectul, 1.00× și Play & hide. /vfxstop oprește efectul. Pentru Ember mergi sau aleargă. Pentru verificarea culorilor poți dezactiva Dynamic lighting. Repetarea este limitată la 12 cicluri.
În browser alege același efect la https://kotzu.github.io/fivem-native-vfx-lab/devkit/?effect=reward-ascension-v6&build=lab3 . Pentru cele 16 conversii, Original YPT permite compararea cu sursa decodată în browser. Folosește pauza și cursorul temporal. Copiază presetul JSON pentru aceleași setări de poziție, scară, fază și destinație. Pentru ambele mâini selectează Bandage V2 și un model cu oasele corespunzătoare.
Cele două versiuni folosesc aceeași geometrie și aceleași cadre pentru conversii. Materialele, camera, iluminarea, adâncimea și poziția scheletului pot schimba aspectul. Verificarea automată folosește un client simulat. Stabilitatea, performanța și aspectul necesită confirmare în FiveM, în special la Blink V3–V6 și Reward V2 care au multe particule. Pentru revenire oprește resursa și restaurează vechiul folder.
