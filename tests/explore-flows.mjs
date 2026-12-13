import assert from 'node:assert/strict';
import { addDay, kstToday } from '../src/data/guide.ts';

export async function exploreFlows({page,feeds,button,text,shot}) {
  const live = page.locator(':not([inert] *)');
  const back = () => button('Back').click();
  const today = kstToday();
  const yesterday = addDay(today,-1);
  const people = [{name:'Can Capak',player:'pba:M1',score:4},{name:'Test Lee',player:'pba:M3',score:2}];
  const match = {title:'LPBA final',sides:people,to:'score?id=17&a=M1&b=M3'};
  const set = {title:'Set 1',sides:[{name:'Capak',score:11},{name:'Lee',score:7}],to:match.to+'&set=1'};
  const innings = {title:'Innings',kind:'innings',labels:['Lee','Park'],rows:[
    {title:'1',left:5,right:4},{title:'2',left:11,right:7}]};
  const card = {
    title:'Scorecard',hero:people,
    filters:[{key:'set',label:'Innings',value:'1',options:[{value:'1',label:'Set 1'}]}],
    sections:[{title:'Set scores',rows:[set]},
      {title:'Match totals',kind:'compare',rows:[{title:'Points',left:11,right:7}]},innings],
  };
  const schedule = day => ({ title:'Daily schedule',filters:[{key:'day',label:'Day',value:day,options:[]}],
    sections:day === today ? [] : [{title:'Results',rows:[match]}] });
  const league = {key:'league',value:'PBA1',label:'Competition',options:[
    {value:'PBA1',label:'PBA Tour'},{value:'LPBA1',label:'LPBA Tour'}]};
  const career = {title:'Career',kind:'facts',rows:[{title:'Record',value:'8 W · 1 L'},{title:'High run',value:10}]};
  const side = {title:'Huons',to:'teams?view=club&round=94&club=T1'};
  const pages = {
    schedule:schedule(today),['schedule?day='+yesterday]:schedule(yesterday),
    [match.to]:card,[set.to]:card,
    calendar:{title:'Tournaments',sections:[{title:'Completed',rows:[{title:'LPBA Open',to:'event?id=tour123456'}]}]},
    'event?id=tour123456':{title:'LPBA Open',sections:[
      {title:'Event information',kind:'facts',rows:[{title:'Dates',value:'Dec 12'},{title:'Venue',value:'Goyang'},{title:'Sponsor',value:'PBAVN'}]},
      {title:'Final',rows:[match]}]},
    teams:{title:'Team League',sections:[{title:'Standings',kind:'rank',rows:[side]}]},
    [side.to]:{title:'Team League',sections:[{title:'Club statistics',kind:'facts',rows:[{title:'Wins',value:'25'}]}]},
    rankings:{title:'Rankings',filters:[league],sections:[{title:'Prize money',rows:[{title:'Can Capak',rank:1}]}]},
    'rankings?league=LPBA1':{title:'Rankings',filters:[{...league,value:'LPBA1'}],
      sections:[{title:'Prize money',rows:[{title:'Test Lee',player:'pba:M3',value:'₩8,000',rank:1}]}]},
    'athlete?id=M3':{title:'Player statistics',sections:[career]},
    'athlete?id=M3&view=history':{title:'Match history',sections:[{title:'Player results',rows:[match]}]},
    'compare?a=M1&b=M3':{title:'Compare players',hero:people,subtitle:'Two meetings',
      sections:[{title:'Career',kind:'compare',rows:[{title:'Average',left:1.5,right:1.2}]}]},
    news:{title:'Newsroom',sections:[{title:'News',kind:'story',rows:[{title:'Tour update',to:'article?id=press1'}]}]},
    'article?id=press1':{title:'Tour update',sections:[{title:'PBA',kind:'story',rows:[{title:'The final will be played on Saturday.'}]}]},
    about:{title:'About PBA Hub',sections:[{title:'Rules of play',rows:[{title:'Sets',subtitle:'Race to eleven.'}]}]},
    records:{title:'Records',partial:true,sections:[{title:'High runs',rows:[{title:'Test Lee',value:11}]}]},
  };
  for (const [key,value] of Object.entries(pages)) feeds['/api/mobile/'+key] = value;
  await page.setViewportSize({width:360,height:740});
  await page.goto('https://app.test/');
  await text('No matches published').waitFor();
  await button('Choose match date').click();
  await button('Full schedule').click();
  await button('Choose schedule day').click();
  await text('Schedule date').waitFor();
  await button('Previous month').click();
  await button('Next month').click();
  await button('Close calendar').click();
  await button('Previous day').click();
  await text('LPBA final').click();
  await text('Set 1').click();
  await text('Inning 2').waitFor();
  await shot('set');
  await back();
  await text('Match totals').waitFor();
  await back();
  await text('LPBA final').waitFor();
  await back();
  await page.getByRole('tab',{name:'Explore'}).click();
  await button('Tournaments').click();
  await text('LPBA Open').click();
  await button('Event information').click();
  await text('Sponsor').waitFor();
  await back();
  await back();
  await button('Team League').click();
  await text('Huons').click();
  await text('Club statistics').waitFor();
  await back();
  await back();
  await button('Rankings').click();
  await button('Choose competition').click();
  await button('LPBA Tour').click();
  await text('₩8,000').waitFor();
  await button('Search this page').click();
  await page.getByPlaceholder('Find on this page').and(live).fill('no entry');
  await text('No matches found').waitFor();
  await button('Close search').click();
  await text('Test Lee').click();
  await text('8 W · 1 L').waitFor();
  await button('History').click();
  await text('Player results').waitFor();
  await back();
  await back();
  await back();
  await button('Head to head').click();
  const field = page.getByPlaceholder('Search PBA and LPBA').and(live);
  await field.fill('capak');
  await button('Select Can Capak').click();
  await field.fill('Test Lee');
  await button('Select Test Lee').click();
  await button('Compare players').click();
  await text('Two meetings').waitFor();
  await shot('comparison');
  await back();
  await back();
  await button('Records').click();
  await text('Some data couldn’t be updated. Tap to retry.').waitFor();
  await text('High runs').waitFor();
  await back();
  await button('Newsroom').click();
  await text('Tour update').click();
  await text('The final will be played on Saturday.').waitFor();
  await back();
  await back();
  await button('Rules & glossary').click();
  await text('Race to eleven.').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),360);
  feeds['/api/mobile/schedule?day=latest'] = {title:'Daily schedule',sections:[
    {title:'Results',rows:[{...match,at:new Date().toISOString(),subtitle:'LPBA Open',
      result:{circuit:'LPBA1',round:'Final',href:'/matches/17'}}]},
  ]};
  await page.goto('https://app.test/');
  await button('Choose competition').click();
  await button('LPBA').click();
  await text('Latest results').first().waitFor();
  await text('LPBA Open').waitFor();
  await page.getByRole('button',{name:/Can Capak.*Test Lee/}).and(live).click();
  await button('Full scorecard').click();
  await text('Set scores').waitFor();
  await shot('lpba-score');
  console.log('Passed schedule, event, set, Team League, rankings, history, comparison, partial data, newsroom and reference flows.');
}
