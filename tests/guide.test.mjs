import test from 'node:test';
import assert from 'node:assert/strict';
import { addDay, changeFilter, completedMatches, guide, guidePath, kstToday, matchView, monthGrid, scoreSeries } from '../src/data/guide.ts';
import { mergeMatches } from '../src/data/scoreboard.ts';

test('published results preserve LPBA and Team League identities and replace stale copies', () => {
  const sides = [{name:'A',score:4,winner:true,player:'pba:M1'},{name:'B',score:0}];
  const page = guide.parse({title:'Day',sections:[{title:'Matches',rows:[
    {title:'Final',sides,result:{circuit:'LPBA1',href:'/matches/30',round:'Final'}},
    {title:'Fixture',sides,result:{circuit:'TLG',href:'/teams/matches/3?round=94',round:'Team League'}},
    {title:'Pending',sides},
  ]}]});
  const [a,b] = completedMatches(page);
  assert.equal(a.tour,'LPBA');
  assert.equal(a.sides[1].points,0);
  assert.equal(a.sides[0].id,'pba:M1');
  assert.equal(b.tour,'Team League');
  assert.equal(b.path,'/teams/matches/3?round=94');
  const scheduled = {...a,state:'scheduled',id:'future'};
  assert.deepEqual(mergeMatches([],[a,scheduled,b,a]),[a,b]);
  const live = {...a,state:'live',id:'now',path:'/matches/30?live=1'};
  assert.deepEqual(mergeMatches([live],[a,b]),[live,b]);
});

test('picking a season keeps the view and resets the dependent filters', () => {
  const filter = {key:'season',label:'Season',value:'2026',options:[],reset:['round','club']};
  assert.equal(changeFilter('teams?view=fixtures&club=T1&round=90',filter,'2025'),'teams?view=fixtures&season=2025');
  assert.equal(changeFilter('teams',filter,'2025'),'teams?season=2025');
  assert.equal(changeFilter('teams?season=2025',filter,'2026'),'teams?season=2026');
});

test('schedule dates use Korea time and the month grid always starts on Monday', () => {
  assert.equal(kstToday(Date.parse('2026-12-31T14:59:00Z')),'2026-12-31');
  assert.equal(kstToday(Date.parse('2026-12-31T15:00:00Z')),'2027-01-01');
  assert.equal(addDay('2026-12-31',1),'2027-01-01');
  assert.equal(addDay('2024-03-01',-1),'2024-02-29');
  assert.equal(monthGrid('2026-01-02',-1).first,'2025-12-01');
  const feb = monthGrid('2024-02-12');
  assert.equal(feb.days[3],'2024-02-01');
  assert.equal(feb.days.filter(Boolean).length,29);
  assert.equal(feb.days.length % 7,0);
});

test('a missing reply in the last inning carries the previous total through the chart', () => {
  const rows = [{title:'1',left:3,right:1},{title:'2',left:11,right:'—'}];
  const result = guide.parse({title:'Game',sections:[{title:'Innings',kind:'innings',rows}]});
  assert.deepEqual(scoreSeries(result.sections[0].rows),[{left:3,right:1},{left:11,right:1}]);
  assert.equal(result.sections[0].rows[1].right,'—');
});

test('scorecard overview links to a dedicated set with both players and selected totals', () => {
  const page = guide.parse({
    title:'Scorecard',hero:[{name:'Lee',player:'pba:M1',score:4},{name:'Park',player:'pba:M2',score:2}],
    filters:[{key:'set',label:'Innings',value:'3',options:[{value:'3',label:'Set 3'}]}],
    sections:[
      {title:'Scores',rows:[{title:'Set 3',to:'score?id=27&set=3',sides:[{name:'Lee',score:8},{name:'Park',score:11}]}]},
      {title:'Totals',kind:'compare',rows:[]},
      {title:'Breakdown',kind:'compare',rows:[]},
      {title:'Visits',kind:'innings',rows:[{title:'1',left:2,right:3}]},
    ],
  });
  assert.deepEqual(matchView(page,'score?id=27').sections.map(s=>s.title),['Scores','Totals']);
  const card = matchView(page,'score?id=27&set=3');
  assert.equal(card.sections[0].kind,'innings');
  assert.equal(card.hero[0].player,'pba:M1');
  assert.equal(card.hero[1].score,'11');
  assert.equal(page.hero[1].score,'2');
  assert.equal(matchView(page,'score?id=27&set=invalid').title,'Scorecard');
});

test('Team League drill-ins keep player names separate from the club scores', () => {
  const data = guide.parse({
    title:'Fixture',hero:[{name:'Club 1'},{name:'Club 2'}],
    filters:[{key:'set',label:'Game',value:'2',options:[]}],
    sections:[
      {title:'Games',rows:[{title:'Game 2',to:'fixture?id=1&round=9&set=2',sides:[{name:'A / B'},{name:'C / D'}]}]},
      {title:'Players',rows:[{title:'A',player:'pba:M1'}]},
      {title:'Visits',kind:'innings',rows:[{title:'1',left:1,right:4}]},
    ],
  });
  const game = matchView(data,'fixture?id=1&round=9&set=2');
  assert.equal(game.hero[0].name,'A / B');
  assert.deepEqual(game.sections.map(s => s.title),['Innings','Players']);
});

test('only mobile API topics can load and invalid feeds are rejected', () => {
  assert.equal(guidePath('world-score?id=123&game=456'),'/api/mobile/world-score?id=123&game=456');
  assert.throws(() => guidePath('https://example.org'));
  assert.throws(() => guidePath('../other'));
  assert.throws(() => guide.parse({title:'Test',sections:[{rows:[null]}]}));
});
