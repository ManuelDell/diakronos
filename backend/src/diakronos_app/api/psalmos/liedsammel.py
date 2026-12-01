"""LIED-SAMMEL (Manuel 01.12.) — mehrere Lieder auf einmal aendern.

Aus der Liederliste markiert man Lieder und wendet EINE Aktion auf alle an.
Angeboten wird nur, was fuer viele Lieder gleich sinnvoll ist:

  rechte_status    Rechte-Status setzen (z. B. „Lizenz vorhanden“)
  streaming        Streaming erlaubt ja/nein
  kategorie_hinzu  eine Kategorie ergaenzen (vorhandene bleiben)
  anlass_hinzu     einen Anlass ergaenzen (vorhandene bleiben)
  liedgruppe_hinzu in eine Liedgruppe (Projekt, Sammlung, Mappe …) aufnehmen
  loeschen         in den Papierkorb legen (wiederherstellbar)

Titel, Nummern und Strophen gehoeren zum einzelnen Lied und sind nicht dabei.

Recht: wie `save_lied`. Alles laeuft in EINER Transaktion — entweder gilt die
Aenderung fuer alle markierten Lieder oder fuer keines. Lieder, die die
Aenderung schon haben (Kategorie vorhanden, schon in der Liedgruppe), zaehlen
als „unveraendert“ und werden nicht doppelt eingetragen.
"""

from __future__ import annotations

FRAPPE_MODULE = "diakronos.psalmos.api.liedsammel"

import json as _json
from typing import Any

from diakronos_app import papierkorb
from diakronos_app.api.psalmos import musik
from diakronos_app.frappe_compat import api_helpers as _sh
from diakronos_app.frappe_compat import whitelist
from diakronos_app.frappe_compat.exceptions import DoesNotExistError, throw
from diakronos_app.frappe_compat.query import get_all, get_value

#: Lieder je Aufruf — eine Liste, die man noch ueberblickt.
MAX_LIEDER = 200
RECHTE_STATUS = ["Ungeklärt", "Gemeinfrei", "Lizenz vorhanden", "Lizenz nötig"]
AKTIONEN = ("rechte_status", "streaming", "kategorie_hinzu", "anlass_hinzu",
            "liedgruppe_hinzu", "loeschen")


def _liednamen(lieder: Any) -> list[str]:
	if isinstance(lieder, str):
		try:
			lieder = _json.loads(lieder)
		except ValueError:
			throw("Die Auswahl ist nicht lesbar.")
	if not isinstance(lieder, list) or not lieder:
		throw("Bitte markiere mindestens ein Lied.")
	namen: list[str] = []
	for l in lieder:
		name = str(l or "").strip()
		if name and name not in namen:
			namen.append(name)
	if not namen:
		throw("Bitte markiere mindestens ein Lied.")
	if len(namen) > MAX_LIEDER:
		throw(f"Höchstens {MAX_LIEDER} Lieder auf einmal.")
	vorhanden = {r["name"] for r in get_all(
		"Lied", filters={"name": ["in", namen], "geloescht_am": ["is", "not set"]},
		fields=["name"]) or []}
	fehlend = [n for n in namen if n not in vorhanden]
	if fehlend:
		throw(f"{len(fehlend)} der markierten Lieder gibt es nicht mehr — "
		      "bitte die Liste neu laden.", DoesNotExistError)
	return namen


def _text(wert: Any, was: str) -> str:
	text = str(wert or "").strip()
	if not text:
		throw(f"Bitte {was} wählen.")
	if len(text) > 140:
		throw(f"{was}: höchstens 140 Zeichen.")
	return text


def _katalog_hinzu(namen: list[str], doctype: str, namensfeld: str, kind: str,
                   feld: str, kindfeld: str, wert: Any, was: str) -> int:
	"""Einen Katalogeintrag (Kategorie/Anlass) bei allen ergaenzen."""
	kennung = musik._katalog_zuordnungen(doctype, namensfeld, [_text(wert, was)])[0]
	hat = {r["parent"] for r in get_all(
		kind, filters={"parent": ["in", namen], "parentfield": feld, kindfeld: kennung},
		fields=["parent"]) or []}
	geaendert = 0
	for name in namen:
		if name in hat:
			continue
		_sh._child_insert(kind, name, feld, {kindfeld: kennung}, parenttype="Lied")
		geaendert += 1
	return geaendert


@whitelist(methods=["POST"], allow_guest=False)
def update_lieder_sammel(lieder: Any, aktion: str, wert: Any = None) -> dict[str, Any]:
	"""EINE Aktion auf alle markierten Lieder anwenden (siehe Modulkopf)."""
	musik._require_write()
	if aktion not in AKTIONEN:
		throw("Diese Sammelaktion gibt es nicht.")

	from diakronos_app.db import SessionLocal, als_aktuelle_sitzung

	if aktion == "loeschen":
		# Der Papierkorb fuehrt seine eigene Transaktion je Zeile und ist
		# idempotent; ein Lied laesst sich einzeln wiederherstellen.
		namen = _liednamen(lieder)
		user = musik._require_login()
		for name in namen:
			papierkorb.loeschen("Lied", name, von=user)
		return {"success": True, "aktion": aktion, "gewaehlt": len(namen),
		        "geaendert": len(namen), "lieder": namen,
		        "wiederherstellbar_tage": papierkorb.AUFBEWAHRUNG_TAGE}

	with SessionLocal.begin() as sitzung:
		with als_aktuelle_sitzung(sitzung):
			namen = _liednamen(lieder)
			if aktion == "rechte_status":
				if wert not in RECHTE_STATUS:
					throw("Unbekannter Rechte-Status. Erlaubt: " + ", ".join(RECHTE_STATUS) + ".")
				geaendert = _felder(namen, "rechte_status", wert)
			elif aktion == "streaming":
				if not isinstance(wert, bool) and wert not in (0, 1):
					throw("Bitte „erlaubt“ oder „nicht erlaubt“ wählen.")
				geaendert = _felder(namen, "streaming_erlaubt", 1 if wert else 0)
			elif aktion == "kategorie_hinzu":
				geaendert = _katalog_hinzu(namen, "Liedkategorie", "kategoriename",
				                           "Lied Kategorie", "kategorien", "kategorie",
				                           wert, "eine Kategorie")
			elif aktion == "anlass_hinzu":
				geaendert = _katalog_hinzu(namen, "Liedanlass", "anlassname",
				                           "Lied Anlass", "anlaesse", "anlass",
				                           wert, "einen Anlass")
			else:
				geaendert = _in_liedgruppe(namen, _text(wert, "eine Liedgruppe"))
			return {"success": True, "aktion": aktion, "gewaehlt": len(namen),
			        "geaendert": geaendert, "lieder": namen}


def _felder(namen: list[str], feld: str, wert: Any) -> int:
	"""Ein Kopffeld bei allen setzen; zaehlt nur echte Aenderungen."""
	geaendert = 0
	for r in get_all("Lied", filters={"name": ["in", namen]}, fields=["name", feld]) or []:
		alt = r.get(feld)
		if (bool(alt) if isinstance(wert, int) else alt) == (bool(wert) if isinstance(wert, int) else wert):
			continue
		_sh._update_doc("Lied", r["name"], {feld: wert})
		geaendert += 1
	return geaendert


def _in_liedgruppe(namen: list[str], liedgruppe: str) -> int:
	"""Lieder ans Ende einer Liedgruppe haengen (schon enthaltene bleiben)."""
	if not get_value("Liedgruppe", liedgruppe, "name"):
		throw("Die Liedgruppe wurde nicht gefunden — bitte die Auswahl neu laden.",
		      DoesNotExistError)
	zeilen = get_all("Liedgruppe Lied",
	                 filters={"parent": liedgruppe, "parentfield": "lieder"},
	                 fields=["lied", "reihenfolge"]) or []
	hat = {z.get("lied") for z in zeilen}
	letzte = max([int(z.get("reihenfolge") or 0) for z in zeilen] + [len(zeilen)])
	geaendert = 0
	for name in namen:
		if name in hat:
			continue
		letzte += 1
		_sh._child_insert("Liedgruppe Lied", liedgruppe, "lieder",
		                  {"lied": name, "reihenfolge": letzte}, parenttype="Liedgruppe")
		geaendert += 1
	return geaendert
