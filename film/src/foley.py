"""Synthetic location sound and footsteps. Separate stem, no music or voices."""
from pathlib import Path
import numpy as np
import soundfile as sf
import subprocess

S=48000
sec=19.5
rng=np.random.default_rng(23127)
pi=np.pi
clock=lambda duration:np.arange(round(duration*S))/S
t=clock(sec)
scene=np.zeros((len(t),2),float)
sends=np.zeros((3,len(t),2),float)
rms=lambda a:np.sqrt(np.mean(a*a))
def fade(x,a,b):
    z=np.clip((x-a)/(b-a),0.,1.)
    return z*z*(3.-2.*z)

def noise(x,lo,hi,slope=2.3):
    # Independent, band-shaped air, bearing and ground textures.
    n=len(x)+1024
    fft=np.fft.rfft(rng.standard_normal(n))
    f=np.fft.rfftfreq(n,1/S);f[0]=1
    fft*=((1+(lo/f)**(2*slope))*(1+(f/hi)**(2*slope)))**-.5
    y=np.fft.irfft(fft,n)[512:-512]
    return y/rms(y)

def spread(x,lo,hi,width=.68):
    left=noise(x,lo,hi)
    right=noise(x,lo,hi)
    return np.column_stack([left,left*np.sqrt(1-width**2)+right*width])

def sine(freq,x):
    if np.ndim(freq)==0:return np.sin(2*pi*freq*x)
    return np.sin(2*pi*np.cumsum(freq)/S)

def put(start,y,gain,pan=0.,zone=0,wet=.2):
    # Equal-power stereo imaging. Tiny propagation differences for close sounds.
    p=np.asarray(pan)
    if y.ndim==1:
        y=np.column_stack((y*np.sqrt(1-p),y*np.sqrt(1+p)))
        if p.ndim==0 and abs(p)>.05:
            lag=int(abs(p)*.00048*S)
            if lag:
                c=0 if p>0 else 1
                y[:,c]=np.roll(y[:,c],lag);y[:lag,c]=0
    a=round(start*S);k=min(len(y),len(scene)-a)
    scene[a:a+k]+=y[:k]*gain
    sends[zone,a:a+k]+=y[:k]*gain*wet

# Boulevard, two distant engines and one lateral tyre pass beyond the canopy.
x=clock(3.88)
outside=1-.47*fade(x,1.74,2.46)-.53*fade(x,2.42,2.92)
street=spread(x,52,350)*.75+spread(x,190,980)*.44+spread(x,720,4100)*.19
street*=outside[:,None]*(.91+.09*np.cos(3*x))[:,None]
put(0,street,.0148,wet=.07)
for when,speed,side,base,dist,gain in [
    (.76,12.2,1,76,5.4,.0162),(2.11,10.3,-1,102,10,.0096),(-.3,9,-1,59,17,.007)]:
    along=speed*(x-when);d=np.hypot(along,dist)
    p=along/d
    engine=base*(1+.024*np.sin(1.8*x+base))/(1+speed*p/343)
    rev=(.46*sine(engine,x)+.22*sine(2.003*engine,x)+.14*sine(3*engine,x)+.058*sine(5.04*engine,x))
    rubber=(.51*noise(x,135,690)+.35*noise(x,450,1690)+.19*noise(x,950,3440)*(1-.24*p))
    y=(rev+rubber)*(dist/d)**1.44*outside
    put(0,y,gain,p*.76*side,wet=.085)

# The door's rollers accelerate and coast on their tracks. The two leaves
# separate in stereo. Two felt-covered stops close out the motion.
x=clock(1.24)
motion=fade(x,.005,.24)*(1-fade(x,.865,1.195))
speed=motion*(1+.007*np.sin(2*pi*x*9))
phase=np.cumsum(speed)/S
motor=.38*sine(126+83*speed,x)+.204*sine(248+168*speed,x)+.128*sine(489+340*speed,x)
rollers=.81*noise(x,140,650)+.29*noise(x,630,2600)
put(1.07,(motor+rollers)*motion**.76,.0178,0,1,.19)
for s in [-1,1]:
    track=(.54*noise(x,180,1080)+.27*noise(x,1450,5300))*(.8+.2*np.sin(phase*2*pi*23+s))
    put(1.07,track*motion,.0108,s*(.065+.69*fade(x,.04,1.17)),1,.27)
    for time,volume in [(1.107,.018),(2.15,.026)]:
        q=clock(.159)
        click=(.45*noise(q,240,1260)+sine(144,q)*.85+sine(238,q)*.44)
        put(time+rng.random()*.017,click*fade(q,0,.002)*np.exp(-q*49),volume,s*.57,1,.38)

# Interior air, mall diffusion and the barely audible room behind the dialogue.
hall=fade(t,1.87,2.68)*(1-fade(t,4.57,5.13))
shop=fade(t,4.61,5.15)
air=.82*spread(t,83,303)+.4*spread(t,220,964)+.12*spread(t,900,4310)
tone=.19*sine(100,t)+.07*sine(199.86,t)+.1*sine(174.3,t)
duct=air*(.95+.055*np.sin(.77*t))[:,None]+tone[:,None]
put(0,duct*(.008*hall+.00326*shop)[:,None],1,wet=0.)
# A diffuse rumble with no intelligible voices.
gallery=.74*spread(t,155,510)+.34*spread(t,400,1550)+.18*spread(t,650,3000)
put(0,gallery*((.0085*hall+.00112*shop)*(.87+.13*np.sin(3.72*t)))[:,None],1,wet=0.)

def step(start,j,force,zone,shift=0,brake=False):
    x=clock(.37)
    pan=shift+(.135 if j%2 else -.125)
    hard=[.7,1.,.86][zone]
    body=[99,133,114][zone]*rng.uniform(.93,1.057)
    # Heel strike, shoe cavity and transmitted tile resonance.
    pulse=np.exp(-x*rng.uniform(28,38))*fade(x,0,.0026)
    wave=sine(body+64*np.exp(-x/.011),x)+.28*sine(2.17*body,x)
    impact=(.63*wave+.46*noise(x,72,309))*pulse
    tap=(.237*noise(x,341,1850)+.107*noise(x,1650,4600))*np.exp(-x*89)*fade(x,0,.0014)
    ring=.124*sum(sine(f*rng.uniform(.975,1.025),x) for f in [376,624,1133])*np.exp(-x*46)*fade(x,0,.002)
    y=impact+hard*(tap+ring)
    # The rolling sole arrives after the heel. Jitter individual grains rather
    # than repeating the same thump at each footfall.
    a=x-rng.uniform(.045,.087);on=np.maximum(a,0)
    toe=(.26*noise(x,130,603)+.115*noise(x,710,4120))*np.exp(-on*40)*fade(a,0,.003)
    grit=(.058*noise(x,856,3600)+.029*noise(x,2450,7450))*np.exp(-((x-.105)/.058)**2)
    if brake:grit*=2.6
    y+=toe+grit
    y*=fade(x,0,.0008)*(1-fade(x,.284,.367))
    put(start,y,.104*force,pan,zone,[.158,.42,.25][zone])
    f=clock(.245)
    fabric=(noise(f,560,1900)+.56*noise(f,1600,6500))*np.sin(pi*f/.245)**2
    put(start-.188,fabric,.00231*force,-pan,zone,.16)

# At 1.92 steps per second, the twelfth contact just precedes the conversation.
for j in range(12):
    a=.26+j/1.92
    zone=0 if a<2.5 else 1 if a<4.875 else 2
    strength=[1.07,.84,.93,1.02,.85,1.02,.85,.98,.96,.9,.84,.69][j]
    step(a,j,strength*(.08 if j<2 else 1),zone)

def pivot(start,length,strength,side):
    x=clock(length)
    arch=fade(x,0,.051)*(1-fade(x,length*.49,length))
    squeak=sine(556+386*np.sin(x/length*3.2)+18*np.sin(149*x),x)
    scuff=(.47*noise(x,230,870)+.21*noise(x,1210,4780)+.104*squeak)*(.83+.15*np.sin(124*x))
    put(start,scuff*arch,strength,side,2,.26)
    cloth=noise(x,340,2300)*np.sin(pi*x/length)**2
    put(start-.063,cloth,strength*.31,-side,2,.18)

pivot(10.482,.237,.026,-.22)
for j,a in enumerate([10.772,11.275,11.789,12.288]):
    step(a,j,[.79,.91,1,1.07][j],2,.045)
step(12.683,4,1.19,2,.013,True)
pivot(12.724,.273,.033,.15)
step(12.99,5,.598,2,-.04)
pivot(13.014,.169,.022,-.13)

# Early image-source taps plus different, progressively damped tails.
for zone,(rt60,early,rolloff) in enumerate([(.41,.027,3100),(1.42,.033,4350),(.68,.012,2860)]):
    x=clock(rt60*.95)
    n=1<<(len(scene)+len(x)-1).bit_length()
    for ch in range(2):
        y=noise(x,107,rolloff)*fade(x,early,early+.024)*np.exp(-6.908*x/rt60)
        y+=.8*noise(x,135,1280)*fade(x,early,early+.022)*np.exp(-5.99*x/rt60)
        y*=.87/np.sqrt(np.sum(y*y))
        for delay,g in [(1,.48),(1.32,-.31),(1.81,.25),(2.17,.24),(2.6,-.17)]:
            y[round((early*delay+rng.uniform(-.002,.002))*S)]+=g
        a=sends[zone,:,ch]*.83+sends[zone,:,1-ch]*.17
        scene[:,ch]+=np.fft.irfft(np.fft.rfft(a,n)*np.fft.rfft(y,n),n)[:len(t)]

scene*=fade(t,0,.032)[:,None]*(1-fade(t,19.19,19.5))[:,None]
scene*=1.14
stem=Path(__file__).with_suffix('.wav')
sf.write(stem,scene,S,subtype='PCM_24')
for a,b in [(0,2.625),(2.625,4.375),(4.375,6.125),(6.125,10.5),(10.5,13.18),(13.18,19.5),(0,19.5)]:
    y=scene[round(a*S):round(b*S)]
    print(f'{a:6.3f}–{b:6.3f} RMS {rms(y):.5f} / {20*np.log10(rms(y)):.2f} dBFS, peak {20*np.log10(np.max(np.abs(y))):.2f} dBFS')
try:
    probe=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-i',str(stem),'-af','ebur128=peak=true','-f','null','-'],text=True,capture_output=True)
    print(probe.stderr.split('Summary:')[-1])
except FileNotFoundError:
    pass
