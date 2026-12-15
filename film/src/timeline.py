# Conform selected portions of the original shots to a 480-frame timeline.
# The entrance and atrium are separate shots. Walking speed is unchanged.
FPS=24
FRAMES=480
MUTE=465
BLACK=478
LAST=17.84
def original(t):
 n=round(t*FPS)
 if n<23:return t
 if n<52:return t+4/24
 if n<93:return t+8/24
 if n<371:return t+30/24
 return t+36/24
def event(t):
 if t<1.125:return t
 if t<2.5:return t-4/24
 if t<4.875:return t-8/24
 if t<16.95833:return t-30/24
 return t-36/24
