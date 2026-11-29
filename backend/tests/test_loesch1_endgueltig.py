"""LOESCH-1: Endgueltig loeschen statt Austritt — nur ohne Spuren (Manuel 29.11.)."""
from __future__ import annotations

from datetime import datetime

import pytest

from diakronos_app.frappe_compat.exceptions import (
    PermissionError as FrappePermissionError,
    ValidationError,
)
from diakronos_app.frappe_compat.session import set_user
from diakronos_app.models.chat import ChatGespraech, ChatNachricht, ChatTeilnehmer
from diakronos_app.models.core import HasRole, User
from diakronos_app.models.diakonos import Gruppenmitgliedschaft, Mitglied

SM = "System Manager"
ADMIN = "admin@x.org"
ZIEL = "ziel@x.org"


def _person(sess, email, rolle=None):
    sess.add(User(name=email, email=email, full_name=email, enabled=True))
    sess.add(HasRole(name=f"HR-{email}-Mitglied", parent=email, parenttype="User",
                     parentfield="roles", role=rolle or "Mitglied", docstatus=0, idx=1))
    sess.add(Mitglied(name=f"M-{email}", vorname="Vor", nachname="Nach", email=email,
                      status="Mitglied", user=email, ausgeschlossen=0, docstatus=0, idx=0))
    sess.commit()


@pytest.fixture()
def welt(patched_db):
    sess = patched_db()
    _person(sess, ADMIN, SM)
    _person(sess, ZIEL)
    sess.add(Gruppenmitgliedschaft(name="GM-1", parent="G1", parenttype="Gruppe",
                                   parentfield="mitglieder", mitglied=f"M-{ZIEL}",
                                   docstatus=0, idx=0))
    # Direktgespraech, in dem nur der Administrator geschrieben hat (Einladungslink).
    sess.add(ChatGespraech(name="D1", art="direkt", angelegt_von=ADMIN,
                           paar_schluessel=ZIEL + ADMIN))
    sess.flush()
    sess.add_all([ChatTeilnehmer(gespraech="D1", benutzer=ADMIN),
                  ChatTeilnehmer(gespraech="D1", benutzer=ZIEL)])
    sess.add(ChatNachricht(name="N1", gespraech="D1", autor_benutzer=ADMIN,
                           autor=f"M-{ADMIN}", text="Hier dein Link", erstellt_am=datetime(2026, 11, 29)))
    # Protokollzeile UEBER die Person (so schreibt sie schon das Anlegen).
    from diakronos_app.models.diakonos import AuditLog

    sess.add(AuditLog(name="A1", actor=ADMIN, zeitstempel=datetime(2026, 11, 29),
                      action_typ="Profiländerung", target_doctype="Mitglied",
                      target_name=f"M-{ZIEL}", new_value=ZIEL))
    sess.commit()
    set_user(ADMIN)
    return sess


def test_ohne_spuren_ist_alles_weg(welt):
    from diakronos_app.api.austritt import mitglied_endgueltig_loeschen

    r = mitglied_endgueltig_loeschen(f"M-{ZIEL}", bestaetigt=True)
    assert r["success"] and r["konto_geloescht"]
    welt.expire_all()
    assert welt.get(Mitglied, f"M-{ZIEL}") is None
    assert welt.get(User, ZIEL) is None
    assert welt.query(HasRole).filter(HasRole.parent == ZIEL).count() == 0
    assert welt.get(Gruppenmitgliedschaft, "GM-1") is None
    assert welt.get(ChatGespraech, "D1") is None
    assert welt.get(ChatNachricht, "N1") is None
    from diakronos_app.models.diakonos import AuditLog

    assert welt.get(AuditLog, "A1") is None, "die Protokollzeile über die Person bleibt stehen"
    reste = welt.query(AuditLog).filter(AuditLog.target_name == f"M-{ZIEL}").all()
    assert [r.action_typ for r in reste] == ["Endgültig gelöscht"], "genau EIN Nachweis der Löschung"
    # Der Administrator bleibt unberuehrt.
    assert welt.get(User, ADMIN) is not None


def test_eigene_nachricht_ist_eine_spur(welt):
    from diakronos_app.api.austritt import mitglied_endgueltig_loeschen

    welt.add(ChatNachricht(name="N2", gespraech="D1", autor_benutzer=ZIEL,
                           autor=f"M-{ZIEL}", text="Danke", erstellt_am=datetime(2026, 11, 29)))
    welt.commit()
    with pytest.raises(ValidationError, match="Spuren"):
        mitglied_endgueltig_loeschen(f"M-{ZIEL}", bestaetigt=True)
    welt.expire_all()
    assert welt.get(Mitglied, f"M-{ZIEL}") is not None
    assert welt.get(User, ZIEL) is not None
    assert welt.get(ChatNachricht, "N1") is not None


def test_ohne_bestaetigung_nichts(welt):
    from diakronos_app.api.austritt import mitglied_endgueltig_loeschen

    with pytest.raises(ValidationError):
        mitglied_endgueltig_loeschen(f"M-{ZIEL}")
    welt.expire_all()
    assert welt.get(Mitglied, f"M-{ZIEL}") is not None


def test_nur_administratoren(welt):
    from diakronos_app.api.austritt import mitglied_endgueltig_loeschen

    _person(welt, "normal@x.org")
    set_user("normal@x.org")
    with pytest.raises(FrappePermissionError):
        mitglied_endgueltig_loeschen(f"M-{ZIEL}", bestaetigt=True)


def test_eigenes_konto_nicht(welt):
    from diakronos_app.api.austritt import mitglied_endgueltig_loeschen

    _person(welt, "sm2@x.org", SM)
    with pytest.raises((ValidationError, FrappePermissionError)):
        mitglied_endgueltig_loeschen(f"M-{ADMIN}", bestaetigt=True)
    welt.expire_all()
    assert welt.get(User, ADMIN) is not None
