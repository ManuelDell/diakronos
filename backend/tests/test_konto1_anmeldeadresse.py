"""KONTO-1: Die Anmeldeadresse folgt der korrigierten Personenadresse.

Befund Manuel 29.11.: „…@gmail.con“ bei der Registrierung vertippt — die
Personenadresse liess sich korrigieren, die Anmeldeadresse nicht.
"""
import pytest

from diakronos_app.frappe_compat.passwoerter import neuer_hash
from diakronos_app.models.core import HasRole, User
from diakronos_app.models.diakonos import Mitglied

ALT = 'zz-k1-person@gmail.con'
NEU = 'zz-k1-person@gmail.com'
FREMD = 'zz-k1-fremd@example.invalid'
ADMIN = 'zz-k1-admin@example.invalid'
PASSWORT = 'richtig-langes-passwort'


@pytest.fixture()
def welt(client, seed_mitglieder):
    s = seed_mitglieder
    s.add_all([
        User(name=ALT, email=ALT, enabled=True, password_hash=neuer_hash(PASSWORT)),
        User(name=FREMD, email=FREMD, enabled=True),
        User(name=ADMIN, email=ADMIN, enabled=True),
        HasRole(name='zz-k1-admin-rolle', parent=ADMIN, parenttype='User',
                parentfield='roles', role='System Manager'),
    ])
    m = s.get(Mitglied, 'M-0002')
    m.email = ALT
    m.user = ALT
    s.commit()
    return s


def _aendern(client, set_user, email):
    set_user(ADMIN)
    return client.post('/api/method/mitglieder.update_mitglied',
                       json={'mitglied_id': 'M-0002', 'data': {'email': email}})


def test_korrigierte_adresse_zieht_konto_mit(client, welt, set_user):
    r = _aendern(client, set_user, NEU)
    assert r.status_code == 200, r.text
    welt.expire_all()
    assert welt.get(Mitglied, 'M-0002').email == NEU
    konto = welt.get(User, ALT)
    assert konto.email == NEU
    assert konto.name == ALT  # Schluessel bleibt, Verweise bleiben gueltig


def test_anmeldung_mit_neuer_adresse_alte_gilt_nicht_mehr(client, welt, set_user):
    assert _aendern(client, set_user, NEU).status_code == 200
    set_user('Guest')
    r = client.post('/api/method/login', json={'usr': NEU, 'pwd': PASSWORT})
    assert r.status_code == 200, r.text
    assert r.json()['user'] == ALT
    r = client.post('/api/method/login', json={'usr': ALT, 'pwd': PASSWORT})
    assert r.status_code == 401


def test_adresse_eines_anderen_kontos_wird_abgelehnt(client, welt, set_user):
    r = _aendern(client, set_user, FREMD)
    assert r.status_code == 417
    assert 'gehört bereits' in r.text
    welt.expire_all()
    assert welt.get(Mitglied, 'M-0002').email == ALT
    assert welt.get(User, ALT).email == ALT


def test_konto_mit_eigener_adresse_bleibt_unberuehrt(client, welt, set_user):
    welt.get(User, ALT).email = 'zz-k1-eigen@example.invalid'
    welt.commit()
    assert _aendern(client, set_user, NEU).status_code == 200
    welt.expire_all()
    assert welt.get(User, ALT).email == 'zz-k1-eigen@example.invalid'


def test_geleerte_personenadresse_laesst_konto_stehen(client, welt, set_user):
    set_user(ADMIN)
    r = client.post('/api/method/mitglieder.update_mitglied',
                    json={'mitglied_id': 'M-0002', 'data': {'email': ''}})
    assert r.status_code in (200, 417), r.text
    welt.expire_all()
    assert welt.get(User, ALT).email == ALT


def test_technischer_kontoname_ohne_at_unberuehrt():
    from types import SimpleNamespace

    from diakronos_app.frappe_compat.benutzer_status import ist_abgeloeste_adresse

    k = SimpleNamespace(name='Administrator', email='admin@x.org')
    assert ist_abgeloeste_adresse(k, 'Administrator') is False
    k = SimpleNamespace(name='a@x.con', email='a@x.com')
    assert ist_abgeloeste_adresse(k, 'a@x.con') is True
    assert ist_abgeloeste_adresse(k, 'A@x.com') is False
    k = SimpleNamespace(name='a@x.org', email='a@x.org')
    assert ist_abgeloeste_adresse(k, 'a@x.org') is False
