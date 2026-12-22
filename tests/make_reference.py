"""Writes tests/reference.json from the team's original Python WBGT code.
Usage: python tests/make_reference.py <path to hardware/wbgt>"""
import json, sys
sys.path.insert(0, sys.argv[1])
import globe, natural_wet_bulb as nwb, psychro
rows = []
for ta in (18.0, 27.5, 35.0, 44.0):
    for rh in (12.0, 45.0, 90.0):
        for excess in (0.0, 3.0, 6.0, 20.0):
            for v in (0.05, 0.3, 1.5):
                tw = psychro.psychrometric_wet_bulb(ta, rh)
                tg = globe.to_standard_globe(ta + excess, ta, v, diameter_m=0.05)
                tn = nwb.natural_wet_bulb(ta, tw, tg, v)
                rows.append(dict(ta=ta, rh=rh, small=ta + excess, v=v, tw=tw, tg=tg, tn=tn,
                                 wbgt=0.7 * tn + 0.3 * tg))
json.dump(rows, open(__file__.replace("make_reference.py", "reference.json"), "w"))
print(len(rows), "cases")
