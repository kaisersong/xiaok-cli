from test_portable_base import *
from test_portable_profiles import Profiles
from test_portable_sessions import Sessions
from test_portable_protocols import Protocols

class Portable(Profiles, Sessions, Protocols, App):
    pass

if __name__=="__main__":
    try:unittest.main(verbosity=2)
    finally:print("reaped",len(PIDS),"application processes",sorted(PIDS))
