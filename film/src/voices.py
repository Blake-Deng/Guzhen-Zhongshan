import sherpa_onnx as so
from pathlib import Path
import sys, soundfile as sf
p=next(Path('.').glob('kokoro*lang*v1*'))
conf=so.OfflineTtsKokoroModelConfig(model=str(next(p.glob('*.onnx'))),voices=str(p/'voices.bin'),tokens=str(p/'tokens.txt'),lexicon=','.join(str(x) for x in sorted(p.glob('lexicon*.txt'))),data_dir=str(p/'espeak-ng-data'))
tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=conf,num_threads=4,debug=False),max_num_sentences=1))
def line(file,sid,txt,speed=1):
    a=tts.generate(txt,sid=sid,speed=speed)
    print(file, sid, txt, len(a.samples)/a.sample_rate,flush=True)
    sf.write(file+'.wav',a.samples,a.sample_rate)
print(tts.num_speakers,flush=True)
if len(sys.argv)==1:
 for x in [0,1,5,10,35,50,80,95,100]:
    if x<tts.num_speakers:line('s'+str(x),x,'砍价得转身就走。')
else:
 K,L=map(int,sys.argv[1:])
 for i,(s,quote) in enumerate([(K,'砍价绝招，扭头就走！'),(K,'姐，这灯能调色温吗？'),(L,'能，暖光，三千块。'),(K,'一千五？'),(L,'不行！'),(L,'哎，帅哥！回来！'),(K,'成啦？'),(L,'你手机忘拿了！'),(K,'那，最低多少？'),(L,'三千。')]):
    line('line'+str(i),s,quote,1.06)
