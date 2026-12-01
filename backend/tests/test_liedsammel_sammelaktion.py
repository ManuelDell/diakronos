"""LIED-SAMMEL — mehrere Lieder auf einmal aendern (Manuel 01.12.)."""

from __future__ import annotations

import pytest

from diakronos_app.frappe_compat.session import set_user

API = "diakronos.psalmos.api.liedsammel.update_lieder_sammel"
BRUNO = "bruno@example.org"
GAST = "gerda@example.org"
ALLE = ["LIED-1", "LIED-2", "LIED-3"]


@pytest.fixture()
def welt(patched_db):
    from diakronos_app.models.core import User
    from diakronos_app.models.diakonos import Dienstbereich, Gruppe, GruppeVerantwortlicher
    from diakronos_app.models.psalmos import (
        Lied, Liedgruppe, LiedgruppeLied, LiedKategorie, Liedkategorie,
    )

    sess = patched_db()
    sess.add_all([
        User(name=BRUNO, email=BRUNO, full_name="Bruno Beispiel", enabled=1),
        User(name=GAST, email=GAST, full_name="Gerda Gast", enabled=1),
        Dienstbereich(name="Musik und Worship", ministry="Musik und Worship", docstatus=0, idx=0),
        Gruppe(name="GRP-WORSHIP", gruppenname="Worship-Band",
               dienstbereich="Musik und Worship", docstatus=0, idx=0),
        GruppeVerantwortlicher(name="GV-1", parent="GRP-WORSHIP", parenttype="Gruppe",
                               parentfield="verantwortliche", user=BRUNO, docstatus=0, idx=1),
        Lied(name="LIED-1", titel="Eins", quelle="ohne", aktiv=1, rechte_status="Ungeklärt",
             docstatus=0, idx=0),
        Lied(name="LIED-2", titel="Zwei", quelle="ohne", aktiv=1, rechte_status="Lizenz vorhanden",
             docstatus=0, idx=0),
        Lied(name="LIED-3", titel="Drei", quelle="ohne", aktiv=1, docstatus=0, idx=0),
        Liedkategorie(name="Lobpreis", kategoriename="Lobpreis", docstatus=0, idx=0),
        LiedKategorie(name="LK-1", parent="LIED-1", parenttype="Lied", parentfield="kategorien",
                      kategorie="Lobpreis", docstatus=0, idx=1),
        Liedgruppe(name="LG-1", gruppenname="Adventsprojekt", typ="Projekt", status="Aktiv",
                   docstatus=0, idx=0),
        LiedgruppeLied(name="LGL-1", parent="LG-1", parenttype="Liedgruppe", parentfield="lieder",
                       lied="LIED-2", reihenfolge=1, docstatus=0, idx=1),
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


def ruf(client, **daten):
    return client.post(f"/api/method/{API}", json=daten)


def test_rechte_status_fuer_alle(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied

    r = ruf(client, lieder=ALLE, aktion="rechte_status", wert="Lizenz vorhanden")
    assert r.status_code == 200, r.text
    daten = r.json()["message"]
    assert (daten["gewaehlt"], daten["geaendert"]) == (3, 2)   # LIED-2 hatte ihn schon
    welt.expire_all()
    assert {l.rechte_status for l in welt.query(Lied).all()} == {"Lizenz vorhanden"}


def test_unbekannter_status_aendert_nichts(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied

    r = ruf(client, lieder=ALLE, aktion="rechte_status", wert="Frei erfunden")
    assert r.status_code == 417, r.text
    welt.expire_all()
    assert welt.get(Lied, "LIED-1").rechte_status == "Ungeklärt"


def test_streaming(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied

    r = ruf(client, lieder=["LIED-1", "LIED-3"], aktion="streaming", wert=True)
    assert r.json()["message"]["geaendert"] == 2
    welt.expire_all()
    assert [bool(welt.get(Lied, n).streaming_erlaubt) for n in ALLE] == [True, False, True]


def test_kategorie_ergaenzen_ohne_doppel_und_mit_neuem_katalogeintrag(client, welt, als_bruno):
    from diakronos_app.models.psalmos import LiedKategorie, Liedkategorie

    r = ruf(client, lieder=ALLE, aktion="kategorie_hinzu", wert="Lobpreis")
    assert r.json()["message"]["geaendert"] == 2          # LIED-1 hatte sie schon
    welt.expire_all()
    assert welt.query(LiedKategorie).filter(LiedKategorie.kategorie == "Lobpreis").count() == 3

    r = ruf(client, lieder=["LIED-1"], aktion="kategorie_hinzu", wert="Advent neu")
    assert r.status_code == 200, r.text
    welt.expire_all()
    assert welt.get(Liedkategorie, "Advent neu") is not None
    assert welt.query(LiedKategorie).filter(LiedKategorie.parent == "LIED-1").count() == 2


def test_in_liedgruppe_aufnehmen_haengt_hinten_an(client, welt, als_bruno):
    from diakronos_app.models.psalmos import LiedgruppeLied

    r = ruf(client, lieder=ALLE, aktion="liedgruppe_hinzu", wert="LG-1")
    assert r.status_code == 200, r.text
    assert r.json()["message"]["geaendert"] == 2          # LIED-2 war schon drin
    welt.expire_all()
    zeilen = welt.query(LiedgruppeLied).filter(LiedgruppeLied.parent == "LG-1").order_by(
        LiedgruppeLied.reihenfolge).all()
    assert [(z.lied, z.reihenfolge) for z in zeilen] == [("LIED-2", 1), ("LIED-1", 2), ("LIED-3", 3)]
    assert {z.parenttype for z in zeilen} == {"Liedgruppe"}

    r = ruf(client, lieder=ALLE, aktion="liedgruppe_hinzu", wert="LG-gibt-es-nicht")
    assert r.status_code == 404, r.text


def test_loeschen_legt_in_den_papierkorb(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied

    r = ruf(client, lieder=["LIED-1", "LIED-3"], aktion="loeschen")
    assert r.status_code == 200, r.text
    assert r.json()["message"]["geaendert"] == 2
    welt.expire_all()
    assert [welt.get(Lied, n).geloescht_am is not None for n in ALLE] == [True, False, True]
    # ein geloeschtes Lied ist fuer weitere Sammelaktionen nicht mehr da
    r = ruf(client, lieder=["LIED-1"], aktion="streaming", wert=True)
    assert r.status_code == 404, r.text


def test_ein_fehlendes_lied_verhindert_alles(client, welt, als_bruno):
    from diakronos_app.models.psalmos import Lied

    r = ruf(client, lieder=["LIED-1", "LIED-99"], aktion="rechte_status", wert="Gemeinfrei")
    assert r.status_code == 404, r.text
    welt.expire_all()
    assert welt.get(Lied, "LIED-1").rechte_status == "Ungeklärt"


def test_grenzen_und_unbekannte_aktion(client, welt, als_bruno):
    from diakronos_app.api.psalmos import liedsammel

    assert ruf(client, lieder=[], aktion="streaming", wert=True).status_code == 417
    viele = [f"L-{i}" for i in range(liedsammel.MAX_LIEDER + 1)]
    assert ruf(client, lieder=viele, aktion="streaming", wert=True).status_code == 417
    assert ruf(client, lieder=ALLE, aktion="titel", wert="x").status_code == 417
    assert ruf(client, lieder=ALLE, aktion="kategorie_hinzu", wert="  ").status_code == 417


def test_ohne_schreibrecht_nichts(client, welt):
    set_user(GAST)
    try:
        r = ruf(client, lieder=ALLE, aktion="loeschen")
        assert r.status_code == 403, r.text
    finally:
        set_user("Administrator")
