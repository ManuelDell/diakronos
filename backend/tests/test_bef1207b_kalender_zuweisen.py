"""BEF-1207b (DMB-8a2204db445e, Manuel 07.12.) — einen bestehenden Kalender
einer Gruppe unterstellen oder wieder herausloesen. Nur der Administrator."""

from __future__ import annotations

from datetime import datetime, timedelta

import pytest

from diakronos_app import rechte
from diakronos_app.rechte import kern
from diakronos_app.frappe_compat.exceptions import DoesNotExistError
from diakronos_app.frappe_compat.exceptions import PermissionError as PermErr
from diakronos_app.frappe_compat.session import set_user
from diakronos_app.models.kronos import Element
from diakronos_app.models.rechte import RechteFreigabe, RechteObjekt

from test_r1_rechte_kern import ANNA, MODERATOR, REBEKKA, SAMUEL, unter, welt  # noqa: F401
from test_r5_kalender_rechte import kal  # noqa: F401

KAL = "gemeinde-kal"


@pytest.fixture()
def termine(kal):  # noqa: F811
    start = datetime.now().replace(microsecond=0) + timedelta(days=3)

    def t(name, kalender, gruppe=None):
        return Element(name=name, element_name=name, element_calendar=kalender,
                       element_start=start, element_end=start + timedelta(hours=1),
                       status="Festgelegt", docstatus=0, idx=0, gruppe=gruppe)

    kal.add_all([t("T-1", KAL), t("T-2", KAL), t("T-FREMD", "chorkal", "Chor")])
    kal.commit()
    yield kal
    set_user("Administrator")


def _api():
    from diakronos_app.api.kronos import kalender_verwaltung

    return kalender_verwaltung


def _gruppe(sess, termin):
    sess.expire_all()
    return sess.get(Element, termin).gruppe


def test_zuweisen_macht_die_gruppenleitung_zum_verwalter(termine):
    assert not rechte.darf(REBEKKA, rechte.VERWALTEN, "kalender", KAL)
    set_user("Administrator")
    antwort = _api().update_kalender_gruppe(KAL, "Chor")
    assert antwort == {"success": True, "name": KAL, "gruppe": "Chor", "vorher": None, "termine": 2}
    kern.merker_leeren()
    assert rechte.darf(REBEKKA, rechte.VERWALTEN, "kalender", KAL)
    assert not rechte.darf(SAMUEL, rechte.VERWALTEN, "kalender", KAL)
    # Die Termine ziehen mit; fremde Kalender bleiben unberuehrt.
    assert _gruppe(termine, "T-1") == "Chor" and _gruppe(termine, "T-2") == "Chor"
    assert _gruppe(termine, "T-FREMD") == "Chor"
    # Einzelfreigaben bleiben, wie sie sind.
    assert termine.query(RechteFreigabe).filter_by(typ="kalender", objekt=KAL, benutzer=ANNA).count() == 1
    # Die Verwaltungsliste der HV zeigt den Kalender jetzt mit seiner Gruppe.
    set_user(REBEKKA)
    eintrag = next(k for k in _api().get_kalender_verwaltung()["kalender"] if k["name"] == KAL)
    assert eintrag["gruppe"] == "Chor" and eintrag["untergruppe"] is None


def test_umhaengen_und_herausloesen(termine):
    set_user("Administrator")
    api = _api()
    api.update_kalender_gruppe(KAL, "Chor")
    antwort = api.update_kalender_gruppe(KAL, "Jugend")
    assert antwort["vorher"] == "Chor" and antwort["gruppe"] == "Jugend" and antwort["termine"] == 2
    kern.merker_leeren()
    assert rechte.darf(SAMUEL, rechte.VERWALTEN, "kalender", KAL)
    assert not rechte.darf(REBEKKA, rechte.VERWALTEN, "kalender", KAL)

    antwort = api.update_kalender_gruppe(KAL, "")
    assert antwort["vorher"] == "Jugend" and antwort["gruppe"] is None and antwort["termine"] == 2
    kern.merker_leeren()
    assert not rechte.darf(SAMUEL, rechte.VERWALTEN, "kalender", KAL)
    assert _gruppe(termine, "T-1") is None
    termine.expire_all()
    zeile = termine.query(RechteObjekt).filter_by(typ="kalender", objekt=KAL).one()
    assert zeile.gruppe is None and zeile.untergruppe is None

    # Noch einmal dasselbe: nichts zu tun, nichts gezaehlt.
    assert api.update_kalender_gruppe(KAL, "")["termine"] == 0


def test_nur_der_administrator_weist_zu(termine):
    for person in (REBEKKA, MODERATOR, ANNA):
        set_user(person)
        with pytest.raises(PermErr):
            _api().update_kalender_gruppe(KAL, "Chor")
    termine.expire_all()
    assert termine.query(RechteObjekt).filter_by(typ="kalender", objekt=KAL).one().gruppe is None
    assert _gruppe(termine, "T-1") is None


def test_unbekannte_gruppe_und_unbekannter_kalender(termine):
    set_user("Administrator")
    with pytest.raises(DoesNotExistError):
        _api().update_kalender_gruppe(KAL, "gibt-es-nicht")
    with pytest.raises(Exception):
        _api().update_kalender_gruppe("kein-kalender", "Chor")
    assert _gruppe(termine, "T-1") is None


def test_liste_nennt_zuweisbare_gruppen_nur_dem_administrator(termine):
    set_user("Administrator")
    antwort = _api().get_kalender_verwaltung()
    assert antwort["darf_zuweisen"] is True
    assert {"name": "Jugend", "anzeigename": "Jugendkreis"} in antwort["zuweisen_gruppen"]
    set_user(REBEKKA)
    antwort = _api().get_kalender_verwaltung()
    assert antwort["darf_zuweisen"] is False and antwort["zuweisen_gruppen"] == []
