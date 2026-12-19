# MoveBeat

Gioco di ballo da salotto: lo schermo (computer collegato alla TV) mostra il gioco, i telefoni fanno da controller.

Prototipo attuale: test dei telefoni con "prova di ritmo" (giudizi X, OK, BENE, SUPER, PERFETTO, stelle, Superstar, Megastar).

- `index.html` apre il menu (`home.html`); `test.html` e il test dei telefoni (computer / TV)
- `phone.html` telefono
- `relay.js` collegamento tramite Firebase Realtime Database
- `firebase-config.js` configurazione del progetto Firebase
- `database.rules.json` regole del database (solo la parte `rooms` e' accessibile)

## Icone delle mosse con la tua IA
Nell editor, scheda Mosse > "Icone delle mosse": esporta i fotogrammi numerati, fai gli omini con la tua IA (1.png, 2.png...), caricali. Il gioco li usa al posto del disegno automatico. Sono inclusi nel backup.
