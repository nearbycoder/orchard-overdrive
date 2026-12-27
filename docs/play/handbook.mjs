export const BEGIN = 'Chalk Bend';
export const STOPS = ['Needle Wells','Bellwater','Sunspoke','Crown Nursery','Sunspoke','Bellwater','Needle Wells',BEGIN,'Seed Express'];
export const LEG = [
  'The white mile','Kite country','The broken trestle','Last call for fruit',
  'Back into the wall','The dry fountain','A bell in the dust','The last stock','Seed Express',
];
export const BRIEF = [
  'Scoop blue balloons and brake before bends. The pear tree is waiting at Needle Wells.',
  'Gusts push the glass cars sideways. Ease off the power before the windsock.',
  'A broken bridge needs speed. Hit the minimum on each jump board or take the upper curve.',
  'Slow for the striped gates, or take the high-speed ramp. The last tree is at Crown Nursery.',
  'Take the stock back to Sunspoke. Use the hose at the glowing planter to send down the first roots.',
  'Two planters stand near the old fountain. Slow to the number on the second one, then plant.',
  'Two more gardens. Watch the speed boards and save your boost for the straight.',
  'Plant three times on the last mile. Brake to 60 or below to put the last tree in the ground.',
  'Four forks. Change the seed to change the course. Beat your best time on the long line.',
];
export const ARRIVAL = [
  'Needle Wells has no water left. But its station pear has been catching dew in the folds of its leaves. Nell runs a copper pipe from the boughs to your tank.',
  'The Bellwater kids have turned a pit into a flywheel. They wave from the platform as it takes the weight of the train.',
  'A plum tree leans out of a water barrel at Sunspoke. Its iron pot makes a steady counterweight for the glass cars.',
  'Under the fig roots, Nell finds the other half of the waybill. Every crate has a street and a house number. The orchard was meant for the towns you just passed.',
  'A green shoot curls out of the salt at Sunspoke. By the time the last carriage clears the platform, a pair of hands is already shading it from the wind.',
  'Someone turns the old fountain on. A thin thread of water runs into the pair of new gardens.',
  'At Needle Wells, children hang tin cups from the branches. The first one fills before you reach the bend.',
  'Bram knows this fence. Behind it used to be a house, a patch of shade, and a table just big enough for two.',
];
export const CARS=[
  null,
  {name:'Orange boiler', short:'Orange', text:'Each drink adds 7 extra pressure. Couple to Pear for double fruit on this car.'},
  {name:'Pear condenser', short:'Pear', text:'Collects dew every 9 seconds. Put it next to the engine for a 6-second cycle.'},
  {name:'Apricot flywheel', short:'Apricot', text:'Braking charges overdrive. Couple to Orange for double recovery. Each drink adds 12 extra pressure.'},
  {name:'Plum ballast', short:'Plum', text:'Raises wind limits by 8 km/h. At the tail it steadies the train and adds 17 km/h instead.'},
  {name:'Fig apiary', short:'Fig', text:'Pollinates one extra fruit per adjacent orchard car on each drink. Best between two trees.'},
];
export const PARTS=[
  ['Long throw','hose','Scoop balloons up to 14 metres farther away.'],
  ['Clockwork drip','gear','Water the next car every 3.5 seconds while the tank holds rain.'],
  ['Wheel skirts','shield','One more hull point and less ground lost in a collision.'],
  ['Fruit siding','switch','On every upper line, take two water and repair one dent.'],
  ['Rain kite','hose','Automatically snags a passing balloon every 7 seconds.'],
  ['Spark box','boost','Start half charged. Overdrive lasts 4 seconds.'],
  ['Fast gearing','power','Lift top speed from 136 to 146 km/h.'],
  ['Double coils','hose','Pear now collects two water at a time.'],
  ['Rivet crew','wrench','Every third balloon repairs one dent.'],
  ['Storm horn','shield','Spend 40 pressure to block a hit whenever you can.'],
  ['Bee pump','hose','Couple Pear to Fig for another automatic drink between drips, every 3.5 seconds.'],
  ['Velvet springs','shield','Put Plum first to raise the bend and gate limits by 12 km/h.'],
  ['Tail vane','storm','Put Apricot last. Clear a jump or earn a close shave to gain up to 24 m on the dust.'],
  ['Sun gears','power','Put Orange first to reach 154 km/h on full power.'],
];
export const FITTINGS=['Extra drip','Bends and gates +12','Tail vane','Power 154'];
export const PUNCHES=[
  ['Seven drops','Take the upper line and catch all seven balloons.'],
  ['Wind chime','Earn two close shaves at speed boards.'],
  ['Flying freight','Take the lower line, then the upper. Finish all three jumps without a hit.'],
  ['Sunset mail','Finish in 58 seconds or less with no hits.'],
  ['Bottle rocket','Boost four times and plant on the first approach.'],
  ['Market day','Harvest 30 fruit before delivery bonuses.'],
  ['Mirror glass','Get three perfect catches and take no hits.'],
  ['On borrowed steam','Plant all three without looping back or using overdrive.'],
];
export const TRIALS=[
  null,
  ['Blue Ribbon','Catch all eight balloons. There is one on each arm of every fork.'],
  ['Soft Cargo','Finish without a hit or using overdrive.'],
  ['Dust Devil','Beat a front with a 22 km/h faster base speed.'],
  ['Sun Medal','Finish in 63 seconds or less without a hit.'],
];
// Only the appearance of the sky depends on these names. Route selection,
// speed, storm behaviour and the official finish tick are simulated in Blood.
export const LIGHTS=['High sun','Sundown','Moonrise','First light'];
export const lightFor=(seed,service=0)=>service?[0,3,2,1,0][service]:seed%4;
export const FORKS=[
  ['Rain pair','Tight bend'],['Rain pair','Crosswind'],['Bend','Jump'],
  ['Jump','Low gate'],['Crosswind','Rain pair'],['Low gate','Bend'],
];
export const controls=[
  ['power','Power / coast','W or ↑','RT','Tap to latch full power. Tap again to coast at 84 km/h.'],
  ['brake','Brake','S or ↓','LT','Hold to slow down. Braking cuts power and ends overdrive.'],
  ['hose','Hose','Space','A','Tap in the ring to catch rain. Between balloons a tap waters the next car. Hold for easy catches.'],
  ['switch','Switch','X','X','Choose upper or lower when a fork appears. The lever locks as the nose passes the points.'],
  ['boost','Overdrive','Shift','Y','Use a full gauge for a rush of speed and temporary protection.'],
  ['pause','Pause','Esc or P','Start','Menus use arrows or D-pad, Enter or A to select, Esc or B to go back.'],
  ['guide','Menu focus','Tab','LB / RB','Move through every control in order. Scroll with Page Up and Page Down or the right stick.'],
];
export const support='https://buymeacoffee.com/nearbycoder';
export const source='https://github.com/nearbycoder/orchard-overdrive';
export function timeOf(ticks) {
  const cs=Math.floor(ticks*100/60);
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
}
export function bits(n) {
  let k=0;
  while(n>0) { k+=n&1; n>>=1; }
  return k;
}
