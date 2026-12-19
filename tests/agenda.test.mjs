import test from 'node:test';
import assert from 'node:assert/strict';
import { agenda, daily } from '../src/data/agenda.ts';
import { cacheable, retain } from '../src/data/snapshots.ts';

const now = new Date(2026,5,12,9).getTime();
const hour = 3600000;
const fixture = (id, offset, state='scheduled') => ({
  id, start:now+offset*hour, state, sides:[{id,name:id},{id:'B',name:'B'}], tour:'PBA',
});
const list = agenda([fixture('A',3),fixture('C',1),fixture('A',2),fixture('A',26),
  fixture('A',-1),fixture('A',4,'live'),fixture('A',5,'final')],new Set(['A']),now);

test('widget puts followed fixtures first and skips past, live and final matches', () => {
  assert.deepEqual(list.map(f => (f.at-now)/hour),[2,3,26,1]);
  assert.equal(list[0].title,'A vs B');
});
test('daily alert selects only the first favorite per local day and respects reserved days', () => {
  assert.deepEqual(daily(list,now,[]).map(f => f.at),[now+2*hour,now+26*hour]);
  assert.deepEqual(daily(list,now,[now-hour]).map(f => f.at),[now+26*hour]);
  assert.deepEqual(daily(list,now,[now+2*hour,now+24*hour]),[]);
  assert.deepEqual(daily(agenda([fixture('A',1)],new Set(),now),now,[]),[]);
});
test('a match with two favorites gets one alert and unknown times are skipped', () => {
  const matches = [fixture('A',1),{...fixture('B',2),start:null},fixture('A',200)];
  assert.equal(daily(agenda(matches,new Set(['A','B']),now),now,[]).length,1);
});
test('offline storage excludes live scores and incomplete guide pages', () => {
  for (const path of ['/api/live','/api/umb/live?mode=poll','/api/mobile/score?id=5']) {
    assert.equal(cacheable(path,{}),false);
  }
  assert.equal(cacheable('/api/mobile/schedule',{partial:true}),false);
  assert.equal(cacheable('/api/mobile/rankings?league=LPBA1',{}),true);
});
test('cache evicts old, oversized and excess entries, newest first', () => {
  const entries = Array.from({length:30},(_,i)=>({time:now-i,size:1}));
  assert.deepEqual(retain([...entries,{time:now-8*24*hour,size:2},{time:now,size:600000}],now),entries.slice(0,24));
  assert.equal(retain(entries.map(e=>({...e,size:500000})),now).length,3);
});
