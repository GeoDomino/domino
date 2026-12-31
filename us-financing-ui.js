(()=>{
  const css=document.createElement('style');
  css.textContent=`
    .usfin-signal-row{display:flex;align-items:flex-start;justify-content:center;gap:8px;margin:0 auto 8px}.usfin-mini{display:flex;flex-direction:column;align-items:center;gap:3px}.usfin-mini-label{font-size:9px;color:var(--muted);font-weight:800;letter-spacing:.02em}.usfin-mini .light{width:48px;height:48px}.usfin-mini .statusword{font-size:12px}
    .usfin-signal-row .light{margin:0!important}
    .fed-intervention{width:58px;height:68px;display:flex;flex-direction:column;align-items:center;justify-content:center}
    .fed-arrow{font-size:42px;line-height:42px;font-weight:800;color:#cbd5e1;transform-origin:50% 50%}
    .fed-arrow.slow{animation:fedspin 7s linear infinite;color:var(--yellow)}
    .fed-arrow.fast{animation:fedspin 1.25s linear infinite;color:var(--red)}
    .fed-arrow.stopped{animation:none;color:#94a3b8}
    .fed-days{font-size:10px;color:var(--muted);margin-top:2px;font-weight:750}
    @keyframes fedspin{to{transform:rotate(360deg)}}
  `;
  document.head.appendChild(css);

  const cmap={green:'var(--green)',yellow:'var(--yellow)',orange:'var(--orange)',red:'var(--red)',unknown:'var(--unknown)'};
  const n=(v,d=1)=>Number(v).toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});

  function install(){
    const g=document.getElementById('financeGrid');
    if(!g||!g.children.length)return false;
    const first=g.children[0];
    if(!first)return false;
    first.outerHTML=`<div class="card" id="usFinCard">
      <div class="name">US-Finanzierung</div>
      <div class="usfin-signal-row">
        <div class="usfin-mini"><div class="usfin-mini-label">ZINSLAST</div><div class="light" id="usDebtLight"><span class="statusword" id="usDebtStatus">–</span></div></div>
        <div class="usfin-mini"><div class="usfin-mini-label">KÄUFER</div><div class="light" id="usFinLight"><span class="statusword" id="usFinDays">–</span></div></div>
        <div class="usfin-mini"><div class="usfin-mini-label">FED</div><div class="fed-intervention" title="Fed-Intervention"><div class="fed-arrow stopped" id="fedInterventionArrow">↻</div><div class="fed-days" id="fedInterventionDays">–</div></div></div>
      </div>
      <div class="price" id="usFinPrice">Lädt …</div>
      <div class="small" id="usFinSmall">Treasury-Auktionen · lädt</div>
      <div class="error" id="usFinError"></div>
    </div>`;

    const body=document.querySelector('.page:nth-child(3) .detailbody');
    if(body&&!document.getElementById('usFinancingRules')){
      const box=document.createElement('div');
      box.id='usFinancingRules';
      box.innerHTML=`<div class="detailtitle">US-Finanzierung · Dalio-Dreifachampel · Version 1.2</div>
        <div class="rule"><b>Drei getrennte Anzeigen</b><br><span id="usDebtDetail">Zinslast wird geladen.</span><br><br><b>1 Zinslast:</b> Nettozinsausgaben relativ zu Bundeseinnahmen. <b>2 Käufer:</b> reale Treasury-Auktionen. <b>3 Fed:</b> außergewöhnliche Käufe wegen Treasury-Marktstress. Die drei Anzeigen werden absichtlich nicht zu einer einzigen Farbe zusammengematscht.</div><div class="rule"><b>Zinslast-Schwellen</b><br>🟢 &lt;15 % · 🟡 15–&lt;17,5 % · 🟠 17,5–&lt;20 % · 🔴 ≥20 % der Einnahmen. Quelle: Monthly Treasury Statement, Fiskaljahr bis dato. Die 20-%-Marke bildet die im Dalio-Modell verwendete rote Schwelle ab.</div><div class="rule"><b>Belastungstest bis Jahresende</b><br>Für Jul–Dez 2026 sind 1,367 Bio. $ Netto-Marktschuldenaufnahme angesetzt: Q3 739 Mrd. $ · Q4 628 Mrd. $. Die Summe selbst färbt die Käuferampel nicht. Entscheidend ist, ob der Markt die Emissionen sauber absorbiert.</div>
        <div class="rule"><b>Auktionsampel</b><br><span id="usFinAuctionDetail">Wartet auf Auktionsdaten.</span><br><br>Jede relevante Note-/Bond-Auktion wird mit bis zu acht vorigen Auktionen derselben Laufzeit verglichen. Kernwerte: Bid-to-Cover, Primary-Dealer-Anteil und Indirect-Bidder-Anteil. Die letzten drei Auktionen wirken mit 60/25/15 % nach; wiederholte ernst schwache Ergebnisse erzwingen mindestens Orange.</div>
        <div class="rule"><b>Ampellogik</b><br>🟢 normal absorbiert · 🟡 erste deutliche Schwäche · 🟠 ernst oder wiederholt schwach · 🔴 schwere bzw. wiederholte Funktionsstörung. Bills werden wegen ihrer sehr hohen Auktionsfrequenz nicht für die Ampelfarbe verwendet; sie würden sonst jeden anderen Befund zuschütten.</div>
        <div class="rule"><b>Fed-Pfeil</b><br><span id="usFinFedDetail">Wartet auf NY-Fed-Daten.</span><br><br>↻ steht = kein außergewöhnlicher Eingriff. Langsames Drehen = zusätzliche begrenzte Stützung wegen Treasury-Marktstress. Schnelles Drehen = massive oder wiederholte Stabilisierung. Normale SOMA-Rollover, Reinvestments und Reserve-Management-Käufe zählen ausdrücklich nicht als Krisenintervention.</div>
        <div class="rule"><b>Zeit</b><br>Ampelfarbe und Fed-Pfeil führen getrennte Tageszähler. Ein Farb- oder Interventionswechsel setzt nur den jeweiligen Zähler zurück.</div>`;
      body.appendChild(box);
    }
    load();
    return true;
  }

  async function load(){
    const light=document.getElementById('usFinLight'),days=document.getElementById('usFinDays'),price=document.getElementById('usFinPrice'),small=document.getElementById('usFinSmall'),err=document.getElementById('usFinError');
    const arrow=document.getElementById('fedInterventionArrow'),arrowDays=document.getElementById('fedInterventionDays'),debtLight=document.getElementById('usDebtLight'),debtStatus=document.getElementById('usDebtStatus');
    if(!light||!days||!arrow)return;
    try{
      const r=await fetch('./us-financing.json?ts='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
      const x=await r.json(),a=x.latest_auction||{},i=x.intervention||{},d=x.debt_service||{};
      const age=(Date.now()-Date.parse(a.date+'T00:00:00Z'))/86400000;
      const stale=!(age>=0 && age<15 && Number(a.bid_to_cover)>0);
      const names={green:'Grün',yellow:'Gelb',orange:'Orange',red:'Rot'};
      light.style.background=stale?cmap.unknown:(cmap[x.status]||cmap.unknown);
      if(debtLight){debtLight.style.background=cmap[d.status]||cmap.unknown;debtStatus.textContent=d.ratio_pct!=null?n(d.ratio_pct,0)+'%':'?';debtLight.title=d.ratio_pct!=null?('Nettozins / Einnahmen '+n(d.ratio_pct,1)+' %'):'Zinslastdaten fehlen'}
      days.textContent=stale?'?':String(x.days_in_status||1);
      price.textContent=stale?'Daten veraltet':'Käufer · '+(names[x.status]||'?');
      small.textContent=a.date?('Letzte: '+a.security+' · '+a.date):'Wartet auf ersten Auktionslauf';
      arrow.className='fed-arrow '+(i.state==='fast'?'fast':i.state==='slow'?'slow':'stopped');
      arrowDays.textContent=String(i.days_in_state||1)+' T';
      arrow.title=i.label||'Fed-Intervention';
      if(err)err.style.display='none';
      const dd=document.getElementById('usDebtDetail');if(dd)dd.innerHTML=d.ratio_pct!=null?('<b style="color:var(--text)">'+String(d.status||'').toUpperCase()+' · '+n(d.ratio_pct,1)+' %</b><br>Nettozins '+n(d.net_interest_ytd_usd_bn||0,1)+' Mrd. $ · Einnahmen '+n(d.receipts_ytd_usd_bn||0,1)+' Mrd. $ · Stand '+(d.source_date||'–')):'Zinslastdaten noch nicht verfügbar.';
      const ad=document.getElementById('usFinAuctionDetail');
      if(ad){
        const parts=[];
        if(stale)parts.push('Keine aktuellen Ergebnisse. Letzter Datenstand ohne Bewertung.');
        if(a.date)parts.push('<b style="color:var(--text)">'+a.security+' · '+a.date+(stale?'':' · '+(names[a.status]||'?'))+'</b>');
        if(a.bid_to_cover!=null)parts.push('Bid-to-Cover '+n(a.bid_to_cover,2)+(a.bid_to_cover_baseline!=null?' (Vergleich '+n(a.bid_to_cover_baseline,2)+')':''));
        if(a.dealer_share_pct!=null)parts.push('Dealer '+n(a.dealer_share_pct,1)+' %'+(a.dealer_baseline_pct!=null?' (Vergleich '+n(a.dealer_baseline_pct,1)+' %)':''));
        if(a.indirect_share_pct!=null)parts.push('Indirect '+n(a.indirect_share_pct,1)+' %'+(a.indirect_baseline_pct!=null?' (Vergleich '+n(a.indirect_baseline_pct,1)+' %)':''));
        if(a.high_yield!=null)parts.push('Rendite '+n(a.high_yield,3)+' %');
        if(!stale)parts.push('Gesamtfarbe aus drei Auktionen:',...(x.recent_auctions||[]).slice(0,3).map(v=>v.date+' · '+v.security+' · '+(names[v.status]||'?')));
        ad.innerHTML=parts.join('<br>')||'Noch keine abgeschlossene relevante Auktion erfasst.';
      }
      const fd=document.getElementById('usFinFedDetail');
      if(fd)fd.innerHTML='<b style="color:var(--text)">'+(i.label||'?')+' · seit '+(i.days_in_state||1)+' Tag(en)</b><br>'+((i.evidence||[])[0]||i.reason||'');
    }catch(e){
      light.style.background=cmap.unknown;days.textContent='?';if(debtLight){debtLight.style.background=cmap.unknown;debtStatus.textContent='?'}price.textContent='US-Finanzierung';small.textContent='Aktualisierung fehlgeschlagen';arrow.className='fed-arrow stopped';arrowDays.textContent='?';
      if(err){err.textContent='Wartet auf US-Finanzierungsdaten';err.style.display='block'}
    }
  }

  let tries=0;
  const timer=setInterval(()=>{tries++;if(install()||tries>40)clearInterval(timer)},100);
  setInterval(load,3600000);
  window.loadUSFinancing=load;
})();
