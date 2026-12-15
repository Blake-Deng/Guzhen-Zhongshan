from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from functools import lru_cache
import subprocess,sys,json,os
from timeline import BLACK,FPS,FRAMES,MUTE,original
os.chdir(Path(__file__).resolve().parent)
out=Path('../../work/film-output')
out.mkdir(exist_ok=True,parents=True)
cues=json.loads(Path('dialogue.json').read_text())
W,H=1920,1080
white=(255,254,245,255)
gold=(255,212,89,255)
mint=(105,243,203,255)
dark=(12,17,23,226)
black=(7,10,15,255)
@lru_cache(None)
def font(n,latin=False):
 return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf' if latin else '/System/Library/Fonts/Hiragino Sans GB.ttc',n,index=0 if latin else 2)
def txt(d,x,y,text,n,col=white,anchor='lm',sw=0,latin=False):
 d.text((x,y),text,font=font(n,latin),fill=col,stroke_width=sw,stroke_fill=black,anchor=anchor)
def blit(frame,im,x,y,f=1):
 if f<=0:return
 if f<1:
  im=im.copy();im.putalpha(im.getchannel('A').point(lambda v:v*f))
 frame.paste(im,(round(x),round(y)),im)
def ramp(t,a,b):
 u=max(0,min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
@lru_cache(None)
def subtitle(phrase):
 im=Image.new('RGBA',(1250,130))
 d=ImageDraw.Draw(im)
 txt(d,625,68,phrase,56,black,'mm',8)
 im=im.filter(ImageFilter.GaussianBlur(6.6))
 d=ImageDraw.Draw(im)
 txt(d,625,62,phrase,56,(255,255,248,255),'mm',4)
 return im
@lru_cache(None)
def placeplate(title):
 im=Image.new('RGBA',(447,121))
 d=ImageDraw.Draw(im)
 txt(d,14,84,title,40,black,'lm',5)
 txt(d,15,34,'中 山   /   古 镇',24,black,'lm',4)
 im=im.filter(ImageFilter.GaussianBlur(7));d=ImageDraw.Draw(im)
 txt(d,15,80,title,40,white,'lm',2)
 txt(d,15,31,'中 山   /   古 镇',24,gold,'lm',1)
 return im
def radar(t):
 n=2
 im=Image.new('RGBA',(416,416))
 d=ImageDraw.Draw(im)
 d.ellipse([0,0,415,415],fill=(9,15,18,235),outline=(232,241,232,182),width=3)
 inside=Image.new('RGBA',im.size,(18,32,36,235));a=ImageDraw.Draw(inside)
 cy=round(39*t)
 # Schematic mall footprint and concourse, recentered on the player.
 def line(points,c,width):
  a.line([(x,y+cy) for x,y in points],c,width=width,joint='curve')
 def ring(x,y,rx,ry,c,width):
  a.ellipse([x-rx,y-ry+cy,x+rx,y+ry+cy],outline=c,width=width)
 for x,y,ww,hh in [(9,217,134,85),(294,217,129,85),(10,325,165,62),(235,325,160,91),(38,6,345,158),(42,-175,346,145)]:
  a.rounded_rectangle([x,y+cy,x+ww,y+hh+cy],12,(58,78,81,255))
 for u in [5,86,307,374]:line([(u,-230),(u,450)],(81,104,103,255),6)
 for y in [-98,189,314,414]:line([(-20,y),(470,y)],(135,152,149,255),11 if y!=189 else 25)
 a.rounded_rectangle([59,cy-37,353,cy+127],radius=22,outline=(186,199,191,255),width=11);ring(206,44,26,26,(141,158,153,255),8)
 line([(207,450),(207,140),(157,104),(157,4),(244,-53),(244,-105)],(177,193,192,255),20)
 line([(207,234-cy),(207,140 if cy<=94 else 234-cy),(157,104 if cy<=130 else 234-cy),(157,4),(244,-53),(244,-105)],gold,10)
 a.ellipse([226,cy-123,262,cy-87],fill=gold,outline=black,width=4)
 a.ellipse([237,cy-112,251,cy-98],fill=black)
 mask=Image.new('L',im.size)
 ImageDraw.Draw(mask).ellipse([13,13,403,403],fill=255)
 im.paste(inside,(0,0),mask)
 d.polygon([(208,191),(166,272),(208,254),(250,272)],fill=black)
 d.polygon([(208,204),(178,260),(208,247),(238,260)],fill=white)
 d.arc([7,7,408,408],start=36,end=144,fill=mint,width=8)
 d.arc([7,7,408,408],start=199,end=246,fill=gold,width=8)
 return im.resize((202,202),Image.Resampling.LANCZOS)
@lru_cache(None)
def brief(label,msg,color=gold):
 w,h=492,113
 im=Image.new('RGBA',(w,h))
 d=ImageDraw.Draw(im)
 for x in range(w):
  d.line((x,0,x,h),fill=(8,16,23,round(211*min(1,x/108))))
 d.rectangle([w-5,0,w-1,h],color)
 txt(d,w-27,30,label,24,color,'rm')
 txt(d,w-27,76,msg,37,white,'rm')
 return im
@lru_cache(None)
def money(label,amt,color):
 im=Image.new('RGBA',(354,86))
 d=ImageDraw.Draw(im)
 d.polygon([(18,0),(354,0),(354,86),(0,86)],fill=dark)
 txt(d,39,42,label,26,white,'lm')
 txt(d,331,44,amt,45,color,'rm',latin=True)
 d.rectangle((349,0,353,85),fill=color)
 return im
@lru_cache(None)
def verdict(n):
 im=Image.new('RGBA',(458,200))
 d=ImageDraw.Draw(im)
 for x in range(458):
  d.line((x,0,x,200),fill=(9,15,22,int(218*min(x/98,1))))
 d.rectangle([452,0,457,200],gold)
 txt(d,422,38,'讲 价 结 算',28,gold,'rm')
 d.line((104,70,422,70),(227,243,232,122),2)
 txt(d,107,104,'步数',32,white)
 txt(d,422,105,'+4',44,mint,'rm',latin=True)
 txt(d,107,161,'悭咗',32,white)
 txt(d,422,161,'¥ 0' if n else '•••',47,(255,127,96,255) if n else white,'rm',latin=True)
 return im
@lru_cache(None)
def censored():
 # One small speaker with the caption's black edging. Stay clear of the face.
 im=Image.new('RGBA',(350,104))
 d=ImageDraw.Draw(im)
 points=[(39,43),(52,43),(69,29),(69,72),(52,58),(39,58)]
 for w,col in ((12,black),(5,gold)):
  d.polygon(points,fill=col)
  d.line(points+[points[0]],fill=col,width=w,joint='curve')
  for line in [[(81,41),(101,61)],[(81,61),(101,41)]]:
   d.line(line,fill=col,width=w)
 txt(d,211,54,'#@%!',57,white,'mm',4,True)
 return im
def overlay(i):
 if i>=BLACK:return Image.new('RGB',(W,H),'black')
 t=original(i/FPS)
 pic=Image.open('frames/%04d.jpg'%i).convert('RGB')
 if t<6.25:
  fade=ramp(t,5.39,5.11)
  blit(pic,radar(t),64,807,fade)
  label='星光联盟' if t<1.125 else '星光联盟 · 入口' if t<2.5 else '星光联盟 · 中庭' if t<4.875 else '灯饰体验馆'
  blit(pic,placeplate(label),268,885,fade)
  show=ramp(t,1.14,1.37)*ramp(t,3.63,3.42)
  blit(pic,brief('支线任务','帮迪拜间餐厅拣盏灯'),W-552+(1-show)*58,60,show)
 if 8.13<t<12.05:
  f=ramp(t,8.13,8.32)*ramp(t,12,11.73)
  blit(pic,money('店家报价','¥ 3,000',gold),W-422+45*(1-f),62,f)
  if t>9.2:
   a=ramp(t,9.2,9.38)*f
   blit(pic,money('你的出价','¥ 1,500',mint),W-422+45*(1-a),157,a)
 if 17.05<t<19.28:
  f=ramp(t,17.05,17.34)*ramp(t,19.28,19.085)
  blit(pic,verdict(t>=18.575),W-527+(1-f)*58,88,f)
 for who,start,end,phrase in cues:
  if round(start*FPS)<=i<round(end*FPS):
   blit(pic,subtitle(phrase),(W-1250)//2,889)
 if MUTE<=i<BLACK:blit(pic,censored(),(W-350)//2+9,899)
 return pic
if __name__=='__main__':
 if 'test' in sys.argv:
  dest=Path('inspect');dest.mkdir(exist_ok=True)
  for i in [10,31,48,65,78,96,105,112,119,131,145,160]:
   overlay(i).resize((960,540),Image.Resampling.LANCZOS).save(dest/('%04d.jpg'%i),quality=96)
 else:
  name=out/'guzhen.mp4'
  # Convert full-range RGB to correctly tagged limited-range BT.709.
  enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r',str(FPS),'-i','pipe:0','-i','mix.wav','-map','0:v:0','-map','1:a:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf','16','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:a','aac','-b:a','224k','-movflags','+faststart','-metadata','title=古镇买灯记 · 讲价绝招（粤语消音版）','-metadata:s:a:0','language=yue',str(name)],stdin=subprocess.PIPE)
  for i in range(FRAMES):
   enc.stdin.write(overlay(i).tobytes())
   if i%64==0:print(i,flush=True)
  enc.stdin.close()
  if enc.wait():
   raise SystemExit("FFmpeg failed to encode the film")
  (out/'dialogue.srt').write_bytes(Path('dialogue.srt').read_bytes())
