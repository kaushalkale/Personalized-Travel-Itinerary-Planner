import { useEffect, useMemo, useState } from 'react'
import {
  Plane, Compass, MapPin, CalendarDays, Wallet, Users, Sparkles, Plus,
  LayoutDashboard, Bookmark, Settings, Search, Bell, ChevronDown, ArrowRight,
  Clock3, Utensils, Hotel, TrainFront, Sun, Mountain, Heart, MoreHorizontal,
  Trash2, Edit3, RefreshCw, X, Check, Menu, LoaderCircle, Globe2, WandSparkles
} from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const sampleTrips = [
  { id:'demo-goa', title:'Coastal escape in Goa', destination:'Goa, India', start_date:'2026-12-20', end_date:'2026-12-23', budget:18000, currency:'INR', travelers:2, travel_style:'Relaxed', interests:['Beaches','Food'], demo:true,
    itinerary:{summary:'A relaxed coastal break with beach time, local food and sunset views.',days:[
      {day:1,date:'2026-12-20',theme:'Arrive & unwind',activities:[{time:'10:00',name:'Check in and explore Candolim Beach',type:'Sightseeing',duration:'2 hours',estimated_cost:500,description:'Ease into the trip with a beach walk.'},{time:'13:00',name:'Goan seafood lunch',type:'Food',duration:'1 hour',estimated_cost:900,description:'Try local Goan flavours.'},{time:'17:30',name:'Sunset by the shore',type:'Experience',duration:'1 hour',estimated_cost:0,description:'Enjoy a slow sunset.'}]},
      {day:2,date:'2026-12-21',theme:'Explore North Goa',activities:[{time:'09:00',name:'Fort Aguada',type:'Sightseeing',duration:'2 hours',estimated_cost:100,description:'Explore the historic fort and coastal views.'},{time:'13:00',name:'Local café lunch',type:'Food',duration:'1 hour',estimated_cost:700,description:'Take a break at a nearby café.'},{time:'16:00',name:'Anjuna beach and market',type:'Shopping',duration:'2 hours',estimated_cost:1200,description:'Browse local stalls and enjoy the beach.'}]}
    ]}},
  { id:'demo-jaipur', title:'Royal Jaipur weekend', destination:'Jaipur, India', start_date:'2027-01-10', end_date:'2027-01-12', budget:14000, currency:'INR', travelers:1, travel_style:'Culture', interests:['History','Photography'], demo:true,
    itinerary:{summary:'A culture-focused city break through Jaipur’s forts, markets and food.',days:[
      {day:1,date:'2027-01-10',theme:'Pink City highlights',activities:[{time:'09:00',name:'Hawa Mahal area walk',type:'Sightseeing',duration:'2 hours',estimated_cost:200,description:'Explore the old city lanes.'},{time:'13:00',name:'Rajasthani thali',type:'Food',duration:'1 hour',estimated_cost:450,description:'Taste local dishes.'}]},
      {day:2,date:'2027-01-11',theme:'Forts and views',activities:[{time:'09:00',name:'Amber Fort',type:'Sightseeing',duration:'3 hours',estimated_cost:500,description:'Discover the historic fort complex.'},{time:'16:00',name:'Local craft market',type:'Shopping',duration:'2 hours',estimated_cost:800,description:'Browse textiles and crafts.'}]}
    ]}}
]
const money = (n, currency='INR') => new Intl.NumberFormat('en-IN',{style:'currency',currency,maximumFractionDigits:0}).format(Number(n||0))
const dateLabel = d => d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—'
const dayCount = (a,b) => a && b ? Math.max(1,Math.round((new Date(b)-new Date(a))/86400000)+1) : 0

function App(){
  const [page,setPage] = useState('overview')
  const [trips,setTrips] = useState(sampleTrips)
  const [selected,setSelected] = useState(null)
  const [loading,setLoading] = useState(false)
  const [notice,setNotice] = useState('')
  const [query,setQuery] = useState('')
  const [mobileNav,setMobileNav] = useState(false)
  const [form,setForm] = useState({destination:'',start_date:'',end_date:'',budget:'15000',currency:'INR',travelers:'2',travel_style:'Balanced',interests:['Sightseeing','Food'],notes:''})
  const [apiHealth,setApiHealth] = useState(null)
  const [editTitle,setEditTitle] = useState('')

  useEffect(()=>{ fetch(`${API}/api/health`).then(r=>r.json()).then(setApiHealth).catch(()=>setApiHealth(null)); loadTrips() },[])
  async function loadTrips(){
    try{
      const r=await fetch(`${API}/api/trips`); const data=await r.json()
      if(data.trips?.length) setTrips([...data.trips,...sampleTrips])
    }catch{}
  }
  const savedTrips = trips.filter(t=>!t.demo)
  const visibleTrips = trips.filter(t=>(t.destination||'').toLowerCase().includes(query.toLowerCase()) || (t.title||'').toLowerCase().includes(query.toLowerCase()))
  const totalDays = trips.reduce((n,t)=>n+dayCount(t.start_date,t.end_date),0)
  function go(p){setPage(p);setMobileNav(false);setNotice('')}
  function updateForm(k,v){setForm(f=>({...f,[k]:v}))}
  function toggleInterest(v){setForm(f=>({...f,interests:f.interests.includes(v)?f.interests.filter(x=>x!==v):[...f.interests,v]}))}
  async function generate(e){
    e.preventDefault(); setLoading(true); setNotice('')
    try{
      const r=await fetch(`${API}/api/trips/generate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,budget:Number(form.budget),travelers:Number(form.travelers)})})
      const data=await r.json()
      if(!r.ok) throw new Error(data.detail||'Could not generate your trip.')
      setTrips(t=>[data.trip,...t.filter(x=>x.id!==data.trip.id)])
      setSelected(data.trip); setPage('itinerary')
      setNotice(data.ai_source==='gemini'?'Your AI itinerary is ready!':'Your sample itinerary is ready. Add a Gemini API key for AI-generated recommendations.')
      loadTrips()
    }catch(err){setNotice(`${err.message}. Is the FastAPI server running?`)}
    finally{setLoading(false)}
  }
  async function deleteTrip(trip){
    if(!confirm(`Delete "${trip.title}"?`)) return
    if(!trip.demo){try{const r=await fetch(`${API}/api/trips/${trip.id}`,{method:'DELETE'});if(!r.ok) throw new Error()}catch{setNotice('Could not delete trip from database. Check backend/Supabase settings.');return}}
    setTrips(t=>t.filter(x=>x.id!==trip.id)); if(selected?.id===trip.id){setSelected(null);setPage('trips')}
    setNotice('Trip removed.')
  }
  async function saveTitle(){
    if(!selected || !editTitle.trim()) return
    if(!selected.demo){
      try{const r=await fetch(`${API}/api/trips/${selected.id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:editTitle})});if(!r.ok) throw new Error()}catch{setNotice('Could not update trip. Check database connection.');return}
    }
    const updated={...selected,title:editTitle};setSelected(updated);setTrips(t=>t.map(x=>x.id===updated.id?updated:x));setNotice('Trip title updated.')
  }
  const navItems=[['overview','Overview',LayoutDashboard],['create','Create a trip',Plus],['trips','My trips',Bookmark]]
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'show':''}`}>
      <div className="brand"><div className="brand-mark"><Plane size={20}/></div><div><b>tripmate<span>ai</span></b><small>YOUR JOURNEY, REIMAGINED</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(([id,label,Icon])=><button key={id} className={`nav-link ${page===id?'active':''}`} onClick={()=>go(id)}><Icon size={18}/><span>{label}</span>{id==='trips'&&<em>{savedTrips.length}</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Sparkles size={17}/></div><b>Travel smarter</b><p>Let AI turn your travel ideas into a plan worth remembering.</p><button onClick={()=>go('create')}>Plan a trip <ArrowRight size={14}/></button></div><div className="profile"><div className="avatar">KK</div><div><b>Traveler</b><small>Personal workspace</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="hamburger" onClick={()=>setMobileNav(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{page==='overview'?'Overview':page==='create'?'Create a trip':page==='trips'?'My trips':'Itinerary'}</b></div><div className="top-actions"><div className={`connection ${apiHealth?'online':'offline'}`}><i/>{apiHealth?'API connected':'API offline'}</div><button className="icon-btn" title="Notifications"><Bell size={18}/></button><div className="top-avatar">KK</div></div></header>
      <div className="content">
        {notice&&<div className="notice"><Sparkles size={16}/><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
        {page==='overview'&&<Overview trips={trips} totalDays={totalDays} onCreate={()=>go('create')} onOpen={t=>{setSelected(t);setPage('itinerary')}} onAll={()=>go('trips')}/>}
        {page==='create'&&<CreateTrip form={form} update={updateForm} toggleInterest={toggleInterest} onSubmit={generate} loading={loading}/>}
        {page==='trips'&&<Trips trips={visibleTrips} query={query} setQuery={setQuery} onOpen={t=>{setSelected(t);setPage('itinerary')}} onDelete={deleteTrip} onCreate={()=>go('create')}/>}
        {page==='itinerary'&&selected&&<Itinerary trip={selected} onBack={()=>go('trips')} onEdit={()=>setEditTitle(selected.title)} onDelete={()=>deleteTrip(selected)} />}
      </div>
    </main>
    {editTitle!==''&&<div className="modal-backdrop" onClick={()=>setEditTitle('')}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h3>Rename your trip</h3><button onClick={()=>setEditTitle('')}><X/></button></div><input value={editTitle} onChange={e=>setEditTitle(e.target.value)} /><button className="primary full" onClick={saveTitle}>Save changes</button></div></div>}
  </div>
}

function Overview({trips,totalDays,onCreate,onOpen,onAll}){
  const [featured,...rest]=trips
  return <><section className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR NEXT ADVENTURE STARTS HERE</div><h1>Make room for <i>memories.</i></h1><p>Thoughtful travel plans, tailored to the way you love to explore.</p></div><button className="primary" onClick={onCreate}><Plus size={17}/> Create new trip</button></section>
    <section className="hero"><div className="hero-copy"><span className="hero-pill"><WandSparkles size={13}/> YOUR PERSONAL AI TRAVEL ASSISTANT</span><h2>Less planning.<br/><i>More discovering.</i></h2><p>Tell us what inspires you. We’ll shape it into a day-by-day journey that feels like yours.</p><button className="hero-button" onClick={onCreate}>Build my itinerary <ArrowRight size={16}/></button></div><div className="hero-art"><div className="sun-disc"/><div className="mountain m1"/><div className="mountain m2"/><div className="road"/><div className="floating-card"><div className="mini-icon"><MapPin size={15}/></div><div><b>Your next escape</b><small>Somewhere wonderful</small></div><Sparkles size={16}/></div><div className="art-stamp">GO<br/>EXPLORE</div></div></section>
    <section className="stats"><Stat icon={Compass} label="Trips planned" value={trips.length} color="purple"/><Stat icon={CalendarDays} label="Travel days" value={totalDays} color="blue"/><Stat icon={Bookmark} label="Saved journeys" value={trips.filter(t=>!t.demo).length} color="green"/><Stat icon={Globe2} label="Destinations" value={new Set(trips.map(t=>t.destination)).size} color="orange"/></section>
    <div className="section-heading"><div><h2>Your journeys</h2><p>A little inspiration for where to go next.</p></div><button className="text-button" onClick={onAll}>View all trips <ArrowRight size={15}/></button></div>
    <div className="trip-grid">{trips.slice(0,3).map((t,i)=><TripCard key={t.id} trip={t} index={i} onOpen={()=>onOpen(t)}/>)}</div>
    <section className="bottom-banner"><div className="banner-icon"><Heart size={20}/></div><div><b>Your kind of travel, your kind of story.</b><p>Choose your pace, your budget and your favourite things. We’ll take it from there.</p></div><button onClick={onCreate}>Start planning <ArrowRight size={15}/></button></section>
  </>
}
function Stat({icon:Icon,label,value,color}){return <div className="stat-card"><div className={`stat-icon ${color}`}><Icon size={19}/></div><div><b>{value}</b><small>{label}</small></div></div>}
function TripCard({trip,index,onOpen}){
  const palettes=['coast','city','mountain'];const palette=palettes[index%3]
  return <button className="trip-card" onClick={onOpen}><div className={`trip-cover ${palette}`}><span className="cover-tag">{trip.demo?'INSPIRATION':'YOUR TRIP'}</span><span className="cover-symbol">{palette==='coast'?'◒':palette==='city'?'⌂':'△'}</span><span className="cover-place">{trip.destination}</span></div><div className="trip-card-body"><div className="trip-card-title"><h3>{trip.title}</h3><ArrowRight size={16}/></div><div className="trip-meta"><span><CalendarDays size={14}/>{dateLabel(trip.start_date)} – {dateLabel(trip.end_date)}</span><span><Users size={14}/>{trip.travelers} travelers</span></div><div className="trip-card-foot"><span>{dayCount(trip.start_date,trip.end_date)} days</span><b>{money(trip.budget,trip.currency)}</b></div></div></button>
}
function CreateTrip({form,update,toggleInterest,onSubmit,loading}){
  const interests=['Sightseeing','Food','Adventure','Nature','History','Shopping','Beaches','Nightlife','Photography','Wellness']
  return <><div className="page-intro"><div className="eyebrow"><Sparkles size={14}/> THE SMART TRIP BUILDER</div><h1>Where to <i>next?</i></h1><p>A few details are all we need to create a journey around you.</p></div>
    <form className="builder-layout" onSubmit={onSubmit}><div className="builder-main">
      <div className="form-card"><div className="form-title"><div className="number">01</div><div><h3>The destination</h3><p>Where would you love to go?</p></div></div><label className="field-label">DESTINATION</label><div className="input-wrap"><MapPin size={17}/><input required minLength="2" placeholder="e.g. Kyoto, Japan or Goa, India" value={form.destination} onChange={e=>update('destination',e.target.value)}/></div>
        <div className="field-grid"><div><label className="field-label">DEPARTURE</label><div className="input-wrap"><CalendarDays size={16}/><input required type="date" value={form.start_date} onChange={e=>update('start_date',e.target.value)}/></div></div><div><label className="field-label">RETURN</label><div className="input-wrap"><CalendarDays size={16}/><input required type="date" min={form.start_date} value={form.end_date} onChange={e=>update('end_date',e.target.value)}/></div></div></div>
      </div>
      <div className="form-card"><div className="form-title"><div className="number">02</div><div><h3>Your travel style</h3><p>Make the experience feel like you.</p></div></div><label className="field-label">I LIKE TO TRAVEL...</label><div className="style-grid">{['Relaxed','Balanced','Packed','Luxury','Budget','Culture'].map((s,i)=><button type="button" className={`style-option ${form.travel_style===s?'chosen':''}`} onClick={()=>update('travel_style',s)} key={s}><span>{['☀','◈','↗','✧','⌂','◉'][i]}</span>{s}</button>)}</div><label className="field-label interest-label">I'M INTERESTED IN</label><div className="interest-list">{interests.map(x=><button type="button" key={x} className={`interest-chip ${form.interests.includes(x)?'selected':''}`} onClick={()=>toggleInterest(x)}>{form.interests.includes(x)&&<Check size={13}/>} {x}</button>)}</div></div>
      <div className="form-card"><div className="form-title"><div className="number">03</div><div><h3>The travel details</h3><p>Let’s make the numbers work for you.</p></div></div><div className="field-grid"><div><label className="field-label">TOTAL BUDGET</label><div className="input-wrap"><Wallet size={16}/><input type="number" min="1" required value={form.budget} onChange={e=>update('budget',e.target.value)}/><select value={form.currency} onChange={e=>update('currency',e.target.value)}><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option></select></div></div><div><label className="field-label">TRAVELERS</label><div className="input-wrap"><Users size={16}/><input type="number" min="1" max="30" value={form.travelers} onChange={e=>update('travelers',e.target.value)}/></div></div></div><label className="field-label notes-label">ANYTHING ELSE? <span>OPTIONAL</span></label><textarea rows="3" placeholder="e.g. Prefer public transport, vegetarian food, avoid early mornings..." value={form.notes} onChange={e=>update('notes',e.target.value)}/></div>
    </div><aside className="builder-aside"><div className="aside-preview"><div className="preview-top"><Sparkles size={17}/><span>YOUR TRIP, REIMAGINED</span></div><h3>A journey that<br/><i>gets you.</i></h3><p>We’ll bring your preferences together into a thoughtful, day-by-day travel plan.</p><div className="preview-points"><span><Check size={15}/> Day-by-day itinerary</span><span><Check size={15}/> Curated experiences</span><span><Check size={15}/> Budget-aware suggestions</span><span><Check size={15}/> Flexible travel pacing</span></div><div className="preview-doodle">✳</div></div><div className="submit-card"><div className="submit-line"><span>YOUR ADVENTURE</span><b>{form.destination||'Somewhere amazing'}</b></div><div className="submit-line"><span>DURATION</span><b>{dayCount(form.start_date,form.end_date)||'—'} days</b></div><div className="submit-line"><span>TRAVEL BUDGET</span><b>{money(form.budget,form.currency)}</b></div><button className="primary full" disabled={loading}>{loading?<><LoaderCircle className="spin" size={17}/> Creating your trip...</>:<><Sparkles size={17}/> Generate my itinerary</>}</button><small className="secure-note">AI suggestions are estimates, not confirmed bookings.</small></div></aside></form>
  </>
}
function Trips({trips,query,setQuery,onOpen,onDelete,onCreate}){
  return <><div className="page-intro row-intro"><div><div className="eyebrow"><Bookmark size={14}/> YOUR TRAVEL COLLECTION</div><h1>My <i>journeys.</i></h1><p>Every plan, possibility and place you’ve saved.</p></div><button className="primary" onClick={onCreate}><Plus size={17}/> New trip</button></div><div className="search-bar"><Search size={17}/><input placeholder="Search destinations or trips..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
    {trips.length?<div className="trip-grid">{trips.map((t,i)=><div className="trip-wrap" key={t.id}><TripCard trip={t} index={i} onOpen={()=>onOpen(t)}/><button className="delete-trip" title="Delete trip" onClick={()=>onDelete(t)}><Trash2 size={15}/></button></div>)}</div>:<div className="empty-state"><div><Plane size={28}/></div><h3>No trips found yet</h3><p>Create your first itinerary and it will appear here.</p><button className="primary" onClick={onCreate}><Plus size={16}/> Create a trip</button></div>}</>
}
function Itinerary({trip,onBack,onEdit,onDelete}){
  const days=trip.itinerary?.days||[]
  const [active,setActive]=useState(0)
  const day=days[active]||days[0]
  const activities=day?.activities||[]
  const total=activities.reduce((n,a)=>n+Number(a.estimated_cost||0),0)
  return <><button className="back-link" onClick={onBack}>← Back to my journeys</button><div className="itinerary-head"><div><div className="eyebrow"><Sparkles size={14}/> YOUR PERSONALIZED ITINERARY</div><h1>{trip.title||trip.destination}</h1><p><MapPin size={15}/>{trip.destination}<span>·</span><CalendarDays size={15}/>{dateLabel(trip.start_date)} – {dateLabel(trip.end_date)}<span>·</span><Users size={15}/>{trip.travelers} travelers</p></div><div className="itinerary-actions"><button className="outline-btn" onClick={onEdit}><Edit3 size={15}/> Rename</button><button className="outline-btn danger" onClick={onDelete}><Trash2 size={15}/></button></div></div>
    <div className="itinerary-summary"><div><span>THE VIBE</span><b>{trip.travel_style||'Balanced'} escape</b></div><div><span>YOUR BUDGET</span><b>{money(trip.budget,trip.currency)}</b></div><div><span>TRIP LENGTH</span><b>{dayCount(trip.start_date,trip.end_date)} days</b></div><div><span>TRAVELERS</span><b>{trip.travelers}</b></div></div>
    {trip.itinerary?.summary&&<div className="summary-note"><Sparkles size={17}/><p>{trip.itinerary.summary}</p></div>}
    <div className="itinerary-layout"><div className="day-column"><div className="day-tabs-head"><div><h3>Your itinerary</h3><p>One day at a time, at your pace.</p></div><span>{days.length} DAYS</span></div><div className="day-tabs">{days.map((d,i)=><button key={i} onClick={()=>setActive(i)} className={active===i?'active':''}><small>DAY {d.day||i+1}</small><b>{dateLabel(d.date)}</b><span>{d.theme||'Explore'}</span></button>)}</div>{day&&<div className="activity-panel"><div className="activity-heading"><div><span>DAY {day.day||active+1}</span><h2>{day.theme||'A day to explore'}</h2></div><div className="day-cost">{money(total,trip.currency)}<small>estimated activities</small></div></div><div className="timeline">{activities.map((a,i)=><div className="timeline-item" key={i}><div className="time-col">{a.time||'—'}</div><div className="timeline-track"><i/>{i!==activities.length-1&&<b/>}</div><div className="activity-card"><div className="activity-top"><span className="activity-type">{a.type||'Activity'}</span><span className="activity-cost">{money(a.estimated_cost,trip.currency)}</span></div><h3>{a.name}</h3><p>{a.description}</p><small><Clock3 size={13}/>{a.duration||'Flexible duration'}</small></div></div>)}</div></div>}</div>
      <aside className="itinerary-side"><div className="side-info"><h3>Trip essentials</h3><div className="essential"><div className="essential-icon"><Hotel size={17}/></div><div><b>Where to stay</b><p>{trip.itinerary?.accommodation?.suggestion||'Choose a well-reviewed stay close to your main activities.'}</p></div></div><div className="essential"><div className="essential-icon"><TrainFront size={17}/></div><div><b>Getting around</b><p>{trip.itinerary?.transport?.[0]||'Check local transport options and routes.'}</p></div></div><div className="essential"><div className="essential-icon"><Wallet size={17}/></div><div><b>Estimated stay cost</b><p>{money(trip.itinerary?.accommodation?.estimated_per_night||0,trip.currency)} / night</p></div></div></div><div className="tips-card"><div><Sun size={18}/><b>A few good-to-knows</b></div><ul>{(trip.itinerary?.tips||['Confirm local opening hours before visiting.','Keep some flexibility in your schedule.']).map((x,i)=><li key={i}>{x}</li>)}</ul></div><div className="estimate-note">All prices and recommendations are illustrative estimates. Verify details with providers before travel.</div></aside></div>
  </>
}
export default App
