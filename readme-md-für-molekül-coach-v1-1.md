# 💠 MOLEKÜL-COACH (`v1.1`)

**Mobile-First Web-App (PWA) für den Chemieunterricht (SEK 1 NAWI bis SEK 2 / Matura & Studienbrücke)** zum interaktiven 3D-Training von räumlichem Molekülbau (VSEPR-Theorie), freien Elektronenpaaren, Bindungswinkeln, Dipolmomenten, Hybridisierung ($sp$, $sp^2$, $sp^3$ inkl. $\sigma/\pi$-Bindungen) sowie stabilen Konformationen organischer Moleküle.

🚀 **Direkt im Browser oder als App starten:**\
👉 **<https://ekerzendorfer.github.io/MOLEKUEL_COACH/>**

*100 % kostenlos · keine Registrierung · 100 % offlinefähig · keine KI-API-Kosten · DSGVO-konform (alle Lernstände bleiben ausschließlich lokal am Gerät).*

---

## 🌟 Didaktische Highlights

* **Frei drehbare 3D-Engine ohne WebGL-Ballast:** Alle 42 Moleküle lassen sich direkt mit dem Daumen stufenlos in jede Raumrichtung drehen (HTML5-Canvas, 60 fps, perspektivische Tiefe & CPK-Schattierung, 0 externe 3D-Bibliotheken).
* **Drei schaltbare 3D-Overlays:**
  * **`EP` (Freie-Elektronenpaar-Keulen):** Zeigt unsichtbare freie Elektronenpaare als plastische Orbitalkeulen – macht sofort sichtbar, *warum* $\text{H}_2\text{O}$ gewinkelt und $\text{NH}_3$ pyramidal ist.
  * **`∠` (3D-Bindungswinkel):** Blendet Winkelbögen samt realen Bindungswinkeln direkt im drehbaren 3D-Raum ein.
  * **`δ±` (3D-Dipolvektoren):** Visualisiert polare Bindungspfeile ($\delta^+ \to \delta^-$) sowie den resultierenden Gesamt-Dipolvektor – Symmetrie-Aufhebungen wie bei $\text{CO}_2$, $\text{CCl}_4$ oder *trans*-Dichlorethen werden unmittelbar begreifbar.
* **Einsteigerfreundliche Stufe 1 (SEK 1 NAWI-tauglich):** Echte Elementkugeln statt abstraktem `A`/`X`, eine nicht-spoilernde 2D-Strichformel zum visuellen Abzählen, alltagsnahe Bezeichnungen (*„Atome am Zentrum“* / *„Freie Elektronenpaare“*) sowie abstrahierte **Geometrie-Piktogramme** direkt in den Antwort-Chips.
* **Stabile Konformationen & 3D-Ring-Kontrast:** Beim Kippen auf die Kante zeigt sich der Unterschied zwischen spannungsfreier **Sesselkonformation** (*Cyclohexan*), **Briefumschlag-Konformation** (*Cyclopentan*) und streng planarem **Benzen** – ergänzt durch gestaffelte Alkane/Alkohole (*Ethan*, *Methanol*, *Methylamin*) und *syn*-planare Carbonsäuren (*Ameisensäure*, *Essigsäure*).
* **Fachlich sauber bis zur Studienbrücke:** Hybridisierung ($sp, sp^2, sp^3$) inklusive $\sigma/\pi$-Analyse an organischen Molekülen – bei Oktetterweiterungen (SZ 5 & 6) wird bewusst auf veraltetes $sp^3d$ / $sp^3d^2$ verzichtet.

---

## 🎯 Didaktischer Stufenaufbau (42 kuratierte 3D-Leitmoleküle)

| Stufe | Zielgruppe | Stoffumfang & Fokus |
| :--- | :--- | :--- |
| **Stufe 1 · Einstieg** *(13 Moleküle)* | SEK 1 NAWI & SEK 2 Einstieg | Oktettregel (SZ 2–4), Weg vom 2D-$90^\circ$-Kreuz, Elektronengruppen vs. Molekülgeometrie, Winkel-Kompression durch freie EP: $\text{BeCl}_2$, $\text{CO}_2$, $\text{HCN}$, $\text{BF}_3$, $\text{CH}_2\text{O}$, $\text{SO}_2$, $\text{CH}_4$, $\text{CH}_3\text{Cl}$, $\text{NH}_3$, $\text{H}_2\text{O}$, $\text{H}_2\text{S}$, $\text{NH}_4^+$, $\text{H}_3\text{O}^+$ |
| **Stufe 2 · Dipol, Organik & Ionen** *(15 Moleküle)* | Oberstufe Kernstoff | Symmetrie-Falle ($\text{CCl}_4$ vs. $\text{CHCl}_3$ vs. $\text{CH}_2\text{Cl}_2$, $\text{NF}_3$), *cis*-/*trans*-1,2-Dichlorethen, Molekülionen als Brücke zum SALZ-COACH ($\text{CO}_3^{2-}$, $\text{NO}_3^-$, $\text{SO}_4^{2-}$, $\text{PO}_4^{3-}$), Organik-Grundgerüste & erste Hybridisierungen (*Ethan*, *Ethen*, *Ethin*, *Methanol*, *Methylamin*) |
| **Stufe 3 · Konformation, Hybridisierung & SZ 5–6** *(14 Moleküle)* | Vertiefung, Matura & Studienbrücke | 3D-Ring-Trio (*Cyclohexan*-Sessel, *Cyclopentan*-Briefumschlag, *Benzen* planar), Mehrzentren-Hybridisierung & $\sigma/\pi$-Analyse (*Ameisensäure*, *Essigsäure*, *Aceton*, *Acetonitril*) sowie Oktetterweiterung SZ 5 & 6 ($\text{PCl}_5$, $\text{SF}_4$, $\text{ClF}_3$, $\text{XeF}_2$, $\text{SF}_6$, $\text{BrF}_5$, $\text{XeF}_4$) |

---

## 🧩 Die Übungsmodi

1. **Raumbau-Konstruktor (Formel $\to$ 3D-Form):**\
   Bindungspartner und freie Elektronenpaare am Zentralatom einstellen – das 3D-Modell verformt sich bei jedem Tipp **live** (z. B. klappt $\text{H}_2\text{O}$ beim Hinzufügen der freien EP sichtbar zusammen). Danach wird die exakte Molekülgeometrie bestimmt (in Stufe 1 mit 2D-Strichformel und Geometrie-Piktogrammen; Ringe und Mehrzentren-Ketten werden automatisch ausgefiltert).
2. **3D-Inspektor & Hybridisierung (Drehen $\to$ Analysieren):**\
   Frei drehbare 3D-Moleküle ohne gespoilerte EP-Keulen analysieren:
   * *Stufe 1:* Molekülgeometrie + Bindungswinkel-Bereich.
   * *Stufe 2:* Molekülgeometrie + Hybridisierung ($sp$, $sp^2$, $sp^3$).
   * *Stufe 3:* Hybridisierung + $\sigma/\pi$-Bindungen am markierten Fokus-Atom (Organik/Oktett) bzw. Geometrie + Anzahl freier EP (SZ 5 & 6).
3. **3D-Dipol-Labor (Kein 50:50-Raten):**\
   Zweistufige Begründung (*Bindungen polar?* + *Unpolar / Symmetrie hebt Dipole auf / Dipolmolekül*) mit ausklappbarer EN-Tabelle, stufenübergreifendem Pool (bis zu 25 unterschiedliche Moleküle) und anschließender 3D-Vektor-Auflösung.
4. **Fehlersuche-Swipe (24 Karten, 8 je Stufe):**\
   Typische Fehlvorstellungen am drehbaren 3D-Modell prüfen – bei „Falsch“ folgt ein verpflichtender **3-Optionen-Begründungscheck** in klarer, stufenangepasster Sprache.
5. **Misch-Modus:**\
   Kombiniert alle freigeschalteten Modi der gewählten Stufe abwechslungsreich in einer Trainingseinheit.

---

## 🏫 Funktionen für den Unterrichtseinsatz

* **Kartenstapel-Scheduler (`TaskScheduler`):** Zieht Aufgaben pro Einheit **ohne Zurücklegen** – richtig und ohne Spickzettel gelöste Aufgaben kehren erst wieder, wenn das gesamte Deck durchgespielt wurde. Fehlerhafte Aufgaben erscheinen nach 3–4 Aufgaben Abstand gezielt erneut.
* **Spielmodi:** *Freies Training*, *90s-Sprint* (mit Combo-Multiplikator) und *3-Leben-Survival*.
* **Serverloses Klassen-Duell (Tab „Duell“):** Ein kurzer Seed-Code (z. B. `M2-6148`) erzeugt auf allen Smartphones deterministisch exakt dieselben 15 unterschiedlichen Aufgaben in derselben Reihenfolge – ganz ohne Server oder Login.
* **Lehrkraft-Preset & Offline-QR-Code (Zahnrad-Menü):** Konfiguriere Stufe (1–3), Modus und Fokus (*Alle der Stufe*, *Nur Organik & Konformationen*, *Nur Hybridisierung*, *Nur Dipol & Symmetrie*, *Nur Molekülionen*, *Oktetterweiterung SZ 5–6*) und erzeuge direkt offline einen Direktlink samt QR-Code für Arbeitsblätter oder Moodle.
* **Schwächen-Tracker & 3D-Molekül-Bibliothek (Tabs „Schwächen“ & „Ränge“):** Problem-Moleküle lassen sich gezielt nachtrainieren; die integrierte 3D-Bibliothek ermöglicht freies Stöbern und Vergleichen (z. B. *Cyclohexan* vs. *Cyclopentan* vs. *Benzen*).

---

## 📱 Als App am Smartphone installieren (PWA)

* **Android (Google Chrome):** Live-Link in Chrome öffnen → Menü (**⋮**) → **Zum Startbildschirm hinzufügen** → **Installieren** *(nicht „Verknüpfung erstellen“, damit die App im Vollbild ohne Adressleiste läuft)*.
* **iOS (Safari):** Live-Link in Safari öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.

Nach dem ersten Aufruf funktioniert der **MOLEKÜL-COACH** vollständig offline.

---

## 🛠️ Technik, Datenbank & lokale Entwicklung

* **Stack:** React, TypeScript, Vite, Tailwind CSS, leichtgewichtige HTML5-Canvas-3D-Engine, Service Worker (`public/sw.js` mit isoliertem `CACHE_NAME = 'molekuel-coach-v1.1'`), Web App Manifest (`public/manifest.json`), isolierter `localStorage` (`molekuel_coach_*`).
* **Geprüfte 3D-Datenbasis:** [`public/vsepr_db.json`](public/vsepr_db.json) (`v1.1.0`) enthält alle **42 3D-Leitmoleküle** mit exakt normierten 3D-Koordinaten, freien Elektronenpaaren, Konformationen, EN-Werten und Dipolvektoren sowie **24 Fehlersuche-Karten**.
* **GitHub-Pages-Deployment:** Relatives Routing (`base: './'` in `vite.config.ts`) und automatischer Build über `.github/workflows/deploy.yml` (Node 22 + `npm install --legacy-peer-deps`).

```bash
# Abhängigkeiten installieren
npm install --legacy-peer-deps

# Lokalen Entwicklungsserver starten
npm run dev

# Produktions-Build erstellen (Ausgabe in ./dist)
npm run build
```

---

## 🔗 Teil der mobilen Chemie-App-Suite

* **[SALZ-COACH](https://ekerzendorfer.github.io/SALZCOACH_MOBILE/)** – Formeln & Nomenklatur anorganischer Salze
* **[QUANTEN-COACH](https://ekerzendorfer.github.io/QUANTENCOACH_MOBILE/)** – Schalen, Orbitale, Quantenzahlen & PSE-Brücke
* **[MOLEKÜL-COACH](https://ekerzendorfer.github.io/MOLEKUEL_COACH/)** – 3D-Raumbau (VSEPR), Dipole, Hybridisierung & Konformationen
* **[ORGANIK-COACH](https://ekerzendorfer.github.io/ORGANIK_COACH/)** – Skelettformeln, Gruppen, IUPAC, Biochemie & Stereochemie
* Direktbrücke zur Biochemie: **[PROTEINLABOR](https://ekerzendorfer.github.io/PROTEINLABOR/)**
* Weitere kostenlose Chemie-Lernapps & Materialien: **[CHEMIE_KI_LINKS](https://ekerzendorfer.github.io/CHEMIE_KI_LINKS/)**

---

## 📄 Lizenz & Autor

Entwickelt von **Mag. Erich Kerzendorfer** für den offenen Einsatz im Chemieunterricht.\
Rückmeldungen, Fehlerberichte und didaktische Anregungen sind jederzeit willkommen!