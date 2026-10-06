const sweph = require('sweph');
sweph.set_ephe_path(__dirname);
const c = sweph.constants;
const FLAGS = c.SEFLG_MOSEPH | c.SEFLG_SPEED;
const AYA=24.2305;
const SIGNS=['Ari','Tau','Gem','Can','Leo','Vir','Lib','Sco','Sag','Cap','Aqu','Pis'];
function sid(d){d=d-AYA;while(d<0)d+=360;while(d>=360)d-=360;return d;}
function fmt(lon){const s=SIGNS[Math.floor(lon/30)%12];const deg=lon%30;let dd=Math.floor(deg);let mm=Math.round((deg-dd)*60);let ex=0;if(mm===60){mm=0;ex=1;}return s+' '+(dd+ex)+'\u00b0'+String(mm).padStart(2,'0')+"'";}
function houseOf(lon){return Math.floor(((lon-60+360)%360)/30)+1;}
function dateStr(jd){const rev=sweph.revjul(jd,1);const h=Math.floor(rev.hour);const m=Math.round((rev.hour-h)*60);return rev.year+'-'+String(rev.month).padStart(2,'0')+'-'+String(rev.day).padStart(2,'0')+' '+String(h%24).padStart(2,'0')+':'+String(m).padStart(2,'0');}

const natalMoon = 155.8367;

function lunarReturn(from, target){
  let prev=null;
  for(let t=from; t<from+30; t+=0.02){
    const sl = sid(sweph.calc_ut(t,1,FLAGS).data[0]);
    if(prev!==null){
      const diff = ((sl - prev)+360)%360;
      if(diff < 180 && prev < target && sl >= target && diff < 3) return t;
      if(prev > 350 && sl < 10 && target < 10 && target < 10) return t;
    }
    prev = sl;
  }
  return null;
}
console.log('=== LUNAR RETURNS (Moon back to natal Virgo 5\u00b050 H4) ===');
let t = sweph.julday(2026,10,5,0,1);
for(let i=0;i<4;i++){
  const lr = lunarReturn(t, natalMoon);
  if(!lr) break;
  const m = sid(sweph.calc_ut(lr,1,FLAGS).data[0]);
  const s = sid(sweph.calc_ut(lr,0,FLAGS).data[0]);
  const ph = ((m-s)+360)%360;
  const PH=['New','Waxing Cres','1st Qtr','Waxing Gib','Full','Waning Gib','3rd Qtr','Waning Cres'];
  const pi = Math.floor(((ph+22.5)%360)/45);
  console.log(dateStr(lr), '| Moon', fmt(m), 'H'+houseOf(m), '| phase:', PH[pi], '('+ph.toFixed(0)+'\u00b0)', '| Sun', fmt(s));
  t = lr + 1;
}

console.log('\n=== NEXT SOLAR RETURN (Sun -> natal Aquarius 22\u00b026 sid) ===');
function solarReturn(from, target){
  let prev=null;
  for(let t=from; t<from+370; t+=0.05){
    const sl = sid(sweph.calc_ut(t,0,FLAGS).data[0]);
    if(prev!==null){
      if(prev < target && sl >= target && ((sl-prev)<3)) return t;
      if(prev>350 && sl<10 && target<10) return t;
    }
    prev=sl;
  }
  return null;
}
const sr = solarReturn(sweph.julday(2026,10,5,0,1), 322.4367);
if(sr){
  const s=sid(sweph.calc_ut(sr,0,FLAGS).data[0]);
  console.log('Solar Return:', dateStr(sr), '| Sun', fmt(s), 'H'+houseOf(s));
  const m=sid(sweph.calc_ut(sr,1,FLAGS).data[0]);
  const sat=sid(sweph.calc_ut(sr,6,FLAGS).data[0]);
  const jup=sid(sweph.calc_ut(sr,5,FLAGS).data[0]);
  console.log('  SR Moon:', fmt(m), 'H'+houseOf(m), '| SR Saturn:', fmt(sat), 'H'+houseOf(sat), '| SR Jupiter:', fmt(jup), 'H'+houseOf(jup));
}

const born = sweph.julday(1996,3,6,13,0,1);
const now = sweph.julday(2026,10,5,12,1);
const ageYears = (now-born)/365.25;
const progJD = born + ageYears;
console.log('\n=== SECONDARY PROGRESSIONS (1 day = 1 year, age '+ageYears.toFixed(2)+') ===');
const pBodies={Sun:0,Moon:1,Mercury:2,Venus:3,Mars:4,Jupiter:5,Saturn:6,Rahu:10};
for(const [n,id] of Object.entries(pBodies)){
  const sl=sid(sweph.calc_ut(progJD,id,FLAGS).data[0]);
  console.log('p'+n.padEnd(8), fmt(sl), 'H'+houseOf(sl));
}
const ps=sid(sweph.calc_ut(progJD,0,FLAGS).data[0]);
const pm=sid(sweph.calc_ut(progJD,1,FLAGS).data[0]);
const pph=((pm-ps)+360)%360;
console.log('Progressed Moon phase:', pph.toFixed(1)+'\u00b0 from Sun');

// Progressed Moon sign change (next few years)
console.log('\n=== PROGRESSED MOON sign ingresses (next 4 years) ===');
const pMoon = sid(sweph.calc_ut(progJD,1,FLAGS).data[0]);
const pMoonSign = Math.floor(pMoon/30);
let prevSign = pMoonSign;
for(let d=0; d<365*4; d+=1){
  const sl = sid(sweph.calc_ut(progJD+d,1,FLAGS).data[0]);
  const sg = Math.floor(sl/30);
  if(sg!==prevSign){
    const yrs = (ageYears + d/365.25);
    const cal = new Date(1996,2,6); cal.setDate(cal.getDate()+Math.round(yrs*365.25));
    console.log('pMoon ->', SIGNS[sg], '('+fmt(sl)+')', 'at age', yrs.toFixed(1), '~', cal.toISOString().slice(0,10));
    prevSign = sg;
  }
}
