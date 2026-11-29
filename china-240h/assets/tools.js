/* Local, dependency-free tools. Exported pure functions also power Node regression checks. */
(function (root) {
  'use strict';
  function checkEligibility(input, data) {
    const warnings = [
      'This is a conditional planning screen. The carrier and immigration authorities make the final document and admission decisions.',
      'Stay only in the permitted areas. The deadline written on your entry permission controls your departure.',
      'Hong Kong, Macau and Taiwan count as separate third regions for this route test.'
    ];
    const regions = new Set(data.regions.map(region => region.code));
    const days = Number(input.days);
    if (!input.passport || !input.origin || !input.destination || !input.entry || !regions.has(input.origin) || !regions.has(input.destination) || input.days === '' || !Number.isInteger(days) || days < 1 || !Number.isFinite(days)) {
      return {status: 'incomplete', title: 'Complete your route details', reasons: ['Choose a passport, arrival origin, entry port and next region, then enter a whole number of days of at least 1. Unlisted regions need a manual check.'], warnings};
    }
    const reasons = [];
    if (!data.eligible_countries.some(country => country.code === input.passport)) reasons.push('This passport is not on the maintained 240-hour transit list. Another entry policy may apply.');
    if (!data.ports.some(port => port.id === input.entry && port.entry_eligible)) reasons.push('This entry crossing is not a designated 240-hour entry port in the dataset.');
    if (input.origin === input.destination) reasons.push('The regions immediately before and after mainland China are the same. Change the route or check another admission policy.');
    if (days > data.max_days) reasons.push('This itinerary exceeds the ten-day planning limit. Check a visa or a different applicable admission policy.');
    if (reasons.length) return {status:'ineligible', title:'This route does not pass the 240-hour checks', reasons, warnings};
    const confirmations = [];
    if (!input.ordinary) confirmations.push('Confirm that you will use your own eligible ordinary passport.');
    if (!input.validity) confirmations.push('Confirm at least three months of remaining passport validity and permission to enter the onward destination.');
    if (!input.onward) confirmations.push('Confirm an issued onward ticket with a fixed date and seat to the stated third destination.');
    if (!input.permitted) confirmations.push('Confirm that all stops and travel routes remain inside permitted areas and your purpose is allowed.');
    if (confirmations.length) return {status:'incomplete',title:'Route shape passes; documents still need checking',reasons:confirmations,warnings};
    const port = data.ports.find(item => item.id === input.entry);
    const province = data.provinces.find(item => item.name === port.province);
    warnings.push(province.scope === 'named_areas' ? port.province + ' allows only: ' + province.allowed_areas.join(', ') + '.' : port.province + ' is covered province-wide or municipality-wide; other provinces may have narrower boundaries.');
    warnings.push('Ten planning days are not a timestamp calculation. The official clock starts at 00:00 the day after entry; read the permit deadline.');
    return {status:'eligible',title:'Conditionally eligible for 240-hour transit',reasons:['Passport, entry-port, third-region and stay-length checks pass for the details supplied.','Carry your passport, issued onward ticket, third-destination entry documents and first accommodation address.'],warnings};
  }
  function calculateFee(value) {
    const raw = String(value).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return {valid:false,error:'Enter an RMB amount from 0 to 10,000,000 with no more than two decimal places.'};
    const parts = raw.split('.');
    const cents = Number(parts[0]) * 100 + Number((parts[1] || '').padEnd(2,'0'));
    if (!Number.isSafeInteger(cents) || cents > 1000000000) return {valid:false,error:'Enter an amount no greater than RMB10,000,000.'};
    const feeCents = cents <= 20000 ? 0 : Math.floor((cents * 3 + 50) / 100);
    return {valid:true,spend:cents/100,fee:feeCents/100,total:(cents+feeCents)/100,threshold:200,feeFree:cents<=20000};
  }
  function compareConnectivity(dayValue, gbValue, model) {
    const days = Number(dayValue), dailyGB = Number(gbValue);
    if (dayValue === '' || gbValue === '' || !Number.isInteger(days) || days < 1 || days > 90 || !Number.isFinite(dailyGB) || dailyGB <= 0 || dailyGB > 100) return {valid:false,error:'Enter 1–90 whole trip days and more than 0, up to 100 GB per day.'};
    const requiredGB = Math.round(days * dailyGB * 1000) / 1000;
    const offers = model.providers.map(provider => {
      let cost, coverageDays, detail;
      if (provider.model === 'fixed') {
        const choices = provider.plans.map(plan => {
          const quantity = Math.max(Math.ceil(requiredGB / plan.gb), Math.ceil(days / plan.days));
          return {cost: quantity * plan.usd, coverageDays:quantity * plan.days, detail:quantity + ' × illustrative ' + plan.gb + ' GB / ' + plan.days + '-day bundle'};
        });
        choices.sort((a,b)=>a.cost-b.cost);
        ({cost,coverageDays,detail}=choices[0]);
      } else if (provider.model === 'daily_quota') {
        const parallel = Math.ceil(dailyGB / provider.daily_gb);
        cost = days * provider.usd_per_day * parallel; coverageDays = days;
        detail = parallel + ' × illustrative ' + provider.daily_gb + ' GB/day budget for ' + days + ' days';
      } else {
        cost = days * provider.usd_per_day; coverageDays = days;
        detail = 'Illustrative unlimited-data budget for ' + days + ' days; fair-use limits apply';
      }
      return {key:provider.key,name:provider.name,cost:Math.round(cost*100)/100,coverageDays,detail,note:provider.note};
    }).sort((a,b)=>a.cost-b.cost);
    return {valid:true,days,dailyGB,requiredGB,offers};
  }
  function parseChinaLocal(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(value || '').trim());
    if (!match) return null;
    const y = Number(match[1]), m = Number(match[2]), d = Number(match[3]), hh = Number(match[4]), mm = Number(match[5]);
    if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59) return null;
    const ms = Date.UTC(y, m - 1, d, hh, mm);
    const check = new Date(ms);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
    return { y, m, d, hh, mm, ms };
  }
  function formatUtcDate(ms) {
    const dt = new Date(ms);
    const pad = n => String(n).padStart(2, '0');
    return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate()) + ' ' + pad(dt.getUTCHours()) + ':' + pad(dt.getUTCMinutes()) + ' CST';
  }
  function validateRoute(input, data) {
    const warnings = [
      'This validator checks your inputs against the maintained policy dataset. The airline and immigration authorities make final boarding and admission decisions.',
      'Your temporary entry permit records the controlling departure deadline. Always allow buffer time before your final international flight.'
    ];
    const regionMap = new Map(data.regions.map(r => [r.code, r.name]));
    const portMap = new Map(data.ports.map(p => [p.id, p]));
    const provinceMap = new Map(data.provinces.map(p => [p.name, p]));
    const specialSet = new Set(data.special_third_regions || ['HK', 'MO', 'TW']);

    const arr = parseChinaLocal(input.arrival);
    const dep = parseChinaLocal(input.departure);
    if (!input.passport || !input.origin || !input.destination || !input.entry || !input.exit || !regionMap.has(input.origin) || !regionMap.has(input.destination) || !arr || !dep) {
      return {
        status: 'incomplete',
        title: 'Complete all route fields and timestamps',
        checks: [],
        warnings,
        isCrossProvince: false,
        provincesVisited: []
      };
    }

    // (a) Passport & Third-country/region rule
    const passportEligible = data.eligible_countries.some(c => c.code === input.passport);
    const originName = regionMap.get(input.origin);
    const destName = regionMap.get(input.destination);
    const thirdReasons = [];
    if (!passportEligible) thirdReasons.push('Selected passport is not on the maintained 57-country 240-hour transit list.');
    if (input.origin === input.destination) thirdReasons.push('Immediate origin (' + originName + ') and onward destination (' + destName + ') are the same. A third country or region (A ≠ C) is required.');
    const usesSpecial = specialSet.has(input.origin) || specialSet.has(input.destination);
    let thirdDetail;
    if (thirdReasons.length) {
      thirdDetail = thirdReasons.join(' ');
    } else {
      thirdDetail = 'PASS: Eligible passport with A (' + originName + ') → Mainland China → C (' + destName + ').' + (usesSpecial ? ' Hong Kong, Macau and Taiwan count as separate third regions for this route test.' : '');
    }
    const thirdCountry = {
      pass: thirdReasons.length === 0,
      label: 'Third-Country / Region Rule (A → China → C)',
      detail: thirdDetail,
      usesSpecial
    };

    // (b) Exact 240-hour clock calculation (starts 00:00 next day)
    const clockStartMs = Date.UTC(arr.y, arr.m - 1, arr.d + 1, 0, 0);
    const deadlineMs = clockStartMs + 240 * 3600 * 1000;
    const lastMinuteMs = deadlineMs - 60 * 1000;
    let clock;
    if (dep.ms <= arr.ms) {
      clock = {
        pass: false,
        label: 'Exact 240-Hour Clock (Starts 00:00 Next Day)',
        detail: 'FAIL: Departure timestamp must be later than arrival timestamp.',
        totalPhysicalHours: 0,
        arrivalDayBonusHours: 0,
        officialClockUsedHours: 0,
        clockStartText: formatUtcDate(clockStartMs),
        deadlineText: formatUtcDate(lastMinuteMs)
      };
    } else {
      const totalPhysicalHours = Math.round(((dep.ms - arr.ms) / 3600000) * 100) / 100;
      const arrivalDayBonusHours = Math.round(((clockStartMs - arr.ms) / 3600000) * 100) / 100;
      const officialClockUsedHours = Math.max(0, Math.round(((dep.ms - clockStartMs) / 3600000) * 100) / 100);
      const clockPass = dep.ms <= deadlineMs;
      const overBy = clockPass ? 0 : Math.round(((dep.ms - deadlineMs) / 3600000) * 100) / 100;
      clock = {
        pass: clockPass,
        label: 'Exact 240-Hour Clock (Starts 00:00 Next Day)',
        detail: clockPass
          ? 'PASS: Official 240h clock starts ' + formatUtcDate(clockStartMs) + ' (+' + arrivalDayBonusHours + 'h arrival-day bonus). Uses ' + officialClockUsedHours + 'h of 240h (' + totalPhysicalHours + 'h total stay). Latest permitted departure: ' + formatUtcDate(lastMinuteMs) + '.'
          : 'FAIL: Exceeds the 240-hour limit by ' + overBy + ' hours. Official clock starts ' + formatUtcDate(clockStartMs) + ' and ends ' + formatUtcDate(lastMinuteMs) + ' (240h mark: ' + formatUtcDate(deadlineMs) + ').',
        totalPhysicalHours,
        arrivalDayBonusHours,
        officialClockUsedHours,
        clockStartText: formatUtcDate(clockStartMs),
        deadlineText: formatUtcDate(lastMinuteMs)
      };
    }

    // (c) Cross-province allowed-area validation
    const entryPort = portMap.get(input.entry);
    const exitPort = portMap.get(input.exit);
    const areaErrors = [];
    const namedAreaNotes = [];
    const provincesVisited = [];
    const addProvince = name => { if (name && !provincesVisited.includes(name)) provincesVisited.push(name); };

    if (!entryPort || !entryPort.entry_eligible) {
      areaErrors.push('Entry port is not a designated 240-hour entry port.');
    } else {
      addProvince(entryPort.province);
      const ep = provinceMap.get(entryPort.province);
      if (ep && ep.scope === 'named_areas') namedAreaNotes.push(entryPort.province + ' (named areas only): ' + ep.allowed_areas.join(', ') + '.');
    }
    if (!exitPort) {
      areaErrors.push('Exit port is not in the designated port list.');
    } else {
      addProvince(exitPort.province);
      const xp = provinceMap.get(exitPort.province);
      if (xp && xp.scope === 'named_areas' && (!entryPort || exitPort.province !== entryPort.province)) {
        namedAreaNotes.push(exitPort.province + ' (named areas only): ' + xp.allowed_areas.join(', ') + '.');
      }
    }

    const rawStops = Array.isArray(input.stops) ? input.stops.filter(Boolean) : [];
    for (const stop of rawStops) {
      if (stop.startsWith('OUTSIDE::')) {
        areaErrors.push(stop.slice('OUTSIDE::'.length) + ' is outside the 240-hour visa-free permitted travel areas.');
        continue;
      }
      const [provName, cityName] = stop.split('::');
      const prov = provinceMap.get(provName);
      if (!prov) {
        areaErrors.push('Unrecognized region: ' + stop + '.');
        continue;
      }
      addProvince(prov.name);
      if (prov.scope === 'named_areas') {
        if (cityName && !prov.allowed_areas.includes(cityName)) {
          areaErrors.push(cityName + ' is not in the permitted named areas for ' + prov.name + ' (' + prov.allowed_areas.join(', ') + ').');
        } else {
          const note = prov.name + ' (named areas only): ' + prov.allowed_areas.join(', ') + '.';
          if (!namedAreaNotes.includes(note)) namedAreaNotes.push(note);
        }
      }
    }

    const isCrossProvince = provincesVisited.length > 1;
    const area = {
      pass: areaErrors.length === 0,
      label: 'Cross-Province & Allowed-Area Validation',
      detail: areaErrors.length
        ? 'FAIL: ' + areaErrors.join(' ')
        : 'PASS: All selected stops and ports are within permitted areas across ' + provincesVisited.length + (provincesVisited.length === 1 ? ' region (' : ' regions (') + provincesVisited.join(' → ') + ').' + (isCrossProvince ? ' Cross-province travel between the 24 permitted regions is allowed under the 240-hour policy.' : '') + (namedAreaNotes.length ? ' Named-area limits: ' + namedAreaNotes.join(' ') : ''),
      isCrossProvince,
      provincesVisited,
      namedAreaNotes
    };

    const allPass = thirdCountry.pass && clock.pass && area.pass;
    return {
      status: allPass ? 'eligible' : 'ineligible',
      title: allPass ? 'Route passes all three 240-hour transit checks' : 'Route fails one or more 240-hour transit checks',
      checks: [thirdCountry, clock, area],
      warnings,
      isCrossProvince,
      provincesVisited
    };
  }
  const api = {checkEligibility,calculateFee,compareConnectivity,validateRoute};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ChinaTransitTools = api;
  if (typeof document === 'undefined') return;
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function list(items) {
    const ul = element('ul'); items.forEach(item=>ul.append(element('li',item))); return ul;
  }
  function boot() {
    const payload = document.getElementById('site-data');
    const config = payload ? JSON.parse(payload.textContent) : null;
    const checker = document.getElementById('eligibility-form');
    if (checker && config) {
      const params = new URLSearchParams(root.location.search);
      const portParam = params.get('port');
      const passportParam = params.get('passport');
      if (config.eligibility.ports.some(port=>port.id===portParam)) checker.elements.entry.value=portParam;
      if (config.eligibility.eligible_countries.some(country=>country.code===passportParam)) checker.elements.passport.value=passportParam;
      const update = () => {
        const input = {};
        ['passport','origin','entry','destination','days'].forEach(key=>input[key]=checker.elements[key].value);
        ['ordinary','onward','validity','permitted'].forEach(key=>input[key]=checker.elements[key].checked);
        const result = checkEligibility(input,config.eligibility);
        const output = document.getElementById('eligibility-result');
        output.className = 'result ' + result.status;
        output.replaceChildren(element('p','ROUTE CHECK','eyebrow'),element('h3',result.title),list(result.reasons),element('h4','Before you book'),list(result.warnings));
      };
      checker.addEventListener('input',update); checker.addEventListener('change',update);
      checker.addEventListener('submit',event=>{event.preventDefault();update();}); update();
    }
    const esim = document.getElementById('esim-form');
    if (esim && config) {
      const update = () => {
        const result=compareConnectivity(esim.elements.trip_days.value,esim.elements.daily_gb.value,config.connectivity);
        const output=document.getElementById('esim-result'); output.replaceChildren();
        if (!result.valid) {output.append(element('p',result.error));return;}
        output.append(element('h3',result.requiredGB + ' GB estimated trip usage'),element('p',config.connectivity.disclaimer,'muted'));
        const cards=element('div',undefined,'offer-grid');
        result.offers.forEach(offer=>{
          const card=element('article',undefined,'offer');
          card.append(element('p','ILLUSTRATIVE USD BUDGET','eyebrow'),element('h4',offer.name),element('p','$'+offer.cost.toFixed(2),'price'),element('p',offer.detail),element('p',offer.note,'muted'));
          const provider=config.providers[offer.key];
          const link=element('a',provider.cta,'button secondary'); link.href=provider.url;link.rel='sponsored noopener';link.target='_blank';
          card.append(link);cards.append(card);
        });
        output.append(cards,element('p','Fixed-bundle model: quantity is the larger of the data need and validity need, using repeat purchases of one bundle type. Actual activation, re-purchase and top-up terms may differ. Ranking reflects only these sample assumptions.','small'));
      };
      esim.addEventListener('input',update);esim.addEventListener('submit',event=>{event.preventDefault();update();});update();
    }
    const fee=document.getElementById('fee-form');
    if (fee) {
      const update=()=>{
        const result=calculateFee(fee.elements.rmb.value);
        const output=document.getElementById('fee-result');output.replaceChildren();
        if(!result.valid){output.append(element('p',result.error));return;}
        output.append(element('p',result.feeFree?'AT OR BELOW THE THRESHOLD':'ABOVE THE THRESHOLD','eyebrow'),element('h3','RMB '+result.fee.toFixed(2)+' standard platform fee'));
        const dl=element('dl',undefined,'fee-breakdown');
        [['Purchase','RMB '+result.spend.toFixed(2)],['Platform fee','RMB '+result.fee.toFixed(2)],['Total before issuer charges','RMB '+result.total.toFixed(2)]].forEach(([label,value])=>dl.append(element('dt',label),element('dd',value)));
        output.append(dl,element('p',result.feeFree?'RMB200.00 is included in the exemption. Your bank may still charge currency-conversion or foreign-transaction fees.':'The standard 3% applies to the full purchase, not only the amount above RMB200. Fees are rounded to the nearest fen, half up.'));
        output.append(element('p','Savings check: review any wallet promotion, compare an accepted direct-card payment, or pay cash where appropriate. Separate genuine purchases may each fall below the threshold; ask the merchant and follow platform rules. Your wallet checkout can apply a different waiver or rounding rule.','muted'));
      };
      fee.addEventListener('input',update);fee.addEventListener('submit',event=>{event.preventDefault();update();});update();
    }
    const validator = document.getElementById('route-validator-form');
    if (validator && config) {
      const params = new URLSearchParams(root.location.search);
      const portParam = params.get('port');
      const passportParam = params.get('passport');
      if (config.eligibility.ports.some(port=>port.id===portParam)) validator.elements.entry.value=portParam;
      if (config.eligibility.eligible_countries.some(country=>country.code===passportParam)) validator.elements.passport.value=passportParam;
      const update = () => {
        const stops = ['stop1','stop2','stop3'].map(name => validator.elements[name] ? validator.elements[name].value : '').filter(Boolean);
        const input = {
          passport: validator.elements.passport.value,
          origin: validator.elements.origin.value,
          entry: validator.elements.entry.value,
          stops,
          exit: validator.elements.exit.value,
          destination: validator.elements.destination.value,
          arrival: validator.elements.arrival.value,
          departure: validator.elements.departure.value
        };
        const result = validateRoute(input, config.eligibility);
        const output = document.getElementById('route-validator-result');
        output.className = 'result ' + result.status;
        output.replaceChildren(element('p', 'ROUTE VALIDATOR', 'eyebrow'), element('h3', result.title));
        if (result.checks.length) {
          const ul = element('ul', undefined, 'check-list');
          result.checks.forEach(item => {
            const li = element('li', undefined, 'check-item ' + (item.pass ? 'pass' : 'fail'));
            li.append(element('strong', (item.pass ? 'PASS · ' : 'FAIL · ') + item.label), element('p', item.detail));
            ul.append(li);
          });
          output.append(ul);
        }
        const recHeading = element('h4', result.isCrossProvince ? 'Recommended bookings for your cross-province route' : 'Recommended bookings for your transit');
        const grid = element('div', undefined, 'affiliate-grid');
        const picks = [
          { key: 'trip_flights', title: 'Multi-city A → China → C flights', desc: 'Compare open-jaw flights so your immediate origin and onward region differ.' },
          { key: result.isCrossProvince ? 'trip_trains' : 'trip_hotels', title: result.isCrossProvince ? 'Cross-province China high-speed rail' : 'Passport-friendly transit hotels', desc: result.isCrossProvince ? 'Book intercity trains across ' + result.provincesVisited.join(', ') + ' with passport registration.' : 'Compare flexible hotel stays near your arrival airport or city center.' },
          { key: result.isCrossProvince ? 'trip_hotels' : 'klook', title: result.isCrossProvince ? 'Multi-city hotels' : 'Airport transfers & day tours', desc: result.isCrossProvince ? 'Reserve refundable hotels in ' + result.provincesVisited.join(' and ') + '.' : 'Pre-book airport transfers and attraction tickets.' },
          { key: 'airalo', title: 'Airalo China eSIM (illustrative budget)', desc: 'Install data before landing; check current checkout prices and terms.' },
          { key: 'holafly', title: 'Holafly China eSIM (illustrative budget)', desc: 'Unlimited-style daily data option; verify fair-use and hotspot terms.' },
          { key: 'nomad', title: 'Nomad China eSIM (illustrative budget)', desc: 'Fixed-GB regional or mainland bundles; verify coverage before checkout.' }
        ];
        picks.forEach(pick => {
          const provider = config.providers[pick.key];
          if (!provider) return;
          const card = element('article', undefined, 'affiliate-card');
          card.append(element('h4', pick.title), element('p', pick.desc));
          const link = element('a', provider.cta, 'button secondary');
          link.href = provider.url;
          link.rel = 'sponsored noopener';
          link.target = '_blank';
          card.append(link);
          grid.append(card);
        });
        output.append(recHeading, grid, element('p', 'Affiliate disclosure: partner links may earn us a commission at no extra cost to you. eSIM and booking prices vary at checkout.', 'small'), element('h4', 'Important reminders'), list(result.warnings));
      };
      validator.addEventListener('input', update);
      validator.addEventListener('change', update);
      validator.addEventListener('submit', event => { event.preventDefault(); update(); });
      update();
    }
    const search=document.getElementById('guide-search');
    if(search){
      const cards=Array.from(document.querySelectorAll('[data-search]'));
      search.addEventListener('input',()=>{
        const query=search.value.trim().toLocaleLowerCase('en');let visible=0;
        cards.forEach(card=>{card.hidden=!card.dataset.search.includes(query);if(!card.hidden)visible++;});
        document.getElementById('search-count').textContent=visible+' guides shown';
      });
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
}(typeof window!=='undefined'?window:globalThis));
