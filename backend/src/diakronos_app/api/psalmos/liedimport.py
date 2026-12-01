"""LIED-IMP-1 (Manuel 01.12.) — Lieder aus Dateien importieren.

Zwei Schritte, wie beim Personen-Import: erst die VORSCHAU (nichts wird
geschrieben), dann die UEBERNAHME. Beide lesen die Dateien am Server neu —
die Oberflaeche zeigt nur, was der Server gelesen hat.

Gelesen werden SongBeamer (.sng), OpenLyrics/OpenLP (.xml) und Textdateien
(`diakronos_app.lied_import`). Recht: wie `save_lied` (HV/MV der Gruppen mit
Modul „Lieder“ oder Administrator).

Dubletten (gleicher Titel oder gleiche Buch+Nummer, Regel aus
`musik._dublette_pruefen`) werden in der Vorschau markiert und bei der
Uebernahme UEBERSPRUNGEN — ein Import legt nie still ein zweites Lied an.
"""

from __future__ import annotations

FRAPPE_MODULE = "diakronos.psalmos.api.liedimport"

import json as _json
from typing import Any

from diakronos_app import lied_import
from diakronos_app.api.psalmos import musik
from diakronos_app.frappe_compat import api_helpers as _sh
from diakronos_app.frappe_compat import whitelist
from diakronos_app.frappe_compat.exceptions import ValidationError, throw

#: Dateien je Aufruf. Grosse Sammlungen schickt die Oberflaeche in Stapeln.
MAX_DATEIEN = 50
#: Zeichen aller Dateien eines Aufrufs zusammen.
MAX_ZEICHEN_GESAMT = 2_000_000


def _dateien(dateien: Any) -> list[dict[str, str]]:
	if isinstance(dateien, str):
		try:
			dateien = _json.loads(dateien)
		except ValueError:
			throw("Die Dateiliste ist nicht lesbar.")
	if not isinstance(dateien, list) or not dateien:
		throw("Bitte wähle mindestens eine Datei aus.")
	if len(dateien) > MAX_DATEIEN:
		throw(f"Höchstens {MAX_DATEIEN} Dateien je Schritt.")
	aus: list[dict[str, str]] = []
	gesamt = 0
	for d in dateien:
		if not isinstance(d, dict):
			throw("Die Dateiliste ist nicht lesbar.")
		name = str(d.get("name") or "")[:255]
		inhalt = d.get("inhalt")
		if isinstance(inhalt, str):
			gesamt += len(inhalt)
		aus.append({"name": name, "inhalt": inhalt})
	if gesamt > MAX_ZEICHEN_GESAMT:
		throw("Die Dateien sind zusammen zu groß — bitte in kleineren Stapeln importieren.")
	return aus


def _dublette(lied: dict[str, Any]) -> str:
	"""Meldung, falls es das Lied schon gibt — sonst leer."""
	try:
		musik._dublette_pruefen(lied)
	except ValidationError as fehler:
		return str(fehler)
	return ""


def _gelesen(datei: dict[str, Any], schon: set[str]) -> dict[str, Any]:
	"""Eine Datei lesen und einordnen: neu | dublette | fehler."""
	zeile: dict[str, Any] = {"datei": datei["name"], "status": "neu", "meldung": "",
	                         "titel": "", "format": "", "strophen": 0, "anfang": "",
	                         "hinweise": []}
	try:
		lied = lied_import.lies_lied(datei["name"], datei["inhalt"])
	except lied_import.ImportFehler as fehler:
		zeile.update(status="fehler", meldung=str(fehler))
		return zeile
	zeile.update(
		titel=lied["titel"], format=lied["format"], strophen=len(lied["strophen"]),
		anfang=(lied["strophen"][0]["text"].split("\n")[0][:80] if lied["strophen"] else ""),
		hinweise=lied["hinweise"], _lied=lied)
	schluessel = lied["titel"].casefold()
	if schluessel in schon:
		zeile.update(status="dublette", meldung="Derselbe Titel steht mehrfach in dieser Auswahl.")
		return zeile
	schon.add(schluessel)
	meldung = _dublette(lied)
	if meldung:
		zeile.update(status="dublette", meldung="Dieses Lied gibt es schon.")
	return zeile


def _zusammenfassung(zeilen: list[dict[str, Any]]) -> dict[str, int]:
	return {s: sum(1 for z in zeilen if z["status"] == s)
	        for s in ("neu", "dublette", "fehler", "angelegt")}


@whitelist(methods=["POST"], allow_guest=False)
def import_lieder_vorschau(dateien: Any) -> dict[str, Any]:
	"""Dateien lesen und zeigen, was entstuende. Schreibt nichts."""
	musik._require_write()
	schon: set[str] = set()
	zeilen = [_gelesen(d, schon) for d in _dateien(dateien)]
	for z in zeilen:
		z.pop("_lied", None)
	return {"zeilen": zeilen, "summe": _zusammenfassung(zeilen)}


@whitelist(methods=["POST"], allow_guest=False)
def import_lieder_uebernehmen(dateien: Any) -> dict[str, Any]:
	"""Neue Lieder anlegen. Dubletten und unlesbare Dateien bleiben aussen vor.

	Jedes Lied ist EINE Transaktion (Lied + Strophen ganz oder gar nicht); ein
	Fehler bei einem Lied haelt die anderen nicht auf.
	"""
	musik._require_write()
	from diakronos_app.db import SessionLocal, als_aktuelle_sitzung

	schon: set[str] = set()
	zeilen: list[dict[str, Any]] = []
	for datei in _dateien(dateien):
		zeile = _gelesen(datei, schon)
		lied = zeile.pop("_lied", None)
		if zeile["status"] == "neu" and lied is not None:
			felder = {k: lied[k] for k in ("titel", "alternativtitel", "ccli_nummer", "buch",
			                              "gesangbuch_nummer", "rechtehinweis", "notiz")
			          if lied.get(k)}
			felder["aktiv"] = 1
			felder["quelle"] = "buch" if (lied.get("buch") or lied.get("gesangbuch_nummer")) else "ohne"
			try:
				with SessionLocal.begin() as sitzung:
					with als_aktuelle_sitzung(sitzung):
						name = _sh._create("Lied", musik._lied_schreibfelder(felder))
						musik._replace_children("Liedstrophe", name, "strophen", "Lied",
						                        musik._strophen_rows(lied["strophen"]))
				zeile.update(status="angelegt", lied=name)
			except Exception:  # noqa: BLE001 — ein Lied darf den Stapel nicht kippen
				zeile.update(status="fehler", meldung="Das Lied konnte nicht gespeichert werden.")
		zeilen.append(zeile)
	return {"zeilen": zeilen, "summe": _zusammenfassung(zeilen)}
