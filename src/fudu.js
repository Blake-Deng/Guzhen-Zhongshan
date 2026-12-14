import {rect,ellipse} from './model.js'

// The main frontage is parallel to Xinxing Avenue. Shop bays have no
// invented business names. The court and paths are diagrammatic.
export function fuduGarden(g,windows,lamp,trees){
  const a=-.304,c=Math.cos(a),s=Math.sin(a)
  const bay=(u,v,w,d)=>rect(1336+c*u-s*v,-2225+s*u+c*v,w,d,a)
  g.block(bay(0,0,84,14),.94,8.5,0xc59f79,0xd7c6af)
  windows.shell(bay(0,0,84.05,14.1),1.18,7.76,0x739193,.7,2)
  g.block(bay(0,0,84.7,14.9),8.35,8.91,0xf0d7aa)
  g.block(bay(0,-7.64,84.6,2.04),4.04,4.56,0x674839,0xb69172,true)
  for(let i=-7;i<=7;i++){
    g.block(bay(6*i,-7.13,.47,.55),1.05,8.37,0xeed4ac)
    if(i<7)lamp.shell(bay(6*i+3,-8.69,5.3,.09),4.18,4.31,0xffcf81)
  }
  const court=(x,z,w,d)=>rect(1327+x*.95-z*.31,-2040+x*.31+z*.95,w,d,.315)
  g.cap(court(0,0,17,29),1.22,0x577f75)
  g.cap(court(0,0,15.3,27),1.24,0xeee3c5)
  g.cap(court(0,0,15,26.7),1.25,0x779993)
  g.cap(court(0,0,15,.17),1.26,0xefe8d5)
  g.cap(ellipse(1327,-2040,4.6,4.6),1.27,0xe7e0cc)
  g.cap(ellipse(1327,-2040,4.3,4.3),1.28,0xc78767)
  for(const side of [-1,1]){
    g.cap(court(0,10.55*side,4.7,5.5),1.26,0xb77159)
    g.block(court(0,13.94*side,.2,.2),1.22,4.5,0xe0dece)
    g.block(court(0,13.19*side,1.84,.11),4,5.04,0xe3e3db)
  }
  for(const line of [
    [1292,-2199,1341,-2215,1387,-2228,1402,-2219],
    [1299,-2143,1355,-2161,1395,-2165,1404,-2136,1392,-2113,1403,-2093],
    [1300,-2142,1315,-2091,1300,-2068,1299,-2030,1316,-2005,1357,-2005,1381,-2016],
    [1322,-2064,1368,-2079,1381,-2046,1394,-2047],
    [1302,-2003,1286,-1987,1284,-1944,1334,-1945,1331,-1909],
    [1334,-1945,1397,-1947,1384,-1990,1379,-2014]
  ])g.strip(line,1.19,3.7,0xddd8c5)
  for(let i=0;i<9;i++){
    trees(1305+i*9,-2208-i*2.9,5+i%3,i)
    trees(1305+i*8,-2001,4.6+(i%3),i)
  }
}
