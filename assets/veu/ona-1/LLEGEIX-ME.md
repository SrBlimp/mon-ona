# La veu «Ona» (català central)

Síntesi de veu que s'executa dins del navegador: cap text ni cap àudio surt del dispositiu. Només es baixa si els pares ho demanen a Pares → Veus.

| Fitxer | Què és | Origen i llicència |
|---|---|---|
| `ona.onnx`, `ona.json` | Model Piper `ca_ES-upc_ona-medium`, amb els pesos desats en 16 bits (la meitat de mida) | Veus de Piper (rhasspy/piper-voices); dades UPC/FestCat (<https://collectivat.cat/asr>), CC BY-SA 3.0 ES. El model modificat es comparteix amb la mateixa llicència |
| `ort.mjs`, `ort.wasm` | ONNX Runtime Web 1.31.1 | Microsoft, MIT |
| `espeak-ng.js`, `espeak-ng.data` | eSpeak NG per a web (`@echogarden/espeak-ng-emscripten` 0.3.5), només amb les dades del català i l'anglès | GPL-3.0 (`COPYING-espeak-ng.txt`); codi font: <https://github.com/echogarden-project/espeak-ng> |
| `worker.js` | Codi d'aquest projecte que ho uneix tot i corregeix pronúncies | — |

Els fitxers es desen a la memòria cau `veu-ona-1` i no es tornen a baixar amb les versions noves de l'app.
Si en canvia algun, cal una carpeta nova (`ona-2`) i canviar `DIR`, `CACHE` i `FILES` a `js/core/ona-voice.js` i el nom de la memòria cau a `sw.js`.
