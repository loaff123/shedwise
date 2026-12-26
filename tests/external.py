"""Independent reader. Compare warp-on-top at each crossing, in WIF index order."""
from pathlib import Path
import json
import sys
from pyweaving.wif import WIFReader
from pyweaving import WarpThread

def check(filename, request):
    fabric = WIFReader(str(filename)).read()
    if not fabric.rising_shed:
        raise ValueError("Wrong shed")
    actual = fabric.compute_drawdown()
    expected = [[bool(mask & (1 << (shaft - 1))) for mask in request["lifts"]]
                for shaft in request["threading"]]
    cloth = [[isinstance(top, WarpThread) for top in column] for column in actual]
    if cloth != expected:
        raise ValueError("Wrong crossing")
    print(filename.name, len(expected), len(expected[0]), "all crossings match")

for name in sys.argv[1:]:
    wif = Path(name)
    check(wif, json.loads(wif.with_suffix(".json").read_text())["draft"])
