const sweph = require('sweph');
sweph.set_ephe_path(__dirname);
const c = sweph.constants;
const FLAGS = c.SEFLG_MOSEPH | c.SEFLG_SPEED;
const AYA = 24.2305;
const SIGNS = ['Ari','Tau','Gem','Can','Leo','Vir','Lib','Sco','Sag','Cap','Aqu','Pis'];
const NAKS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
function sid(d){ d=d-AYA; while(d<0)d+=360; while(d>=360)d-=360; return d; }
function fmt(lon){
  const s=SIGNS[Math.floor(lon/30)%12];
  const deg=lon%30;
  const dd=Math.floor(deg);
  let mm=Math.round((deg-dd)*60); let ex=0;
  if(mm===60){mm=0;ex=1;}
  return s+' '+(dd+ex)+'\u00b0'+String(mm).padStart(2,'0')+"'";
}
function nak(lon){ return NAKS[Math.floor(lon/13.3333)]; }
function houseOf(lon){ return Math.floor(((lon-60+360)%360)/30)+1; }
function dateStr(jd){
  const rev=sweph.revjul(jd,1);
  const h=Math.floor(rev.hour); const m=Math.round((rev.hour-h)*60);
  return rev.year+'-'+String(rev.month).padStart(2,'0')+'-'+String(rev.day).padStart(2,'0')+' '+String(h%24).padStart(2,'0')+':'+String(m).padStart(2,'0')+'UT';
}

const jd = sweph.julday(2026,10,5,12,1);
const ids = {Sun:0,Moon:1,Mercury:2,Venus:3,Mars:4,Jupiter:5,Saturn:6,Uranus:7,Neptune:8,Pluto:9,Rahu:10};

console.log('=== SKY TODAY (Oct 5, 2026 12:00 UT) Sidereal Lahiri, Gemini whole-sign houses ===');
const lons={};
for(const [name,id] of Object.entries(ids)){
  const r = sweph.calc_ut(jd, id, FLAGS);
  const sl = sid(r.data[0]);
  lons[name]=sl;
  const speed = r.data[3];
  const rx = speed<0 ? ' Rx' : '';
  console.log(name.padEnd(8), fmt(sl).padEnd(12), '|', nak(sl).padEnd(18), '| H'+houseOf(sl), rx);
}
const ketu = (lons.Rahu+180)%360;
console.log('Ketu    ', fmt(ketu).padEnd(12), '|', nak(ketu).padEnd(18), '| H'+houseOf(ketu));

const phase = ((lons.Moon - lons.Sun)+360)%360;
const PHASES=['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Third Quarter','Waning Crescent'];
const pi = Math.floor(((phase+22.5)%360)/45);
console.log('\n=== MOON PHASE ===');
console.log('Elongation:', phase.toFixed(2)+'\u00b0', '=', PHASES[pi]);
console.log('Moon:', fmt(lons.Moon), nak(lons.Moon), 'H'+houseOf(lons.Moon));

function findNext(from, target){
  let prevPh=null;
  for(let t=from; t<from+40; t+=0.01){
    const s=sid(sweph.calc_ut(t,0,FLAGS).data[0]);
    const m=sid(sweph.calc_ut(t,1,FLAGS).data[0]);
    const ph=((m-s)+360)%360;

    if(prevPh!==null){
      if(target===0){
        if(prevPh>350 && ph<10) return t;
      } else {
        if(prevPh < target && ph >= target && (ph-prevPh)<30) return t;
      }
    }
    prevPh=ph;
  }
  return null;
}
console.log('\n=== UPCOMING LUNATION EVENTS ===');
const nm = findNext(jd, 0);
const fm = findNext(jd, 180);
const fq = findNext(jd, 90);
const tq = findNext(jd, 270);
function evt(t, label){
  if(!t) return;
  const s=sid(sweph.calc_ut(t,0,FLAGS).data[0]);
  const m=sid(sweph.calc_ut(t,1,FLAGS).data[0]);
  console.log(label.padEnd(14), dateStr(t), '| Sun', fmt(s), 'H'+houseOf(s), '| Moon', fmt(m), 'H'+houseOf(m));
}
evt(nm, 'New Moon:');
evt(fq, 'First Quarter:');
evt(fm, 'Full Moon:');
evt(tq, 'Third Quarter:');

// Natal Moon / Rahu / Mercury vicinity hits by transit Moon over next month
console.log('\n=== TRANSIT MOON over natal points (next 30 days) ===');
const natalPts = {Moon:155.8367, Rahu:175.1567, Mercury:304.6567, Sun:322.4367, Mars:322.0233, Venus:6.71, ASC:81.52};
let prev = sid(sweph.calc_ut(jd,1,FLAGS).data[0]);
const hits=[];
for(let t=jd; t<jd+30; t+=0.04){
  const m=sid(sweph.calc_ut(t,1,FLAGS).data[0]);
  for(const [n,p] of Object.entries(natalPts)){
    let diff=Math.abs(m-p); if(diff>180)diff=360-diff;
    if(diff<1.0) hits.push({n, t, m, diff});
  }
  prev=m;
}
// dedupe by name keeping closest
const best={};
hits.forEach(h=>{ if(!best[h.n]||h.diff<best[h.n].diff) best[h.n]=h; });
Object.values(best).sort((a,b)=>a.t-b.t).forEach(h=>{
  console.log(dateStr(h.t), '| Moon conj natal', h.n.padEnd(8), fmt(h.m), 'orb', h.diff.toFixed(2)+'\u00b0');
});
