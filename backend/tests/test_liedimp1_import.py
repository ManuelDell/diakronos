"""LIED-IMP-1 — Lieder aus SongBeamer-, OpenLyrics- und Textdateien importieren."""

from __future__ import annotations

import pytest

from diakronos_app import lied_import
from diakronos_app.frappe_compat.session import set_user

IMP = "diakronos.psalmos.api.liedimport"
BRUNO = "bruno@example.org"
GAST = "gerda@example.org"

SNG = """#LangCount=1
#Title=Wie du warst vor aller Zeit
#Author=Ignaz Franz
#(c)=gemeinfrei
#CCLI=12345
---
Vers 1
Zeile eins
Zeile zwei
--
Zeile drei
---
Refrain
Heilig, heilig
---
Ohne Marke
"""

OPENLYRICS = (
    "<?xml version='1.0' encoding='UTF-8'?>"
    '<song xmlns="http://openlyrics.info/namespace/2009/song" version="0.8">'
    "<properties><titles><title>Erstaunliche Gnade</title><title>Amazing Grace 2</title></titles>"
    "<authors><author>John Newton</author></authors><ccliNo>4639462</ccliNo>"
    '<songbooks><songbook name="FJ" entry="12"/></songbooks></properties>'
    '<lyrics><verse name="v1"><lines>Erste Zeile<br/>zweite <chord name="G"/>Zeile</lines></verse>'
    '<verse name="c1"><lines>Kehrvers</lines></verse></lyrics></song>'
)


# ── reine Logik ─────────────────────────────────────────────────────────────

def test_songbeamer_kopf_und_abschnitte():
    lied = lied_import.lies_lied("egal.sng", SNG)
    assert lied["format"] == "songbeamer"
    assert lied["titel"] == "Wie du warst vor aller Zeit"
    assert lied["ccli_nummer"] == "12345"
    assert lied["rechtehinweis"] == "Ignaz Franz · gemeinfrei"
    assert [(s["typ"], s["nummer"]) for s in lied["strophen"]] == [
        ("Strophe", 1), ("Refrain", 1), ("Strophe", 2)]
    # „--“ ist ein Seitenumbruch IN der Strophe, kein neuer Abschnitt
    assert lied["strophen"][0]["text"] == "Zeile eins\nZeile zwei\n\nZeile drei"


def test_openlyrics_titel_buch_und_zeilen():
    lied = lied_import.lies_lied("a.xml", OPENLYRICS)
    assert lied["format"] == "openlyrics"
    assert (lied["titel"], lied["alternativtitel"]) == ("Erstaunliche Gnade", "Amazing Grace 2")
    assert (lied["buch"], lied["gesangbuch_nummer"]) == ("FJ", "12")
    assert lied["strophen"][0] == {"nummer": 1, "typ": "Strophe",
                                   "text": "Erste Zeile\nzweite Zeile"}
    assert lied["strophen"][1]["typ"] == "Refrain"


def test_textdatei_titel_aus_erster_zeile_oder_dateiname():
    a = lied_import.lies_lied("x.txt", "Der Titel\n\nA\nB\n\nRefrain:\nHalleluja\n")
    assert a["titel"] == "Der Titel"
    assert [s["typ"] for s in a["strophen"]] == ["Strophe", "Refrain"]
    b = lied_import.lies_lied("ordner/Mein_Lied.txt", "A\nB\n\nC\n")
    assert b["titel"] == "Mein Lied"
    assert len(b["strophen"]) == 2


def test_einzelner_buchstabe_ist_keine_marke():
    lied = lied_import.lies_lied("x.txt", "Titel\n\nO\nHaupt voll Blut\n")
    assert lied["strophen"][0]["text"] == "O\nHaupt voll Blut"


@pytest.mark.parametrize("inhalt, teil", [
    ("", "leer"),
    ("a\x00b", "Binär"),
    ("x" * (lied_import.MAX_ZEICHEN + 1), "zu groß"),
    ('<!DOCTYPE s [<!ENTITY x "y">]><song>&x;</song>', "unzulässig"),
    ("<html><body/></html>", "OpenLyrics"),
    (None, "kein Text"),
])
def test_unlesbares_wird_mit_klartext_abgewiesen(inhalt, teil):
    with pytest.raises(lied_import.ImportFehler) as fehler:
        lied_import.lies_lied("d.xml", inhalt)
    assert teil in str(fehler.value)


# ── Schnittstelle ───────────────────────────────────────────────────────────

@pytest.fixture()
def welt(patched_db):
    from diakronos_app.models.core import User
    from diakronos_app.models.diakonos import Dienstbereich, Gruppe, GruppeVerantwortlicher
    from diakronos_app.models.psalmos import Lied

    sess = patched_db()
    sess.add_all([
        User(name=BRUNO, email=BRUNO, full_name="Bruno Beispiel", enabled=1),
        User(name=GAST, email=GAST, full_name="Gerda Gast", enabled=1),
        Dienstbereich(name="Musik und Worship", ministry="Musik und Worship",
                      docstatus=0, idx=0),
        Gruppe(name="GRP-WORSHIP", gruppenname="Worship-Band",
               dienstbereich="Musik und Worship", docstatus=0, idx=0),
        GruppeVerantwortlicher(name="GV-1", parent="GRP-WORSHIP", parenttype="Gruppe",
                               parentfield="verantwortliche", user=BRUNO, docstatus=0, idx=1),
        Lied(name="LIED-1", titel="Erstaunliche Gnade", quelle="ohne", aktiv=1,
             docstatus=0, idx=0),
    ])
    sess.commit()
    from rechte_hilfe import uebernehmen

    uebernehmen(sess)
    yield sess
    sess.close()


@pytest.fixture()
def als_bruno(welt):
    set_user(BRUNO)
    yield BRUNO
    set_user("Administrator")


DATEIEN = [
    {"name": "neu.sng", "inhalt": SNG},
    {"name": "schon-da.xml", "inhalt": OPENLYRICS},
    {"name": "doppelt.txt", "inhalt": "Wie du warst vor aller Zeit\n\nText\n"},
    {"name": "kaputt.xml", "inhalt": "<html/>"},
]


def test_vorschau_ordnet_ein_und_schreibt_nichts(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied

    r = client.post(f"/api/method/{IMP}.import_lieder_vorschau", json={"dateien": DATEIEN})
    assert r.status_code == 200, r.text
    daten = r.json()["message"]
    assert [z["status"] for z in daten["zeilen"]] == ["neu", "dublette", "dublette", "fehler"]
    assert daten["summe"] == {"neu": 1, "dublette": 2, "fehler": 1, "angelegt": 0}
    assert daten["zeilen"][0]["strophen"] == 3
    assert daten["zeilen"][0]["anfang"] == "Zeile eins"
    assert "_lied" not in daten["zeilen"][0]
    welt.expire_all()
    assert welt.query(Lied).count() == 1


def test_uebernahme_legt_nur_neue_an(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied, Liedstrophe

    r = client.post(f"/api/method/{IMP}.import_lieder_uebernehmen", json={"dateien": DATEIEN})
    assert r.status_code == 200, r.text
    daten = r.json()["message"]
    assert [z["status"] for z in daten["zeilen"]] == ["angelegt", "dublette", "dublette", "fehler"]
    welt.expire_all()
    assert welt.query(Lied).count() == 2
    neu = welt.query(Lied).filter(Lied.titel == "Wie du warst vor aller Zeit").one()
    assert neu.name == daten["zeilen"][0]["lied"]
    assert (neu.ccli_nummer, neu.quelle, bool(neu.aktiv)) == ("12345", "ohne", True)
    strophen = welt.query(Liedstrophe).filter(Liedstrophe.parent == neu.name).order_by(
        Liedstrophe.idx).all()
    assert [(s.typ, s.nummer) for s in strophen] == [("Strophe", 1), ("Refrain", 1), ("Strophe", 2)]

    # zweiter Lauf: nichts kommt doppelt
    r = client.post(f"/api/method/{IMP}.import_lieder_uebernehmen", json={"dateien": DATEIEN})
    assert r.json()["message"]["summe"]["angelegt"] == 0
    welt.expire_all()
    assert welt.query(Lied).count() == 2


def test_ohne_schreibrecht_kein_import(client, welt):
    set_user(GAST)
    try:
        for fn in ("import_lieder_vorschau", "import_lieder_uebernehmen"):
            r = client.post(f"/api/method/{IMP}.{fn}", json={"dateien": DATEIEN})
            assert r.status_code == 403, r.text
    finally:
        set_user("Administrator")


def test_grenzen(client, welt, als_bruno):
    from diakronos_app.api.psalmos import liedimport

    viele = [{"name": f"{i}.txt", "inhalt": "T\n\nx\n"} for i in range(liedimport.MAX_DATEIEN + 1)]
    r = client.post(f"/api/method/{IMP}.import_lieder_vorschau", json={"dateien": viele})
    assert r.status_code == 417, r.text
    r = client.post(f"/api/method/{IMP}.import_lieder_vorschau", json={"dateien": []})
    assert r.status_code == 417, r.text
