"""An original 19.5 s cue, "两盏起送".  All sounds are synthesized here."""
from pathlib import Path
import numpy as np

import soundfile as sf

S=48000
N=round(19.5*S)
R=np.random.default_rng(3571)
bus=np.zeros((N,2))
room=np.zeros_like(bus)
T=2*np.pi
def ts(length):
    return np.arange(round(S*length))/S

def hz(key):
    return 440*2**((key-69)/12)

def filt(x,cut,typ='lowpass',order=2):
    # Frequency-domain Butterworth response, with a short padded tail.
    n=1<<(len(x)+1023).bit_length()
    freq=np.fft.rfftfreq(n,1/S)
    f=np.tan(np.pi*freq/S)
    def section(hz,high=False):
        norm=1j*f/np.tan(np.pi*hz/S)
        return (norm**2 if high else 1)/(1+np.sqrt(2)*norm+norm**2)
    response=section(cut[0],True)*section(cut[1]) if typ=='bandpass' else section(cut,typ=='highpass')
    return np.fft.irfft(np.fft.rfft(x,n)*response,n)[:len(x)]

def env(t,a,d):
    return np.minimum(t/a,1.)*np.minimum((t[-1]-t)/d,1.)

def place(start,x,level=1,pan=0,wet=.05):
    a=round(start*S)
    k=max(0,-a)
    b=min(N,a+len(x)); i=a+k
    if b<=i:return
    x=(x[k:k+b-i]*level)[:,None]*np.sqrt(1+np.array([-pan,pan]))
    bus[i:b]+=x
    room[i:b]+=x*wet

def hiss(t,lo,hi):
    z=filt(R.normal(size=t.shape),(lo,hi),'bandpass')
    return z/np.std(z)

def kick(start,v):
    t=ts(.36)
    cycles=48*t+128*.023*(1-np.exp(-t/.023))+530*.0016*(1-np.exp(-t/.0016))
    x=np.sin(T*cycles)*np.exp(-t*13)+.14*np.sin(T*cycles*1.98)*np.exp(-t*27)
    x+=.23*hiss(t,1200,5100)*np.exp(-t*370)
    place(start,np.tanh(1.6*x)*env(t,.00055,.034),.62*v,0,.022)

def snare(start,v,rim=False):
    t=ts(.32)
    p=T*(192*t+1.21*(1-np.exp(-t/.010)))
    body=(np.sin(p)+.46*np.sin(p*1.83)+.17*np.sin(p*2.72))*np.exp(-27*t)
    wire=hiss(t,1420,9000)*np.exp(-19*t)
    clap=np.zeros_like(t)
    for delay in [0,.008,.016,.026]:
        clap+=np.exp(-np.maximum(t-delay,0)*119)*(t>=delay)
    x=.51*body+.27*wire+.21*hiss(t,670,4500)*clap
    if rim:
        x=(np.sin(p*2.2)+.63*np.sin(p*4.18)+.38*np.sin(p*7.8))*np.exp(-68*t)+.32*wire*np.exp(-41*t)
    place(start,np.tanh(x*1.5)*env(t,.0007,.04),.48*v,.055,.27)
    if not rim:
        for pan in [-.51,.59]:
            place(start+R.uniform(.008,.015),clap*hiss(t,830,6400)*np.exp(-14*t),.086*v,pan,.33)

def hat(start,v,opened=False):
    t=ts(.27 if opened else .116)
    # Inharmonic grouped modes feed a short, slightly resonant high band.
    metal=sum(np.sign(np.sin(T*f*t)) for f in [366,486,611,757,883,1062])
    z=.67*hiss(t,6100,15700)+.5*filt(metal,6900,'highpass')
    z*=np.exp(-(17 if opened else 68)*t)
    place(start,z*env(t,.0007,.021),.134*v,-.22,.11)

def shaker(start,v):
    t=ts(.089)
    place(start,hiss(t,4900,12900)*np.exp(-((t-.022)/.014)**2),.039*v,.39,.07)

def bass(start,key,length,v,bend=0,muted=False):
    # Plucked-string harmonics. Picking position, detune and damping vary for
    # each attack. Upper partials decay sooner than the fundamental.
    t=ts(length+.025)
    pick=R.uniform(.16,.22)
    pitch=key+.20*np.exp(-100*t)+bend*np.exp(-43*t)+.035*np.sin(T*4.7*t)
    p=T*np.cumsum(hz(pitch))/S
    x=np.zeros_like(t)
    for n in range(1,18):
        harmonic=np.sin(np.pi*pick*n)/n**1.29
        decay=(2.65+.34*n+.055*n*n)+(23 if muted else 0)
        x+=harmonic*np.sin(n*p*(1+n*n*.000018))*np.exp(-decay*t)
    x+=.041*hiss(t,650,3860)*np.exp(-t*122)
    x=filt(np.tanh(x*2.2),1680 if not muted else 900)
    place(start,x*env(t,.003,.035),v*.46,0,.057)

def ep(start,keys,length,v,pan=-.15,stab=False):
    # Electric piano with a barky reed attack and a chorused, soft tine.
    t=ts(length+.075); x=np.zeros_like(t);y=x.copy()
    for j,k in enumerate(keys):
        p=T*hz(k)*t
        a=R.uniform(-.015,.015)
        m=(1.05 if stab else .51)*np.exp(-t*16)+.054
        mod=m*np.sin(p*(2.002+a*.02))+.105*np.sin(p*5.98)*np.exp(-44*t)
        principal=np.sin(p+mod)+.26*np.sin(2.002*p+.3)+.084*np.sin(4.01*p)
        tine=.5*np.sin(p*1.002+.17*np.sin(t*27+j)+mod)
        damp=np.exp(-t*(8.8 if stab else 2.98))
        x+=np.roll((principal+tine)*damp,35*j)
        y+=np.roll((principal-.64*tine)*damp,46*j)
    trem=.9+.1*np.sin(T*4.8*t)
    curve=trem*env(t,.005,.065)*v/np.sqrt(len(keys))
    place(start,x*curve,.136,pan,.23)
    place(start+.007,y*curve,.087,-pan*.99,.18)

def clav(start,notes,v,mute=False):
    # A lightly brushed offbeat, including string rake and short palm mute.
    t=ts(.113 if mute else .207)
    for j,k in enumerate(notes):
        p=T*hz(k)*t
        x=sum(np.sin(p*n+R.random()*.28)*np.sin(n*1.17)/n**.82*np.exp(-n*.82*t) for n in range(1,10))
        x+=.42*hiss(t,1030,4860)*np.exp(-108*t)
        x=filt(x,(490,3400),'bandpass')
        x*=np.exp(-t*(50 if mute else 22))*env(t,.001,.018)
        place(start+.0035*j,x,v*.101,.31,.2)

def mallet(start,key,length,v,pan=.2):
    t=ts(length+.084)
    p=T*hz(key)*(t-.0018*(1-np.exp(-t*96)))
    x=(np.sin(p+.4*np.sin(2*p)*np.exp(-t*29))+.37*np.sin(p*1.999)*np.exp(-t*12)
       +.185*np.sin(p*4.017)*np.exp(-t*40)) *np.exp(-t*5.3)
    x+=.15*np.sin(p*1.003+.7)*np.exp(-t*3)
    x*=env(t,.004,.072)
    place(start,x,.19*v,pan,.24)
    place(start+.185,x,.026*v,-pan,.25)

B=[50,54,57,61];E=[50,56,61,66];G=[47,54,57,62];F=[46,52,57,61]
# Sixteenth-note offsets, note, gate in sixteenths, velocity, optional scoop.
riffs=[
 [(0,35,2.8,1, -2),(3,35,.65,.53),(4.5,47,.82,.67),(6,38,1.25,.8),
  (7.6,40,.44,.26),(8.5,42,2.3,.92,-1),(11,45,.82,.75),(12.6,42,.75,.71),(14,38,1.53,.9)],
 [(0,28,2.8,1),(3,40,.63,.68),(5,43,.8,.75),(6,44,1.59,.88,-1),
  (8,47,1.88,.92),(10.5,50,1,.79),(12,47,.82,.74),(14,40,.6,.75),(15,32,.63,.59)],
 [(0,31,3.15,1,-2),(4,43,1.35,.7),(6,38,1.42,.87),(8,30,2.7,.97),
  (11,42,.72,.72),(12.6,40,.95,.7),(14,38,.68,.72),(15,34,.65,.83)],
 [(0,35,3.5,.95),(5,35,.8,.64),(6,42,1.2,.74),(8,47,2.65,.82),
  (11,45,.76,.68),(13.8,38,1.55,.7)],
 [(0,28,3,1),(4,40,1.55,.68),(6,47,1.2,.7),(8,30,2.88,.9),
  (11,42,.75,.6),(14,34,1.23,.76)],
 [(0,35,3.4,.91),(3.65,47,1.22,.74)]
]

def bar(start,beat,idx,units=16,quiet=False):
    vol=.63 if quiet else 1
    def at(step):
        return start+beat*.25*(step+.123*np.sin(np.pi*step/2)**2)
    kicks=[[0,3,6,8.5,11,14],[0,5,8,10.5,14],[0,6,8,11,14],[0,6,8,14],[0,6,8,11],[0]]
    for u in kicks[idx]:
        if u<units:kick(at(u),vol*(.95 if u in [0,8] else .72))
    for u in [4,12]:
        if u<units:snare(at(u)+.009,vol*(1 if u==4 else .94),quiet)
    if not quiet and units>15:
        snare(at(15)+.005,.22,True)
        if idx in (0,2):snare(at(7)+.006,.26,True)
    for u in range(units):
        if u%2==0 or not quiet and u in [3,7,13,15]:
            opened=u==14 and idx in [0,1] and not quiet
            hat(at(u)+R.uniform(.0002,.006),vol*([.65,.26,.88,.35][u%4])*R.uniform(.85,1.02),opened)
        if not quiet and u%4 in [1,3]:shaker(at(u)-.018,R.uniform(.47,.83))
    for u,key,d,v,*bend in riffs[idx]:
        if u<units:bass(at(u),key,d*beat*.25,v*vol,*bend,muted=d<.6)
    seq=[[(0,B,3.8),(6,B,1.05),(10.5,B,1.6)],[(0,E,3.5),(5,E,1.04),(11,E,1.7)],
         [(0,G,4.2),(6,G,1.15),(8,F,3),(14,F,1)],[(0,B,5.4),(10.5,B,1.86)],
         [(0,E,4),(8,F,3.55)],[(0,B,5)]][idx]
    for u,keys,d in seq:
        if u<units:ep(at(u)+.006,keys,d*beat*.25,.96*vol,stab=d<2.1)
    for u in ([6,14] if quiet else [2,3,7,10,14.5]):
        if u<units:
            chord=next(k for p,k,d in reversed(seq) if p<=u)
            clav(at(u)+.003,[n+12 for n in chord[:3]],.78*vol,u in [3,7])

for j in range(3):bar(j*2.3,.575,j)
for j in range(3):bar(6.9+j*(5.1/9)*4,5.1/9,3+j,4 if j==2 else 16,True)
# Call-and-response over the first steps. Leave the middle open for dialogue.
for u,k,d,v in [(1,66,.2,.68),(3,69,.12,.64),(4,71,.29,1),(7,74,.11,.72),(9,73,.12,.69),
                (10,71,.31,.88),(16,68,.16,.66),(18,71,.21,.78),(21,73,.35,.81),
                (27,71,.13,.68),(28,68,.3,.89),(34,66,.22,.75),(37,69,.24,.72),
                (40,70,.15,.68),(42,73,.18,.77),(45,69,.12,.65),(46,66,.19,.85)]:
    mallet(.575*.25*(u+(.11 if u%2 else 0)),k,d,v)

# A five-beat reply: a clean piano stab on the punchline, a little rising scoop,
# then one bar of the opening beat. The final bar resolves to a short Bm6/9.
restart=14.45
kick(restart,.85);snare(restart+.009,.7,True)
bass(restart,30,.27,.94,-3);ep(restart,F,.19,1.04,stab=True)
for u,k in [(0,66),(.255,69),(.405,70)]:mallet(restart+u,k,.122,.77)
bar(15,.55,0)
for u,k,d in [(0,71,.2),(.4,74,.135),(.57,78,.23),(1.1,76,.18),(1.48,74,.14),(1.65,73,.24)]:
    mallet(15+u,k,d,.74)
bar(17.2,.575,1,10)
for j,k in enumerate([68,71,73,76,78]):mallet(17.2+j*.096,k,.184,.75,-.22+.11*j)
for u,k in [(10,40),(11,38),(12,35)]:
    a=17.2+.575*u*.25
    bass(a,k,.115 if u!=12 else .428,.97)
    if u!=12:snare(a,.41,True)
    else:
        kick(a,1);snare(a+.009,.92)
        ep(a,[50,54,56,61,66],.349,1.17)
        mallet(a,71,.314,.92)
        hat(a,.86,True)

# Small, decorrelated room impulse; keep bass and transients centred.
for ch in (0,1):
    t=ts(.36)
    ir=R.standard_normal(len(t))*np.exp(-19*t)
    ir[:625]=0
    ir*=.5/np.sqrt(np.sum(ir**2))
    for tm,gain in ((.013,.19),(.023,.15),(.04,.12),(.073,.08)):
        ir[round((tm+R.uniform(-.002,.003))*S)]+=gain
    dry=room[:,ch]+.3*room[:,1-ch]
    n=1<<(len(ir)+N).bit_length()
    bus[:,ch]+=np.fft.irfft(np.fft.rfft(filt(dry,(380,6100),'bandpass'),n)*np.fft.rfft(ir,n),n)[:N]

# Braking vinyl: scrub a slice of the opening keyboard, hat and bass chord
# forward, then back over the snare. The stylus stops before the reaction.
i=12*S
bus[i-288:i]*=np.linspace(1,0,288)[:,None]
bus[i:round(restart*S)]=0
t=ts(.479)
speed=np.interp(t,[0,.028,.092,.154,.19,.252,.281,.344,.425,.479],[1.45,1.68,.77,.11,-2.08,-.84,-.16,.96,.19,0])
pos=1.095+np.cumsum(speed)/S
record=bus[:2*S].copy()
# Synthetic groove texture follows the same time warp as the musical phrase.
f=ts(2)
groove=hiss(f,900,5600)
chirp=np.sin(T*851*f+1.55*np.sin(T*330*f)+.24*np.sin(T*3570*f))
rub=(.095*groove+.18*chirp)*(.72+.28*np.cos(T*17*f))
for ch in range(2):
    cut=np.interp(pos*S,np.arange(len(f)),record[:,ch]+rub)
    cut=filt(cut,(240,6400),'bandpass')
    cut*=env(t,.004,.058)*np.minimum(1,abs(speed)*1.7)
    bus[i:i+len(t),ch]=cut*.77
# Clear inter-scene air and shape peak headroom. Do not normalize the break.
bus=np.array([filt(ch,31,"highpass") for ch in bus.T]).T
bus=np.tanh(bus*1.34)*.9
bus[round(12.5*S):round(restart*S)]=0
bus[-round(.088*S):]*=np.linspace(1,0,round(.088*S))[:,None]
sf.write(Path(__file__).with_name('groove.wav'),bus,S,subtype='PCM_24')
for a,b in [(0,6.9),(6.9,12),(12,12.5),(12.5,14.45),(14.45,17.2),(17.2,19.5),(0,19.5)]:
    y=bus[round(a*S):round(b*S)]
    rms=np.sqrt(np.mean(y*y))
    print(f'{a:5.2f}–{b:5.2f}   RMS {rms:.5f} {20*np.log10(rms) if rms else -np.inf:.2f} dBFS   peak {abs(y).max():.4f}')
