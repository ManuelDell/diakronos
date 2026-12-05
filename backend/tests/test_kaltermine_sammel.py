"""KAL-TERMINE (DMB-1e26ca39e9fa, Manuel 05.12.) — Termine eines Kalenders in
der Verwaltung auflisten und im Stapel verschieben oder loeschen."""

from __future__ import annotations

from datetime import datetime, timedelta

import pytest

from diakronos_app.frappe_compat.exceptions import DoesNotExistError
from diakronos_app.frappe_compat.exceptions import PermissionError as PermErr
from diakronos_app.frappe_compat.session import set_user
from diakronos_app.models.kronos import Element

from test_r1_rechte_kern import ANNA, REBEKKA, unter, welt  # noqa: F401
from test_r5_kalender_rechte import kal  # noqa: F401


@pytest.fixture()
def termine(kal):  # noqa: F811
    jetzt = datetime.now().replace(microsecond=0)

    def t(name, kalender, tage, titel):
        start = jetzt + timedelta(days=tage)
        return Element(name=name, element_name=titel, element_calendar=kalender,
                       element_start=start, element_end=start + timedelta(hours=1),
                       status="Festgelegt", docstatus=0, idx=0)

    kal.add_all([
        t("T-ALT", "chorkal", -30, "Probe alt"),
        t("T-NEU1", "chorkal", 5, "Probe neu"),
        t("T-NEU2", "chorkal", 9, "Konzert"),
        t("T-FREMD", "jugendkal", 5, "Jugendabend"),
    ])
    kal.commit()
    yield kal
    set_user("Administrator")


def _api():
    from diakronos_app.api.kronos import kalender_termine

    return kalender_termine


def test_liste_nach_zeitraum_und_suche(termine):
    set_user(REBEKKA)
    api = _api()
    kommend = api.get_kalender_termine("chorkal")
    assert [x["name"] for x in kommend["termine"]] == ["T-NEU1", "T-NEU2"]
    assert kommend["mehr"] is False
    assert [x["name"] for x in api.get_kalender_termine("chorkal", "vergangen")["termine"]] == ["T-ALT"]
    assert len(api.get_kalender_termine("chorkal", "alle")["termine"]) == 3
    assert [x["name"] for x in api.get_kalender_termine("chorkal", "alle", "konz")["termine"]] == ["T-NEU2"]


def test_liste_nur_mit_verwaltungsrecht(termine):
    set_user(ANNA)  # darf schreiben, aber nicht verwalten
    with pytest.raises(PermErr):
        _api().get_kalender_termine("chorkal")


def test_loeschen_legt_in_den_papierkorb(termine):
    set_user(REBEKKA)
    api = _api()
    antwort = api.update_kalender_termine_sammel("chorkal", ["T-NEU1", "T-ALT"], "loeschen")
    assert antwort["geaendert"] == 2
    termine.expire_all()
    assert termine.get(Element, "T-NEU1").geloescht_am is not None
    assert termine.get(Element, "T-NEU2").geloescht_am is None
    assert [x["name"] for x in api.get_kalender_termine("chorkal", "alle")["termine"]] == ["T-NEU2"]


def test_fremder_termin_bricht_alles_ab(termine):
    set_user(REBEKKA)
    with pytest.raises(DoesNotExistError):
        _api().update_kalender_termine_sammel("chorkal", ["T-NEU1", "T-FREMD"], "loeschen")
    termine.expire_all()
    assert termine.get(Element, "T-NEU1").geloescht_am is None
    assert termine.get(Element, "T-FREMD").geloescht_am is None


def test_verschieben_braucht_recht_an_beiden_kalendern(termine):
    set_user(REBEKKA)
    api = _api()
    antwort = api.update_kalender_termine_sammel("chorkal", ["T-NEU1"], "verschieben", "chor-intern")
    assert antwort["ziel"] == "chor-intern"
    termine.expire_all()
    assert termine.get(Element, "T-NEU1").element_calendar == "chor-intern"
    # Ziel, das Rebekka nicht verwaltet: nichts wird verschoben.
    with pytest.raises(PermErr):
        api.update_kalender_termine_sammel("chorkal", ["T-NEU2"], "verschieben", "gemeinde-kal")
    termine.expire_all()
    assert termine.get(Element, "T-NEU2").element_calendar == "chorkal"


def test_ohne_recht_keine_sammelaktion(termine):
    set_user(ANNA)
    with pytest.raises(PermErr):
        _api().update_kalender_termine_sammel("chorkal", ["T-NEU1"], "loeschen")
    termine.expire_all()
    assert termine.get(Element, "T-NEU1").geloescht_am is None


def test_unbekannte_aktion_und_leere_auswahl(termine):
    set_user(REBEKKA)
    api = _api()
    with pytest.raises(Exception):
        api.update_kalender_termine_sammel("chorkal", ["T-NEU1"], "umbenennen")
    with pytest.raises(Exception):
        api.update_kalender_termine_sammel("chorkal", [], "loeschen")
    with pytest.raises(Exception):
        api.update_kalender_termine_sammel("chorkal", ["T-NEU1"], "verschieben", "chorkal")
