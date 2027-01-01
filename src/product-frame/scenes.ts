/**
 * Launch scene catalog (22.8). Every scene is synthetic: fictional companies and people, example.com and
 * .test addresses, numbers invented for the picture. Scenes are inert (no links, buttons or fields) and carry
 * data-sample="true"; the sample status is marked in code, never as a visible caption (D-026).
 *
 * A real scene pack from the product repositories replaces these through the SceneRendererPort (OD-26).
 */
import { esc, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { formatMoney } from '../i18n/format.js';
import type { AccentId, Locale } from '../types.js';

export interface SceneOutput { label: string; html: string; accent: AccentId; width: number }
export interface SceneOptions { markers?: boolean }

export const SCENE_IDS = [
  'hq.cockpit.v1', 'hq.order-detail.v1', 'ld3.evidence-review.v1', 'ld3.publish-queue.v1',
  'alran.mission.v1', 'alran.work-package.v1', 'alran.usage.v1', 'platform.approval.v1', 'alran.chat.v1', 'alran.code-review.v1'
] as const;
export type SceneId = typeof SCENE_IDS[number];

const chip = (cls: string, txt: string) => `<span class="chip ${cls}">${esc(txt)}</span>`;
const bar = (title: string, extra = '') => `<div class="pf-bar"><div class="pf-dots" aria-hidden="true"><i></i><i></i><i></i></div><div class="pf-ttl">${esc(title)}</div><span class="pf-sp"></span>${extra}</div>`;
const side = (items: string[], on: number) => `<div class="pf-side">${items.map((x, i) => `<b${i === on ? ' class="on"' : ''}>${esc(x)}</b>`).join('')}</div>`;
const tile = (k: string, v: string, s: string, extra = '', mark = '') => `<div class="pf-tile">${mark}<span class="k">${esc(k)}</span><span class="v">${esc(v)}</span><span class="s">${esc(s)}</span>${extra}</div>`;
const mc = (d: number, c: number) => '<span class="mc">' + [0, 1, 2, 3, 4, 5].map((i) => `<i class="${i < d ? 'd' : i === c ? 'c' : ''}"></i>`).join('') + '</span>';

export function sceneAccent(id: string): AccentId { return id.startsWith('hq.') ? 'hq' : id.startsWith('ld3.') ? 'ld3' : 'alran'; }

export function renderScene(id: string, locale: Locale, o: SceneOptions = {}): SceneOutput {
  const fl = (en: string, de: string) => (locale === 'de' ? de : en);
  const eur = (n: number) => formatMoney(n * 100, 'EUR', locale);
  const num = (n: number) => new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-IE').format(n);
  const mk = (n: number) => (o.markers ? `<span class="pf-mk" aria-hidden="true">${n}</span>` : '');
  const accent = sceneAccent(id);

  switch (id) {
    case 'hq.cockpit.v1': {
      const due: Array<[string, string, string, string, string]> = [
        [fl('Overdue', 'Überfällig'), 'c-danger', fl('Invoice RE-1187', 'Rechnung RE-1187'), 'Klein & Söhne Bau', eur(2260)],
        [fl('Today', 'Heute'), 'c-warning', fl('Follow up offer AN-2041', 'Angebot AN-2041 nachfassen'), 'Brandt Tischlerei', eur(1840)],
        [fl('Tomorrow', 'Morgen'), '', fl('Confirm delivery date', 'Liefertermin bestätigen'), 'Nordlicht Garten', ''],
        [fl('Fri 9 Oct', 'Fr., 9. Okt.'), '', fl('Invoice RE-1192 is due', 'Rechnung RE-1192 wird fällig'), 'Studio Wiese', eur(960)]
      ];
      const feed: Array<[string, string, string, string, string, string]> = [
        ['S', fl('Sales agent', 'Vertriebsagent'), fl('Drafted offer AN-2047 for Brandt Tischlerei', 'Angebot AN-2047 für Brandt Tischlerei entworfen'), 'c-warning', fl('Needs your OK', 'Wartet auf Ihr OK'), '09:12'],
        ['F', fl('Finance agent', 'Finanzagent'), fl(`Matched a payment of ${eur(1840)} to RE-1179`, `Zahlung über ${eur(1840)} der RE-1179 zugeordnet`), 'c-success', fl('Done', 'Erledigt'), '08:40'],
        ['L', fl('Stock agent', 'Lageragent'), fl('Prepared a reorder: natural stone, 40 m²', 'Nachbestellung vorbereitet: Naturstein, 40 m²'), 'c-warning', fl('Needs your OK', 'Wartet auf Ihr OK'), '08:15'],
        ['K', fl('Service agent', 'Serviceagent'), fl('Answered 3 routine customer questions', '3 Routinefragen von Kunden beantwortet'), 'c-success', fl('Done', 'Erledigt'), '07:58']
      ];
      return {
        accent, width: 1040,
        label: fl('Ottili HQ cockpit: open offers and how old they are, work in progress, open items by due date and the latest agent actions', 'Ottili-HQ-Cockpit: offene Angebote und ihr Alter, laufende Arbeit, offene Punkte nach Fälligkeit und die letzten Agentenaktionen'),
        html: bar('Ottili HQ', `<span class="pf-search">${icon('search').value}${esc(fl('Search customers, offers, invoices', 'Kunden, Angebote, Rechnungen suchen'))}</span><span class="pf-av">NW</span>`) +
          '<div class="pf-body pf-split">' + side([fl('Today', 'Heute'), fl('Customers', 'Kunden'), fl('Offers', 'Angebote'), fl('Orders', 'Aufträge'), fl('Invoices', 'Rechnungen'), fl('Stock', 'Lager'), fl('Agents', 'Agenten'), fl('Automations', 'Automatisierungen')], 0) +
          '<div class="pf-main">' +
          `<div class="pf-head"><div><div class="pf-day">${esc(fl('Today', 'Heute'))}</div><small>${esc(fl('Thursday, 8 October', 'Donnerstag, 8. Oktober'))}</small></div><span class="pf-btn p">${esc(fl('New offer', 'Neues Angebot'))}</span></div>` +
          '<div class="pf-tiles">' +
          tile(fl('Open offers', 'Offene Angebote'), '12', `${eur(18430)} · ${fl('5 older than 14 days', '5 älter als 14 Tage')}`, '<span class="pf-age"><i class="fx4"></i><i class="m fx3"></i><i class="o fx5"></i></span>', mk(1)) +
          tile(fl('In progress', 'In Arbeit'), '7', fl('3 due this week', '3 diese Woche fällig'), '<span class="pf-prog"><i class="w70"></i></span>', mk(2)) +
          tile(fl('Invoices due', 'Rechnungen fällig'), '5', eur(6210)) +
          tile(fl('Paid this month', 'Bezahlt diesen Monat'), eur(24880), '+8 %') + '</div>' +
          '<div class="pf-dash">' +
          `<div class="pf-pane">${mk(3)}<div class="pf-h">${esc(fl('Due soon', 'Bald fällig'))}<span>${esc(fl('4 items', '4 Einträge'))}</span></div><div class="pf-list">` +
          due.map((r) => `<div class="pf-due"><span class="dw">${r[1] ? chip(r[1], r[0]) : esc(r[0])}</span><div><b>${esc(r[2])}</b><small>${esc(r[3])}</small></div><span class="amt">${esc(r[4])}</span></div>`).join('') + '</div></div>' +
          `<div class="pf-pane">${mk(4)}<div class="pf-h">${esc(fl('Your agents', 'Ihre Agenten'))}<span>${esc(fl('2 need your OK', '2 warten auf Ihr OK'))}</span></div><div class="pf-list">` +
          feed.map((r) => `<div class="pf-act"><span class="av">${r[0]}</span><div><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div><div class="st">${chip(r[3], r[4])}<time>${r[5]}</time></div></div>`).join('') + '</div></div>' +
          '</div></div></div>'
      };
    }
    case 'hq.order-detail.v1': {
      const steps = fl('Contact|Offer|Delivery|Invoice|Payment|Follow-up', 'Kontakt|Angebot|Lieferung|Rechnung|Zahlung|Nachfassen').split('|');
      const rows: Array<[string, number, number]> = [[fl('Terrace planning', 'Terrassenplanung'), 1, 1200], [fl('Natural stone, m²', 'Natursteinplatten, m²'), 38, 2584], [fl('Installation, hours', 'Verlegung, Stunden'), 24, 1616]];
      const log: Array<[string, string]> = [[fl('Order confirmed', 'Auftrag bestätigt'), fl('12 Mar · 09:14', '12. März · 09:14')], [fl('Offer accepted by customer', 'Angebot vom Kunden angenommen'), fl('11 Mar · 16:02', '11. März · 16:02')], [fl('Offer AN-2012 sent', 'Angebot AN-2012 gesendet'), fl('8 Mar · 11:30', '8. März · 11:30')]];
      return {
        accent, width: 960,
        label: fl('Ottili HQ order detail with its six-step chain from contact to follow-up, line items and activity', 'Ottili-HQ-Auftragsdetail mit der Sechs-Schritt-Kette vom Kontakt bis zum Nachfassen, Positionen und Verlauf'),
        html: bar(fl('Order AU-0932 · Nordlicht Garten', 'Auftrag AU-0932 · Nordlicht Garten')) +
          '<div class="pf-body"><div class="pf-main"><div class="pf-steps">' +
          steps.map((s, i, a) => `<span class="st ${i < 2 ? 'd' : i === 2 ? 'c' : ''}">${esc(s)}</span>${i < a.length - 1 ? '<span class="sep"></span>' : ''}`).join('') + '</div>' +
          `<div class="pf-two"><div class="pf-tbl-w"><table class="pf-tbl"><thead><tr><th>${esc(fl('Item', 'Position'))}</th><th class="r">${esc(fl('Qty', 'Menge'))}</th><th class="r">${esc(fl('Total', 'Summe'))}</th></tr></thead><tbody>` +
          rows.map((r) => `<tr><td>${esc(r[0])}</td><td class="r">${r[1]}</td><td class="r">${esc(eur(r[2]))}</td></tr>`).join('') +
          `<tr><td><b>${esc(fl('Total', 'Gesamt'))}</b></td><td></td><td class="r"><b>${esc(eur(5400))}</b></td></tr></tbody></table></div>` +
          `<div><div class="pf-h">${esc(fl('Activity', 'Verlauf'))}</div><ul class="pf-tl">` + log.map((r) => `<li><b>${esc(r[0])}</b><time>${esc(r[1])}</time></li>`).join('') + '</ul></div></div>' +
          `<div class="pf-btns"><span class="pf-btn p">${esc(fl('Create invoice', 'Rechnung erstellen'))}</span><span class="pf-btn">${esc(fl('Duplicate', 'Duplizieren'))}</span></div></div></div>`
      };
    }
    case 'ld3.evidence-review.v1': {
      const ev: Array<[number, string, string, string]> = [[1, fl('Industry association report', 'Branchenverband, Jahresbericht'), 'c-success', fl('Verified', 'Geprüft')], [2, fl('Funding agency statistics', 'Förderstatistik'), 'c-success', fl('Verified', 'Geprüft')], [3, fl('Trade survey, n = 412', 'Fachbetriebsumfrage, n = 412'), 'c-warning', fl('Needs check', 'Prüfen')]];
      const article = fl(
        'Installations rose <span class="cl">by a fifth in 2025<sup>1</sup></span>, while <span class="cl">subsidy applications doubled<sup>2</sup></span> over the same period. Planners still report <span class="cl">long lead times<sup>3</sup></span> for qualified installers.',
        'Die Zahl der Einbauten stieg <span class="cl">2025 um ein Fünftel<sup>1</sup></span>, während sich <span class="cl">die Förderanträge verdoppelten<sup>2</sup></span>. Planer berichten weiter von <span class="cl">langen Vorlaufzeiten<sup>3</sup></span> bei qualifizierten Betrieben.');
      return {
        accent, width: 960,
        label: fl('Ottili LD3 review screen: a draft article with highlighted claims and the evidence behind each one', 'Ottili-LD3-Prüfansicht: ein Artikelentwurf mit markierten Aussagen und dem Beleg zu jeder Aussage'),
        html: bar(fl('Review · Draft 14', 'Prüfung · Entwurf 14')) +
          `<div class="pf-body"><div class="pf-main"><div class="pf-two"><div class="pf-art"><h4>${esc(fl('Heat pumps in older buildings', 'Wärmepumpen im Altbau'))}</h4>${article}` +
          `<p>${esc(fl('Several installers say they are booked until spring. The article names no region until the survey is checked.', 'Mehrere Betriebe sind nach eigener Angabe bis zum Frühjahr ausgelastet. Der Artikel nennt keine Region, bis die Umfrage geprüft ist.'))}</p></div>` +
          '<div class="ev">' + ev.map((e, i) => `<div class="ev-c">${i === 0 ? mk(1) : i === 2 ? mk(2) : ''}<div class="t"><b>[${e[0]}]</b>${chip(e[2], e[3])}</div><q>${esc(e[1])}</q><small>${esc(fl('Quoted passage kept with the claim', 'Zitierte Stelle bleibt bei der Aussage'))}</small></div>`).join('') + '</div></div>' +
          `<div class="pf-btns">${mk(3)}<span class="pf-btn p">${esc(fl('Approve', 'Freigeben'))}</span><span class="pf-btn">${esc(fl('Request changes', 'Änderungen anfordern'))}</span></div></div></div>`
      };
    }
    case 'ld3.publish-queue.v1': {
      const rows: Array<[string, string, string, string, string]> = [
        [fl('Heat pumps in older buildings', 'Wärmepumpen im Altbau'), 'energie-blog.example', 'c-success', fl('Approved', 'Freigegeben'), fl('14 Mar', '14. März')],
        [fl('Local grid fees explained', 'Netzentgelte erklärt'), 'energie-blog.example', 'c-warning', fl('In review', 'In Prüfung'), '—'],
        [fl('Spring maintenance checklist', 'Frühjahrs-Checkliste'), 'haus-magazin.example', 'c-info', fl('Scheduled', 'Geplant'), fl('18 Mar', '18. März')],
        [fl('Insulation myths', 'Dämmung: Mythen'), 'haus-magazin.example', 'c-pending', fl('Draft', 'Entwurf'), '—']
      ];
      return {
        accent, width: 960,
        label: fl('Ottili LD3 publish queue listing articles with their review status and target site', 'Ottili-LD3-Veröffentlichungswarteschlange mit Artikeln, Prüfstatus und Zielseite'),
        html: bar(fl('Publish queue', 'Veröffentlichungswarteschlange')) +
          '<div class="pf-body pf-split">' + side([fl('Discover', 'Entdecken'), fl('Verify', 'Prüfen'), fl('Create', 'Erstellen'), fl('Review', 'Redigieren'), fl('Distribute', 'Verteilen')], 4) +
          `<div class="pf-main"><div class="pf-tbl-w"><table class="pf-tbl"><thead><tr><th>${esc(fl('Article', 'Artikel'))}</th><th>${esc(fl('Site', 'Seite'))}</th><th>${esc(fl('Status', 'Status'))}</th><th class="r">${esc(fl('Scheduled', 'Geplant'))}</th></tr></thead><tbody>` +
          rows.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${chip(r[2], r[3])}</td><td class="r">${esc(r[4])}</td></tr>`).join('') + '</tbody></table></div></div></div>'
      };
    }
    case 'alran.mission.v1': {
      const steps: Array<[string, string, string, string]> = [
        ['d', fl('Inventory current exports', 'Bestehende Exporte erfassen'), fl('12 files', '12 Dateien'), '09:02'],
        ['d', fl('Map fields to new schema', 'Felder auf neues Schema abbilden'), fl('3 open questions', '3 offene Fragen'), '09:41'],
        ['r', fl('Run dry migration', 'Probelauf der Migration'), fl('step 4 of 9', 'Schritt 4 von 9'), '10:05'],
        ['w', fl('Apply to production', 'In Produktion übernehmen'), fl('waiting for approval', 'wartet auf Freigabe'), '—']
      ];
      return {
        accent, width: 960,
        label: fl('alran Work mission with checkpoints, one waiting for approval, and a step log', 'alran-Work-Mission mit Zwischenständen, einer wartet auf Freigabe, und einem Schrittprotokoll'),
        html: bar(fl('Mission · Migrate billing exports', 'Mission · Abrechnungsexporte migrieren')) +
          '<div class="pf-body pf-split">' + side([fl('Missions', 'Missionen'), fl('Tasks', 'Aufgaben'), fl('Evidence', 'Belege'), fl('Approvals', 'Freigaben'), fl('Usage', 'Nutzung')], 0) +
          '<div class="pf-main"><div class="pf-two"><ul class="pf-ms">' +
          steps.map((r) => `<li class="${r[0]}"><span class="ic"></span><div><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div><time>${r[3]}</time></li>`).join('') + '</ul>' +
          '<div class="pf-log"><span>10:05:12  <i class="ac">tool</i> read_schema ok</span><span>10:05:14  <i class="ok">pass</i> 118 / 118 rows</span><span>10:05:19  <i class="ac">tool</i> diff_exports ok</span><span>10:05:31  <i class="wn">hold</i> effect needs approval</span></div></div></div></div>'
      };
    }
    case 'alran.work-package.v1': {
      const checks: Array<[number, string]> = [[1, fl('Totals match source data', 'Summen stimmen mit Quelldaten überein')], [1, fl('Charts regenerate from the data file', 'Diagramme entstehen aus der Datendatei')], [1, fl('Links resolve', 'Links erreichbar')], [0, fl('Reviewer comments addressed', 'Anmerkungen eingearbeitet')]];
      const files = ['q1-report.pdf|412 KB', 'q1-data.csv|88 KB', 'method-notes.md|6 KB'];
      return {
        accent, width: 960,
        label: fl('alran Work package with a checklist, produced files and an evidence summary', 'alran-Work-Paket mit Checkliste, erzeugten Dateien und Belegzusammenfassung'),
        html: bar(fl('Work package · Q1 report', 'Arbeitspaket · Q1-Bericht')) +
          `<div class="pf-body"><div class="pf-main"><div class="pf-two"><div><div class="pf-h">${esc(fl('Checks', 'Prüfungen'))}</div><ul class="pf-chk">` +
          checks.map((r) => `<li class="${r[0] ? 'ok' : ''}"><span class="bx"></span><span>${esc(r[1])}</span><small class="faint">${r[0] ? 'pass' : 'open'}</small></li>`).join('') + '</ul></div>' +
          `<div class="stack g8"><div class="pf-h">${esc(fl('Artifacts', 'Artefakte'))}</div>` +
          files.map((f) => { const p = f.split('|'); return `<div class="pf-file">${icon('file').value}<span>${p[0]}</span><small>${p[1]}</small></div>`; }).join('') + '</div></div>' +
          `<div class="pf-btns"><span class="pf-btn p">${esc(fl('Accept result', 'Ergebnis übernehmen'))}</span><span class="pf-btn">${esc(fl('Open evidence', 'Belege öffnen'))}</span></div></div></div>`
      };
    }
    case 'alran.usage.v1': {
      const bars = [22, 30, 18, 44, 52, 38, 26, 60, 72, 48, 34, 66, 80, 58];
      return {
        accent, width: 960,
        label: fl('alran usage view: usage this month against the included amount, the estimate and a hard monthly limit', 'alran-Nutzungsansicht: Verbrauch im Monat gegenüber dem enthaltenen Kontingent, Schätzung und hartes Monatslimit'),
        html: bar(fl('Usage · March', 'Nutzung · März')) +
          '<div class="pf-body pf-split">' + side([fl('Missions', 'Missionen'), fl('Tasks', 'Aufgaben'), fl('Evidence', 'Belege'), fl('Approvals', 'Freigaben'), fl('Usage', 'Nutzung')], 4) +
          '<div class="pf-main"><div class="pf-tiles">' +
          tile(fl('Used', 'Verbraucht'), num(620), fl('of 1,000 included', 'von 1.000 enthalten')) + tile(fl('Estimate', 'Prognose'), num(840), fl('at month end', 'zum Monatsende')) +
          tile(fl('Hard limit', 'Hartes Limit'), num(1200), fl('stops usage', 'stoppt Nutzung')) + tile(fl('Top task', 'Größte Aufgabe'), '31 %', fl('nightly digest', 'Nacht-Digest')) + '</div>' +
          '<div><div class="bars">' + bars.map((h, i) => `<i class="h${Math.round(h / 5) * 5}${i === 13 ? ' hl' : ''}"></i>`).join('') + '</div><div class="bars-x"><span>1</span><span>7</span><span>14</span></div></div></div></div>'
      };
    }
    case 'alran.chat.v1': {
      const srcs: Array<[number, string, string]> = [[1, 'angebot-a.pdf', fl('page 4', 'Seite 4')], [2, 'angebot-b.pdf', fl('page 7', 'Seite 7')]];
      return {
        accent, width: 960,
        label: fl('alran AI conversation: a question about two attached offers, an answer with two sources and a suggestion to add the work to a project', 'alran-AI-Gespräch: eine Frage zu zwei angehängten Angeboten, eine Antwort mit zwei Quellen und der Vorschlag, die Arbeit einem Projekt hinzuzufügen'),
        html: bar(fl('Project · Supplier decision', 'Projekt · Lieferantenwahl')) +
          '<div class="pf-body pf-split">' + side([fl('Conversations', 'Gespräche'), fl('Projects', 'Projekte'), fl('Files', 'Dateien'), fl('Research', 'Recherche'), fl('Tasks', 'Aufgaben')], 0) +
          '<div class="pf-main"><div class="pf-chat">' +
          `<div class="pf-msg u"><p>${esc(fl('Compare the two offers and tell me which one is cheaper over three years.', 'Vergleiche die beiden Angebote und sag mir, welches über drei Jahre günstiger ist.'))}</p><div class="pf-files"><span class="pf-file">${icon('file').value}<span>angebot-a.pdf</span></span><span class="pf-file">${icon('file').value}<span>angebot-b.pdf</span></span></div></div>` +
          `<div class="pf-msg a"><p>${esc(fl(`Offer B is cheaper over three years: ${eur(41200)} against ${eur(44800)}. The difference comes from the service fee in year two.`, `Angebot B ist über drei Jahre günstiger: ${eur(41200)} gegenüber ${eur(44800)}. Der Unterschied entsteht durch die Servicegebühr im zweiten Jahr.`))}</p>` +
          `<div class="pf-srcs">${srcs.map((r) => `<span class="pf-src"><b>[${r[0]}]</b> ${esc(r[1])} · ${esc(r[2])}</span>`).join('')}</div></div>` +
          `<div class="pf-hint">${esc(fl('This looks like ongoing work. Add it to a project?', 'Das sieht nach laufender Arbeit aus. Einem Projekt hinzufügen?'))}<span class="pf-btn">${esc(fl('Add to project', 'Zum Projekt hinzufügen'))}</span></div>` +
          '</div></div></div>'
      };
    }
    case 'alran.code-review.v1': {
      const files: Array<[string, string, string]> = [['src/calendar/dates.ts', '+6', '−2'], ['test/calendar/dates.test.ts', '+14', '−0']];
      return {
        accent, width: 960,
        label: fl('alran Code change set: two changed files, a diff, passing checks and a request for approval', 'alran-Code-Änderungssatz: zwei geänderte Dateien, ein Diff, bestandene Prüfungen und die Bitte um Freigabe'),
        html: bar(fl('Change set · Fix the leap-day failure', 'Änderungssatz · Schalttag-Fehler beheben')) +
          '<div class="pf-body pf-split">' + side([fl('Missions', 'Missionen'), fl('Changes', 'Änderungen'), fl('Validation', 'Prüfungen'), fl('Branches', 'Branches'), fl('Approvals', 'Freigaben')], 1) +
          `<div class="pf-main"><div class="pf-two"><div class="stack g8"><div class="pf-h">${esc(fl('Changed files', 'Geänderte Dateien'))}</div>` +
          files.map((f) => `<div class="pf-file">${icon('file').value}<span>${esc(f[0])}</span><small>${f[1]} ${f[2]}</small></div>`).join('') +
          '<div class="pf-diff"><span class="d">− const end = new Date(y, 1, 28);</span><span class="a">+ const end = lastDayOfMonth(y, 1);</span><span class="a">+ // 29 on leap years</span></div></div>' +
          `<div><div class="pf-h">${esc(fl('Validation', 'Prüfungen'))}</div><ul class="pf-chk">` +
          [[1, fl('214 tests pass', '214 Tests bestanden')], [1, fl('Type check clean', 'Typprüfung ohne Befund')], [1, fl('New test covers 29 February', 'Neuer Test deckt den 29. Februar ab')], [0, fl('Waiting for your approval', 'Wartet auf deine Freigabe')]].map((r) => `<li class="${r[0] ? 'ok' : ''}"><span class="bx"></span><span>${esc(String(r[1]))}</span></li>`).join('') + '</ul></div></div>' +
          `<div class="pf-btns"><span class="pf-btn p">${esc(fl('Approve and integrate', 'Freigeben und übernehmen'))}</span><span class="pf-btn">${esc(fl('Request changes', 'Änderungen anfordern'))}</span></div></div></div>`
      };
    }
    case 'platform.approval.v1':
      return {
        accent, width: 760,
        label: fl('alran Platform approval card showing the action, its target and effect, and a diff', 'alran-Platform-Freigabekarte mit Aktion, Ziel, Wirkung und Diff'),
        html: bar(fl('Approval request', 'Freigabeanfrage')) +
          `<div class="pf-body"><div class="pf-main"><div class="pf-appr"><div class="cardx"><div class="row spread"><b>${esc(fl('Publish release 2.4 to production', 'Release 2.4 in Produktion veröffentlichen'))}</b>${chip('c-warning', fl('Waiting', 'Wartet'))}</div>` +
          `<dl class="pf-kv"><dt>${esc(fl('Requested by', 'Angefragt von'))}</dt><dd>mission:release-notes</dd><dt>${esc(fl('Target', 'Ziel'))}</dt><dd>prod / eu-central</dd><dt>${esc(fl('Effect', 'Wirkung'))}</dt><dd>${esc(fl('External: visible to customers', 'Extern: für Kunden sichtbar'))}</dd></dl>` +
          '<div class="pf-diff"><span class="d">− version: 2.3.1</span><span class="a">+ version: 2.4.0</span><span class="a">+ notes: release-2.4.md</span></div>' +
          `<div class="pf-btns"><span class="pf-btn p">${esc(fl('Approve', 'Freigeben'))}</span><span class="pf-btn">${esc(fl('Reject', 'Ablehnen'))}</span></div></div>` +
          `<small class="faint">${esc(fl('Changing the target invalidates this approval.', 'Ändert sich das Ziel, verfällt diese Freigabe.'))}</small></div></div></div>`
      };
  }
  throw new Error(`Unknown scene: ${id}`);
}

/** Plain-text version of a scene for the transcript disclosure (22.6). */
export function sceneTranscript(htmlText: string): string {
  return htmlText
    .replace(/<\/(div|li|tr|p|h4|dt|dd)>/g, '$&\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

/** Synthetic-data checker (22.7): rejects real-looking personal data and non-reserved domains. */
export function checkSyntheticData(text: string): string[] {
  const errors: string[] = [];
  const emails = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? [];
  for (const e of emails) if (!/@(example\.(com|org|net)|[\w-]+\.test|[\w-]+\.example)$/i.test(e)) errors.push(`non-reserved email domain: ${e}`);
  const hosts = text.match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(com|de|net|org|io|ai|one|eu)\b/gi) ?? [];
  for (const h of hosts) if (!/^(example\.(com|org|net))$/i.test(h) && !/\.example$/i.test(h) && !/\.(test)$/i.test(h)) errors.push(`non-reserved domain: ${h}`);
  if (/\+?\d{2,4}[ -/]\d{3,}[ -]\d{3,}/.test(text)) errors.push('looks like a phone number');
  if (/\b[A-Z]{2}\d{2}\s?\d{4}\s?\d{4}\s?\d{4}/.test(text)) errors.push('looks like an IBAN');
  return errors;
}

export function sceneHtml(id: string, locale: Locale, o?: SceneOptions): SafeHtml { return raw(renderScene(id, locale, o).html); }
