"""EINR-1 (28.11.) — Einrichtungsseite: Befunde aus dem Durchgang.

* minlength stand im Browser auf 8, der Server verlangt 12 Zeichen.
* Der Augen-Knopf war das Zeichen ◉ in Hinweisgroesse — ein kaum sichtbarer Punkt.
"""
from pathlib import Path

QUELLE = (Path(__file__).resolve().parents[1] / "src" / "diakronos_app" / "einrichtung_seiten.py").read_text(
    encoding="utf-8")


def test_minlength_wie_server():
    assert 'minlength="8"' not in QUELLE
    assert QUELLE.count('minlength="12"') == 2


def test_auge_ist_svg():
    assert "&#x25C9;" not in QUELLE
    assert QUELLE.count('class="dk-auge"') == 2
    assert QUELLE.count("<svg ") == 2
