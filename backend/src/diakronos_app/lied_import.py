"""LIED-IMP-1 (Manuel 01.12.) — Liedtexte aus fremden Programmen lesen.

Reine Logik, keine Datenbank: aus dem TEXT einer Datei wird ein Lied in der
Form, die `save_lied` schreibt (Titel, Kopfangaben, Strophen). Gelesen werden

* SongBeamer (`.sng`): Kopfzeilen `#Schluessel=Wert`, Abschnitte durch `---`,
* OpenLyrics (`.xml`, der Export von OpenLP und anderen),
* einfache Textdateien (`.txt`): Abschnitte durch Leerzeilen.

Die Datei kommt bereits als Text an (die Oberflaeche entschluesselt UTF-8
bzw. Windows-1252). Nichts hier vertraut dem Inhalt: Groessen sind begrenzt,
XML wird mit `defusedxml` gelesen (keine Entitaeten, keine externen Bezuege).
"""

from __future__ import annotations

import re
from typing import Any

#: Grenzen je Datei — eine Liedtextdatei ist klein; alles darueber ist ein Irrtum.
MAX_ZEICHEN = 200_000
MAX_STROPHEN = 60
MAX_FELD = 140

FORMATE = ("songbeamer", "openlyrics", "text")

# Abschnittsmarken, wie sie SongBeamer, OpenLP und Textsammlungen schreiben.
# Unsere drei Typen stehen in `lied-bearbeiten.mjs` (STROPHEN_TYPEN); alles
# andere behaelt seinen eigenen Namen (nie still „Strophe“ nennen).
_MARKEN = {
	"strophe": "Strophe", "vers": "Strophe", "verse": "Strophe", "v": "Strophe",
	"refrain": "Refrain", "chorus": "Refrain", "ref": "Refrain", "c": "Refrain",
	"kehrvers": "Refrain",
	"bridge": "Bridge", "b": "Bridge",
	"pre-chorus": "Pre-Chorus", "prechorus": "Pre-Chorus", "pre-refrain": "Pre-Chorus",
	"p": "Pre-Chorus",
	"intro": "Intro", "i": "Intro",
	"ending": "Schluss", "outro": "Schluss", "schluss": "Schluss", "e": "Schluss",
	"coda": "Schluss", "zwischenspiel": "Zwischenspiel", "interlude": "Zwischenspiel",
	"instrumental": "Zwischenspiel", "teil": "Teil", "part": "Teil", "o": "Teil",
	"unbekannt": "Teil", "unknown": "Teil", "misc": "Teil",
}
_MARKE_RE = re.compile(
	r"^\s*\[?\s*([A-Za-zÄÖÜäöü\-]+)\.?\s*(\d{1,3})?[a-z]?\s*\]?\s*:?\s*$")


class ImportFehler(ValueError):
	"""Die Datei laesst sich nicht als Lied lesen (Meldung ist fuer Menschen)."""


def _kurz(wert: Any, grenze: int = MAX_FELD) -> str:
	return re.sub(r"\s+", " ", str(wert or "")).strip()[:grenze]


def _marke(zeile: str) -> tuple[str, int | None] | None:
	"""„Verse 2“, „Refrain:“, „[Chorus]“, „v1“ -> (Typ, Nummer) — sonst None."""
	m = _MARKE_RE.match(zeile or "")
	if not m:
		return None
	wort = m.group(1).lower()
	# Ein einzelner Buchstabe gilt nur MIT Nummer als Marke („v1“, „c2“) —
	# sonst waere eine Textzeile wie „O“ ein Abschnittsname.
	if len(wort) == 1 and not m.group(2):
		return None
	typ = _MARKEN.get(wort)
	if typ is None:
		return None
	return typ, int(m.group(2)) if m.group(2) else None


def _titel_aus_dateiname(dateiname: str) -> str:
	name = re.split(r"[\\/]", str(dateiname or ""))[-1]
	name = re.sub(r"\.[A-Za-z0-9]{1,5}$", "", name)
	return _kurz(name.replace("_", " "))


def _strophen_aus_bloecken(bloecke: list[list[str]]) -> list[dict[str, Any]]:
	"""Textbloecke (je eine Liste von Zeilen) in nummerierte Strophen wandeln."""
	strophen: list[dict[str, Any]] = []
	zaehler: dict[str, int] = {}
	for zeilen in bloecke:
		zeilen = [z.rstrip() for z in zeilen]
		while zeilen and not zeilen[0].strip():
			zeilen.pop(0)
		while zeilen and not zeilen[-1].strip():
			zeilen.pop()
		if not zeilen:
			continue
		typ, nummer = "Strophe", None
		marke = _marke(zeilen[0])
		if marke and len(zeilen) > 1:
			typ, nummer = marke
			zeilen = zeilen[1:]
		text = "\n".join(zeilen).strip()
		if not text:
			continue
		if nummer is None:
			nummer = zaehler.get(typ, 0) + 1
		zaehler[typ] = max(zaehler.get(typ, 0), nummer)
		strophen.append({"nummer": nummer, "typ": typ, "text": text})
	if len(strophen) > MAX_STROPHEN:
		raise ImportFehler(f"Mehr als {MAX_STROPHEN} Abschnitte — das ist kein einzelnes Lied.")
	return strophen


def _bloecke_nach_leerzeilen(zeilen: list[str]) -> list[list[str]]:
	bloecke: list[list[str]] = [[]]
	for z in zeilen:
		if z.strip():
			bloecke[-1].append(z)
		elif bloecke[-1]:
			bloecke.append([])
	return [b for b in bloecke if b]


# ── SongBeamer ──────────────────────────────────────────────────────────────

_SNG_KOPF = re.compile(r"^#([A-Za-z0-9()]+)\s*=\s*(.*)$")


def lies_songbeamer(text: str, dateiname: str = "") -> dict[str, Any]:
	kopf: dict[str, str] = {}
	bloecke: list[list[str]] = [[]]
	im_kopf = True
	for roh in text.splitlines():
		zeile = roh.rstrip("\r")
		if im_kopf:
			m = _SNG_KOPF.match(zeile.strip())
			if m:
				kopf[m.group(1).lower()] = m.group(2).strip()
				continue
			if not zeile.strip():
				continue
			im_kopf = False
		streich = zeile.strip()
		if streich == "---":
			bloecke.append([])
		elif streich == "--":
			# Seitenumbruch INNERHALB eines Abschnitts: bleibt eine Strophe.
			bloecke[-1].append("")
		else:
			# Akkord-/Steuerzeilen der Art „#C 3,0 G“ gehoeren nicht zum Text.
			if streich.startswith("#"):
				continue
			bloecke[-1].append(zeile)
	hinweise: list[str] = []
	if kopf.get("langcount", "1") not in ("", "1"):
		hinweise.append("Mehrsprachige Datei: die Sprachen stehen zeilenweise untereinander.")
	rechte = " · ".join(x for x in (
		_kurz(kopf.get("author") or kopf.get("melody"), 300),
		_kurz(kopf.get("(c)"), 300), _kurz(kopf.get("rights"), 300)) if x)
	return {
		"format": "songbeamer",
		"titel": _kurz(kopf.get("title")) or _titel_aus_dateiname(dateiname),
		"alternativtitel": _kurz(kopf.get("titlelang2") or kopf.get("otitle")),
		"ccli_nummer": _kurz(kopf.get("ccli")),
		"buch": "", "gesangbuch_nummer": "",
		"rechtehinweis": rechte,
		"notiz": _kurz(kopf.get("songbook"), 300),
		"strophen": _strophen_aus_bloecken(bloecke),
		"hinweise": hinweise,
	}


# ── OpenLyrics (OpenLP-Export) ──────────────────────────────────────────────

_OL_TYP = {"v": "Strophe", "c": "Refrain", "b": "Bridge", "p": "Pre-Chorus",
           "i": "Intro", "e": "Schluss", "o": "Teil"}


def _ohne_ns(tag: str) -> str:
	return str(tag).rsplit("}", 1)[-1]


def _kinder(el: Any, name: str) -> list[Any]:
	return [k for k in list(el) if _ohne_ns(k.tag) == name]


def _zeilentext(el: Any) -> str:
	"""Text eines <lines>-Elements: <br/> = Zeilenwechsel, Akkorde/Kommentare weg."""
	teile: list[str] = [el.text or ""]
	for k in list(el):
		name = _ohne_ns(k.tag)
		if name == "br":
			teile.append("\n")
		elif name != "comment":
			# <chord> ist leer (altes Format) oder umschliesst Silben (neues).
			teile.append(_zeilentext(k))
		teile.append(k.tail or "")
	return "".join(teile)


def lies_openlyrics(text: str, dateiname: str = "") -> dict[str, Any]:
	from defusedxml import ElementTree as ET
	from defusedxml.common import DefusedXmlException

	try:
		wurzel = ET.fromstring(text.encode("utf-8"))
	except DefusedXmlException as fehler:
		raise ImportFehler("Die XML-Datei enthält unzulässige Bestandteile.") from fehler
	except Exception as fehler:  # noqa: BLE001 — ParseError je nach Parser
		raise ImportFehler("Die XML-Datei ist nicht lesbar.") from fehler
	if _ohne_ns(wurzel.tag) != "song":
		raise ImportFehler("Das ist keine OpenLyrics-Datei (Wurzel <song> fehlt).")

	def erstes(el: Any, *pfad: str) -> Any:
		for name in pfad:
			gefunden = _kinder(el, name) if el is not None else []
			el = gefunden[0] if gefunden else None
		return el

	eig = erstes(wurzel, "properties")
	titel_els = _kinder(erstes(eig, "titles"), "title") if erstes(eig, "titles") is not None else []
	titel = [_kurz("".join(t.itertext())) for t in titel_els]
	titel = [t for t in titel if t]
	autoren = [_kurz("".join(a.itertext())) for a in (
		_kinder(erstes(eig, "authors"), "author") if erstes(eig, "authors") is not None else [])]
	buch, nummer = "", ""
	buecher = _kinder(erstes(eig, "songbooks"), "songbook") if erstes(eig, "songbooks") is not None else []
	if buecher:
		buch, nummer = _kurz(buecher[0].get("name")), _kurz(buecher[0].get("entry"))

	def feld(name: str) -> str:
		el = erstes(eig, name)
		return _kurz("".join(el.itertext()), 300) if el is not None else ""

	strophen: list[dict[str, Any]] = []
	lyrics = erstes(wurzel, "lyrics")
	for vers in (_kinder(lyrics, "verse") if lyrics is not None else []):
		kennung = str(vers.get("name") or "").strip().lower()
		m = re.match(r"^([a-z])(\d{1,3})?", kennung)
		typ = _OL_TYP.get(m.group(1), "Teil") if m else "Strophe"
		nummer_v = int(m.group(2)) if m and m.group(2) else 1
		teile = [_zeilentext(l) for l in _kinder(vers, "lines")]
		zeilen = [re.sub(r"[ \t]+", " ", z).strip() for z in "\n\n".join(teile).split("\n")]
		inhalt = "\n".join(zeilen).strip()
		if not inhalt:
			continue
		zeile = {"nummer": nummer_v, "typ": typ, "text": inhalt}
		if vers.get("lang"):
			zeile["sprache"] = _kurz(vers.get("lang"), 20)
		strophen.append(zeile)
	if len(strophen) > MAX_STROPHEN:
		raise ImportFehler(f"Mehr als {MAX_STROPHEN} Abschnitte — das ist kein einzelnes Lied.")
	return {
		"format": "openlyrics",
		"titel": (titel[0] if titel else "") or _titel_aus_dateiname(dateiname),
		"alternativtitel": titel[1] if len(titel) > 1 else "",
		"ccli_nummer": feld("ccliNo"),
		"buch": buch, "gesangbuch_nummer": nummer,
		"rechtehinweis": " · ".join(x for x in (", ".join(a for a in autoren if a),
		                                         feld("copyright")) if x)[:600],
		"notiz": "",
		"strophen": strophen,
		"hinweise": [],
	}


# ── Einfache Textdatei ──────────────────────────────────────────────────────

def lies_text(text: str, dateiname: str = "") -> dict[str, Any]:
	bloecke = _bloecke_nach_leerzeilen(text.splitlines())
	titel = _titel_aus_dateiname(dateiname)
	hinweise: list[str] = []
	# Eine einzelne erste Zeile vor einer Leerzeile ist die Ueberschrift —
	# ausser sie ist selbst eine Abschnittsmarke.
	if len(bloecke) > 1 and len(bloecke[0]) == 1 and _marke(bloecke[0][0]) is None:
		titel = _kurz(bloecke[0][0]) or titel
		bloecke = bloecke[1:]
	else:
		hinweise.append("Titel aus dem Dateinamen übernommen.")
	return {
		"format": "text", "titel": titel, "alternativtitel": "", "ccli_nummer": "",
		"buch": "", "gesangbuch_nummer": "", "rechtehinweis": "", "notiz": "",
		"strophen": _strophen_aus_bloecken(bloecke), "hinweise": hinweise,
	}


# ── Einstieg ────────────────────────────────────────────────────────────────

def erkenne_format(dateiname: str, text: str) -> str:
	endung = str(dateiname or "").lower().rsplit(".", 1)[-1]
	kopf = text.lstrip("﻿ \t\r\n")[:400]
	if kopf.startswith("<"):
		return "openlyrics"
	if endung == "sng" or re.search(r"^#(LangCount|Title|Editor|Version)=", kopf, re.M):
		return "songbeamer"
	return "text"


def lies_lied(dateiname: str, inhalt: Any) -> dict[str, Any]:
	"""Eine Datei lesen. Wirft `ImportFehler` mit einer Meldung fuer Menschen."""
	if not isinstance(inhalt, str):
		raise ImportFehler("Die Datei ist kein Text.")
	if len(inhalt) > MAX_ZEICHEN:
		raise ImportFehler("Die Datei ist zu groß für einen Liedtext.")
	if "\x00" in inhalt:
		raise ImportFehler("Die Datei ist kein Text (Binärdaten).")
	text = inhalt.lstrip("﻿")
	if not text.strip():
		raise ImportFehler("Die Datei ist leer.")
	fmt = erkenne_format(dateiname, text)
	lied = {"songbeamer": lies_songbeamer, "openlyrics": lies_openlyrics,
	        "text": lies_text}[fmt](text, dateiname)
	if not lied["titel"]:
		raise ImportFehler("Kein Titel gefunden.")
	if not lied["strophen"]:
		lied["hinweise"].append("Kein Liedtext gefunden — nur der Titel wird übernommen.")
	return lied
