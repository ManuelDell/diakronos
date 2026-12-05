"""KAL-TERMINE (DMB-1e26ca39e9fa, Manuel 05.12.) — Termine eines Kalenders
in der Kalenderverwaltung auflisten und im Stapel aendern.

Unter „Kalender verwalten“ steht je Kalender der Bereich „Termine“. Dort
markiert man Termine und wendet EINE Aktion auf alle an. Angeboten wird nur,
was fuer viele Termine gleich sinnvoll ist:

  verschieben   in einen anderen Kalender verschieben
  loeschen      in den Papierkorb legen (einzeln wiederherstellbar)

Titel, Zeit und Ort gehoeren zum einzelnen Termin und sind nicht dabei.

Recht: wer den Kalender im Kern ``verwalten`` darf (wie Bearbeiten/Loeschen
des Kalenders, `kalender_verwaltung._require_kalender_verwalten`); beim
Verschieben auch den ZIEL-Kalender. Jeder markierte Termin muss zu DIESEM
Kalender gehoeren — ein fremder Termin in der Liste bricht den ganzen Aufruf ab.
"""

from __future__ import annotations

FRAPPE_MODULE = "diakronos.kronos.api.kalender_termine"

import json as _json
from typing import Any

from sqlalchemy import or_, select

from diakronos_app import db as database
from diakronos_app import papierkorb
from diakronos_app.api.kronos.kalender_verwaltung import _require_kalender_verwalten
from diakronos_app.frappe_compat import api_helpers as _sh
from diakronos_app.frappe_compat.exceptions import DoesNotExistError, throw
from diakronos_app.frappe_compat.query import get_value
from diakronos_app.frappe_compat.registry import whitelist
from diakronos_app.models.kronos import Element
from diakronos_app.zeit import jetzt_wanduhr

#: Termine je Liste und je Sammelaktion — eine Menge, die man noch ueberblickt.
MAX_TERMINE = 500
ZEITRAEUME = ("kommend", "vergangen", "alle")
AKTIONEN = ("verschieben", "loeschen")


def _kalender(wert: Any) -> str:
    name = str(wert or "").strip()
    if not name:
        throw("Bitte einen Kalender wählen.")
    return name


@whitelist(allow_guest=False)
def get_kalender_termine(kalender: Any, zeitraum: str = "kommend", suche: str = "") -> dict[str, Any]:
    """Die Termine EINES Kalenders fuer die Verwaltung (ohne Papierkorb).

    `zeitraum`: ``kommend`` (ab jetzt, naechster zuerst), ``vergangen``
    (juengster zuerst) oder ``alle``. `suche` filtert den Titel. Geliefert
    werden hoechstens `MAX_TERMINE`; `mehr` sagt, ob es weitere gibt.
    """
    name = _kalender(kalender)
    _require_kalender_verwalten(name)
    if zeitraum not in ZEITRAEUME:
        throw("Unbekannter Zeitraum.")
    begriff = str(suche or "").strip()[:140]
    jetzt = jetzt_wanduhr()
    frage = select(Element).where(Element.element_calendar == name,
                                  Element.geloescht_am.is_(None))
    if zeitraum == "kommend":
        frage = frage.where(or_(Element.element_end >= jetzt, Element.element_start >= jetzt))
        frage = frage.order_by(Element.element_start.asc())
    elif zeitraum == "vergangen":
        frage = frage.where(or_(Element.element_end < jetzt,
                                (Element.element_end.is_(None)) & (Element.element_start < jetzt)))
        frage = frage.order_by(Element.element_start.desc())
    else:
        frage = frage.order_by(Element.element_start.asc())
    if begriff:
        frage = frage.where(Element.element_name.icontains(begriff, autoescape=True))
    with database.SessionLocal() as sitzung:
        zeilen = list(sitzung.scalars(frage.limit(MAX_TERMINE + 1)))
    mehr = len(zeilen) > MAX_TERMINE
    termine = [{
        "name": z.name,
        "titel": z.element_name or "",
        "start": z.element_start.isoformat(sep=" ") if z.element_start else "",
        "ende": z.element_end.isoformat(sep=" ") if z.element_end else "",
        "ganztaegig": bool(z.all_day),
        "serie": bool(z.series_id),
        "status": z.status or "",
    } for z in zeilen[:MAX_TERMINE]]
    return {"kalender": name, "zeitraum": zeitraum, "termine": termine, "mehr": mehr,
            "max": MAX_TERMINE}


def _terminnamen(termine: Any, kalender: str) -> list[str]:
    if isinstance(termine, str):
        try:
            termine = _json.loads(termine)
        except ValueError:
            throw("Die Auswahl ist nicht lesbar.")
    if not isinstance(termine, list) or not termine:
        throw("Bitte markiere mindestens einen Termin.")
    namen: list[str] = []
    for t in termine:
        n = str(t or "").strip()
        if n and n not in namen:
            namen.append(n)
    if not namen:
        throw("Bitte markiere mindestens einen Termin.")
    if len(namen) > MAX_TERMINE:
        throw(f"Höchstens {MAX_TERMINE} Termine auf einmal.")
    with database.SessionLocal() as sitzung:
        zeilen = sitzung.execute(
            select(Element.name, Element.element_calendar)
            .where(Element.name.in_(namen), Element.geloescht_am.is_(None))
        ).all()
    hier = {n for n, k in zeilen if k == kalender}
    fehlend = [n for n in namen if n not in hier]
    if fehlend:
        # Bewusst EIN Satz fuer „gibt es nicht mehr“ und „gehoert nicht zu
        # diesem Kalender“: keine Auskunft ueber fremde Termine.
        throw(f"{len(fehlend)} der markierten Termine gehören nicht (mehr) zu "
              "diesem Kalender — bitte die Liste neu laden.", DoesNotExistError)
    return namen


@whitelist(methods=["POST"], allow_guest=False)
def update_kalender_termine_sammel(kalender: Any, termine: Any, aktion: str,
                                   wert: Any = None) -> dict[str, Any]:
    """EINE Aktion auf alle markierten Termine eines Kalenders (Modulkopf)."""
    name = _kalender(kalender)
    user = _require_kalender_verwalten(name)
    if aktion not in AKTIONEN:
        throw("Diese Sammelaktion gibt es nicht.")
    namen = _terminnamen(termine, name)

    if aktion == "loeschen":
        # Der Papierkorb fuehrt seine eigene Transaktion je Zeile und ist
        # idempotent; jeder Termin laesst sich einzeln wiederherstellen.
        from diakronos_app.api.kronos.event_crud import _aenderungen_zu_element_entfernen

        for n in namen:
            _aenderungen_zu_element_entfernen(n)
            papierkorb.loeschen("Element", n, von=user)
        return {"success": True, "aktion": aktion, "gewaehlt": len(namen),
                "geaendert": len(namen), "termine": namen,
                "wiederherstellbar_tage": papierkorb.AUFBEWAHRUNG_TAGE}

    ziel = _kalender(wert)
    if ziel == name:
        throw("Die Termine stehen schon in diesem Kalender.")
    if not get_value("Kalender", ziel, "name"):
        throw("Der Zielkalender wurde nicht gefunden — bitte die Auswahl neu laden.",
              DoesNotExistError)
    _require_kalender_verwalten(ziel)

    from diakronos_app.db import SessionLocal, als_aktuelle_sitzung

    with SessionLocal.begin() as sitzung:
        with als_aktuelle_sitzung(sitzung):
            for n in namen:
                _sh._update_doc("Element", n, {"element_calendar": ziel})
    return {"success": True, "aktion": aktion, "gewaehlt": len(namen),
            "geaendert": len(namen), "termine": namen, "ziel": ziel}
